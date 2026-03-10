import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { authenticate, adminOnly } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate, adminOnly);

// Helper to wrap async controllers
const asyncHandler = (fn: any) => (req: any, res: any, next: any) => Promise.resolve(fn(req, res, next)).catch(next);

// Dashboard
router.get('/dashboard', asyncHandler(adminController.getDashboard.bind(adminController)));

// Users
router.get('/users', asyncHandler(adminController.getAllUsers.bind(adminController)));
router.get('/users/:id', asyncHandler(adminController.getUserDetail.bind(adminController)));
router.put('/users/:id/ban', asyncHandler(adminController.banUser.bind(adminController)));
router.put('/users/:id/unban', asyncHandler(adminController.unbanUser.bind(adminController)));
router.delete('/users/:id', asyncHandler(adminController.deleteUser.bind(adminController)));
router.put('/users/:id/promote', asyncHandler(adminController.promoteToAdmin.bind(adminController)));
router.put('/users/:id/demote', asyncHandler(adminController.demoteFromAdmin.bind(adminController)));

// Posts
router.get('/posts', asyncHandler(adminController.getAllPosts.bind(adminController)));
router.delete('/posts/:id', asyncHandler(adminController.deletePost.bind(adminController)));

// Reports
router.get('/reports', asyncHandler(adminController.getReports.bind(adminController)));
router.put('/reports/:id/review', asyncHandler(adminController.reviewReport.bind(adminController)));

// Notifications
router.post('/notifications/broadcast', asyncHandler(adminController.broadcastNotification.bind(adminController)));
router.post('/notifications/send', asyncHandler(adminController.sendNotification.bind(adminController)));

export default router;