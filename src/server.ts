import express from 'express';
import { AppConfig } from './types';
import { Router } from './router';
import { authMiddleware } from './middleware/auth';
import { rateLimitMiddleware } from './middleware/ratelimit';
import { requestLogger, logger } from './middleware/logger';

export function createServer(config: AppConfig) {
  const app = express();
  const router = new Router(config);

  app.use(express.json({ limit: '10mb' }));
  app.use(requestLogger());
  app.use('/v1', authMiddleware(config));
  app.use('/v1', rateLimitMiddleware(config));

  app.get('/health', (_req, res) => res.json({ status: 'ok', providers: router.getProviders() }));

  app.post('/v1/chat/completions', async (req, res) => {
    try {
      const result = await router.route(req.body);
      res.json(result);
    } catch (err: any) {
      logger.error(`Completion error: ${err.message}`);
      res.status(502).json({ error: { message: err.message, type: 'gateway_error' } });
    }
  });

  app.get('/v1/models', (_req, res) => {
    const models: any[] = [];
    for (const pc of config.providers) {
      if (!pc.enabled) continue;
      for (const m of pc.models) {
        models.push({ id: `${pc.name}/${m.id}`, object: 'model', owned_by: pc.name });
      }
    }
    res.json({ object: 'list', data: models });
  });

  return app;
}
