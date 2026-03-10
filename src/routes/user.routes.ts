import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { UpdateProfileDto, UpdateSettingsDto } from '../dtos/index';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Multi-field upload for avatar + cover
const multiStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const subDir = file.fieldname === 'avatar' ? 'avatars' : 'covers';
    const p = path.join(process.cwd(), 'uploads', subDir);
    if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
    cb(null, p);
  },
  filename: (_, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`),
});
const uploadMulti = multer({ storage: multiStorage }).fields([{ name: 'avatar', maxCount: 1 }, { name: 'cover', maxCount: 1 }]);

const router = Router();
router.use(authenticate);

// Profile
router.get('/me', userController.getMyProfile.bind(userController));
router.put('/me', uploadMulti, validate(UpdateProfileDto), userController.updateProfile.bind(userController));
router.put('/me/settings', validate(UpdateSettingsDto), userController.updateSettings.bind(userController));
router.get('/me/friends', userController.getFriends.bind(userController));
router.get('/me/friend-requests', userController.getFriendRequests.bind(userController));
router.get('/me/notifications', userController.getNotifications.bind(userController));
router.put('/me/notifications/read-all', userController.markAllNotificationsRead.bind(userController));
router.put('/me/notifications/:id/read', userController.markNotificationRead.bind(userController));
router.delete('/me/notifications/:id', userController.deleteNotification.bind(userController));

router.get('/suggested', userController.getSuggestedUsers.bind(userController));
router.get('/search', userController.searchUsers.bind(userController));

// Friends
router.post('/:id/friend-request', userController.sendFriendRequest.bind(userController));
router.put('/:id/friend-request/accept', userController.acceptFriendRequest.bind(userController));
router.put('/:id/friend-request/reject', userController.rejectFriendRequest.bind(userController));
router.delete('/:id/friend-request', userController.cancelFriendRequest.bind(userController));
router.delete('/:id/friend', userController.unfriend.bind(userController));

// Block/Follow
router.post('/:id/block', userController.blockUser.bind(userController));
router.delete('/:id/block', userController.unblockUser.bind(userController));
router.post('/:id/follow', userController.followUser.bind(userController));
router.delete('/:id/follow', userController.unfollowUser.bind(userController));

// Keep generic profile route last so it doesn't shadow /me/* routes
router.get('/:id', userController.getProfile.bind(userController));

export default router;
