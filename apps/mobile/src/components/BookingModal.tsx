import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { WEEKDAYS } from '@charge-pk/shared';
import { useAvailability, useQuote } from '@/hooks/useBookings';
import type { BookingSlot } from '@/services';
import { ApiRequestError } from '@/services/api/httpClient';
import { EVVehicle, HostCharger, PaymentMethod, formatPaisa } from '@/types';
import { Button, Divider, Icon, Row, Select, Sheet, Skeleton, Stack, Stepper, Text, makeStyles, useTheme, useToast } from '@/ui';
import { Callout } from '@/features/explore/DetailParts';
import { PAYMENT_OPTIONS, formatKw, isCompatible } from '@/features/explore/chargerUtils';

interface BookingModalProps {
  charger: HostCharger | null;
  vehicles: EVVehicle[];
  visible: boolean;
  onClose: () => void;
  /** Makes the booking; resolves with its status (instant bookings are confirmed straight away). */
  onConfirmBooking: (input: BookingSlot & { paymentMethod: PaymentMethod }) => Promise<{ status: string }>;
}

const PKT_MS = 5 * 3_600_000;
const DAYS_AHEAD = 7;

/** YYYY-MM-DD in Pakistan, `offset` days from today. */
const pktDate = (offset: number) => new Date(Date.now() + PKT_MS + offset * 86_400_000).toISOString().slice(0, 10);
/** The UTC instant of a Pakistan date and HH:MM. */
const pktInstant = (date: string, hhmm: string) => Date.parse(`${date}T${hhmm}:00Z`) - PKT_MS;
const weekdayOf = (date: string) => WEEKDAYS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7]!;
const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

