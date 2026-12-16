import { useCallback, useEffect, useReducer, useState } from 'react';

import { streamDebate } from './api';
import type { Ballot, DebateEvent, DebateRequest, Phase, Side } from './types';

export type Turn = {
  turn: number;
  round: number;
  phase: Phase;
  side: Side;
  modelId: string;
  text: string;
  done: boolean;
};

export type DebateStatus = 'connecting' | 'debating' | 'judging' | 'awaiting_user' | 'done' | 'error';

export type DebateState = {
  status: DebateStatus;
  turns: Turn[];
  judgeModelIds: string[];
  ballots: Ballot[];
  winner: Side | null;
  error: string | null;
};

type Action =
  | { type: 'event'; event: DebateEvent }
  | { type: 'user_verdict'; winner: Side }
  | { type: 'failed'; message: string }
  | { type: 'reset' };

const initial: DebateState = {
  status: 'connecting',
  turns: [],
  judgeModelIds: [],
  ballots: [],
  winner: null,
  error: null,
};

function reducer(state: DebateState, action: Action): DebateState {
  switch (action.type) {
    case 'reset':
      return initial;
    case 'failed':
      return { ...state, status: 'error', error: action.message };
    case 'user_verdict':
      return { ...state, status: 'done', winner: action.winner };
    case 'event':
      return applyEvent(state, action.event);
  }
}

function applyEvent(state: DebateState, e: DebateEvent): DebateState {
  switch (e.type) {
    case 'turn_start': {
      const { type: _, ...rest } = e;
      return { ...state, status: 'debating', turns: [...state.turns, { ...rest, text: '', done: false }] };
    }
    case 'delta':
      return {
        ...state,
        turns: state.turns.map((t) => (t.turn === e.turn ? { ...t, text: t.text + e.text } : t)),
      };
    case 'turn_end':
      return { ...state, turns: state.turns.map((t) => (t.turn === e.turn ? { ...t, done: true } : t)) };
    case 'judging':
      return { ...state, status: 'judging', judgeModelIds: e.judgeModelIds };
    case 'ballot':
      return { ...state, ballots: [...state.ballots, e.ballot] };
    case 'verdict':
      return { ...state, status: 'done', winner: e.winner, ballots: e.ballots };
    case 'awaiting_user':
      return { ...state, status: 'awaiting_user' };
    case 'error':
      return { ...state, status: 'error', error: e.message };
    case 'done':
      return state;
  }
}

// Runs one debate from start to verdict. `restart` runs it again from scratch.
export function useDebate(req: DebateRequest | null) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [attempt, setAttempt] = useState(0);
  const key = req ? JSON.stringify(req) : null;

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    dispatch({ type: 'reset' });
    streamDebate(JSON.parse(key), (event) => dispatch({ type: 'event', event }), controller.signal).catch(
      (err: unknown) => {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : String(err);
        dispatch({ type: 'failed', message: /fetch|network/i.test(message) ? "Couldn't reach the server." : message });
      },
    );
    return () => controller.abort();
  }, [key, attempt]);

  const restart = useCallback(() => setAttempt((n) => n + 1), []);
  const decide = useCallback((winner: Side) => dispatch({ type: 'user_verdict', winner }), []);

  return { state, restart, decide };
}
