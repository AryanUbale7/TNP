import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { redis } from '../lib/redis.js';

interface RateLimitOptions {
  keyPrefix: string;
  windowSeconds: number;
  maxRequests: number;
}

/**
 * Simple Redis-backed fixed-window rate limiter with mandatory TTL (`EX`).
 * Fails closed on critical auth routes if Redis explicitly rejects writes due to memory pressure.
 */
export function rateLimit(options: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const clientIp = req.ip ?? 'unknown';
    const key = `rl:${options.keyPrefix}:${clientIp}`;

    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, options.windowSeconds);
      }

      const remaining = Math.max(0, options.maxRequests - count);
      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(remaining));

      if (count > options.maxRequests) {
        next(
          new AppError(
            429,
            'RATE_LIMITED',
            'Too many requests. Please wait before trying again.'
          )
        );
        return;
      }

      next();
    } catch (err) {
      logger.error({ err, keyPrefix: options.keyPrefix }, 'Rate limiter Redis error');
      next(new AppError(503, 'SERVICE_UNAVAILABLE', 'Request throttling temporarily unavailable.'));
    }
  };
}
