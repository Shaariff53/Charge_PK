import React from 'react';
import { View } from 'react-native';
import type { Booking } from '@/types';
import { badgeColors, Icon, makeStyles, Row, Stack, Text, useTheme, type BadgeTone, type IconName } from '@/ui';

/** Icon in a tinted rounded square, used at the start of cards. */
export function IconTile({ icon, tone = 'primary', size = 44 }: { icon: IconName; tone?: BadgeTone; size?: number }) {
  const t = useTheme();
  const { bg, fg } = badgeColors(t, tone);
  return (
    <View style={{ width: size, height: size, borderRadius: t.radius.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size >= 44 ? 'md' : 'sm'} color={fg} />
    </View>
  );
}

/** Small uppercase label above a group of settings or details. */
export function GroupLabel({ children }: { children: string }) {
  const t = useTheme();
  return (
    <Text variant="overline" tone="secondary" accessibilityRole="header" style={{ paddingHorizontal: t.space.xs }}>
      {children}
    </Text>
  );
}

/** Label on the left, value on the right; wraps cleanly when the value is long. */
export function DetailRow({ icon, label, value, selectable }: { icon?: IconName; label: string; value: string; selectable?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.detailRow}>
      <Row gap="sm" style={styles.detailLabel}>
        {icon ? <Icon name={icon} size="sm" tone="tertiary" /> : null}
        <Text variant="callout" tone="secondary">
          {label}
        </Text>
      </Row>
      <Text variant="callout" weight="medium" align="right" style={styles.detailValue} selectable={selectable}>
        {value}
      </Text>
    </View>
  );
}

/** One line of a price breakdown. Money always uses tabular figures. */
export function PriceRow({
  label,
  hint,
  value,
  strong,
  tone,
}: {
  label: string;
  hint?: string;
  value: string;
  strong?: boolean;
  tone?: 'success' | 'danger';
}) {
  return (
    <Row gap="md" align="flex-start" justify="space-between">
      <Stack flex={1} gap="xxs">
        <Text variant={strong ? 'bodyStrong' : 'callout'} tone={strong ? 'default' : 'secondary'}>
          {label}
        </Text>
        {hint ? (
          <Text variant="footnote" tone="tertiary">
            {hint}
          </Text>
        ) : null}
      </Stack>
      <Text variant={strong ? 'title3' : 'callout'} weight={strong ? 'bold' : 'medium'} tone={tone ?? 'default'} tabular>
        {value}
      </Text>
    </Row>
  );
}

type StepState = 'done' | 'current' | 'upcoming' | 'stopped';

/** Requested → Confirmed → Charging → Completed, or where the booking stopped. */
export function StatusTimeline({ booking }: { booking: Booking }) {
  const t = useTheme();
  const styles = useStyles();
  const order = ['pending', 'approved', 'active', 'completed'] as const;
  const labels = ['Requested', 'Confirmed', 'Charging', 'Completed'];

  let steps: { label: string; state: StepState }[];
  const stopAt = (index: number, label: string) =>
    labels.slice(0, index).map((l) => ({ label: l, state: 'done' as StepState })).concat({ label, state: 'stopped' });

  switch (booking.status) {
    case 'cancelled':
      steps = stopAt(1, 'Cancelled');
      break;
    case 'rejected':
      steps = stopAt(1, 'Declined');
      break;
    case 'no_show':
      steps = stopAt(2, 'No-show');
      break;
    case 'disputed':
      steps = stopAt(3, 'Reported');
      break;
    default: {
      const current = order.indexOf(booking.status as (typeof order)[number]);
      steps = labels.map((label, i) => ({
        label,
        state: i < current || booking.status === 'completed' ? 'done' : i === current ? 'current' : 'upcoming',
      }));
    }
  }

  const doneCount = steps.filter((s) => s.state === 'done').length;
  const summary = `Progress: ${steps.map((s) => `${s.label} ${s.state === 'done' ? 'done' : s.state === 'current' ? 'in progress' : s.state === 'stopped' ? '' : 'not yet'}`).join(', ')}`;

  return (
    <View style={styles.timeline} accessible accessibilityLabel={summary}>
      {steps.map((s, i) => {
        const lineLeft = i === 0 ? 'transparent' : i <= doneCount ? t.colors.successSolid : t.colors.border;
        const lineRight = i === steps.length - 1 ? 'transparent' : i < doneCount ? t.colors.successSolid : t.colors.border;
        return (
          <View key={s.label} style={styles.step}>
            <View style={styles.track}>
              <View style={[styles.line, { backgroundColor: lineLeft }]} />
              <StepDot state={s.state} />
              <View style={[styles.line, { backgroundColor: lineRight }]} />
            </View>
            <Text
              variant="caption"
              align="center"
              tone={s.state === 'upcoming' ? 'tertiary' : s.state === 'stopped' ? 'danger' : 'default'}
              weight={s.state === 'current' || s.state === 'stopped' ? 'semibold' : 'medium'}
              numberOfLines={1}
            >
              {s.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function StepDot({ state }: { state: StepState }) {
  const t = useTheme();
  const base = { width: 24, height: 24, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const };
  if (state === 'done')
    return (
      <View style={[base, { backgroundColor: t.colors.successSoft, borderWidth: 2, borderColor: t.colors.successSolid }]}>
        <Icon name="checkmark" size={14} tone="success" />
      </View>
    );
  if (state === 'stopped')
    return (
      <View style={[base, { backgroundColor: t.colors.dangerSoft, borderWidth: 2, borderColor: t.colors.danger }]}>
        <Icon name="close" size={14} tone="danger" />
      </View>
    );
  if (state === 'current')
    return (
      <View style={[base, { backgroundColor: t.colors.primarySoft, borderWidth: 2, borderColor: t.colors.primary }]}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.colors.primary }} />
      </View>
    );
  return <View style={[base, { borderWidth: 2, borderColor: t.colors.borderStrong }]} />;
}

const useStyles = makeStyles((t) => ({
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: t.space.lg,
    paddingVertical: t.space.xs,
  },
  detailLabel: { flexShrink: 0, minHeight: 22 },
  detailValue: { flex: 1 },
  timeline: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center', gap: t.space.sm },
  track: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  line: { flex: 1, height: 2 },
}));
