import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, TouchableOpacity } from 'react-native';
import { THEME } from '@/theme';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'elevated' | 'outline' | 'flat' | 'gradient-emerald' | 'solar';
  onPress?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'elevated',
  onPress,
  padding = 'md',
}) => {
  const getPaddingStyle = () => {
    switch (padding) {
      case 'none':
        return { padding: 0 };
      case 'sm':
        return { padding: 10 };
      case 'lg':
        return { padding: 20 };
      case 'md':
      default:
        return { padding: 16 };
    }
  };

  const getVariantStyle = () => {
    switch (variant) {
      case 'outline':
        return styles.outline;
      case 'flat':
        return styles.flat;
      case 'gradient-emerald':
        return styles.gradientEmerald;
      case 'solar':
        return styles.solar;
      case 'elevated':
      default:
        return styles.elevated;
    }
  };

  const content = (
    <View style={[styles.base, getVariantStyle(), getPaddingStyle(), style]}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  base: {
    borderRadius: THEME.radii.lg,
    width: '100%',
    marginBottom: 14,
  },
  elevated: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  outline: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
  },
  flat: {
    backgroundColor: THEME.colors.surfaceVariant,
  },
  gradientEmerald: {
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    ...THEME.shadows.elevated,
  },
  solar: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
});
