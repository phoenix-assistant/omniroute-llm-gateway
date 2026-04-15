import { Request, Response, NextFunction } from 'express';
import { AppConfig } from '../types';

export function authMiddleware(config: AppConfig) {
  const keys = Object.keys(config.apiKeys);
  if (keys.length === 0) return (_req: Request, _res: Response, next: NextFunction) => next();

  return (req: Request, res: Response, next: NextFunction) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: { message: 'Missing API key', type: 'auth_error' } });
    const key = auth.slice(7);
    if (!config.apiKeys[key]) return res.status(401).json({ error: { message: 'Invalid API key', type: 'auth_error' } });
    (req as any).apiKey = key;
    next();
  };
}
