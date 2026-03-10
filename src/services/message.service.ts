import mongoose from 'mongoose';
import { Message, IMessage } from '../models/message.model';
import { Conversation, IConversation } from '../models/conversation.model';
import { User } from '../models/user.model';
import { notifyNewMessage } from '../utils/notification';
import { NotFoundError, ForbiddenError, BadRequestError } from '../errors/http-error';
import { SendMessageDtoType, CreateGroupDtoType } from '../dtos/index';
import { paginate } from '../utils/response';

class MessageService {
  async getOrCreateDirectConversation(user1Id: string, user2Id: string): Promise<IConversation> {
    const existing = await Conversation.findOne({
      type: 'direct',
      participants: { $all: [new mongoose.Types.ObjectId(user1Id), new mongoose.Types.ObjectId(user2Id)] },
    });
    if (existing) return existing;
    return Conversation.create({ type: 'direct', participants: [user1Id, user2Id] });
  }

  async sendMessage(senderId: string, senderUsername: string, data: SendMessageDtoType, mediaPath?: string): Promise<IMessage> {
    let conversationId = data.conversationId;

    if (!conversationId && data.receiverId) {
      const conv = await this.getOrCreateDirectConversation(senderId, data.receiverId);
      conversationId = conv._id.toString();
    }
    if (!conversationId) throw new BadRequestError('conversationId or receiverId required');

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new NotFoundError('Conversation not found');

    const isParticipant = conversation.participants.map(String).includes(senderId);
    if (!isParticipant) throw new ForbiddenError('Not a participant');

    const msgType = mediaPath ? 'image' : (data.messageType || 'text');
    const content = data.content || '';
    const preview = mediaPath ? '📷 Image' : content.slice(0, 100);

    const message = await Message.create({
      conversation: conversationId,
      sender: senderId,
      content,
      messageType: msgType,
      mediaUrl: mediaPath || null,
      replyTo: data.replyTo ? new mongoose.Types.ObjectId(data.replyTo) : null,
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      lastMessageAt: new Date(),
      lastMessagePreview: preview,
    });

    // Notify other participants
    const others = conversation.participants.filter((p) => p.toString() !== senderId);
    for (const recipientId of others) {
      await notifyNewMessage(senderUsername, senderId, recipientId.toString(), conversationId);
    }

    return message.populate([
      { path: 'sender', select: 'username avatar' },
      { path: 'replyTo', select: 'content sender', populate: { path: 'sender', select: 'username' } },
    ]);
  }

