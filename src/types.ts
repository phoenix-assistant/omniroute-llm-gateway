export type RoutingStrategy = 'cheapest' | 'fastest' | 'best-quality' | 'round-robin';
export type ProviderName = 'openai' | 'anthropic' | 'google' | 'ollama';

export interface ProviderConfig {
  name: ProviderName;
  apiKey?: string;
  baseUrl?: string;
  models: ModelConfig[];
  enabled: boolean;
  timeout?: number;
}

export interface ModelConfig {
  id: string;
  costPer1kInput: number;
  costPer1kOutput: number;
  latencyMs: number;
  qualityScore: number;
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerDay: number;
}

export interface AppConfig {
  port: number;
  host: string;
  logLevel: string;
  defaultStrategy: RoutingStrategy;
  apiKeys: Record<string, { rateLimit: RateLimitConfig }>;
  providers: ProviderConfig[];
  fallbackOrder: ProviderName[];
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionRequest {
  model?: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
  top_p?: number;
  routing_strategy?: RoutingStrategy;
}

export interface ChatCompletionChoice {
  index: number;
  message: ChatMessage;
  finish_reason: string;
}

export interface UsageInfo {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface ChatCompletionResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: ChatCompletionChoice[];
  usage: UsageInfo;
  provider: string;
}

export interface ProviderInterface {
  name: ProviderName;
  chatCompletion(req: ChatCompletionRequest, model: string): Promise<ChatCompletionResponse>;
  listModels(): string[];
}
