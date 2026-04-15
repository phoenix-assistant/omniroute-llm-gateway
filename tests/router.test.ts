import { Router } from '../src/router';
import { AppConfig, RoutingStrategy } from '../src/types';

const mockConfig: AppConfig = {
  port: 3000, host: '0.0.0.0', logLevel: 'error', defaultStrategy: 'cheapest',
  apiKeys: {}, fallbackOrder: ['openai', 'anthropic'],
  providers: [
    { name: 'openai', apiKey: 'test', enabled: true, models: [
      { id: 'gpt-4o', costPer1kInput: 0.005, costPer1kOutput: 0.015, latencyMs: 800, qualityScore: 95 },
      { id: 'gpt-4o-mini', costPer1kInput: 0.00015, costPer1kOutput: 0.0006, latencyMs: 400, qualityScore: 80 },
    ]},
    { name: 'anthropic', apiKey: 'test', enabled: true, models: [
      { id: 'claude-sonnet-4-20250514', costPer1kInput: 0.003, costPer1kOutput: 0.015, latencyMs: 600, qualityScore: 93 },
    ]},
    { name: 'ollama', enabled: true, baseUrl: 'http://localhost:11434', models: [
      { id: 'llama3', costPer1kInput: 0, costPer1kOutput: 0, latencyMs: 2000, qualityScore: 70 },
    ]},
  ],
};

describe('Router', () => {
  let router: Router;
  beforeEach(() => { router = new Router(mockConfig); });

  test('rankModels cheapest picks lowest cost', () => {
    const ranked = router.rankModels('cheapest');
    expect(ranked[0].model).toBe('llama3');
    expect(ranked[1].model).toBe('gpt-4o-mini');
  });

  test('rankModels fastest picks lowest latency', () => {
    const ranked = router.rankModels('fastest');
    expect(ranked[0].model).toBe('gpt-4o-mini');
  });

  test('rankModels best-quality picks highest quality', () => {
    const ranked = router.rankModels('best-quality');
    expect(ranked[0].model).toBe('gpt-4o');
    expect(ranked[0].config.qualityScore).toBe(95);
  });

  test('rankModels round-robin cycles', () => {
    const r1 = router.rankModels('round-robin');
    const r2 = router.rankModels('round-robin');
    expect(r1[0].model).not.toBe(r2[0].model);
  });

  test('getProviders returns enabled providers', () => {
    const providers = router.getProviders();
    expect(providers).toContain('openai');
    expect(providers).toContain('anthropic');
    expect(providers).not.toContain('google');
  });
});
