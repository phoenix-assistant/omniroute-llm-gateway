import { ProviderInterface, ProviderConfig, ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { v4 as uuid } from 'uuid';

export class OllamaProvider implements ProviderInterface {
  readonly name = 'ollama' as const;
  constructor(private config: ProviderConfig) {}

  async chatCompletion(req: ChatCompletionRequest, model: string): Promise<ChatCompletionResponse> {
    const baseUrl = this.config.baseUrl || 'http://localhost:11434';
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: req.messages, stream: false, options: { temperature: req.temperature } }),
      signal: AbortSignal.timeout(this.config.timeout || 120000),
    });
    if (!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
    const data = await res.json() as any;

    return {
      id: `chatcmpl-${uuid()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{ index: 0, message: { role: 'assistant', content: data.message?.content || '' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: data.prompt_eval_count || 0, completion_tokens: data.eval_count || 0, total_tokens: (data.prompt_eval_count || 0) + (data.eval_count || 0) },
      provider: 'ollama',
    };
  }

  listModels(): string[] { return this.config.models.map(m => m.id); }
}
