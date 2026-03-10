import { User } from '../models/user.model';
import { Post } from '../models/post.model';
import { Message } from '../models/message.model';
import { Conversation } from '../models/conversation.model';
import { Report } from '../models/report.model';
import { Notification } from '../models/notification.model';
import { Story } from '../models/story.model';
import { NotFoundError, BadRequestError } from '../errors/http-error';
import { UserStatus, UserRole, ReportStatus } from '../types';
import { paginate } from '../utils/response';

class AdminService {
  async getDashboardStats() {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers, activeUsers, bannedUsers,
      newUsersToday, newUsersWeek, newUsersMonth,
      totalPosts, totalMessages, totalConversations,
      onlineUsers, pendingReports, totalStories,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: UserStatus.ACTIVE }),
      User.countDocuments({ status: UserStatus.BANNED }),
      User.countDocuments({ createdAt: { $gte: last24h } }),
      User.countDocuments({ createdAt: { $gte: last7d } }),
      User.countDocuments({ createdAt: { $gte: last30d } }),
      Post.countDocuments(),
      Message.countDocuments(),
      Conversation.countDocuments(),
      User.countDocuments({ isOnline: true }),
      Report.countDocuments({ status: ReportStatus.PENDING }),
      Story.countDocuments({ isActive: true }),
    ]);

    const recentUsers = await User.find()
      .sort({ createdAt: -1 }).limit(5)
      .select('username email avatar createdAt status role');

    const recentReports = await Report.find({ status: ReportStatus.PENDING })
      .populate('reporter', 'username').limit(5);

    return {
      users: { total: totalUsers, active: activeUsers, banned: bannedUsers, online: onlineUsers, newToday: newUsersToday, newWeek: newUsersWeek, newMonth: newUsersMonth },
      content: { posts: totalPosts, messages: totalMessages, conversations: totalConversations, stories: totalStories },
      moderation: { pendingReports },
      recentUsers,
      recentReports,
    };
  }

  async getAllUsers(page = 1, limit = 10, search?: string, status?: string, role?: string) {
    const filter: Record<string, unknown> = {};
    if (search) filter.$or = [{ username: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    if (status) filter.status = status;
    if (role) filter.role = role;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      User.find(filter).select('-password -refreshToken').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }

  async getUserDetail(userId: string) {
    const user = await User.findById(userId).select('-password -refreshToken')
      .populate('friends', 'username avatar');
    if (!user) throw new NotFoundError('User not found');

    const [postCount, messageCount] = await Promise.all([
      Post.countDocuments({ author: userId }),
      Message.countDocuments({ sender: userId }),
    ]);
    return { user, stats: { postCount, messageCount } };
  }

  async banUser(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError('User not found');
    if (user.role === UserRole.ADMIN) throw new BadRequestError('Cannot ban an admin');
    await User.findByIdAndUpdate(userId, { status: UserStatus.BANNED, isOnline: false });
    await Notification.create({
      recipient: userId, type: 'system', title: 'Account Banned',
      message: 'Your account has been suspended. Contact support for assistance.',
    });
  }

  async unbanUser(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { status: UserStatus.ACTIVE });
    await Notification.create({
      recipient: userId, type: 'system', title: 'Account Reinstated',
      message: 'Your account has been reinstated. Welcome back to Bartalab!',
    });
  }

  async deleteUser(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError();
    if (user.role === UserRole.ADMIN) throw new BadRequestError('Cannot delete an admin');
    await Promise.all([
      User.findByIdAndDelete(userId),
      Post.deleteMany({ author: userId }),
      Message.deleteMany({ sender: userId }),
    ]);
  }

  async promoteToAdmin(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { role: UserRole.ADMIN });
  }

  async demoteFromAdmin(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { role: UserRole.USER });
  }

  async getAllPosts(page = 1, limit = 10, search?: string) {
    const filter: Record<string, unknown> = {};
    if (search) filter.content = { $regex: search, $options: 'i' };
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Post.find(filter).populate('author', 'username email avatar').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Post.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }

  async deletePost(postId: string): Promise<void> {
    await Post.findByIdAndDelete(postId);
  }

  async getReports(page = 1, limit = 10, status?: string) {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Report.find(filter)
        .populate('reporter', 'username avatar')
        .populate('reportedUser', 'username')
        .populate('reportedPost', 'content')
        .sort({ createdAt: -1 }).skip(skip).limit(limit),
      Report.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }

  async reviewReport(reportId: string, adminId: string, status: ReportStatus, adminNote?: string): Promise<void> {
    await Report.findByIdAndUpdate(reportId, {
      status, reviewedBy: adminId, reviewedAt: new Date(), adminNote: adminNote || null,
    });
  }

  async sendSystemNotification(userIds: string[], title: string, message: string): Promise<void> {
    const notifications = userIds.map((id) => ({ recipient: id, type: 'system', title, message }));
    await Notification.insertMany(notifications);
  }

  async broadcastNotification(title: string, message: string): Promise<void> {
    const users = await User.find({ status: UserStatus.ACTIVE }).select('_id');
    const notifications = users.map((u) => ({ recipient: u._id, type: 'system', title, message }));
    await Notification.insertMany(notifications);
  }
}

export const adminService = new AdminService();