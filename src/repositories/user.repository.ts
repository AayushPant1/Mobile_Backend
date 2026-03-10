import mongoose from 'mongoose';
import { User, IUser } from '../models/user.model';
import { IPaginationOptions, IPaginatedResult, UserStatus } from '../types';

export class UserRepository {
  async create(data: Partial<IUser>): Promise<IUser> {
    const user = new User(data);
    return user.save();
  }

  async findById(id: string): Promise<IUser | null> {
    return User.findById(id);
  }

  async findByIdWithPassword(id: string): Promise<IUser | null> {
    return User.findById(id).select('+password +refreshToken');
  }

  async findByEmail(email: string): Promise<IUser | null> {
    return (User as any).findByEmail(email);
  }

  async findByUsername(username: string): Promise<IUser | null> {
    return User.findOne({ username });
  }

  async update(id: string, data: Partial<IUser>): Promise<IUser | null> {
    return User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  async delete(id: string): Promise<IUser | null> {
    return User.findByIdAndDelete(id);
  }

  // --- Updated findAll with hasNext & hasPrev ---
  async findAll(
    options: IPaginationOptions,
    filter: Record<string, unknown> = {}
  ): Promise<IPaginatedResult<IUser>> {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  async searchUsers(query: string, excludeId: string): Promise<IUser[]> {
    return User.find({
      _id: { $ne: excludeId },
      status: UserStatus.ACTIVE,
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
      ],
    }).limit(20);
  }

  async setOnlineStatus(id: string, isOnline: boolean): Promise<void> {
    await User.findByIdAndUpdate(id, {
      isOnline,
      lastSeen: new Date(),
    });
  }

  async saveRefreshToken(id: string, token: string | null): Promise<void> {
    await User.findByIdAndUpdate(id, { refreshToken: token });
  }

  async addFriend(userId: string, friendId: string): Promise<void> {
    await Promise.all([
      User.findByIdAndUpdate(userId, { $addToSet: { friends: friendId } }),
      User.findByIdAndUpdate(friendId, { $addToSet: { friends: userId } }),
    ]);
  }

  async removeFriend(userId: string, friendId: string): Promise<void> {
    await Promise.all([
      User.findByIdAndUpdate(userId, { $pull: { friends: friendId } }),
      User.findByIdAndUpdate(friendId, { $pull: { friends: userId } }),
    ]);
  }

  async sendFriendRequest(fromId: string, toId: string): Promise<void> {
    await User.findByIdAndUpdate(toId, {
      $addToSet: {
        friendRequests: { from: new mongoose.Types.ObjectId(fromId) },
      },
    });
  }

  async removeFriendRequest(fromId: string, toId: string): Promise<void> {
    await User.findByIdAndUpdate(toId, {
      $pull: { friendRequests: { from: new mongoose.Types.ObjectId(fromId) } },
    });
  }

  async blockUser(userId: string, blockId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $addToSet: { blockedUsers: blockId },
      $pull: { friends: blockId },
    });
  }

  async unblockUser(userId: string, blockId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $pull: { blockedUsers: blockId },
    });
  }
}

export const userRepository = new UserRepository();