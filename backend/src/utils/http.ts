import { Request, Response, NextFunction, RequestHandler } from 'express';

export class HttpError extends Error {
  status: number;
  expose: boolean;
  constructor(status: number, message: string, expose = true) {
    super(message);
    this.status = status;
    this.expose = expose;
  }
}

/** Wrap Express 4 async handlers so rejected promises route to error middleware. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/** Safely coerce request body into a plain key-value object. */
export function asPlainObject(value: unknown): Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, any>;
}

/** Escape SQL LIKE wildcard characters so user search input is matched literally. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

/** Parse a strictly positive safe integer, returning null when invalid. */
export function parsePositiveInt(value: unknown, max = 1_000_000): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > max) return null;
  return num;
}

/** Parse a non-negative integer, returning null when invalid. */
export function parseNonNegativeInt(value: unknown, max = 1_000_000): number | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0 || num > max) return null;
  return num;
}

/** Parse a strictly positive finite decimal price rounded to 2 decimal places. */
export function parsePositivePrice(value: unknown, max = 10_000_000): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > max) return null;
  return Math.round(num * 100) / 100;
}
