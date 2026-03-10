import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../errors/http-error';

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  if (process.env.NODE_ENV !== 'production') console.error('[Error]', err);

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ success: false, message: err.message, statusCode: err.statusCode });
    return;
  }

  // Mongoose duplicate key
  if ((err as any).code === 11000) {
    const field = Object.keys((err as any).keyValue || {})[0] || 'field';
    res.status(409).json({ success: false, message: `${field} already exists`, statusCode: 409 });
    return;
  }

  // Mongoose cast error
  if (err.name === 'CastError') {
    res.status(400).json({ success: false, message: 'Invalid ID format', statusCode: 400 });
    return;
  }

  if (err.name === 'ValidationError') {
    res.status(400).json({ success: false, message: err.message, statusCode: 400 });
    return;
  }

  res.status(500).json({ success: false, message: 'Internal Server Error', statusCode: 500 });
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({ success: false, message: 'Route not found', statusCode: 404 });
};