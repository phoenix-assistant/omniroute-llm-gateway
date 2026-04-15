import { AppConfig, ChatCompletionRequest, ChatCompletionResponse, ModelConfig, ProviderConfig, ProviderInterface, ProviderName, RoutingStrategy } from './types';
import { OpenAIProvider } from './providers/openai';
import { AnthropicProvider } from './providers/anthropic';
import { GoogleProvider } from './providers/google';
import { OllamaProvider } from './providers/ollama';
import { logger } from './middleware/logger';

interface ScoredModel { provider: ProviderName; model: string; score: number; config: ModelConfig; }

export class Router {
  private providers: Map<ProviderName, ProviderInterface> = new Map();
  private roundRobinIndex = 0;

  constructor(private config: AppConfig) {
    for (const pc of config.providers) {
      if (!pc.enabled) continue;
      this.providers.set(pc.name, this.createProvider(pc));
    }
  }

  private createProvider(pc: ProviderConfig): ProviderInterface {
    switch (pc.name) {
      case 'openai': return new OpenAIProvider(pc);
      case 'anthropic': return new AnthropicProvider(pc);
      case 'google': return new GoogleProvider(pc);
      case 'ollama': return new OllamaProvider(pc);
    }
  }

  async route(req: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const strategy = req.routing_strategy || this.config.defaultStrategy;

    // If specific model requested (provider/model format), route directly
    if (req.model?.includes('/')) {
      const [provName, modelId] = req.model.split('/', 2);
      const provider = this.providers.get(provName as ProviderName);
      if (provider) return provider.chatCompletion(req, modelId);
    }

    const candidates = this.rankModels(strategy);
    if (candidates.length === 0) throw new Error('No providers available');

    // Try candidates with fallback
    const errors: string[] = [];
    for (const c of candidates) {
      const provider = this.providers.get(c.provider);
      if (!provider) continue;
      try {
        logger.debug(`Routing to ${c.provider}/${c.model} (strategy=${strategy}, score=${c.score.toFixed(3)})`);
        return await provider.chatCompletion(req, c.model);
      } catch (err: any) {
        errors.push(`${c.provider}/${c.model}: ${err.message}`);
        logger.warn(`Provider ${c.provider}/${c.model} failed: ${err.message}`);
      }
    }
    throw new Error(`All providers failed:\n${errors.join('\n')}`);
  }

  rankModels(strategy: RoutingStrategy): ScoredModel[] {
    const all: ScoredModel[] = [];
    for (const pc of this.config.providers) {
      if (!pc.enabled || !this.providers.has(pc.name)) continue;
      for (const m of pc.models) {
        all.push({ provider: pc.name, model: m.id, score: 0, config: m });
      }
    }
    if (all.length === 0) return [];

    switch (strategy) {
      case 'cheapest':
        all.forEach(m => m.score = -(m.config.costPer1kInput + m.config.costPer1kOutput));
        break;
      case 'fastest':
        all.forEach(m => m.score = -m.config.latencyMs);
        break;
      case 'best-quality':
        all.forEach(m => m.score = m.config.qualityScore);
        break;
      case 'round-robin':
        this.roundRobinIndex = (this.roundRobinIndex + 1) % all.length;
        const picked = all[this.roundRobinIndex];
        return [picked, ...all.filter((_, i) => i !== this.roundRobinIndex)];
    }

    all.sort((a, b) => b.score - a.score);
    return all;
  }

  getProviders(): ProviderName[] { return [...this.providers.keys()]; }
}
