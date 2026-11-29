import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';

export interface StepperProps {
  label?: string;
  value: number;
  onChange: (newValue: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  prefix?: string;
  style?: StyleProp<ViewStyle>;
}

export const Stepper: React.FC<StepperProps> = ({
  label,
  value,
  onChange,
  min = 1,
  max = 100,
  step = 1,
  unit,
  prefix,
  style,
}) => {
  const canDecrement = value > min;
  const canIncrement = value < max;

  const handleDecrement = () => {
    if (canDecrement) {
      onChange(Math.max(min, +(value - step).toFixed(2)));
    }
  };

  const handleIncrement = () => {
    if (canIncrement) {
      onChange(Math.min(max, +(value + step).toFixed(2)));
    }
  };

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={[styles.btn, !canDecrement && styles.btnDisabled]}
          onPress={handleDecrement}
          disabled={!canDecrement}
          accessibilityRole="button"
          accessibilityLabel="Decrease value"
        >
          <Ionicons
            name="remove"
            size={20}
            color={canDecrement ? THEME.colors.textPrimary : THEME.colors.textMuted}
          />
        </TouchableOpacity>

        <View style={styles.valueDisplay}>
          <Text style={styles.valueText}>
            {prefix}
            {value} {unit ? <Text style={styles.unitText}>{unit}</Text> : null}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.btn, !canIncrement && styles.btnDisabled]}
          onPress={handleIncrement}
          disabled={!canIncrement}
          accessibilityRole="button"
          accessibilityLabel="Increase value"
        >
          <Ionicons
            name="add"
            size={20}
            color={canIncrement ? THEME.colors.primary : THEME.colors.textMuted}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    padding: 4,
  },
  btn: {
    width: 44,
    height: 44,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.shadows.card,
  },
  btnDisabled: {
    opacity: 0.4,
    elevation: 0,
  },
  valueDisplay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  unitText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
});
