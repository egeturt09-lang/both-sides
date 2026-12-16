import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TurnCard } from '@/components/turn-card';
import { Button } from '@/components/ui';
import { JudgingCard, UserJudgeCard, VerdictCard } from '@/components/verdict';
import type { DebateRequest, Judge, JudgeMode } from '@/lib/types';
import { useDebate } from '@/lib/use-debate';
import { useModels } from '@/lib/use-models';
import { colors, fonts, MAX_WIDTH, sideColor, space } from '@/theme';

type Params = { q?: string; for?: string; against?: string; judge?: JudgeMode; judges?: string; rounds?: string };

// The setup lives in the URL, so a debate link can be refreshed or shared.
function toRequest(p: Params): DebateRequest | null {
  const rounds = Number(p.rounds);
  if (!p.q || !p.for || !p.against || !Number.isInteger(rounds)) return null;
  const ids = (p.judges ?? '').split(',').filter(Boolean);
  let judge: Judge;
  if (p.judge === 'user') judge = { mode: 'user' };
  else if (p.judge === 'model' && ids.length === 1) judge = { mode: 'model', modelIds: [ids[0]] };
  else if (p.judge === 'panel' && ids.length === 3) judge = { mode: 'panel', modelIds: [ids[0], ids[1], ids[2]] };
  else return null;
  return { question: p.q, forModelId: p.for, againstModelId: p.against, judge, rounds };
}

const PHASE_LABEL = { opening: 'Opening statements', rebuttal: 'Rebuttals', closing: 'Closing statements' } as const;

export default function DebateScreen() {
  const params = useLocalSearchParams<Params>();
  const req = useMemo(() => toRequest(params), [params.q, params.for, params.against, params.judge, params.judges, params.rounds]); // eslint-disable-line react-hooks/exhaustive-deps
  const { state, restart, decide } = useDebate(req);
  const { byId } = useModels();
  const nameOf = (id: string) => byId(id)?.name ?? id;

  // Follow the newest text unless the reader has scrolled up.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const following = useRef(true);

  function goHome() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  if (!req) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <Text style={styles.question}>This debate link is incomplete.</Text>
        <Button title="Set up a debate" onPress={() => router.replace('/')} style={{ marginTop: space.xl }} />
      </SafeAreaView>
    );
  }

  const finished = state.status === 'done' || state.status === 'error';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.column}>
          <Pressable onPress={goHome} accessibilityRole="button" hitSlop={12} style={{ alignSelf: 'flex-start' }}>
            <Text style={styles.back}>‹ New question</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        scrollEventThrottle={100}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          following.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 120;
        }}
        onContentSizeChange={() => {
          if (following.current && !finished) scrollRef.current?.scrollToEnd({ animated: true });
        }}>
        <View style={styles.column}>
          <Text style={styles.question}>{req.question}</Text>
          <View style={styles.matchup}>
            <Text style={[styles.matchName, { color: sideColor.for }]} numberOfLines={1}>
              {nameOf(req.forModelId)}
            </Text>
            <Text style={styles.matchVs}>vs</Text>
            <Text style={[styles.matchName, { color: sideColor.against, textAlign: 'right' }]} numberOfLines={1}>
              {nameOf(req.againstModelId)}
            </Text>
          </View>

          <View style={styles.turns}>
            {state.turns.map((turn, i) => (
              <Fragment key={turn.turn}>
                {i === 0 || state.turns[i - 1].round !== turn.round ? (
                  <Text style={styles.roundLabel}>
                    Round {turn.round} · {PHASE_LABEL[turn.phase]}
                  </Text>
                ) : null}
                <TurnCard turn={turn} modelName={nameOf(turn.modelId)} />
              </Fragment>
            ))}
          </View>

          {state.status === 'connecting' ? (
            <View style={styles.status}>
              <ActivityIndicator color={colors.textMuted} />
              <Text style={styles.statusText}>Taking their places…</Text>
            </View>
          ) : null}

          {state.status === 'judging' ? (
            <JudgingCard judgeModelIds={state.judgeModelIds} ballots={state.ballots} nameOf={nameOf} />
          ) : null}

          {state.status === 'awaiting_user' ? <UserJudgeCard onDecide={decide} /> : null}

          {state.status === 'done' && state.winner ? (
            <VerdictCard
              winner={state.winner}
              winnerName={nameOf(state.winner === 'for' ? req.forModelId : req.againstModelId)}
              ballots={state.ballots}
              nameOf={nameOf}
              byUser={req.judge.mode === 'user'}
            />
          ) : null}

          {state.status === 'error' ? (
            <View style={styles.error}>
              <Text style={styles.errorText}>{state.error}</Text>
            </View>
          ) : null}

          {finished ? (
            <View style={styles.actions}>
              <Button title="Run it again" variant="secondary" onPress={restart} style={{ flex: 1 }} />
              <Button title="New question" onPress={goHome} style={{ flex: 1 }} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  centered: { alignItems: 'center', justifyContent: 'center', padding: space.xl },
  topBar: { paddingHorizontal: space.xl, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textMuted },
  scroll: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xxl * 2 },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  question: { fontFamily: fonts.serif, fontSize: 38, lineHeight: 42, color: colors.text, textAlign: 'center' },
  matchup: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg },
  matchName: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14 },
  matchVs: { fontFamily: fonts.serifItalic, fontSize: 18, color: colors.textFaint },
  turns: { gap: space.md, marginTop: space.lg, marginBottom: space.xl },
  roundLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: space.lg,
  },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingVertical: space.xl },
  statusText: { fontFamily: fonts.body, fontSize: 15, color: colors.textMuted },
  error: { padding: space.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.danger + '66' },
  errorText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  actions: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
});
