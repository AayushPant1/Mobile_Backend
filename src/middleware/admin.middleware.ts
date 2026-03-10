import { Request, Response, NextFunction } from 'express';
import { ForbiddenError } from '../errors/http-error';
import { UserRole } from '../types';

export const isAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    next(new ForbiddenError('Admin access required'));
    return;
  }
  next();
};