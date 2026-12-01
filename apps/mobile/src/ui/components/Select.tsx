import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface SelectOption<T extends string | number = string> {
  label: string;
  value: T;
  description?: string;
  icon?: IconName;
}

export interface SelectProps<T extends string | number = string> {
  label: string;
  value: T | null | undefined;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  helper?: string;
  error?: string | null;
  /** Title of the sheet, defaults to the label. */
  sheetTitle?: string;
}

/** A field that opens a bottom sheet of options. */
export function Select<T extends string | number = string>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Choose…',
  helper,
  error,
  sheetTitle,
}: SelectProps<T>) {
  const t = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.wrapper}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? 'not chosen'}`}
        accessibilityHint="Opens a list of options"
        style={({ pressed }) => [styles.field, error ? styles.fieldError : null, pressed && { backgroundColor: t.colors.surfaceMuted }]}
      >
        {selected?.icon ? <Icon name={selected.icon} size="md" tone="secondary" /> : null}
        <Text variant="body" tone={selected ? 'default' : 'tertiary'} style={styles.value} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <Icon name="chevron-down" size="md" tone="secondary" />
      </Pressable>
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Icon name="alert-circle" size="sm" tone="danger" />
          <Text variant="footnote" tone="danger" style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text variant="footnote" tone="tertiary" style={styles.below}>
          {helper}
        </Text>
      ) : null}

      <Sheet visible={open} onClose={() => setOpen(false)} title={sheetTitle ?? label}>
        <View accessibilityRole="radiogroup">
          {options.map((o) => {
            const isSelected = o.value === value;
            return (
              <Pressable
                key={String(o.value)}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                style={({ pressed }) => [styles.option, isSelected && styles.optionSelected, pressed && { backgroundColor: t.colors.pressed }]}
              >
                {o.icon ? <Icon name={o.icon} size="md" tone={isSelected ? 'primary' : 'secondary'} /> : null}
                <View style={styles.optionText}>
                  <Text variant="body" weight={isSelected ? 'semibold' : 'regular'}>
                    {o.label}
                  </Text>
                  {o.description ? (
                    <Text variant="footnote" tone="secondary">
                      {o.description}
                    </Text>
                  ) : null}
                </View>
                {isSelected ? <Icon name="checkmark-circle" size="lg" tone="primary" /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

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
  fieldError: { borderColor: t.colors.danger },
  value: { flex: 1 },
  below: { marginTop: t.space.sm },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs, marginTop: t.space.sm },
  errorText: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 56,
    paddingHorizontal: t.space.md,
    paddingVertical: t.space.md,
    borderRadius: t.radius.md,
  },
  optionSelected: { backgroundColor: t.colors.primarySoft },
  optionText: { flex: 1, gap: t.space.xxs },
}));
