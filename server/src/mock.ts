import type { Ballot, DebateEvent, DebateRequest, Phase, Side } from './types.js';

// Fake debate used until real models are connected. It streams word by word
// with small pauses so the app behaves exactly as it will with live models.

const WORD_DELAY_MS = Number(process.env.MOCK_WORD_DELAY_MS ?? 35);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function phaseFor(round: number, rounds: number): Phase {
  if (round === 1) return 'opening';
  if (round === rounds) return 'closing';
  return 'rebuttal';
}

const SCRIPTS: Record<Side, Record<Phase, string[]>> = {
  for: {
    opening: [
      'Let me start with the strongest reason to say yes. When we look at "{q}", the evidence points in a clear direction: the benefits are concrete, measurable, and already visible in the places that have tried it.',
      'Critics will focus on edge cases, but policy should be judged by its typical outcome, not its rarest failure. On that measure, the case for yes is hard to dismiss.',
    ],
    rebuttal: [
      'My opponent raises risk, and risk is real. But every option carries risk, including doing nothing. The question is which risks we can manage, and the ones on my side are well understood.',
      'They also claimed the costs outweigh the gains. Notice that they counted every cost and only half of the gains. Put the full picture back together and the balance tips toward yes.',
    ],
    closing: [
      'To close: the core of my argument has gone unanswered. The benefits are real, the risks are manageable, and the alternative is a status quo that is quietly failing people.',
      'If you weigh the evidence rather than the anxiety, the answer to "{q}" is yes.',
    ],
  },
  against: {
    opening: [
      'I want to slow us down. "{q}" sounds simple, but simple framings hide trade-offs. My case is not that the idea is wrong in spirit, but that it fails in practice.',
      'Three problems stand out: the costs land on people who never chose them, the benefits are overstated by early adopters, and once we commit it is very hard to reverse.',
    ],
    rebuttal: [
      'My opponent says we should judge by the typical case. I agree. And the typical case, once the novelty fades, looks far less impressive than the headline numbers suggest.',
      'They call the risks manageable. Manageable by whom, and at what price? An answer that depends on everything going right is not a plan; it is a hope.',
    ],
    closing: [
      'In closing: my opponent offered optimism; I offered trade-offs. A good decision accounts for what can go wrong, not only what might go right.',
      'Until those trade-offs are honestly addressed, the responsible answer to "{q}" is no.',
    ],
  },
};

const REASONS: Record<Side, string[]> = {
  for: [
    'The "for" side built a clearer causal story and answered the strongest objection directly. The "against" side raised fair concerns but never quantified them.',
    'Both sides were sharp, but "for" did more with the evidence and kept its argument consistent from opening to close.',
  ],
  against: [
    'The "against" side exposed a gap in the opposing case that was never closed: who bears the costs. That unanswered point decided it for me.',
    '"Against" was more precise about trade-offs, while "for" leaned on optimism without enough support.',
  ],
};

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

async function* streamText(turn: number, text: string, signal: AbortSignal): AsyncGenerator<DebateEvent> {
  const words = text.split(/(\s+)/);
  for (const word of words) {
    if (signal.aborted) return;
    if (!word) continue;
    yield { type: 'delta', turn, text: word };
    if (word.trim()) await sleep(WORD_DELAY_MS + Math.random() * WORD_DELAY_MS);
  }
}

export async function* mockDebate(req: DebateRequest, signal: AbortSignal): AsyncGenerator<DebateEvent> {
  const q = req.question.trim();
  let turn = 0;

  for (let round = 1; round <= req.rounds; round++) {
    const phase = phaseFor(round, req.rounds);
    for (const side of ['for', 'against'] as const) {
      const modelId = side === 'for' ? req.forModelId : req.againstModelId;
      yield { type: 'turn_start', turn, round, phase, side, modelId };
      await sleep(400);
      const text = SCRIPTS[side][phase].map((p) => p.replaceAll('{q}', q)).join('\n\n');
      yield* streamText(turn, text, signal);
      if (signal.aborted) return;
      yield { type: 'turn_end', turn };
      turn++;
    }
  }

  if (req.judge.mode === 'user') {
    yield { type: 'awaiting_user' };
    yield { type: 'done' };
    return;
  }

  const judgeIds = req.judge.modelIds;
  yield { type: 'judging', judgeModelIds: [...judgeIds] };

  const ballots: Ballot[] = [];
  for (const judgeModelId of judgeIds) {
    await sleep(1200);
    if (signal.aborted) return;
    const winner: Side = Math.random() < 0.5 ? 'for' : 'against';
    const ballot: Ballot = { judgeModelId, winner, reasoning: pick(REASONS[winner]) };
    ballots.push(ballot);
    yield { type: 'ballot', ballot };
  }

  const forVotes = ballots.filter((b) => b.winner === 'for').length;
  const winner: Side = forVotes * 2 > ballots.length ? 'for' : 'against';
  yield { type: 'verdict', winner, ballots };
  yield { type: 'done' };
}
