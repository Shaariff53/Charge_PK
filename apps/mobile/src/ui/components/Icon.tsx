import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import type { iconSize as IconSizes } from '../tokens';
import { toneColor, type TextTone } from './Text';

export type IconName = keyof typeof Ionicons.glyphMap;

export interface IconProps {
  name: IconName;
  size?: keyof typeof IconSizes | number;
  tone?: TextTone;
  /** Explicit colour; prefer `tone`. */
  color?: string;
  /**
   * Give a label only when the icon carries meaning on its own (no text next to it).
   * Without a label the icon is hidden from screen readers as decoration.
   */
  label?: string;
}

/** One icon family (Ionicons, outline style for UI, filled only for selected states). */
export function Icon({ name, size = 'md', tone = 'default', color, label }: IconProps) {
  const theme = useTheme();
  const px = typeof size === 'number' ? size : theme.iconSize[size];
  return (
    <Ionicons
      name={name}
      size={px}
      color={color ?? toneColor(theme, tone)}
      accessibilityLabel={label}
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    />
  );
}
