import mongoose from 'mongoose';
import { User, IUser } from '../models/user.model';
import { Notification } from '../models/notification.model';
import { notifyFriendRequest, notifyFriendAccepted } from '../utils/notification';
import { NotFoundError, BadRequestError, ForbiddenError } from '../errors/http-error';
import { UpdateProfileDtoType, UpdateSettingsDtoType } from '../dtos/index';
import { paginate } from '../utils/response';

class UserService {
  async getProfile(userId: string, requesterId?: string): Promise<Partial<IUser>> {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    // Check visibility
    if (user.settings.profileVisibility === 'private' && userId !== requesterId) {
      const safe = user.toSafeObject() as any;
      return { _id: safe._id, username: safe.username, avatar: safe.avatar, bio: '', isOnline: false };
    }
    return user.toSafeObject();
  }

  async updateProfile(userId: string, data: UpdateProfileDtoType, avatarPath?: string, coverPath?: string): Promise<Partial<IUser>> {
    if (data.username) {
      const existing = await User.findOne({ username: data.username, _id: { $ne: userId } });
      if (existing) throw new BadRequestError('Username already taken');
    }

    const update: Record<string, unknown> = { ...data };
    if (avatarPath) update.avatar = avatarPath;
    if (coverPath) update.coverPhoto = coverPath;
    if (data.dateOfBirth) update.dateOfBirth = new Date(data.dateOfBirth);

    const user = await User.findByIdAndUpdate(userId, update, { new: true, runValidators: true });
    if (!user) throw new NotFoundError('User not found');
    return user.toSafeObject();
  }

  async updateSettings(userId: string, settings: UpdateSettingsDtoType): Promise<void> {
    await User.findByIdAndUpdate(userId, { $set: { settings } });
  }

  async getUserById(id: string, requesterId?: string): Promise<Partial<IUser>> {
    return this.getProfile(id, requesterId);
  }

  async searchUsers(query: string, currentUserId: string, page = 1, limit = 20) {
    if (query.length < 2) throw new BadRequestError('Search query too short');
    const skip = (page - 1) * limit;
    const filter = {
      _id: { $ne: currentUserId },
      status: 'active',
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { bio: { $regex: query, $options: 'i' } },
      ],
    };
    const [users, total] = await Promise.all([
      User.find(filter).select('username avatar bio isOnline lastSeen').skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);
    return paginate(users, total, page, limit);
  }

  async getFriends(userId: string) {
    const user = await User.findById(userId).populate('friends', 'username avatar isOnline lastSeen bio');
    if (!user) throw new NotFoundError('User not found');
    return user.friends;
  }

  async getFriendRequests(userId: string) {
    const user = await User.findById(userId).populate('friendRequests.from', 'username avatar bio');
    if (!user) throw new NotFoundError('User not found');
    return user.friendRequests;
  }

  async sendFriendRequest(fromId: string, toId: string, fromUsername: string): Promise<void> {
    if (fromId === toId) throw new BadRequestError('Cannot send request to yourself');
    const toUser = await User.findById(toId);
    if (!toUser) throw new NotFoundError('User not found');
    if (toUser.friends.map(String).includes(fromId)) throw new BadRequestError('Already friends');
    if (toUser.friendRequests.some((r) => r.from.toString() === fromId)) throw new BadRequestError('Request already sent');
    if (toUser.blockedUsers.map(String).includes(fromId)) throw new ForbiddenError('Cannot send request');

    await User.findByIdAndUpdate(fromId, { $addToSet: { sentFriendRequests: toId } });
    await User.findByIdAndUpdate(toId, {
      $addToSet: { friendRequests: { from: new mongoose.Types.ObjectId(fromId) } },
    });
    await notifyFriendRequest(fromUsername, fromId, toId);
  }

