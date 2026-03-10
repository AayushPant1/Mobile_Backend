import mongoose from 'mongoose';
import { Message, IMessage } from '../models/message.model';
import { Conversation, IConversation } from '../models/conversation.model';
import { IPaginationOptions, IPaginatedResult } from '../types';

export class MessageRepository {
  async createMessage(data: Partial<IMessage>): Promise<IMessage> {
    const message = await Message.create(data);
    await Conversation.findByIdAndUpdate(data.conversation, {
      lastMessage: message._id,
      lastMessageAt: new Date(),
    });
    return message.populate('sender', 'username avatar isOnline');
  }

  async getConversationMessages(
    conversationId: string,
    userId: string,
    options: IPaginationOptions
  ): Promise<IPaginatedResult<IMessage>> {
    const { page = 1, limit = 30 } = options;
    const skip = (page - 1) * limit;

    // Use $not + $elemMatch if deletedFor is array of subdocs { user: ObjectId, deletedAt: Date }
    const filter = {
      conversation: new mongoose.Types.ObjectId(conversationId),
      deletedFor: { $not: { $elemMatch: { user: new mongoose.Types.ObjectId(userId) } } },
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

    return {
      data: data.reverse(),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    };
  }

  async markAsRead(conversationId: string, userId: string): Promise<void> {
    await Message.updateMany(
      {
        conversation: new mongoose.Types.ObjectId(conversationId),
        sender: { $ne: new mongoose.Types.ObjectId(userId) },
        readBy: { $not: { $elemMatch: { user: new mongoose.Types.ObjectId(userId) } } },
      },
      { $addToSet: { readBy: { user: userId, readAt: new Date() } }, status: 'read' }
    );
  }

  async deleteForUser(messageId: string, userId: string): Promise<IMessage | null> {
    return Message.findByIdAndUpdate(
      messageId,
      { $addToSet: { deletedFor: { user: userId, deletedAt: new Date() } } },
      { new: true }
    );
  }

  async deleteForEveryone(messageId: string, senderId: string): Promise<IMessage | null> {
    return Message.findOneAndUpdate(
      { _id: messageId, sender: senderId },
      { content: 'This message was deleted', image: null },
      { new: true }
    );
  }

  async editMessage(messageId: string, senderId: string, content: string): Promise<IMessage | null> {
    return Message.findOneAndUpdate(
      { _id: messageId, sender: senderId },
      { content, isEdited: true, editedAt: new Date() },
      { new: true }
    );
  }
}

export class ConversationRepository {
  async findOrCreateDirect(user1Id: string, user2Id: string): Promise<IConversation> {
    const existing = await Conversation.findOne({
      type: 'direct',
      participants: {
        $all: [
          new mongoose.Types.ObjectId(user1Id),
          new mongoose.Types.ObjectId(user2Id),
        ],
      },
    });
    if (existing) return existing;

    return Conversation.create({
      type: 'direct',
      participants: [user1Id, user2Id],
    });
  }

  async createGroup(
    groupName: string,
    adminId: string,
    participantIds: string[],
    groupAvatar?: string
  ): Promise<IConversation> {
    return Conversation.create({
      type: 'group',
      groupName,
      groupAdmin: adminId,
      groupAvatar,
      participants: [adminId, ...participantIds],
    });
  }

  async getUserConversations(userId: string): Promise<IConversation[]> {
    return Conversation.find({
      participants: new mongoose.Types.ObjectId(userId),
    })
      .populate('participants', 'username avatar isOnline lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'username' },
      })
      .sort({ lastMessageAt: -1 });
  }

  async findById(id: string): Promise<IConversation | null> {
    return Conversation.findById(id).populate('participants', 'username avatar isOnline');
  }

  async addParticipant(conversationId: string, userId: string): Promise<IConversation | null> {
    return Conversation.findByIdAndUpdate(
      conversationId,
      { $addToSet: { participants: userId } },
      { new: true }
    );
  }

  async removeParticipant(conversationId: string, userId: string): Promise<IConversation | null> {
    return Conversation.findByIdAndUpdate(
      conversationId,
      { $pull: { participants: userId } },
      { new: true }
    );
  }
}

export const messageRepository = new MessageRepository();
export const conversationRepository = new ConversationRepository();