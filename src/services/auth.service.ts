import { Response } from 'express';
import { User, IUser } from '../models/user.model';
import { generateTokens, verifyRefreshToken } from '../utils/token';
import { config } from '../config';
import { IUserPayload, UserRole } from '../types';
import {
  ConflictError, UnauthorizedError, NotFoundError,
} from '../errors/http-error';
import { RegisterDtoType, LoginDtoType } from '../dtos/index';

const setCookies = (res: Response, accessToken: string, refreshToken: string) => {
  res.cookie('accessToken', accessToken, config.cookie.accessTokenOptions);
  res.cookie('refreshToken', refreshToken, config.cookie.refreshTokenOptions);
};

const clearCookies = (res: Response) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
};

class AuthService {
  async register(data: RegisterDtoType, avatarPath?: string): Promise<{ user: Partial<IUser>; tokens: { accessToken: string; refreshToken: string } }> {
    const [emailExists, usernameExists] = await Promise.all([
      User.findOne({ email: data.email }),
      User.findOne({ username: data.username }),
    ]);
    if (emailExists) throw new ConflictError('Email already registered');
    if (usernameExists) throw new ConflictError('Username already taken');

    const user = await User.create({
      ...data,
      avatar: avatarPath || null,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
    });

    const payload: IUserPayload = { id: user._id.toString(), email: user.email, username: user.username, role: user.role };
    const tokens = generateTokens(payload);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    return { user: user.toSafeObject(), tokens };
  }

  async login(data: LoginDtoType): Promise<{ user: Partial<IUser>; tokens: { accessToken: string; refreshToken: string } }> {
    const user = await (User as any).findByEmail(data.email) as IUser | null;
    if (!user) throw new UnauthorizedError('Invalid email or password');
    if (user.status === 'banned') throw new UnauthorizedError('Your account is banned. Contact support.');

    const valid = await user.comparePassword(data.password);
    if (!valid) throw new UnauthorizedError('Invalid email or password');

    const payload: IUserPayload = { id: user._id.toString(), email: user.email, username: user.username, role: user.role };
    const tokens = generateTokens(payload);

    user.refreshToken = tokens.refreshToken;
    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    return { user: user.toSafeObject(), tokens };
  }

  async adminLogin(data: LoginDtoType): Promise<{ user: Partial<IUser>; tokens: { accessToken: string; refreshToken: string } }> {
    const result = await this.login(data);
    if ((result.user as any).role !== UserRole.ADMIN) throw new UnauthorizedError('Admin access only');
    return result;
  }

  async refreshTokens(token: string): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = verifyRefreshToken(token);
    const user = await User.findById(payload.id).select('+refreshToken');
    if (!user) throw new UnauthorizedError('User not found');

    const newPayload: IUserPayload = { id: user._id.toString(), email: user.email, username: user.username, role: user.role };
    const tokens = generateTokens(newPayload);
    user.refreshToken = tokens.refreshToken;
    await user.save();
    return tokens;
  }

  async logout(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, { refreshToken: null, isOnline: false, lastSeen: new Date() });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await User.findById(userId).select('+password');
    if (!user) throw new NotFoundError('User not found');
    const valid = await user.comparePassword(currentPassword);
    if (!valid) throw new UnauthorizedError('Current password is incorrect');
    user.password = newPassword;
    await user.save();
  }

  setCookies = setCookies;
  clearCookies = clearCookies;
}

export const authService = new AuthService();