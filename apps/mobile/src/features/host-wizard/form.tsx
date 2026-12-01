/**
 * Small form building blocks for the listing wizard that the UI kit does not have yet:
 * a field label, inline error, grouped settings card, switch row, checkbox row, choice tiles,
 * notice banner and the error-anchor context used to scroll to the first invalid field.
 */
import React, { createContext, useContext } from 'react';
import { Pressable, View } from 'react-native';
import {
  Card,
  Divider,
  Icon,
  Stack,
  Switch,
  Text,
  badgeColors,
  makeStyles,
  useTheme,
  type BadgeTone,
  type IconName,
} from '@/ui';
import type { ChargerListingDraft } from '@/types';
import type { FieldErrors } from './validation';

/* ---------- Context shared by every step ---------- */

/** Anything we can measure (and maybe focus) to bring an invalid field into view. */
export interface AnchorTarget {
  measureLayout?: (...args: never[]) => void;
  focus?: () => void;
}

export interface WizardFormValue {
  errors: FieldErrors;
  /** Ref callback that registers where a field is, so Continue can scroll to the first error. */
  anchor: (name: string) => (node: unknown) => void;
  goToStep: (step: number) => void;
}

export const WizardFormContext = createContext<WizardFormValue>({
  errors: {},
  anchor: () => () => undefined,
  goToStep: () => undefined,
});

export const useWizardForm = () => useContext(WizardFormContext);

export interface StepProps {
  draft: ChargerListingDraft;
  update: (patch: Partial<ChargerListingDraft>) => void;
}

/* ---------- Text pieces ---------- */

export function StepHeading({ title, helper }: { title: string; helper: string }) {
  return (
    <Stack gap="xs">
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="callout" tone="secondary">
        {helper}
      </Text>
    </Stack>
  );
}

/** Same look as the label above a TextField, for controls that have no label of their own. */
export function FieldLabel({ label, helper, trailing }: { label: string; helper?: string; trailing?: React.ReactNode }) {
  return (
    <Stack gap="xxs">
      <Stack row align="center" justify="space-between" gap="sm">
        <Text variant="label" style={{ flexShrink: 1 }}>
          {label}
        </Text>
        {trailing}
      </Stack>
      {helper ? (
        <Text variant="footnote" tone="secondary">
          {helper}
        </Text>
      ) : null}
    </Stack>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4 }} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <View style={{ paddingTop: 1 }}>
        <Icon name="alert-circle" size="sm" tone="danger" />
      </View>
      <Text variant="footnote" tone="danger" style={{ flex: 1 }}>
        {message}
      </Text>
    </View>
  );
}

export function FieldHint({ children, tone = 'tertiary' }: { children: React.ReactNode; tone?: 'tertiary' | 'secondary' | 'warning' }) {
  return (
    <Text variant="footnote" tone={tone}>
      {children}
    </Text>
  );
}

/** A titled group of fields inside a step. */
export function FormGroup({ title, description, children }: { title?: string; description?: string; children: React.ReactNode }) {
  return (
    <Stack gap="lg">
      {title ? (
        <Stack gap="xxs">
          <Text variant="title3" accessibilityRole="header">
            {title}
          </Text>
          {description ? (
            <Text variant="footnote" tone="secondary">
              {description}
            </Text>
          ) : null}
        </Stack>
      ) : null}
      {children}
    </Stack>
  );
}

/* ---------- Grouped rows ---------- */

/** Card of rows separated by hairlines, like a settings list. */
export function RowsCard({ children, invalid }: { children: React.ReactNode; invalid?: boolean }) {
  const t = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <Card padding="none" style={[{ overflow: 'hidden' }, invalid ? { borderColor: t.colors.danger } : null]}>
      {items.map((child, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <Divider inset={t.space.lg} /> : null}
          {child}
        </React.Fragment>
      ))}
    </Card>
  );
}

function LeadingIcon({ icon, tone = 'neutral' }: { icon: IconName; tone?: BadgeTone }) {
  const t = useTheme();
  const c = badgeColors(t, tone);
  return (
    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size="md" color={c.fg} />
    </View>
  );
}

export interface SwitchRowProps {
  title: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  icon?: IconName;
  iconTone?: BadgeTone;
}

