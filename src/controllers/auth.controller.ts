import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { sendSuccess, sendCreated } from '../utils/response';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const avatarPath = req.file ? `/uploads/avatars/${req.file.filename}` : undefined;
      const { user, tokens } = await authService.register(req.body, avatarPath);
      authService.setCookies(res, tokens.accessToken, tokens.refreshToken);
      sendCreated(res, { user, tokens }, 'Registration successful');
    } catch (e) { next(e); }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { user, tokens } = await authService.login(req.body);
      authService.setCookies(res, tokens.accessToken, tokens.refreshToken);
      sendSuccess(res, { user, tokens }, 'Login successful');
    } catch (e) { next(e); }
  }

  async adminLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { user, tokens } = await authService.adminLogin(req.body);
      authService.setCookies(res, tokens.accessToken, tokens.refreshToken);
      sendSuccess(res, { user, tokens }, 'Admin login successful');
    } catch (e) { next(e); }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = req.cookies?.refreshToken || req.body.refreshToken;
      const tokens = await authService.refreshTokens(token);
      authService.setCookies(res, tokens.accessToken, tokens.refreshToken);
      sendSuccess(res, tokens, 'Token refreshed');
    } catch (e) { next(e); }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.user) await authService.logout(req.user.id);
      authService.clearCookies(res);
      sendSuccess(res, null, 'Logged out successfully');
    } catch (e) { next(e); }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, req.user);
    } catch (e) { next(e); }
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
      sendSuccess(res, null, 'Password changed successfully');
    } catch (e) { next(e); }
  }
}

export const authController = new AuthController();