import React, { useEffect, useState } from 'react';
import { Animated, Image, Platform, Pressable, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { useReducedMotion } from './Layout';
import { Text } from './Text';

/* ---------- Avatar ---------- */

export interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
}

/** Photo, or initials on a colour derived from the name. */
export function Avatar({ name, uri, size = 40 }: AvatarProps) {
  const t = useTheme();
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || '?';
  const tints = [t.colors.primarySoft, t.colors.successSoft, t.colors.infoSoft, t.colors.solarSoft];
  const inks = [t.colors.primarySoftText, t.colors.success, t.colors.info, t.colors.solar];
  const idx = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % tints.length;
  const box = { width: size, height: size, borderRadius: size / 2 };
  return uri ? (
    <Image source={{ uri }} style={[box, { backgroundColor: t.colors.surfaceMuted }]} accessibilityLabel={`${name}'s photo`} />
  ) : (
    <View style={[box, { backgroundColor: tints[idx], alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel={name}>
      <Text variant={size >= 56 ? 'title3' : 'subhead'} weight="semibold" style={{ color: inks[idx] }}>
        {initials}
      </Text>
    </View>
  );
}

/* ---------- Rating ---------- */

export function Rating({ value, count, size = 'sm' }: { value: number; count?: number; size?: 'sm' | 'md' }) {
  const t = useTheme();
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}
      accessible
      accessibilityLabel={`Rated ${value.toFixed(1)} out of 5${count !== undefined ? `, ${count} reviews` : ''}`}
    >
      <Icon name="star" size={size === 'sm' ? 'sm' : 'md'} color={t.colors.solar} />
      <Text variant={size === 'sm' ? 'footnote' : 'subhead'} weight="semibold" tabular>
        {value.toFixed(1)}
      </Text>
      {count !== undefined ? (
        <Text variant={size === 'sm' ? 'footnote' : 'subhead'} tone="tertiary">
          ({count})
        </Text>
      ) : null}
    </View>
  );
}

/* ---------- Star input ---------- */

export function StarInput({ value, onChange, size = 36 }: { value: number; onChange: (v: number) => void; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: t.space.xs }} accessibilityRole="adjustable" accessibilityLabel={`Rating, ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
          <Icon name={n <= value ? 'star' : 'star-outline'} size={size} color={n <= value ? t.colors.solar : t.colors.borderStrong} />
        </Pressable>
      ))}
    </View>
  );
}

/* ---------- Empty and error states ---------- */

export interface StateProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({ icon = 'file-tray-outline', title, message, actionLabel, onAction, compact }: StateProps) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: t.space.md, paddingVertical: compact ? t.space.xxl : t.space.giant, paddingHorizontal: t.space.xxl }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size="xl" tone="tertiary" />
      </View>
      <Text variant="title3" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="callout" tone="secondary" align="center" style={{ maxWidth: 340 }}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} variant="secondary" style={{ marginTop: t.space.sm }} /> : null}
    </View>
  );
}

export function ErrorState({ title = 'Something went wrong', message = 'Please check your connection and try again.', onAction, actionLabel = 'Try again', compact }: Partial<StateProps> & { onAction?: () => void }) {
  return <EmptyState icon="cloud-offline-outline" title={title} message={message} actionLabel={onAction ? actionLabel : undefined} onAction={onAction} compact={compact} />;
}

/* ---------- Skeleton ---------- */

export function Skeleton({ width = '100%', height = 16, radius, style }: { width?: DimensionValue; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const pulse = useState(() => new Animated.Value(0.5))[0];
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: radius ?? t.radius.sm, backgroundColor: t.colors.surfaceMuted, opacity: reduced ? 0.8 : pulse }, style]}
    />
  );
}

/* ---------- Progress ---------- */

export function ProgressBar({ value, tone = 'primary', height = 8, label }: { value: number; tone?: 'primary' | 'success' | 'solar'; height?: number; label?: string }) {
  const t = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  const fill = tone === 'success' ? t.colors.successSolid : tone === 'solar' ? t.colors.solar : t.colors.primary;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: t.colors.surfaceMuted, overflow: 'hidden' }}
    >
      <View style={{ width: `${clamped * 100}%`, height, borderRadius: height / 2, backgroundColor: fill }} />
    </View>
  );
}

/** "Step 2 of 5" with a segmented bar, for multi-step flows. */
export function StepIndicator({ current, total, title }: { current: number; total: number; title?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }} accessible accessibilityLabel={`Step ${current} of ${total}${title ? `: ${title}` : ''}`}>
      <View style={{ flexDirection: 'row', gap: t.space.xs }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < current ? t.colors.primary : t.colors.surfaceMuted }} />
        ))}
      </View>
      <Text variant="caption" tone="secondary">
        Step {current} of {total}
        {title ? ` · ${title}` : ''}
      </Text>
    </View>
  );
}

/* ---------- Stepper ---------- */

export interface StepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
}

/** Number with − and + buttons, for small adjustments such as price or duration. */
export function Stepper({ label, value, onChange, min = 0, max = Number.MAX_SAFE_INTEGER, step = 1, format = String }: StepperProps) {
  const t = useTheme();
  const btn = (icon: IconName, next: number, disabled: boolean, a11y: string) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? t.colors.pressed : t.colors.surfaceMuted,
        opacity: disabled ? 0.4 : 1,
      })}
    >
      <Icon name={icon} size="md" />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format(value) }}>
      <Text variant="body" weight="medium" style={{ flex: 1 }}>
        {label}
      </Text>
      {btn('remove', Math.max(min, value - step), value <= min, `Decrease ${label}`)}
      <Text variant="bodyStrong" tabular style={{ minWidth: 72, textAlign: 'center' }}>
        {format(value)}
      </Text>
      {btn('add', Math.min(max, value + step), value >= max, `Increase ${label}`)}
    </View>
  );
}
