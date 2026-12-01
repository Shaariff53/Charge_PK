import React, { forwardRef, useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /** Always visible above the field. Do not rely on the placeholder as the label. */
  label: string;
  /** Shown under the field. Replaced by the error when there is one. */
  helper?: string;
  error?: string | null;
  icon?: IconName;
  /** Element at the end of the field, e.g. a unit ("kW") or an IconButton. */
  trailing?: React.ReactNode;
  /** Text fixed before the input, e.g. "+92". */
  prefix?: string;
  optional?: boolean;
}

export const TextField = forwardRef<React.ComponentRef<typeof TextInput>, TextFieldProps>(function TextField(
  { label, helper, error, icon, trailing, prefix, optional, editable = true, multiline, onFocus, onBlur, ...input },
  ref
) {
  const t = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const hasError = !!error;

  return (
    <View style={styles.wrapper}>
      <Text variant="label" tone="default" style={styles.label}>
        {label}
        {optional ? <Text variant="footnote" tone="tertiary">{'  (optional)'}</Text> : null}
      </Text>
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          hasError && styles.fieldError,
          !editable && styles.fieldDisabled,
        ]}
      >
        {icon ? <Icon name={icon} size="md" tone={hasError ? 'danger' : 'tertiary'} /> : null}
        {prefix ? (
          <Text variant="body" tone="secondary" weight="medium">
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={ref}
          {...input}
          editable={editable}
          multiline={multiline}
          placeholderTextColor={t.colors.textTertiary}
          selectionColor={t.colors.primary}
          accessibilityLabel={input.accessibilityLabel ?? label}
          accessibilityHint={hasError ? error ?? undefined : helper}
          aria-invalid={hasError}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, t.text.body, { color: t.colors.text }, multiline && styles.inputMultiline]}
        />
        {trailing}
      </View>
      {hasError ? (
        <View style={styles.messageRow} accessibilityLiveRegion="polite">
          <Icon name="alert-circle" size="sm" tone="danger" />
          <Text variant="footnote" tone="danger" style={styles.message}>
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text variant="footnote" tone="tertiary" style={styles.helper}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
});

const useStyles = makeStyles((t) => ({
  wrapper: { alignSelf: 'stretch' },
  label: { marginBottom: t.space.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    minHeight: 52,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  fieldMultiline: { alignItems: 'flex-start', paddingVertical: t.space.md, minHeight: 112 },
  fieldFocused: { borderColor: t.colors.primary, borderWidth: 2, paddingHorizontal: t.space.lg - 1 },
  fieldError: { borderColor: t.colors.danger },
  fieldDisabled: { backgroundColor: t.colors.surfaceMuted },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: t.space.md,
    // Remove the browser's own focus outline; the field border shows focus instead.
    outlineStyle: 'none',
  } as object,
  inputMultiline: { minHeight: 88, textAlignVertical: 'top', paddingVertical: 0 },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs, marginTop: t.space.sm },
  message: { flex: 1 },
  helper: { marginTop: t.space.sm },
}));
