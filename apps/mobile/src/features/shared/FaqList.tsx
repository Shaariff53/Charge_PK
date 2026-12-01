import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppHaptics } from '@/utils/haptics';
import { Card, Divider, Icon, makeStyles, Text, useTheme } from '@/ui';

export interface Faq {
  q: string;
  a: string;
}

/** Expandable questions and answers in one card. One answer is open at a time. */
export function FaqList({ items, initiallyOpen = null }: { items: Faq[]; initiallyOpen?: number | null }) {
  const t = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState<number | null>(initiallyOpen);

  return (
    <Card padding="none" style={{ overflow: 'hidden' }}>
      {items.map((faq, i) => {
        const expanded = open === i;
        return (
          <View key={faq.q}>
            {i > 0 ? <Divider inset={t.space.lg} /> : null}
            <Pressable
              onPress={() => {
                AppHaptics.selection();
                setOpen(expanded ? null : i);
              }}
              accessibilityRole="button"
              accessibilityLabel={faq.q}
              accessibilityState={{ expanded }}
              style={({ pressed }) => [styles.question, pressed && { backgroundColor: t.colors.pressed }]}
            >
              <Text variant="body" weight={expanded ? 'semibold' : 'medium'} style={styles.qText}>
                {faq.q}
              </Text>
              <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size="md" tone={expanded ? 'primary' : 'tertiary'} />
            </Pressable>
            {expanded ? (
              <View style={styles.answer}>
                <Text variant="callout" tone="secondary">
                  {faq.a}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  question: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 56,
    paddingVertical: t.space.md,
    paddingHorizontal: t.space.lg,
  },
  qText: { flex: 1 },
  answer: { paddingHorizontal: t.space.lg, paddingBottom: t.space.lg, marginTop: -t.space.xs },
}));
