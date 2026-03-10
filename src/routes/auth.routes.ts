import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadAvatar } from '../config/multer.config';
import { RegisterDto, LoginDto, ChangePasswordDto } from '../dtos/index';

const router = Router();

router.post('/register', uploadAvatar, validate(RegisterDto), authController.register.bind(authController));
router.post('/login', validate(LoginDto), authController.login.bind(authController));
router.post('/admin/login', validate(LoginDto), authController.adminLogin.bind(authController));
router.post('/refresh', authController.refresh.bind(authController));
router.post('/logout', authenticate, authController.logout.bind(authController));
router.get('/me', authenticate, authController.me.bind(authController));
router.put('/change-password', authenticate, validate(ChangePasswordDto), authController.changePassword.bind(authController));

export default router;