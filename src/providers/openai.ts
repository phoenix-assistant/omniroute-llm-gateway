import { ProviderInterface, ProviderConfig, ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { v4 as uuid } from 'uuid';

export class OpenAIProvider implements ProviderInterface {
  readonly name = 'openai' as const;
  constructor(private config: ProviderConfig) {}

  async chatCompletion(req: ChatCompletionRequest, model: string): Promise<ChatCompletionResponse> {
    const baseUrl = this.config.baseUrl || 'https://api.openai.com/v1';
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({ model, messages: req.messages, temperature: req.temperature, max_tokens: req.max_tokens, top_p: req.top_p }),
      signal: AbortSignal.timeout(this.config.timeout || 60000),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
    const data = await res.json() as any;
    return { ...data, provider: 'openai' };
  }

  listModels(): string[] { return this.config.models.map(m => m.id); }
}
