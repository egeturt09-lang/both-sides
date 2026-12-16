import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModelField } from '@/components/model-picker';
import { Button, Segmented, SectionLabel, Stepper } from '@/components/ui';
import type { JudgeMode, Model } from '@/lib/types';
import { useModels } from '@/lib/use-models';
import { colors, fonts, MAX_WIDTH, radius, space } from '@/theme';

const MAX_QUESTION = 500;

function roundsHint(n: number) {
  if (n === 1) return 'Openings only';
  if (n === 2) return 'Opening + closing';
  return `Opening, ${n - 2} rebuttal${n > 3 ? 's' : ''}, closing`;
}

// First `count` models not in `exclude`.
function firstAvailable(models: Model[], exclude: (string | null)[], count: number) {
  return models
    .filter((m) => !exclude.includes(m.id))
    .slice(0, count)
    .map((m) => m.id);
}

// Sensible starting picks: rivals from different providers, judges from the rest.
function defaultPicks(models: Model[]) {
  const first = models[0];
  const rival = models.find((m) => m.provider !== first.provider) ?? models[1];
  const judges = firstAvailable(
    models.filter((m) => m.provider !== first.provider && m.provider !== rival.provider),
    [],
    3,
  );
  const padded = [...judges, ...firstAvailable(models, [first.id, rival.id, ...judges], 3 - judges.length)];
  return { forId: first.id, againstId: rival.id, judgeIds: padded };
}

