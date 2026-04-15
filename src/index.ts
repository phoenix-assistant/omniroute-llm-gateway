#!/usr/bin/env node
import { loadConfig } from './config';
import { createServer } from './server';
import { logger } from './middleware/logger';

const config = loadConfig();
const app = createServer(config);

app.listen(config.port, config.host, () => {
  logger.info(`🚀 OmniRoute LLM Gateway listening on ${config.host}:${config.port}`);
  logger.info(`   Strategy: ${config.defaultStrategy}`);
  logger.info(`   Providers: ${config.providers.filter(p => p.enabled).map(p => p.name).join(', ') || 'none configured'}`);
});
