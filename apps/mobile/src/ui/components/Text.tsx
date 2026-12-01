import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { useTheme, type Theme } from '../theme';
import type { FontWeightName, TextVariant } from '../tokens';

export type TextTone =
  | 'default'
  | 'secondary'
  | 'tertiary'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'solar'
  | 'onPrimary'
  | 'onDark';

export function toneColor(theme: Theme, tone: TextTone): string {
  const c = theme.colors;
  switch (tone) {
    case 'secondary':
      return c.textSecondary;
    case 'tertiary':
      return c.textTertiary;
    case 'primary':
      return c.primary;
    case 'success':
      return c.success;
    case 'warning':
      return c.warning;
    case 'danger':
      return c.danger;
    case 'solar':
      return c.solar;
    case 'onPrimary':
      return c.textOnPrimary;
    case 'onDark':
      return c.textOnDark;
    default:
      return c.text;
  }
}

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: TextTone;
  /** Override the variant's weight. */
  weight?: FontWeightName;
  align?: TextStyle['textAlign'];
  /** Equal-width digits, for prices, timers and counters. */
  tabular?: boolean;
}

/** All text in the app goes through this component, so fonts, Urdu and dark mode just work. */
export function Text({ variant = 'body', tone = 'default', weight, align, tabular, style, ...rest }: TextProps) {
  const theme = useTheme();
  return (
    <RNText
      {...rest}
      style={[
        theme.text[variant],
        { color: toneColor(theme, tone) },
        weight ? { fontFamily: theme.font(weight) } : null,
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}
