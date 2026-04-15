import { Request, Response, NextFunction } from 'express';
import { AppConfig } from '../types';

interface Bucket { minute: number; minuteCount: number; day: number; dayCount: number; }
const buckets = new Map<string, Bucket>();

export function rateLimitMiddleware(config: AppConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = (req as any).apiKey as string | undefined;
    if (!key || !config.apiKeys[key]) return next();
    const limit = config.apiKeys[key].rateLimit;
    const now = Date.now();
    const minute = Math.floor(now / 60000);
    const day = Math.floor(now / 86400000);
    let b = buckets.get(key);
    if (!b) { b = { minute, minuteCount: 0, day, dayCount: 0 }; buckets.set(key, b); }
    if (b.minute !== minute) { b.minute = minute; b.minuteCount = 0; }
    if (b.day !== day) { b.day = day; b.dayCount = 0; }
    b.minuteCount++;
    b.dayCount++;
    if (b.minuteCount > limit.requestsPerMinute || b.dayCount > limit.requestsPerDay) {
      return res.status(429).json({ error: { message: 'Rate limit exceeded', type: 'rate_limit_error' } });
    }
    next();
  };
}
