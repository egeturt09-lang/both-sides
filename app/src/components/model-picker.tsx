import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Model, Provider } from '@/lib/types';
import { colors, fonts, MAX_WIDTH, radius, space } from '@/theme';

const PROVIDER_LABEL: Record<Provider, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  google: 'Google',
  open: 'Open models',
};
const PROVIDER_ORDER: Provider[] = ['anthropic', 'openai', 'google', 'open'];

type Props = {
  models: Model[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder: string;
  accent?: string;
  // Model ids that can't be chosen here, with the reason shown beside them.
  unavailable?: Record<string, string>;
};

// A field that shows the chosen model and opens a sheet to pick another.
export function ModelField({ models, value, onChange, placeholder, accent, unavailable = {} }: Props) {
  const [open, setOpen] = useState(false);
  const selected = models.find((m) => m.id === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected ? `${placeholder}: ${selected.name}. Change` : placeholder}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, accent && selected ? { borderColor: accent } : null, pressed && { opacity: 0.8 }]}>
        <View style={{ flex: 1 }}>
          {selected ? (
            <>
              <Text style={styles.fieldName}>{selected.name}</Text>
              <Text style={styles.fieldProvider}>{PROVIDER_LABEL[selected.provider]}</Text>
            </>
          ) : (
            <Text style={styles.fieldPlaceholder}>{placeholder}</Text>
          )}
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{placeholder}</Text>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" hitSlop={12}>
              <Text style={styles.done}>Done</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: space.xl }}>
            {PROVIDER_ORDER.map((provider) => {
              const group = models.filter((m) => m.provider === provider);
              if (!group.length) return null;
              return (
                <View key={provider} style={{ marginBottom: space.lg }}>
                  <Text style={styles.groupLabel}>{PROVIDER_LABEL[provider]}</Text>
                  {group.map((m) => {
                    const reason = unavailable[m.id];
                    const active = m.id === value;
                    return (
                      <Pressable
                        key={m.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active, disabled: !!reason }}
                        disabled={!!reason}
                        onPress={() => {
                          onChange(m.id);
                          setOpen(false);
                        }}
                        style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && { opacity: 0.8 }]}>
                        <Text style={[styles.optionName, reason ? { color: colors.textFaint } : null]}>{m.name}</Text>
                        {reason ? (
                          <Text style={styles.optionReason}>{reason}</Text>
                        ) : active ? (
                          <Text style={[styles.check, accent ? { color: accent } : null]}>✓</Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldName: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text },
  fieldProvider: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  fieldPlaceholder: { fontFamily: fonts.body, fontSize: 16, color: colors.textMuted },
  chevron: { fontFamily: fonts.body, fontSize: 24, color: colors.textFaint, marginLeft: space.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    maxHeight: '80%',
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.lg },
  sheetTitle: { fontFamily: fonts.serif, fontSize: 26, color: colors.text },
  done: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textMuted },
  groupLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.textFaint, marginBottom: space.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
  },
  optionActive: { backgroundColor: colors.surfaceRaised },
  optionName: { fontFamily: fonts.body, fontSize: 16, color: colors.text },
  optionReason: { fontFamily: fonts.body, fontSize: 12, color: colors.textFaint },
  check: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
});
