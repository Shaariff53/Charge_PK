import React from 'react';
import { TextField, type TextFieldProps } from './TextField';

export interface PhoneFieldProps extends Omit<TextFieldProps, 'value' | 'onChangeText' | 'prefix' | 'keyboardType'> {
  /** The 10 national digits after +92, e.g. "3001234567". */
  value: string;
  onChangeDigits: (digits: string) => void;
}

/** "3001234567" -> "300 1234567" */
function display(digits: string): string {
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

/**
 * Pakistani mobile number with a fixed +92 prefix. Accepts typing or pasting in any common
 * form (0300…, +92 300…, 0092…) and keeps only the 10 national digits.
 */
export function PhoneField({ value, onChangeDigits, label, ...rest }: PhoneFieldProps) {
  const handleChange = (text: string) => {
    let digits = text.replace(/\D/g, '');
    if (digits.startsWith('0092')) digits = digits.slice(4);
    else if (digits.startsWith('92') && digits.length > 10) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = digits.slice(1);
    onChangeDigits(digits.slice(0, 10));
  };

  return (
    <TextField
      {...rest}
      label={label}
      prefix="+92"
      value={display(value)}
      onChangeText={handleChange}
      keyboardType="phone-pad"
      inputMode="tel"
      autoComplete="tel"
      textContentType="telephoneNumber"
      placeholder="300 1234567"
      maxLength={14}
    />
  );
}
