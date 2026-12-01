import React from 'react';
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const HEIGHT: Record<ButtonSize, number> = { sm: 40, md: 48, lg: 56 };

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const t = useTheme();
  const styles = useStyles();
  const inactive = disabled || loading;

  const fg = {
    primary: t.colors.textOnPrimary,
    secondary: t.colors.primarySoftText,
    outline: t.colors.text,
    ghost: t.colors.primary,
    danger: t.isDark ? t.colors.background : t.colors.textOnDark,
  }[variant];

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      // A small button still gets a full-size touch area.
      hitSlop={size === 'sm' ? 4 : undefined}
      style={({ pressed }) => [
        styles.base,
        { minHeight: HEIGHT[size], paddingHorizontal: size === 'sm' ? t.space.md : t.space.xl },
        styles[variant],
        pressed && !inactive && styles[`${variant}Pressed` as const],
        inactive && styles.disabled,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={size === 'sm' ? 'sm' : 'md'} color={fg} /> : null}
          <Text variant={size === 'sm' ? 'subhead' : 'label'} weight="semibold" style={{ color: fg }} numberOfLines={1}>
            {title}
          </Text>
          {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 'sm' : 'md'} color={fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  base: {
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
  },
  fullWidth: { alignSelf: 'stretch' },
  primary: { backgroundColor: t.colors.primary },
  primaryPressed: { backgroundColor: t.colors.primaryPressed },
  secondary: { backgroundColor: t.colors.primarySoft },
  secondaryPressed: { opacity: 0.8 },
  outline: { backgroundColor: t.colors.surface, borderColor: t.colors.borderStrong },
  outlinePressed: { backgroundColor: t.colors.pressed },
  ghost: { backgroundColor: 'transparent' },
  ghostPressed: { backgroundColor: t.colors.pressed },
  danger: { backgroundColor: t.colors.danger },
  dangerPressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
}));
