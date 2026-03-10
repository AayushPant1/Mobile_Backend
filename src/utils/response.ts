import { Response } from 'express';
import { ParsedQs } from 'qs';

export const sendSuccess = <T>(res: Response, data: T, message = 'Success', statusCode = 200) => {
  res.status(statusCode).json({ success: true, message, data });
};

export const sendCreated = <T>(res: Response, data: T, message = 'Created') => {
  sendSuccess(res, data, message, 201);
};

export const paginate = <T>(
  data: T[],
  total: number,
  page: number,
  limit: number
) => ({
  data,
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNext: page < Math.ceil(total / limit),
  hasPrev: page > 1,
});

/**
 * Safely coerce an Express req.query value (string | string[] | ParsedQs | ParsedQs[] | undefined)
 * down to a plain string or undefined. Use this for every req.query access.
 *
 * Examples:
 *   qs(req.query.page)   // "1"  | undefined
 *   qn(req.query.page)   // 1    | undefined  (parsed as number)
 */
export const qs = (val: string | string[] | ParsedQs | ParsedQs[] | undefined): string | undefined => {
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0] as string;
  return undefined;
};

/** Same as qs() but returns a number (or undefined if missing / NaN). */
export const qn = (val: string | string[] | ParsedQs | ParsedQs[] | undefined): number | undefined => {
  const s = qs(val);
  if (s === undefined) return undefined;
  const n = Number(s);
  return Number.isNaN(n) ? undefined : n;
};