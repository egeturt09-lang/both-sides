import type { Model } from './types.js';

// The models users can pick. IDs outside Anthropic are placeholders until we
// wire up each provider and confirm its current model names.
export const MODELS: Model[] = [
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'anthropic' },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'anthropic' },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'anthropic' },
  { id: 'gpt-flagship', name: 'GPT (flagship)', provider: 'openai' },
  { id: 'gpt-mini', name: 'GPT (mini)', provider: 'openai' },
  { id: 'gemini-pro', name: 'Gemini Pro', provider: 'google' },
  { id: 'gemini-flash', name: 'Gemini Flash', provider: 'google' },
  { id: 'llama', name: 'Llama', provider: 'open' },
  { id: 'deepseek', name: 'DeepSeek', provider: 'open' },
  { id: 'mistral-large', name: 'Mistral Large', provider: 'open' },
];

export function findModel(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id);
}