/**
 * The whole row toggles, not just the small switch. Screen readers and the keyboard use the
 * switch itself (it carries the label); pointer and touch input go to the row, so one tap
 * toggles exactly once.
 */
export function SwitchRow({ title, description, value, onChange, icon, iconTone }: SwitchRowProps) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessible={false}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.pressed }]}
    >
      {icon ? <LeadingIcon icon={icon} tone={iconTone} /> : null}
      <View style={styles.rowText}>
        <Text variant="body" weight="medium">
          {title}
        </Text>
        {description ? (
          <Text variant="footnote" tone="secondary">
            {description}
          </Text>
        ) : null}
      </View>
      <View pointerEvents="none">
        <Switch value={value} onValueChange={onChange} accessibilityLabel={description ? `${title}. ${description}` : title} />
      </View>
    </Pressable>
  );
}

export interface CheckRowProps {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}

/** Checkbox with a title and explanation, for declarations the host must confirm. */
export function CheckRow({ title, description, checked, onChange, error }: CheckRowProps) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityLabel={title}
      accessibilityHint={error ?? description}
      accessibilityState={{ checked }}
      style={({ pressed }) => [styles.row, styles.rowTop, pressed && { backgroundColor: t.colors.pressed }]}
    >
      <View
        style={[
          styles.checkbox,
          checked && { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
          !checked && error ? { borderColor: t.colors.danger } : null,
        ]}
      >
        {checked ? <Icon name="checkmark" size="sm" tone="onPrimary" /> : null}
      </View>
      <View style={styles.rowText}>
        <Text variant="body" weight="medium">
          {title}
        </Text>
        {description ? (
          <Text variant="footnote" tone="secondary">
            {description}
          </Text>
        ) : null}
        {error ? (
          <View style={{ marginTop: t.space.xs }}>
            <FieldError message={error} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/* ---------- Choice tiles ---------- */

export interface ChoiceTilesProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; icon: IconName }[];
  onChange: (value: T) => void;
}

/** Single choice shown as a grid of tiles, for four or more options with icons. */
export function ChoiceTiles<T extends string>({ label, value, options, onChange }: ChoiceTilesProps<T>) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.tiles}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: selected }}
            style={({ pressed }) => [
              styles.tile,
              selected && styles.tileSelected,
              pressed && !selected && { backgroundColor: t.colors.surfaceMuted },
            ]}
          >
            <Icon name={o.icon} size="md" tone={selected ? 'primary' : 'secondary'} />
            <Text variant="subhead" weight={selected ? 'semibold' : 'medium'} style={{ flex: 1, color: selected ? t.colors.primarySoftText : t.colors.text }} numberOfLines={1}>
              {o.label}
            </Text>
            {selected ? <Icon name="checkmark-circle" size="md" tone="primary" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Notice ---------- */

export function Notice({
  icon,
  tone = 'info',
  title,
  children,
  action,
}: {
  icon: IconName;
  tone?: BadgeTone;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const t = useTheme();
  const c = badgeColors(t, tone);
  return (
    <View style={{ flexDirection: 'row', gap: t.space.md, padding: t.space.lg, borderRadius: t.radius.md, backgroundColor: c.bg }}>
      <View style={{ paddingTop: 2 }}>
        <Icon name={icon} size="md" color={c.fg} />
      </View>
      <View style={{ flex: 1, gap: t.space.xs }}>
        {title ? (
          <Text variant="subhead" weight="semibold">
            {title}
          </Text>
        ) : null}
        <Text variant="footnote" tone="secondary">
          {children}
        </Text>
        {action}
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 64,
    paddingVertical: t.space.md,
    paddingHorizontal: t.space.lg,
  },
  rowTop: { alignItems: 'flex-start' },
  rowText: { flex: 1, gap: t.space.xxs },
  checkbox: {
    width: 24,
    height: 24,
    marginTop: 1,
    borderRadius: t.radius.xs,
    borderWidth: 2,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    minHeight: 52,
    paddingHorizontal: t.space.md,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  tileSelected: {
    borderColor: t.colors.primary,
    borderWidth: 2,
    paddingHorizontal: t.space.md - 1,
    backgroundColor: t.colors.primarySoft,
  },
}));
