import { ParsedQs } from 'qs';

/**
 * Safely coerce an Express req.query or req.params value
 * down to a plain string or undefined.
 */
export const qs = (
  val: string | ParsedQs | (string | ParsedQs)[] | ParsedQs[] | undefined
): string | undefined => {
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    for (const item of val) {
      if (typeof item === 'string') return item;
    }
  }
  return undefined;
};

/**
 * Same as qs() but returns a number (or undefined if missing / NaN)
 */
export const qn = (
  val: string | ParsedQs | (string | ParsedQs)[] | ParsedQs[] | undefined
): number | undefined => {
  const s = qs(val);
  if (!s) return undefined;
  const n = Number(s);
  return Number.isNaN(n) ? undefined : n;
};