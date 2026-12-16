// Shared shapes for the debate API.
// Keep in sync with server/src/types.ts.

export type Provider = 'anthropic' | 'openai' | 'google' | 'open';

export type Model = {
  id: string;
  name: string;
  provider: Provider;
};

export type Side = 'for' | 'against';
export type Phase = 'opening' | 'rebuttal' | 'closing';

export type Judge =
  | { mode: 'model'; modelIds: [string] }
  | { mode: 'panel'; modelIds: [string, string, string] }
  | { mode: 'user' };

export type JudgeMode = Judge['mode'];

export type DebateRequest = {
  question: string;
  forModelId: string;
  againstModelId: string;
  judge: Judge;
  rounds: number; // 1–5
};

export type Ballot = {
  judgeModelId: string;
  winner: Side;
  reasoning: string;
};

// The server streams one of these per line (newline-delimited JSON).
export type DebateEvent =
  | { type: 'turn_start'; turn: number; round: number; phase: Phase; side: Side; modelId: string }
  | { type: 'delta'; turn: number; text: string }
  | { type: 'turn_end'; turn: number }
  | { type: 'judging'; judgeModelIds: string[] }
  | { type: 'ballot'; ballot: Ballot }
  | { type: 'verdict'; winner: Side; ballots: Ballot[] }
  | { type: 'awaiting_user' }
  | { type: 'error'; message: string }
  | { type: 'done' };
