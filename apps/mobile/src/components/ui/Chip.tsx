import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { THEME } from '@/theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  count?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  variant?: 'filter' | 'city' | 'pill';
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  icon,
  count,
  style,
  textStyle,
  variant = 'filter',
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.base,
        variant === 'city' && styles.cityBase,
        variant === 'pill' && styles.pillBase,
        selected && (variant === 'city' ? styles.citySelected : styles.filterSelected),
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {icon && <View style={styles.iconWrap}>{icon}</View>}
      <Text
        style={[
          styles.text,
          variant === 'city' && styles.cityText,
          selected && (variant === 'city' ? styles.cityTextSelected : styles.filterTextSelected),
          textStyle,
        ]}
      >
        {label}
      </Text>
      {typeof count === 'number' && (
        <View style={[styles.countBadge, selected && styles.countBadgeSelected]}>
          <Text style={[styles.countText, selected && styles.countTextSelected]}>
            {count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    minHeight: 44, // Touch target guideline
  },
  cityBase: {
    borderRadius: THEME.radii.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: THEME.colors.surfaceVariant,
    borderColor: 'transparent',
  },
  pillBase: {
    borderRadius: THEME.radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterSelected: {
    backgroundColor: THEME.colors.primaryMint,
    borderColor: THEME.colors.primary,
  },
  citySelected: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  iconWrap: {
    marginRight: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  cityText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  filterTextSelected: {
    color: THEME.colors.primary,
    fontWeight: '800',
  },
  cityTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceDim,
  },
  countBadgeSelected: {
    backgroundColor: THEME.colors.primary,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  countTextSelected: {
    color: '#FFFFFF',
  },
});
