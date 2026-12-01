import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme, type Theme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'solar';

export function badgeColors(t: Theme, tone: BadgeTone): { bg: string; fg: string } {
  const c = t.colors;
  switch (tone) {
    case 'primary':
      return { bg: c.primarySoft, fg: c.primarySoftText };
    case 'success':
      return { bg: c.successSoft, fg: c.success };
    case 'warning':
      return { bg: c.warningSoft, fg: c.warning };
    case 'danger':
      return { bg: c.dangerSoft, fg: c.danger };
    case 'info':
      return { bg: c.infoSoft, fg: c.info };
    case 'solar':
      return { bg: c.solarSoft, fg: c.solar };
    default:
      return { bg: c.surfaceMuted, fg: c.textSecondary };
  }
}

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
  /** A coloured dot before the label (status). */
  dot?: boolean;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

/** Status or attribute label. Colour is never the only signal: there is always text. */
export function Badge({ label, tone = 'neutral', icon, dot, size = 'sm', style }: BadgeProps) {
  const t = useTheme();
  const { bg, fg } = badgeColors(t, tone);
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: t.space.xs,
          paddingHorizontal: size === 'sm' ? t.space.sm : t.space.md,
          minHeight: size === 'sm' ? 24 : 30,
          borderRadius: t.radius.full,
          backgroundColor: bg,
        },
        style,
      ]}
    >
      {dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: fg }} /> : null}
      {icon ? <Icon name={icon} size={size === 'sm' ? 'xs' : 'sm'} color={fg} /> : null}
      <Text variant={size === 'sm' ? 'caption' : 'subhead'} weight="semibold" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