function to12h(time: string): string {
  const [h, m] = time.split(':').map(Number) as [number, number];
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 && h < 24 ? 'PM' : 'AM'}`;
}

function dayLabel(date: string, offset: number): string {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString('en-PK', { timeZone: 'UTC', weekday: 'short', day: 'numeric' });
}

/**
 * Booking sheet: vehicle, day, start time and length from the charger's real availability,
 * and the price from the server. Payment is chosen here; online payments are not live yet.
 */
export const BookingModal: React.FC<BookingModalProps> = ({ charger, vehicles, visible, onClose, onConfirmBooking }) => {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const router = useRouter();
  const today = useMemo(() => pktDate(0), []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const { data: availability, isLoading: loadingAvailability } = useAvailability(visible ? charger?.id : undefined, today, DAYS_AHEAD);

  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [dayOffset, setDayOffset] = useState(0);
  const [time, setTime] = useState<string | null>(null);
  const minHours = (charger?.minBookingMinutes ?? 60) / 60;
  const [hours, setHours] = useState<number | null>(null);
  const [payment, setPayment] = useState<PaymentMethod>('jazzcash');
  const [submitting, setSubmitting] = useState(false);

  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? defaultVehicle;
  const durationHours = Math.max(hours ?? minHours, minHours);
  const durationMinutes = Math.round(durationHours * 60);

  // Days and start times, from opening hours, closed dates and bookings already made.
  const days = useMemo(() => {
    return Array.from({ length: DAYS_AHEAD }, (_, offset) => {
      const date = pktDate(offset);
      const hoursToday = availability?.schedule[weekdayOf(date)];
      const open = !!hoursToday?.enabled && !availability?.blockedDates.includes(date);
      return { offset, date, label: dayLabel(date, offset), open, hours: hoursToday };
    });
  }, [availability]);
  const day = days[dayOffset] ?? days[0]!;

  const slots = useMemo(() => {
    if (!availability || !day.open || !day.hours) return [];
    const opens = Math.ceil(minutesOf(day.hours.start) / 60) * 60;
    const closes = day.hours.end === '23:59' ? 24 * 60 : minutesOf(day.hours.end);
    const out: { time: string; disabled: boolean; reason?: string }[] = [];
    for (let m = opens; m + durationMinutes <= closes; m += 60) {
      const start = pktInstant(day.date, hhmm(m));
      const end = start + durationMinutes * 60_000;
      const past = start < now;
      const taken = availability.busy.some((b) => Date.parse(b.startAt) < end && Date.parse(b.endAt) > start);
      out.push({ time: hhmm(m), disabled: past || taken, reason: past ? 'Past' : taken ? 'Booked' : undefined });
    }
    return out;
  }, [availability, day, durationMinutes, now]);

  const chosen = slots.find((s) => s.time === time && !s.disabled) ?? slots.find((s) => !s.disabled) ?? null;
  const compatible = charger ? isCompatible(charger, vehicle) : true;
  const slot: BookingSlot | null =
    charger && vehicle && chosen && compatible ? { chargerId: charger.id, vehicleId: vehicle.id, startAt: new Date(pktInstant(day.date, chosen.time)).toISOString(), durationMinutes } : null;
  const quote = useQuote(visible ? slot : null);

  if (!charger) return null;
  // The server's answer counts: drivers with several late cancellations or no-shows can only send requests.
  const isInstant = quote.data?.instantBook ?? !!charger.instantBook;
  const estimate = quote.data?.estimate;
  const quoteError = quote.error instanceof ApiRequestError ? quote.error.message : quote.error ? 'Could not price this slot. Try another.' : null;
  const endLabel = chosen ? to12h(hhmm(minutesOf(chosen.time) + durationMinutes).replace(/^24:/, '00:')) : null;

  const handleConfirm = async () => {
    if (!slot || !estimate || submitting) return;
    setSubmitting(true);
    try {
      const made = await onConfirmBooking({ ...slot, paymentMethod: payment });
      onClose();
      toast(
        made.status === 'approved'
          ? { message: 'Booked. The exact address and access details appear in your booking 2 hours before it starts.', tone: 'success', duration: 5000 }
          : { message: `Request sent to ${charger.hostName}. Once they accept, the exact address appears 2 hours before the start.`, tone: 'success', duration: 5000 }
      );
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not book this slot. Try again.', tone: 'danger' });
    } finally {
      setSubmitting(false);
    }
  };

  const footer = (
    <Stack gap="sm">
      <Row justify="space-between">
        <Text variant="subhead" tone="secondary">
          {isInstant ? 'Confirmed straight away' : `${charger.hostName} accepts requests`}
        </Text>
        <Text variant="bodyStrong" tabular>
          {estimate ? formatPaisa(estimate.totalPaisa) : '—'}
        </Text>
      </Row>
      <Button
        title={isInstant ? 'Book now' : 'Request booking'}
        accessibilityLabel={estimate ? `${isInstant ? 'Book now' : 'Request booking'}, estimated total ${formatPaisa(estimate.totalPaisa)}` : undefined}
        icon="shield-checkmark-outline"
        size="lg"
        fullWidth
        loading={submitting}
        disabled={!slot || !estimate}
        onPress={handleConfirm}
      />
    </Stack>
  );

  return (
    <Sheet visible={visible} onClose={onClose} title="Book a charging slot" subtitle={`${charger.name} · ${formatKw(charger.powerKw)} ${(charger.connectors ?? [charger.connectorType]).join(', ')}`} footer={footer}>
      {/* Vehicle */}
      {vehicles.length > 0 ? (
        <Stack gap="sm">
          <Select
            label="Vehicle"
            value={vehicle?.id ?? null}
            onChange={setVehicleId}
            options={vehicles.map((v) => ({
              label: `${v.make} ${v.model}`,
              value: v.id,
              description: `${v.plateNumber} · ${v.connectorType}${isCompatible(charger, v) ? '' : ' · does not fit'}`,
              icon: 'car-sport-outline' as const,
            }))}
          />
          {!compatible && vehicle ? (
            <Callout
              tone="warning"
              icon="alert-circle"
              title="This charger does not fit this car"
              message={`Your ${vehicle.make} ${vehicle.model} uses ${vehicle.connectorType}; this charger has ${(charger.connectors ?? [charger.connectorType]).join(', ')}. Choose another car or charger.`}
            />
          ) : null}
        </Stack>
      ) : (
        <Callout tone="info" icon="car-sport-outline" title="Add your car first" message="We check that the charger fits your car and estimate the energy from its battery size.">
          <Button
            title="Add a vehicle"
            variant="ghost"
            size="sm"
            onPress={() => {
              onClose();
              router.push('/(driver)/(tabs)/garage');
            }}
          />
        </Callout>
      )}

      {/* Day */}
      <Stack gap="sm">
        <Text variant="label">Day</Text>
        {loadingAvailability ? (
          <Skeleton height={44} radius={12} />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days} accessibilityRole="radiogroup" accessibilityLabel="Day">
            {days.map((d) => {
              const on = d.offset === day.offset;
              return (
                <Pressable
                  key={d.date}
                  disabled={!d.open}
                  onPress={() => setDayOffset(d.offset)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: !d.open }}
                  accessibilityLabel={`${d.label}${d.open ? '' : ', closed'}`}
                  style={({ pressed }) => [styles.day, on && styles.slotOn, !d.open && styles.slotOff, pressed && !on && { backgroundColor: t.colors.pressed }]}
                >
                  <Text variant="subhead" weight={on ? 'semibold' : 'medium'} style={{ color: on ? t.colors.textOnPrimary : d.open ? t.colors.text : t.colors.textTertiary }}>
                    {d.label}
                  </Text>
                  {!d.open ? (
                    <Text variant="caption" tone="tertiary">
                      Closed
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </Stack>

      {/* Length */}
      <Stack gap="xs">
        <Stepper
          label="Length"
          value={durationHours}
          onChange={(v) => setHours(v)}
          min={minHours}
          max={Math.max(minHours, 8)}
          step={0.5}
          format={(v) => `${v} ${v === 1 ? 'hour' : 'hours'}`}
        />
      </Stack>

      {/* Start time */}
      <Stack gap="sm">
        <Row justify="space-between">
          <Text variant="label">Start time</Text>
          <Text variant="caption" tone="tertiary">
            Pakistan time
          </Text>
        </Row>
        {loadingAvailability ? (
          <Skeleton height={104} radius={12} />
        ) : slots.some((s) => !s.disabled) ? (
          <View style={styles.slots} accessibilityRole="radiogroup" accessibilityLabel="Start time">
            {slots.map((s) => {
              const on = s.time === chosen?.time;
              return (
                <Pressable
                  key={s.time}
                  disabled={s.disabled}
                  onPress={() => setTime(s.time)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: s.disabled }}
                  accessibilityLabel={`${to12h(s.time)}${s.reason ? `, ${s.reason.toLowerCase()}` : ''}`}
                  style={({ pressed }) => [styles.slot, on && styles.slotOn, s.disabled && styles.slotOff, pressed && !on && { backgroundColor: t.colors.pressed }]}
                >
                  <Text variant="subhead" weight={on ? 'semibold' : 'medium'} tabular style={{ color: on ? t.colors.textOnPrimary : s.disabled ? t.colors.textTertiary : t.colors.text }}>
                    {to12h(s.time)}
                  </Text>
                  {s.reason ? (
                    <Text variant="caption" tone="tertiary">
                      {s.reason}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Callout icon="moon-outline" title={day.open ? 'No free times left this day' : 'Closed this day'} message="Pick another day, or a shorter booking." />
        )}
        {chosen && endLabel ? (
          <Text variant="footnote" tone="secondary">
            {to12h(chosen.time)} to {endLabel}
          </Text>
        ) : null}
      </Stack>

      {/* Price, from the server */}
      <View style={styles.breakdown}>
        {quoteError ? (
          <Callout tone="warning" icon="alert-circle" title="This time does not work" message={quoteError} />
        ) : !slot ? (
          <Text variant="callout" tone="secondary">
            Choose a car and a time to see the price.
          </Text>
        ) : !estimate ? (
          <Stack gap="md">
            <Skeleton height={18} />
            <Skeleton height={18} width="80%" />
            <Skeleton height={24} width="50%" />
          </Stack>
        ) : (
          <Stack gap="md">
            <Row justify="space-between">
              <Text variant="callout" tone="secondary" style={styles.flex1}>
                Bay ({durationHours} h × {formatPaisa(quote.data!.rates.parkingPerHourPaisa)})
              </Text>
              <Text variant="callout" tabular>
                {formatPaisa(estimate.bayPaisa)}
              </Text>
            </Row>
            <Row justify="space-between" align="flex-start">
              <Stack flex={1} gap="xxs">
                <Text variant="callout" tone="secondary">
                  Energy, about {estimate.energyKwh} kWh × {formatPaisa(quote.data!.rates.energyPerKwhPaisa)}
                </Text>
                <Text variant="footnote" tone="tertiary">
                  {formatKw(charger.powerKw)} for {durationHours} h at about 85% efficiency{vehicle ? `, at most your ${vehicle.batteryKwh} kWh battery` : ''}
                </Text>
              </Stack>
              <Text variant="callout" tabular>
                {formatPaisa(estimate.energyPaisa)}
              </Text>
            </Row>
            <Divider />
            <Row justify="space-between">
              <Text variant="title3">Estimated total</Text>
              <Text variant="title3" tabular>
                {formatPaisa(estimate.totalPaisa)}
              </Text>
            </Row>
            <Text variant="footnote" tone="secondary">
              The energy is billed from the charger&apos;s meter readings, so the final total is usually lower. Staying past your slot costs {formatPaisa(charger.unattendedFeePaisa)} per hour after a 15-minute grace period.
            </Text>
          </Stack>
        )}
      </View>

      {/* Payment */}
      <Stack gap="sm">
        <Text variant="label">Pay with</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Payment method" style={styles.payments}>
          {PAYMENT_OPTIONS.map((p, i) => {
            const on = p.id === payment;
            return (
              <React.Fragment key={p.id}>
                {i > 0 ? <Divider inset={56} /> : null}
                <Pressable
                  onPress={() => setPayment(p.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${p.label}, ${p.description}`}
                  style={({ pressed }) => [styles.payment, pressed && { backgroundColor: t.colors.pressed }]}
                >
                  <Icon name={p.icon} size="md" tone={on ? 'primary' : 'secondary'} />
                  <Stack flex={1} gap="xxs">
                    <Text variant="body" weight={on ? 'semibold' : 'regular'}>
                      {p.label}
                    </Text>
                    <Text variant="footnote" tone="secondary">
                      {p.description}
                    </Text>
                  </Stack>
                  <Icon name={on ? 'radio-button-on' : 'radio-button-off'} size="lg" tone={on ? 'primary' : 'tertiary'} />
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      </Stack>

      <Callout
        icon="information-circle-outline"
        title="Free cancellation up to 2 hours before"
        message="Full refund up to 2 hours before the start and 50% after that. If the host cancels, you get everything back."
      />
    </Sheet>
  );
};

const useStyles = makeStyles((t) => ({
  days: { gap: t.space.sm, paddingRight: t.space.sm },
  day: {
    minWidth: 92,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
    paddingHorizontal: t.space.md,
    paddingVertical: t.space.xs,
  },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  slot: {
    flexBasis: '22%',
    flexGrow: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
    paddingVertical: t.space.xs,
  },
  slotOn: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  slotOff: { backgroundColor: t.colors.surfaceMuted, borderColor: t.colors.border },
  breakdown: { padding: t.space.lg, borderRadius: t.radius.lg, backgroundColor: t.colors.surfaceMuted },
  payments: { borderRadius: t.radius.lg, borderWidth: 1, borderColor: t.colors.border, overflow: 'hidden' },
  payment: { flexDirection: 'row', alignItems: 'center', gap: t.space.lg, minHeight: 64, paddingHorizontal: t.space.lg, paddingVertical: t.space.md },
  flex1: { flex: 1 },
}));
