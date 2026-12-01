import React from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import type { TextTone } from './Text';

export interface IconButtonProps {
  icon: IconName;
  /** Required: icon-only controls must say what they do. */
  accessibilityLabel: string;
  onPress?: () => void;
  variant?: 'plain' | 'tonal' | 'outline' | 'filled';
  tone?: TextTone;
  /** Visual diameter. The touch area is always at least 48. */
  size?: 36 | 40 | 44 | 48;
  disabled?: boolean;
  selected?: boolean;
  /** Small count or dot on the corner, e.g. unread notifications. */
  badge?: number | boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'plain',
  tone = 'default',
  size = 44,
  disabled,
  selected,
  badge,
  style,
}: IconButtonProps) {
  const t = useTheme();
  const slop = Math.max(0, (t.touchTarget - size) / 2);
  const bg = {
    plain: 'transparent',
    tonal: t.colors.surfaceMuted,
    outline: t.colors.surface,
    filled: t.colors.primary,
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? t.colors.pressed : bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: t.colors.border,
          opacity: disabled ? 0.45 : 1,
        },
        variant === 'outline' && t.elevation(1),
        style,
      ]}
    >
      <Icon name={icon} size="md" tone={variant === 'filled' ? 'onPrimary' : tone} />
      {badge ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            minWidth: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: t.colors.danger,
            borderWidth: 1.5,
            borderColor: t.colors.surface,
          }}
        />
      ) : null}
    </Pressable>
  );
}
