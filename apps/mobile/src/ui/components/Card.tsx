import React from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import type { space as Space } from '../tokens';

export interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  /** elevated: shadow (light) / raised surface (dark). outlined: border only. filled: quiet muted fill. */
  variant?: 'elevated' | 'outlined' | 'filled';
  padding?: keyof typeof Space;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Card({
  children,
  onPress,
  variant = 'outlined',
  padding = 'lg',
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: CardProps) {
  const t = useTheme();
  const base: ViewStyle = {
    borderRadius: t.radius.lg,
    padding: t.space[padding],
    backgroundColor:
      variant === 'filled' ? t.colors.surfaceMuted : variant === 'elevated' && t.isDark ? t.colors.surfaceRaised : t.colors.surface,
    borderWidth: variant === 'filled' ? 0 : 1,
    borderColor: variant === 'elevated' && !t.isDark ? 'transparent' : t.colors.border,
    ...(variant === 'elevated' ? t.elevation(1) : null),
  };

  if (!onPress) {
    return (
      <View testID={testID} style={[base, style]}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [base, pressed && { backgroundColor: t.colors.surfaceMuted }, style]}
    >
      {children}
    </Pressable>
  );
}