  async getMessages(conversationId: string, userId: string, page = 1, limit = 30) {
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new NotFoundError('Conversation not found');
    if (!conversation.participants.map(String).includes(userId)) throw new ForbiddenError();

    const skip = (page - 1) * limit;
    const filter = {
      conversation: new mongoose.Types.ObjectId(conversationId),
      deletedFor: { $nin: [new mongoose.Types.ObjectId(userId)] },
    };

    const [data, total] = await Promise.all([
      Message.find(filter)
        .populate('sender', 'username avatar')
        .populate('replyTo', 'content sender')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Message.countDocuments(filter),
    ]);

    // Mark as read
    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: userId }, 'readBy.user': { $nin: [userId] } },
      { $addToSet: { readBy: { user: userId, readAt: new Date() } } }
    );

    return paginate(data.reverse(), total, page, limit);
  }

  async getUserConversations(userId: string) {
    return Conversation.find({
      participants: new mongoose.Types.ObjectId(userId),
      archivedBy: { $nin: [userId] },
    })
      .populate('participants', 'username avatar isOnline lastSeen')
      .populate({ path: 'lastMessage', populate: { path: 'sender', select: 'username' } })
      .sort({ lastMessageAt: -1 });
  }

  async createGroup(adminId: string, data: CreateGroupDtoType, avatarPath?: string): Promise<IConversation> {
    return Conversation.create({
      type: 'group',
      groupName: data.groupName,
      groupDescription: data.groupDescription || null,
      groupAvatar: avatarPath || null,
      groupAdmin: adminId,
      participants: [adminId, ...data.participantIds],
    });
  }

  async editMessage(messageId: string, userId: string, content: string): Promise<IMessage> {
    const msg = await Message.findOne({ _id: messageId, sender: userId });
    if (!msg) throw new ForbiddenError('You can only edit your own messages');
    msg.content = content;
    msg.isEdited = true;
    msg.editedAt = new Date();
    await msg.save();
    return msg;
  }

  async deleteMessage(messageId: string, userId: string, forEveryone: boolean): Promise<void> {
    const msg = await Message.findById(messageId);
    if (!msg) throw new NotFoundError();

    if (forEveryone) {
      if (msg.sender.toString() !== userId) throw new ForbiddenError('Only sender can delete for everyone');
      await Message.findByIdAndUpdate(messageId, {
        content: 'This message was deleted',
        mediaUrl: null,
        isDeletedForEveryone: true,
      });
    } else {
      await Message.findByIdAndUpdate(messageId, { $addToSet: { deletedFor: userId } });
    }
  }

  async reactToMessage(messageId: string, userId: string, emoji: string): Promise<void> {
    await Message.findByIdAndUpdate(messageId, { $pull: { reactions: { user: userId } } });
    if (emoji) {
      await Message.findByIdAndUpdate(messageId, { $addToSet: { reactions: { user: userId, emoji } } });
    }
  }

  async forwardMessage(messageId: string, userId: string, toConversationId: string): Promise<IMessage> {
    const original = await Message.findById(messageId);
    if (!original) throw new NotFoundError();
    return Message.create({
      conversation: toConversationId,
      sender: userId,
      content: original.content,
      messageType: original.messageType,
      mediaUrl: original.mediaUrl,
      forwardedFrom: messageId,
    });
  }

  async muteConversation(conversationId: string, userId: string): Promise<void> {
    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new NotFoundError();
    const isMuted = conv.mutedBy.map(String).includes(userId);
    await Conversation.findByIdAndUpdate(conversationId, isMuted
      ? { $pull: { mutedBy: userId } }
      : { $addToSet: { mutedBy: userId } }
    );
  }

  async archiveConversation(conversationId: string, userId: string): Promise<void> {
    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new NotFoundError();
    const isArchived = conv.archivedBy.map(String).includes(userId);
    await Conversation.findByIdAndUpdate(conversationId, isArchived
      ? { $pull: { archivedBy: userId } }
      : { $addToSet: { archivedBy: userId } }
    );
  }

  async leaveGroup(conversationId: string, userId: string): Promise<void> {
    const conv = await Conversation.findById(conversationId);
    if (!conv || conv.type !== 'group') throw new NotFoundError();
    await Conversation.findByIdAndUpdate(conversationId, { $pull: { participants: userId } });
  }

  async addGroupMember(conversationId: string, adminId: string, userId: string): Promise<void> {
    const conv = await Conversation.findById(conversationId);
    if (!conv || conv.type !== 'group') throw new NotFoundError();
    if (conv.groupAdmin?.toString() !== adminId) throw new ForbiddenError('Only admin can add members');
    await Conversation.findByIdAndUpdate(conversationId, { $addToSet: { participants: userId } });
  }

  async removeGroupMember(conversationId: string, adminId: string, userId: string): Promise<void> {
    const conv = await Conversation.findById(conversationId);
    if (!conv || conv.type !== 'group') throw new NotFoundError();
    if (conv.groupAdmin?.toString() !== adminId) throw new ForbiddenError('Only admin can remove members');
    await Conversation.findByIdAndUpdate(conversationId, { $pull: { participants: userId } });
  }

  async getArchivedConversations(userId: string) {
    return Conversation.find({ participants: userId, archivedBy: userId })
      .populate('participants', 'username avatar isOnline')
      .populate('lastMessage')
      .sort({ lastMessageAt: -1 });
  }

  async searchMessages(conversationId: string, userId: string, query: string) {
    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new NotFoundError();
    if (!conv.participants.map(String).includes(userId)) throw new ForbiddenError();
    return Message.find({
      conversation: conversationId,
      content: { $regex: query, $options: 'i' },
      deletedFor: { $nin: [userId] },
    }).populate('sender', 'username avatar').limit(20);
  }
}

export const messageService = new MessageService();