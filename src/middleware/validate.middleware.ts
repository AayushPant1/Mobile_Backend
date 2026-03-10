import { Request, Response, NextFunction } from 'express';
import { ZodType, ZodError, ZodIssue } from 'zod';
import { BadRequestError } from '../errors/http-error';

export const validate = (schema: ZodType<any>) => 
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        // Use 'issues' instead of 'errors'
        const msg = err.issues
          .map((e: ZodIssue) => `${e.path.join('.')}: ${e.message}`)
          .join(' | ');
        next(new BadRequestError(msg));
      } else {
        next(err);
      }
    }
  };