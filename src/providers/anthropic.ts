import { ProviderInterface, ProviderConfig, ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { v4 as uuid } from 'uuid';

export class AnthropicProvider implements ProviderInterface {
  readonly name = 'anthropic' as const;
  constructor(private config: ProviderConfig) {}

  async chatCompletion(req: ChatCompletionRequest, model: string): Promise<ChatCompletionResponse> {
    const baseUrl = this.config.baseUrl || 'https://api.anthropic.com';
    const systemMsg = req.messages.find(m => m.role === 'system');
    const messages = req.messages.filter(m => m.role !== 'system');
    const body: any = { model, messages, max_tokens: req.max_tokens || 4096 };
    if (systemMsg) body.system = systemMsg.content;
    if (req.temperature !== undefined) body.temperature = req.temperature;

    const res = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey || '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 60000),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
    const data = await res.json() as any;

    return {
      id: `chatcmpl-${uuid()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{ index: 0, message: { role: 'assistant', content: data.content?.[0]?.text || '' }, finish_reason: data.stop_reason || 'stop' }],
      usage: { prompt_tokens: data.usage?.input_tokens || 0, completion_tokens: data.usage?.output_tokens || 0, total_tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0) },
      provider: 'anthropic',
    };
  }

  listModels(): string[] { return this.config.models.map(m => m.id); }
}
