import { ProviderInterface, ProviderConfig, ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { v4 as uuid } from 'uuid';

export class GoogleProvider implements ProviderInterface {
  readonly name = 'google' as const;
  constructor(private config: ProviderConfig) {}

  async chatCompletion(req: ChatCompletionRequest, model: string): Promise<ChatCompletionResponse> {
    const baseUrl = this.config.baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    const contents = req.messages.filter(m => m.role !== 'system').map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    const systemInstruction = req.messages.find(m => m.role === 'system');
    const body: any = { contents };
    if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction.content }] };
    if (req.temperature !== undefined) body.generationConfig = { temperature: req.temperature, maxOutputTokens: req.max_tokens };

    const res = await fetch(`${baseUrl}/models/${model}:generateContent?key=${this.config.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeout || 60000),
    });
    if (!res.ok) throw new Error(`Google ${res.status}: ${await res.text()}`);
    const data = await res.json() as any;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return {
      id: `chatcmpl-${uuid()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
      usage: { prompt_tokens: data.usageMetadata?.promptTokenCount || 0, completion_tokens: data.usageMetadata?.candidatesTokenCount || 0, total_tokens: data.usageMetadata?.totalTokenCount || 0 },
      provider: 'google',
    };
  }

  listModels(): string[] { return this.config.models.map(m => m.id); }
}
