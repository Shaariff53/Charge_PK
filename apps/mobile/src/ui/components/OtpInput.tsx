import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { makeStyles } from '../theme';
import { Text } from './Text';

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once when the last digit is entered (typed, pasted or autofilled). */
  onComplete?: (value: string) => void;
  length?: number;
  hasError?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

/**
 * One real text field drawn as separate digit cells. Using a single field (instead of one
 * field per digit) makes paste, SMS autofill on Android and iOS, and backspace behave normally.
 */
export const OtpInput: React.FC<OtpInputProps> = ({
  value,
  onChange,
  onComplete,
  length = 6,
  hasError = false,
  disabled = false,
  autoFocus = true,
}) => {
  const styles = useStyles();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (autoFocus && !disabled) {
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [autoFocus, disabled]);

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length && value.length !== length) onComplete?.(digits);
  };

  const activeIndex = Math.min(value.length, length - 1);

  return (
    <Pressable
      style={styles.row}
      onPress={() => inputRef.current?.focus()}
      accessible={false}
    >
      {Array.from({ length }, (_, i) => {
        const char = value[i] ?? '';
        const isActive = focused && !disabled && i === activeIndex;
        return (
          <View
            key={i}
            style={[
              styles.cell,
              char !== '' && styles.cellFilled,
              isActive && styles.cellActive,
              hasError && styles.cellError,
            ]}
          >
            <Text variant="title2" weight="semibold" tabular>
              {char}
            </Text>
            {isActive && char === '' ? <View style={styles.caret} /> : null}
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        maxLength={length}
        editable={!disabled}
        caretHidden
        style={styles.hiddenInput}
        accessibilityLabel={`Verification code, ${length} digits`}
      />
    </Pressable>
  );
};

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: t.space.sm,
    position: 'relative',
  },
  cell: {
    flex: 1,
    minWidth: 0,
    maxWidth: 54,
    height: 60,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    borderColor: t.colors.textTertiary,
  },
  cellActive: {
    borderColor: t.colors.primary,
    borderWidth: 2,
  },
  cellError: {
    borderColor: t.colors.danger,
    backgroundColor: t.colors.dangerSoft,
  },
  caret: {
    position: 'absolute',
    width: 2,
    height: 26,
    borderRadius: 1,
    backgroundColor: t.colors.primary,
  },
  // The real input covers the cells, invisible, so taps and paste go straight to it.
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
    color: 'transparent',
  },
}));
