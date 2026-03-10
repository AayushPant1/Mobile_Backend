import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service';
import { sendSuccess } from '../utils/response';
import { IUserPayload } from '../types/index'; 
 import {  qs, qn } from '../utils/query';
// Your app's user type

// Extend Request to include IUserPayload
interface AuthRequest extends Request {
  user?: IUserPayload;
}

export class UserController {
  async getMyProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await userService.getProfile(req.user!.id, req.user!.id));
    } catch (e) { next(e); }
  }

  async getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      sendSuccess(res, await userService.getProfile(userId, req.user?.id));
    } catch (e) { next(e); }
  }

  async updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const avatarPath = req.files && (req.files as any).avatar
        ? `/uploads/avatars/${(req.files as any).avatar[0].filename}`
        : undefined;
      const coverPath = req.files && (req.files as any).cover
        ? `/uploads/covers/${(req.files as any).cover[0].filename}`
        : undefined;

      sendSuccess(res, await userService.updateProfile(req.user!.id, req.body, avatarPath, coverPath), 'Profile updated');
    } catch (e) { next(e); }
  }

  async updateSettings(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      await userService.updateSettings(req.user!.id, req.body);
      sendSuccess(res, null, 'Settings updated');
    } catch (e) { next(e); }
  }

  async searchUsers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = qs(req.query.q) || '';
      const page = qn(req.query.page) || 1;
      const limit = qn(req.query.limit) || 20;
      sendSuccess(res, await userService.searchUsers(q, req.user!.id, page, limit));
    } catch (e) { next(e); }
  }

  async getSuggestedUsers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await userService.getSuggestedUsers(req.user!.id));
    } catch (e) { next(e); }
  }

  async getFriends(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await userService.getFriends(req.user!.id));
    } catch (e) { next(e); }
  }

  async getFriendRequests(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await userService.getFriendRequests(req.user!.id));
    } catch (e) { next(e); }
  }

  private getTargetId(req: AuthRequest): string {
    const id = qs(req.params.id);
    if (!id) throw new Error('Invalid target user id');
    return id;
  }

  async sendFriendRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.sendFriendRequest(req.user!.id, targetId, req.user!.username);
      sendSuccess(res, null, 'Friend request sent');
    } catch (e) { next(e); }
  }

  async acceptFriendRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.acceptFriendRequest(req.user!.id, targetId, req.user!.username);
      sendSuccess(res, null, 'Friend request accepted');
    } catch (e) { next(e); }
  }

  async rejectFriendRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.rejectFriendRequest(req.user!.id, targetId);
      sendSuccess(res, null, 'Friend request rejected');
    } catch (e) { next(e); }
  }

  async cancelFriendRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.cancelFriendRequest(req.user!.id, targetId);
      sendSuccess(res, null, 'Friend request cancelled');
    } catch (e) { next(e); }
  }

  async unfriend(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.unfriend(req.user!.id, targetId);
      sendSuccess(res, null, 'Unfriended successfully');
    } catch (e) { next(e); }
  }

  async blockUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.blockUser(req.user!.id, targetId);
      sendSuccess(res, null, 'User blocked');
    } catch (e) { next(e); }
  }

  async unblockUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.unblockUser(req.user!.id, targetId);
      sendSuccess(res, null, 'User unblocked');
    } catch (e) { next(e); }
  }

  async followUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.followUser(req.user!.id, targetId);
      sendSuccess(res, null, 'Following');
    } catch (e) { next(e); }
  }

  async unfollowUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = this.getTargetId(req);
      await userService.unfollowUser(req.user!.id, targetId);
      sendSuccess(res, null, 'Unfollowed');
    } catch (e) { next(e); }
  }

  async getNotifications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = qn(req.query.page) || 1;
      const limit = qn(req.query.limit) || 20;
      sendSuccess(res, await userService.getNotifications(req.user!.id, page, limit));
    } catch (e) { next(e); }
  }

  async markNotificationRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const notifId = this.getTargetId(req);
      await userService.markNotificationRead(notifId, req.user!.id);
      sendSuccess(res, null, 'Notification read');
    } catch (e) { next(e); }
  }

  async markAllNotificationsRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      await userService.markAllNotificationsRead(req.user!.id);
      sendSuccess(res, null, 'All notifications read');
    } catch (e) { next(e); }
  }

  async deleteNotification(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const notifId = this.getTargetId(req);
      await userService.deleteNotification(notifId, req.user!.id);
      sendSuccess(res, null, 'Notification deleted');
    } catch (e) { next(e); }
  }
}

export const userController = new UserController();