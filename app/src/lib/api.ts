import { fetch } from 'expo/fetch';

import type { DebateEvent, DebateRequest, Model } from './types';

// Where the backend lives. Set EXPO_PUBLIC_API_URL in app/.env to override
// (for a phone on your Wi-Fi, use your computer's local IP address).
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';

export async function fetchModels(): Promise<Model[]> {
  const res = await fetch(`${API_URL}/api/models`);
  if (!res.ok) throw new Error(`Server responded ${res.status}`);
  const data = (await res.json()) as { models: Model[] };
  return data.models;
}

// Starts a debate and calls onEvent for each event as it arrives.
// Resolves when the stream ends; rejects on network or server errors.
export async function streamDebate(
  req: DebateRequest,
  onEvent: (event: DebateEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const res = await fetch(`${API_URL}/api/debate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `Server responded ${res.status}`);
  }
  if (!res.body) throw new Error('Streaming is not supported here.');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // Each complete line is one JSON event; keep any partial line for later.
    let newline: number;
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) onEvent(JSON.parse(line) as DebateEvent);
    }
  }
}
