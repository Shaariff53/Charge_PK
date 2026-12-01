import React, { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useUpdateBookingStatus } from '@/hooks/useBookings';
import { formatPaisa, type Booking } from '@/types';
import {
  Avatar,
  Button,
  Card,
  Icon,
  makeStyles,
  Row,
  Sheet,
  Stack,
  Text,
  useConfirm,
  useTheme,
  useToast,
  type IconName,
} from '@/ui';
import { AppHaptics } from '@/utils/haptics';
import {
  bookingDay,
  bookingMoney,
  bookingTime,
  commissionPercent,
  DECLINE_REASONS,
  driverName,
  durationLabel,
  PAYMENT_LABEL,
  splitVehicle,
} from './format';

/* ---------- Small pieces ---------- */

/** Icon + short fact, e.g. "Today, 20:00 – 22:30". */
export function Fact({ icon, label, tone = 'secondary' }: { icon: IconName; label: string; tone?: 'secondary' | 'primary' }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
      <Icon name={icon} size="sm" tone={tone === 'primary' ? 'primary' : 'tertiary'} />
      <Text variant="subhead" tone="secondary" tabular>
        {label}
      </Text>
    </View>
  );
}

/* ---------- Request card ---------- */

export interface RequestCardProps {
  booking: Booking;
  onApprove: (b: Booking) => void;
  onDecline: (b: Booking) => void;
  busy?: boolean;
  /** Hide the fee breakdown (dashboard preview). */
  compact?: boolean;
}

/** A booking request waiting for the host, with the host's earnings and both answers on the card. */
export function RequestCard({ booking: b, onApprove, onDecline, busy, compact }: RequestCardProps) {
  const styles = useStyles();
  const name = driverName(b);
  const { model, plate } = splitVehicle(b.vehicleName);
  const money = bookingMoney(b);

  return (
    <Card variant="elevated" padding="lg">
      <Stack gap="md">
        <Row gap="md" align="flex-start">
          <Avatar name={name} size={44} />
          <Stack flex={1} gap="xxs">
            <Text variant="bodyStrong" numberOfLines={1}>
              {name}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              {model}
              {plate ? ` · ${plate}` : ''}
            </Text>
          </Stack>
        </Row>

        <Stack gap="xs">
          <Fact icon="calendar-outline" label={`${bookingDay(b)}, ${bookingTime(b)} · ${durationLabel(b.durationHours)}`} />
          <Fact icon="flash-outline" label={`About ${b.estimatedKwh} kWh · paid by ${PAYMENT_LABEL[b.paymentMethod] ?? b.paymentMethod}`} />
        </Stack>

        <View style={styles.earn}>
          {!compact ? (
            <>
              <Row justify="space-between" gap="md">
                <Text variant="footnote" tone="secondary">
                  Driver pays
                </Text>
                <Text variant="footnote" tone="secondary" tabular>
                  {formatPaisa(money.gross)}
                </Text>
              </Row>
              <Row justify="space-between" gap="md">
                <Text variant="footnote" tone="secondary">
                  Charge.pk fee ({commissionPercent}%)
                </Text>
                <Text variant="footnote" tone="secondary" tabular>
                  − {formatPaisa(money.fee)}
                </Text>
              </Row>
              <View style={styles.earnRule} />
            </>
          ) : null}
          <Row justify="space-between" gap="md">
            <Text variant="subhead" weight="semibold">
              You earn
            </Text>
            <Text variant="title2" tone="success" tabular accessibilityLabel={`You earn ${formatPaisa(money.net)}`}>
              {formatPaisa(money.net)}
            </Text>
          </Row>
        </View>

        {!compact ? (
          <Row gap="xs" align="flex-start">
            <Icon name="hourglass-outline" size="sm" tone="warning" />
            <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
              Unanswered requests expire after 2 hours and the driver is refunded.
            </Text>
          </Row>
        ) : null}

        <Row gap="sm">
          <Button
            title="Decline"
            variant="outline"
            onPress={() => onDecline(b)}
            disabled={busy}
            style={{ flex: 1 }}
            accessibilityLabel={`Decline request from ${name}`}
          />
          <Button
            title="Approve"
            icon="checkmark"
            onPress={() => onApprove(b)}
            loading={busy}
            style={{ flex: 1 }}
            accessibilityLabel={`Approve request from ${name}`}
          />
        </Row>
      </Stack>
    </Card>
  );
}

