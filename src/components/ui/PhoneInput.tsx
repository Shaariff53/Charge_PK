import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import { THEME } from '@/theme';

export interface PhoneInputProps extends Omit<TextInputProps, 'onChangeText'> {
  label?: string;
  value: string;
  onChangeText: (formattedPhone: string) => void;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  label = 'MOBILE PHONE NUMBER',
  value,
  onChangeText,
  error,
  containerStyle,
  ...props
}) => {
  const hasError = !!error;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.container,
          hasError && styles.containerError,
        ]}
      >
        <View style={styles.prefixGroup}>
          <Text style={styles.flag}>🇵🇰</Text>
          <Text style={styles.prefixText}>+92</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="300 9876543"
          placeholderTextColor={THEME.colors.textMuted}
          keyboardType="phone-pad"
          value={value}
          onChangeText={onChangeText}
          maxLength={12}
          {...props}
        />
      </View>
      {hasError && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    minHeight: 48,
    overflow: 'hidden',
  },
  containerError: {
    borderColor: THEME.colors.error,
    backgroundColor: THEME.colors.errorBg,
  },
  prefixGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 48,
    backgroundColor: THEME.colors.surface,
    borderRightWidth: 1,
    borderRightColor: THEME.colors.border,
  },
  flag: {
    fontSize: 16,
  },
  prefixText: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 11,
    color: THEME.colors.error,
    marginTop: 4,
    fontWeight: '600',
  },
});
