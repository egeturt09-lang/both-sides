import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import type { Ballot, Side } from '@/lib/types';
import { colors, fonts, radius, sideColor, sideLabel, space } from '@/theme';

type NameOf = (id: string) => string;

export function JudgingCard({ judgeModelIds, ballots, nameOf }: { judgeModelIds: string[]; ballots: Ballot[]; nameOf: NameOf }) {
  const panel = judgeModelIds.length > 1;
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{panel ? 'The panel is deliberating' : 'The judge is deliberating'}</Text>
      {judgeModelIds.map((id) => {
        const ballot = ballots.find((b) => b.judgeModelId === id);
        return (
          <View key={id} style={styles.judgeRow}>
            <Text style={styles.judgeName}>{nameOf(id)}</Text>
            {ballot ? (
              <Text style={[styles.vote, { color: sideColor[ballot.winner] }]}>{sideLabel[ballot.winner]}</Text>
            ) : (
              <ActivityIndicator size="small" color={colors.textMuted} />
            )}
          </View>
        );
      })}
    </View>
  );
}

type VerdictProps = {
  winner: Side;
  winnerName: string;
  ballots: Ballot[];
  nameOf: NameOf;
  byUser: boolean;
};

export function VerdictCard({ winner, winnerName, ballots, nameOf, byUser }: VerdictProps) {
  const color = sideColor[winner];
  const votes = ballots.filter((b) => b.winner === winner).length;
  const tally = ballots.length > 1 ? `${votes}–${ballots.length - votes} decision` : null;

  return (
    <View style={[styles.card, { borderColor: color }]}>
      <Text style={styles.eyebrow}>{byUser ? 'Your verdict' : 'Verdict'}</Text>
      <Text style={[styles.headline, { color }]}>
        {sideLabel[winner]} wins<Text style={styles.headlineItalic}>.</Text>
      </Text>
      <Text style={styles.sub}>
        {winnerName}
        {tally ? ` · ${tally}` : ''}
      </Text>
      {ballots.map((b) => (
        <View key={b.judgeModelId} style={styles.ballot}>
          <View style={styles.judgeRow}>
            <Text style={styles.judgeName}>{nameOf(b.judgeModelId)}</Text>
            <Text style={[styles.vote, { color: sideColor[b.winner] }]}>{sideLabel[b.winner]}</Text>
          </View>
          <Text style={styles.reasoning}>{b.reasoning}</Text>
        </View>
      ))}
    </View>
  );
}

export function UserJudgeCard({ onDecide }: { onDecide: (side: Side) => void }) {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{"You're the judge"}</Text>
      <Text style={styles.prompt}>Who made the stronger case?</Text>
      <View style={styles.choices}>
        <Button title="For" onPress={() => onDecide('for')} variant="secondary" style={{ flex: 1, borderColor: colors.for }} />
        <Button title="Against" onPress={() => onDecide('against')} variant="secondary" style={{ flex: 1, borderColor: colors.against }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.md,
  },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.textMuted },
  headline: { fontFamily: fonts.serif, fontSize: 52, lineHeight: 56 },
  headlineItalic: { fontFamily: fonts.serifItalic },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text, marginTop: -space.sm },
  prompt: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.text },
  choices: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
  judgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 },
  judgeName: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  vote: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
  ballot: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.md, gap: space.xs },
  reasoning: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textMuted },
});
