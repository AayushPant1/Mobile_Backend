import { Response, NextFunction } from 'express';
import { adminService } from '../services/admin.service';
import { sendSuccess } from '../utils/response';
import { ReportStatus } from '../types';
import { AuthRequest } from '../types/index';
import { qs, qn } from '../utils/query';

export class AdminController {
  async getDashboard(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await adminService.getDashboardStats());
    } catch (e) {
      next(e);
    }
  }

  async getAllUsers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = qn(req.query.page) ?? 1;
      const limit = qn(req.query.limit) ?? 10;
      const search = qs(req.query.search) ?? '';
      const status = qs(req.query.status) ?? '';
      const role = qs(req.query.role) ?? '';
      sendSuccess(res, await adminService.getAllUsers(page, limit, search, status, role));
    } catch (e) {
      next(e);
    }
  }

  async getUserDetail(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      sendSuccess(res, await adminService.getUserDetail(userId));
    } catch (e) {
      next(e);
    }
  }

  async banUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      await adminService.banUser(userId);
      sendSuccess(res, null, 'User banned');
    } catch (e) {
      next(e);
    }
  }

  async unbanUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      await adminService.unbanUser(userId);
      sendSuccess(res, null, 'User unbanned');
    } catch (e) {
      next(e);
    }
  }

  async deleteUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      await adminService.deleteUser(userId);
      sendSuccess(res, null, 'User deleted');
    } catch (e) {
      next(e);
    }
  }

  async promoteToAdmin(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      await adminService.promoteToAdmin(userId);
      sendSuccess(res, null, 'User promoted to admin');
    } catch (e) {
      next(e);
    }
  }

  async demoteFromAdmin(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.id);
      if (!userId) throw new Error('Invalid user id');
      await adminService.demoteFromAdmin(userId);
      sendSuccess(res, null, 'Admin demoted to user');
    } catch (e) {
      next(e);
    }
  }

  async getAllPosts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = qn(req.query.page) ?? 1;
      const limit = qn(req.query.limit) ?? 10;
      const search = qs(req.query.search) ?? '';
      sendSuccess(res, await adminService.getAllPosts(page, limit, search));
    } catch (e) {
      next(e);
    }
  }

  async deletePost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');
      await adminService.deletePost(postId);
      sendSuccess(res, null, 'Post deleted');
    } catch (e) {
      next(e);
    }
  }

  async getReports(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = qn(req.query.page) ?? 1;
      const limit = qn(req.query.limit) ?? 10;
      const status = qs(req.query.status) ?? '';
      sendSuccess(res, await adminService.getReports(page, limit, status));
    } catch (e) {
      next(e);
    }
  }

  async reviewReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const reportId = qs(req.params.id);
      if (!reportId) throw new Error('Invalid report id');

      await adminService.reviewReport(
        reportId,
        req.user!.id,
        req.body.status as ReportStatus,
        req.body.adminNote as string | undefined
      );
      sendSuccess(res, null, 'Report reviewed');
    } catch (e) {
      next(e);
    }
  }

  async broadcastNotification(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const title = qs(req.body.title);
      const message = qs(req.body.message);
      if (!title || !message) throw new Error('Title and message are required');

      await adminService.broadcastNotification(title, message);
      sendSuccess(res, null, 'Notification broadcasted');
    } catch (e) {
      next(e);
    }
  }

  async sendNotification(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userIds = req.body.userIds as string[];
      const title = qs(req.body.title);
      const message = qs(req.body.message);

      if (!title || !message) throw new Error('Title and message are required');
      if (!userIds || !Array.isArray(userIds) || userIds.length === 0)
        throw new Error('User IDs are required');

      await adminService.sendSystemNotification(userIds, title, message);
      sendSuccess(res, null, 'Notification sent');
    } catch (e) {
      next(e);
    }
  }
}

export const adminController = new AdminController();