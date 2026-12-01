import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon, Text, badgeColors, makeStyles, useTheme, type BadgeTone, type IconName } from '@/ui';

export interface SelectableCardProps {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  /** Outline icon; the filled variant is shown when selected. */
  icon?: IconName;
  selectedIcon?: IconName;
  iconTone?: BadgeTone;
  /** Custom element in the leading tile instead of an icon (e.g. a script sample). */
  leading?: React.ReactNode;
  accessibilityHint?: string;
}

/**
 * One option in a single-choice list, drawn as a card with a radio mark.
 * Put several inside a <View accessibilityRole="radiogroup">.
 * Selection is shown by the check mark and the border, never by colour alone.
 */
export function SelectableCard({
  title,
  description,
  selected,
  onPress,
  icon,
  selectedIcon,
  iconTone = 'primary',
  leading,
  accessibilityHint,
}: SelectableCardProps) {
  const t = useTheme();
  const styles = useStyles();
  const { bg, fg } = badgeColors(t, iconTone);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, selected }}
      accessibilityLabel={description ? `${title}. ${description}` : title}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.cardSelected : null,
        pressed && !selected ? { backgroundColor: t.colors.surfaceMuted } : null,
      ]}
    >
      {leading || icon ? (
        <View style={[styles.tile, { backgroundColor: selected ? t.colors.surface : bg }]}>
          {leading ?? <Icon name={(selected && selectedIcon) || icon!} size="lg" color={fg} />}
        </View>
      ) : null}
      <View style={styles.text}>
        <Text variant="bodyStrong">{title}</Text>
        {description ? (
          <Text variant="footnote" tone="secondary">
            {description}
          </Text>
        ) : null}
      </View>
      <Icon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size="lg" tone={selected ? 'primary' : 'tertiary'} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 72,
    paddingVertical: t.space.md,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radius.lg,
    // Always 2 wide so selecting a card never shifts the layout.
    borderWidth: 2,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  cardSelected: {
    borderColor: t.colors.primary,
    backgroundColor: t.colors.primarySoft,
  },
  tile: {
    width: 48,
    height: 48,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: t.space.xxs },
}));
