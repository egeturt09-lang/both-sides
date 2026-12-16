import { findModel } from './models.js';
import type { DebateRequest } from './types.js';

// Returns an error message, or null if the request is valid.
export function validateDebateRequest(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Request body must be JSON.';
  const req = body as Partial<DebateRequest>;

  if (typeof req.question !== 'string' || !req.question.trim()) return 'Ask a question first.';
  if (req.question.length > 500) return 'Keep the question under 500 characters.';

  if (!req.forModelId || !findModel(req.forModelId)) return 'Unknown model for the "for" side.';
  if (!req.againstModelId || !findModel(req.againstModelId)) return 'Unknown model for the "against" side.';
  if (req.forModelId === req.againstModelId) return 'Pick two different debaters.';

  if (!Number.isInteger(req.rounds) || req.rounds! < 1 || req.rounds! > 5) return 'Rounds must be 1–5.';

  const judge = req.judge;
  if (!judge || typeof judge !== 'object') return 'Choose a judge.';
  if (judge.mode === 'user') return null;

  const expected = judge.mode === 'model' ? 1 : judge.mode === 'panel' ? 3 : -1;
  if (expected === -1) return 'Unknown judge mode.';
  const ids = judge.modelIds;
  if (!Array.isArray(ids) || ids.length !== expected) {
    return judge.mode === 'panel' ? 'A panel needs exactly three judges.' : 'Pick one judge.';
  }
  if (new Set(ids).size !== ids.length) return 'Each panel judge must be a different model.';
  for (const id of ids) {
    if (!findModel(id)) return 'Unknown judge model.';
    if (id === req.forModelId || id === req.againstModelId) return 'A judge can never be one of the debaters.';
  }
  return null;
}
