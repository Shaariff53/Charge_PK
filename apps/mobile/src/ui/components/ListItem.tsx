import React from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { badgeColors, type BadgeTone } from './Badge';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** Icon in a tinted circle at the start. */
  icon?: IconName;
  iconTone?: BadgeTone;
  /** Custom element at the start instead of an icon (e.g. an Avatar). */
  leading?: React.ReactNode;
  /** Short text at the end (e.g. "English", "Rs 1,200"). */
  value?: string;
  /** Custom element at the end (e.g. a Switch or Badge). */
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Show a chevron. Defaults to true when the row is tappable and has no trailing element. */
  chevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}

export function ListItem({
  title,
  subtitle,
  icon,
  iconTone = 'neutral',
  leading,
  value,
  trailing,
  onPress,
  chevron,
  destructive,
  disabled,
  accessibilityHint,
}: ListItemProps) {
  const t = useTheme();
  const styles = useStyles();
  const showChevron = chevron ?? (!!onPress && !trailing);
  const colors = destructive ? badgeColors(t, 'danger') : badgeColors(t, iconTone);

  const content = (
    <>
      {leading ??
        (icon ? (
          <View style={[styles.iconWrap, { backgroundColor: colors.bg }]}>
            <Icon name={icon} size="md" color={colors.fg} />
          </View>
        ) : null)}
      <View style={styles.text}>
        <Text variant="body" weight="medium" tone={destructive ? 'danger' : 'default'} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="subhead" tone="secondary" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {trailing}
      {showChevron ? <Icon name="chevron-forward" size="md" tone="tertiary" /> : null}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.pressed }, disabled && { opacity: 0.45 }]}
    >
      {content}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 56,
    paddingVertical: t.space.md,
    paddingHorizontal: t.space.lg,
  },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: t.space.xxs },
  value: { maxWidth: '40%' },
}));