  async acceptFriendRequest(userId: string, fromId: string, username: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError('User not found');
    const reqExists = user.friendRequests.some((r) => r.from.toString() === fromId);
    if (!reqExists) throw new NotFoundError('Friend request not found');

    await Promise.all([
      User.findByIdAndUpdate(userId, {
        $addToSet: { friends: fromId },
        $pull: { friendRequests: { from: new mongoose.Types.ObjectId(fromId) } },
      }),
      User.findByIdAndUpdate(fromId, {
        $addToSet: { friends: userId },
        $pull: { sentFriendRequests: userId },
      }),
    ]);
    await notifyFriendAccepted(username, userId, fromId);
  }

  async rejectFriendRequest(userId: string, fromId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $pull: { friendRequests: { from: new mongoose.Types.ObjectId(fromId) } },
    });
    await User.findByIdAndUpdate(fromId, { $pull: { sentFriendRequests: userId } });
  }

  async cancelFriendRequest(userId: string, toId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { $pull: { sentFriendRequests: toId } });
    await User.findByIdAndUpdate(toId, {
      $pull: { friendRequests: { from: new mongoose.Types.ObjectId(userId) } },
    });
  }

  async unfriend(userId: string, friendId: string): Promise<void> {
    await Promise.all([
      User.findByIdAndUpdate(userId, { $pull: { friends: friendId } }),
      User.findByIdAndUpdate(friendId, { $pull: { friends: userId } }),
    ]);
  }

  async blockUser(userId: string, blockId: string): Promise<void> {
    if (userId === blockId) throw new BadRequestError('Cannot block yourself');
    await User.findByIdAndUpdate(userId, {
      $addToSet: { blockedUsers: blockId },
      $pull: { friends: blockId, sentFriendRequests: blockId },
    });
    await User.findByIdAndUpdate(blockId, {
      $pull: { friends: userId, sentFriendRequests: userId },
      $pull2: { friendRequests: { from: new mongoose.Types.ObjectId(userId) } },
    }).catch(() =>
      User.findByIdAndUpdate(blockId, {
        $pull: { friends: userId, sentFriendRequests: userId },
      })
    );
  }

  async unblockUser(userId: string, blockId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { $pull: { blockedUsers: blockId } });
  }

  async followUser(followerId: string, targetId: string): Promise<void> {
    if (followerId === targetId) throw new BadRequestError('Cannot follow yourself');
    await Promise.all([
      User.findByIdAndUpdate(followerId, { $addToSet: { following: targetId } }),
      User.findByIdAndUpdate(targetId, { $addToSet: { followers: followerId } }),
    ]);
  }

  async unfollowUser(followerId: string, targetId: string): Promise<void> {
    await Promise.all([
      User.findByIdAndUpdate(followerId, { $pull: { following: targetId } }),
      User.findByIdAndUpdate(targetId, { $pull: { followers: followerId } }),
    ]);
  }

  async getNotifications(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Notification.find({ recipient: userId })
        .populate('sender', 'username avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments({ recipient: userId }),
    ]);
    const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });
    return { ...paginate(data, total, page, limit), unreadCount };
  }

  async markNotificationRead(notifId: string, userId: string): Promise<void> {
    await Notification.findOneAndUpdate(
      { _id: notifId, recipient: userId },
      { isRead: true, readAt: new Date() }
    );
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await Notification.updateMany({ recipient: userId, isRead: false }, { isRead: true, readAt: new Date() });
  }

  async deleteNotification(notifId: string, userId: string): Promise<void> {
    await Notification.findOneAndDelete({ _id: notifId, recipient: userId });
  }

  async setOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
    await User.findByIdAndUpdate(userId, { isOnline, lastSeen: new Date() });
  }

  async getSuggestedUsers(userId: string, limit = 10) {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError();
    const exclude = [userId, ...user.friends.map(String), ...user.blockedUsers.map(String)];
    return User.find({ _id: { $nin: exclude }, status: 'active' })
      .select('username avatar bio isOnline')
      .limit(limit)
      .sort({ createdAt: -1 });
  }
}

export const userService = new UserService();