/* ---------- Decline sheet ---------- */

interface DeclineSheetProps {
  booking: Booking | null;
  reason: string;
  onReason: (r: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}

export function DeclineSheet({ booking, reason, onReason, onClose, onConfirm, loading }: DeclineSheetProps) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <Sheet
      visible={!!booking}
      onClose={onClose}
      title="Decline this request?"
      subtitle={booking ? `${driverName(booking)} · ${bookingDay(booking)}, ${bookingTime(booking)}` : undefined}
      footer={
        <>
          <Button title="Decline request" variant="danger" fullWidth loading={loading} onPress={onConfirm} />
          <Button title="Keep request" variant="ghost" fullWidth disabled={loading} onPress={onClose} />
        </>
      }
    >
      <Text variant="callout" tone="secondary">
        Choose a reason. The driver is told right away and gets a full refund.
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Reason for declining" style={{ gap: t.space.xs }}>
        {DECLINE_REASONS.map((r) => {
          const selected = r === reason;
          return (
            <Pressable
              key={r}
              onPress={() => onReason(r)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && { backgroundColor: t.colors.pressed }]}
            >
              <Icon name={selected ? 'radio-button-on' : 'radio-button-off'} size="md" tone={selected ? 'primary' : 'tertiary'} />
              <Text variant="body" weight={selected ? 'semibold' : 'regular'} style={{ flex: 1 }}>
                {r}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

/* ---------- Approve / decline logic ---------- */

/**
 * Approve (after a confirmation) and decline (with a reason in a sheet). Render `sheet`
 * once in the screen that uses this hook.
 */
export function useRequestActions() {
  const confirm = useConfirm();
  const toast = useToast();
  const update = useUpdateBookingStatus();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [declining, setDeclining] = useState<Booking | null>(null);
  const [reason, setReason] = useState<string>(DECLINE_REASONS[0]);

  const approve = useCallback(
    async (b: Booking) => {
      const name = driverName(b);
      const ok = await confirm({
        title: 'Approve this booking?',
        message: `${name} gets your exact address and a gate code for ${bookingDay(b)}, ${bookingTime(b)}. You earn ${formatPaisa(bookingMoney(b).net)}.`,
        confirmLabel: 'Approve',
        icon: 'checkmark-circle-outline',
      });
      if (!ok) return;
      setBusyId(b.id);
      try {
        const gateCode = `PK-${Math.floor(1000 + Math.random() * 9000)}`;
        await update.mutateAsync({
          id: b.id,
          status: 'approved',
          extra: { gateCode, exactAddress: 'House 24-B, Street 14, Sector C, DHA Phase 5, Lahore' },
        });
        AppHaptics.impactLight();
        toast({ message: `Approved. Gate code ${gateCode} sent to ${name}.`, tone: 'success' });
      } catch {
        toast({ message: 'Could not approve the booking. Check your connection and try again.', tone: 'danger' });
      } finally {
        setBusyId(null);
      }
    },
    [confirm, toast, update]
  );

  const startDecline = useCallback((b: Booking) => {
    setReason(DECLINE_REASONS[0]);
    setDeclining(b);
  }, []);

  const confirmDecline = async () => {
    if (!declining) return;
    const b = declining;
    setBusyId(b.id);
    try {
      await update.mutateAsync({ id: b.id, status: 'rejected', extra: { cancelReason: reason } });
      setDeclining(null);
      toast({ message: `Declined. ${driverName(b)} has been told and fully refunded.`, tone: 'neutral' });
    } catch {
      toast({ message: 'Could not decline the booking. Try again.', tone: 'danger' });
    } finally {
      setBusyId(null);
    }
  };

  const sheet = (
    <DeclineSheet
      booking={declining}
      reason={reason}
      onReason={setReason}
      onClose={() => setDeclining(null)}
      onConfirm={confirmDecline}
      loading={!!declining && busyId === declining.id}
    />
  );

  return { approve, startDecline, busyId, sheet };
}

const useStyles = makeStyles((t) => ({
  earn: {
    gap: t.space.xs,
    padding: t.space.md,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.successSoft,
  },
  earnRule: { height: 1, backgroundColor: t.colors.border, marginVertical: t.space.xxs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 52,
    paddingHorizontal: t.space.md,
    paddingVertical: t.space.sm,
    borderRadius: t.radius.md,
  },
  optionSelected: { backgroundColor: t.colors.primarySoft },
}));
