import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { User } from '../models/user.model';
import { UnauthorizedError, ForbiddenError } from '../errors/http-error';
import { IUserPayload, UserRole } from '../types';

export const authenticate = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;

    // Prefer explicit Authorization header over cookie.
    // Frontend APIs send Bearer token from localStorage and may have stale cookies.
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) throw new UnauthorizedError('Authentication required');

    const payload = jwt.verify(token, config.jwt.secret) as IUserPayload;
    const user = await User.findById(payload.id).select('status role');
    if (!user) throw new UnauthorizedError('User not found');
    if (user.status === 'banned') throw new UnauthorizedError('Account is banned. Contact support.');

    req.user = { id: payload.id, email: payload.email, username: payload.username, role: user.role };
    next();
  } catch (err: any) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      next(new UnauthorizedError('Invalid or expired token'));
    } else {
      next(err);
    }
  }
};

export const optionalAuth = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;
    if (req.cookies?.accessToken) token = req.cookies.accessToken;
    else if (req.headers.authorization?.startsWith('Bearer ')) token = req.headers.authorization.split(' ')[1];

    if (token) {
      const payload = jwt.verify(token, config.jwt.secret) as IUserPayload;
      req.user = payload;
    }
    next();
  } catch {
    next();
  }
};

export const authorize = (...roles: UserRole[]) => (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user) { next(new UnauthorizedError()); return; }
  if (!roles.includes(req.user.role as UserRole)) { next(new ForbiddenError('Insufficient permissions')); return; }
  next();
};

export const adminOnly = authorize(UserRole.ADMIN);