export default function SetupScreen() {
  const { models, error, retry } = useModels();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <Text style={styles.title}>
            Both <Text style={styles.titleItalic}>Sides</Text>
          </Text>
          <Text style={styles.subtitle}>Two AI models argue it out. A judge decides.</Text>

          {error ? (
            <View style={[styles.section, styles.notice]}>
              <Text style={styles.noticeText}>{error}</Text>
              <Button title="Try again" variant="secondary" onPress={retry} />
            </View>
          ) : !models ? (
            <ActivityIndicator color={colors.textMuted} style={{ marginTop: space.xxl }} />
          ) : (
            <SetupForm models={models} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SetupForm({ models }: { models: Model[] }) {
  const [defaults] = useState(() => defaultPicks(models));
  const [question, setQuestion] = useState('');
  const [forId, setForId] = useState<string | null>(defaults.forId);
  const [againstId, setAgainstId] = useState<string | null>(defaults.againstId);
  const [judgeMode, setJudgeMode] = useState<JudgeMode>('model');
  const [judgeIds, setJudgeIds] = useState<(string | null)[]>(defaults.judgeIds);
  const [rounds, setRounds] = useState(3);
  const [focused, setFocused] = useState(false);

  const debaters = [forId, againstId];
  const activeJudges = judgeMode === 'model' ? judgeIds.slice(0, 1) : judgeMode === 'panel' ? judgeIds : [];

  // A debater can't also judge: drop them from the judges when they're picked.
  function pickDebater(side: 'for' | 'against', id: string) {
    const next = side === 'for' ? [id, againstId] : [forId, id];
    if (side === 'for') setForId(id);
    else setAgainstId(id);
    setJudgeIds((js) => js.map((j) => (j && next.includes(j) ? null : j)));
  }

  function pickJudge(index: number, id: string) {
    setJudgeIds((js) => js.map((j, i) => (i === index ? id : j)));
  }

  function judgeUnavailable(index: number) {
    const reasons: Record<string, string> = {};
    for (const d of debaters) if (d) reasons[d] = 'Debating';
    if (judgeMode === 'panel') {
      judgeIds.forEach((j, i) => {
        if (j && i !== index) reasons[j] = 'On the panel';
      });
    }
    return reasons;
  }

  const problem = !question.trim()
    ? 'Ask a question to begin.'
    : !forId || !againstId
      ? 'Pick both debaters.'
      : activeJudges.some((j) => !j)
        ? judgeMode === 'panel'
          ? 'Pick all three judges.'
          : 'Pick a judge.'
        : null;

  function start() {
    if (problem || !forId || !againstId) return;
    router.push({
      pathname: '/debate',
      params: {
        q: question.trim(),
        for: forId,
        against: againstId,
        judge: judgeMode,
        judges: activeJudges.join(','),
        rounds: String(rounds),
      },
    });
  }

  return (
    <>
      <View style={styles.section}>
        <SectionLabel hint={question.length > MAX_QUESTION * 0.8 ? `${question.length}/${MAX_QUESTION}` : undefined}>
          Your question
        </SectionLabel>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Should cities ban cars from downtown?"
          placeholderTextColor={colors.textFaint}
          multiline
          maxLength={MAX_QUESTION}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, focused && styles.inputFocused]}
          accessibilityLabel="Your question"
        />
      </View>

      <View style={styles.section}>
        <SectionLabel>Debaters</SectionLabel>
        <View style={{ gap: space.sm }}>
          <ModelField
            models={models}
            value={forId}
            onChange={(id) => pickDebater('for', id)}
            placeholder="Arguing for"
            accent={colors.for}
            unavailable={againstId ? { [againstId]: 'Arguing against' } : {}}
          />
          <Text style={styles.vs}>vs</Text>
          <ModelField
            models={models}
            value={againstId}
            onChange={(id) => pickDebater('against', id)}
            placeholder="Arguing against"
            accent={colors.against}
            unavailable={forId ? { [forId]: 'Arguing for' } : {}}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionLabel>Judge</SectionLabel>
        <Segmented
          value={judgeMode}
          onChange={(mode) => {
            setJudgeMode(mode);
            // Fill empty panel seats so switching modes is one tap.
            if (mode !== 'user') {
              setJudgeIds((js) => {
                const filled = [...js];
                filled.forEach((j, i) => {
                  if (!j) filled[i] = firstAvailable(models, [...debaters, ...filled], 1)[0] ?? null;
                });
                return filled;
              });
            }
          }}
          options={[
            { value: 'model', label: 'One AI' },
            { value: 'panel', label: 'Panel of 3' },
            { value: 'user', label: 'You' },
          ]}
        />
        <View style={{ gap: space.sm, marginTop: space.md }}>
          {judgeMode === 'user' ? (
            <Text style={styles.note}>{"You'll pick the winner once the debate ends."}</Text>
          ) : (
            activeJudges.map((id, i) => (
              <ModelField
                key={i}
                models={models}
                value={id}
                onChange={(next) => pickJudge(i, next)}
                placeholder={judgeMode === 'panel' ? `Judge ${i + 1}` : 'Choose a judge'}
                unavailable={judgeUnavailable(i)}
              />
            ))
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionLabel hint={roundsHint(rounds)}>Rounds</SectionLabel>
        <Stepper
          value={rounds}
          min={1}
          max={5}
          onChange={setRounds}
          format={(n) => `${n} round${n === 1 ? '' : 's'}`}
        />
      </View>

      <View style={[styles.section, { gap: space.sm }]}>
        <Button title="Start the debate" onPress={start} disabled={!!problem} />
        {problem ? <Text style={styles.problem}>{problem}</Text> : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: space.xl, paddingTop: space.xxl, paddingBottom: space.xxl },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 56, lineHeight: 60, color: colors.text },
  titleItalic: { fontFamily: fonts.serifItalic },
  subtitle: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.textMuted, marginTop: space.xs },
  section: { marginTop: space.xl },
  input: {
    minHeight: 104,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.lg,
    fontFamily: fonts.serif,
    fontSize: 24,
    lineHeight: 30,
    color: colors.text,
    textAlignVertical: 'top',
  },
  inputFocused: { borderColor: colors.textMuted },
  vs: { fontFamily: fonts.serifItalic, fontSize: 20, color: colors.textFaint, textAlign: 'center' },
  note: { fontFamily: fonts.body, fontSize: 14, color: colors.textMuted },
  notice: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger + '66',
  },
  noticeText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  problem: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
