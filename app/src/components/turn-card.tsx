import { StyleSheet, Text, View } from 'react-native';

import type { Turn } from '@/lib/use-debate';
import { colors, fonts, radius, sideColor, sideLabel, sideSoft, space } from '@/theme';

const PHASE_LABEL = { opening: 'Opening', rebuttal: 'Rebuttal', closing: 'Closing' } as const;

export function TurnCard({ turn, modelName }: { turn: Turn; modelName: string }) {
  const color = sideColor[turn.side];
  const alignEnd = turn.side === 'against';

  return (
    <View style={[styles.card, { borderColor: color + '40' }, alignEnd ? styles.right : styles.left]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: sideSoft[turn.side] }]}>
          <Text style={[styles.badgeText, { color }]}>{sideLabel[turn.side]}</Text>
        </View>
        <Text style={styles.model} numberOfLines={1}>
          {modelName}
        </Text>
        <Text style={styles.phase}>{PHASE_LABEL[turn.phase]}</Text>
      </View>
      <Text style={styles.body}>
        {turn.text}
        {!turn.done ? <Text style={{ color }}> ▍</Text> : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    width: '94%',
  },
  left: { alignSelf: 'flex-start', borderTopLeftRadius: radius.sm },
  right: { alignSelf: 'flex-end', borderTopRightRadius: radius.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  model: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  phase: { fontFamily: fonts.body, fontSize: 12, color: colors.textFaint },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: colors.text },
});
