import fs from 'fs';
import yaml from 'js-yaml';
import path from 'path';
import { AppConfig } from './types';

const defaults: AppConfig = {
  port: 3000,
  host: '0.0.0.0',
  logLevel: 'info',
  defaultStrategy: 'cheapest',
  apiKeys: {},
  providers: [],
  fallbackOrder: ['openai', 'anthropic', 'google', 'ollama'],
};

export function loadConfig(configPath?: string): AppConfig {
  const file = configPath || process.env.OMNIROUTE_CONFIG || path.resolve('config.yaml');
  if (!fs.existsSync(file)) {
    console.warn(`Config file not found at ${file}, using defaults + env vars`);
    return applyEnvOverrides(defaults);
  }
  const raw = yaml.load(fs.readFileSync(file, 'utf8')) as Partial<AppConfig>;
  return applyEnvOverrides({ ...defaults, ...raw });
}

function applyEnvOverrides(cfg: AppConfig): AppConfig {
  if (process.env.PORT) cfg.port = parseInt(process.env.PORT, 10);
  if (process.env.HOST) cfg.host = process.env.HOST;
  if (process.env.LOG_LEVEL) cfg.logLevel = process.env.LOG_LEVEL;
  // Inject API keys from env into providers
  for (const p of cfg.providers) {
    const envKey = `${p.name.toUpperCase()}_API_KEY`;
    if (process.env[envKey]) p.apiKey = process.env[envKey];
  }
  return cfg;
}
