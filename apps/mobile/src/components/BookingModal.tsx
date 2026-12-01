import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { HostCharger, EVVehicle, Booking, PaymentMethod, formatPaisa } from '@/types';
import { ENV } from '@/config/env';
import { Button, Divider, Icon, Row, SegmentedControl, Select, Sheet, Stack, Stepper, Switch, Text, makeStyles, useTheme, useToast } from '@/ui';
import { Callout } from '@/features/explore/DetailParts';
import { PAYMENT_OPTIONS, formatKw, isCompatible } from '@/features/explore/chargerUtils';

interface BookingModalProps {
  charger: HostCharger | null;
  vehicles: EVVehicle[];
  visible: boolean;
  onClose: () => void;
  onConfirmBooking: (booking: Booking) => void | Promise<void>;
}

type DayChoice = 'Today' | 'Tomorrow' | 'Day After';

const SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];

function to12h(hhmm: string): string {
  const h = parseInt(hhmm.split(':')[0]!, 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12.toString().padStart(2, '0')}:00 ${suffix}`;
}

function karachiHour(): number {
  try {
    return parseInt(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false }).format(new Date()), 10) % 24;
  } catch {
    return (new Date().getUTCHours() + 5) % 24;
  }
}

function dayAfterLabel(): string {
  try {
    return new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(Date.now() + 2 * 86400000));
  } catch {
    return 'Day after';
  }
}

/** Booking sheet: vehicle, date, time, duration, a full price breakdown and the payment method. */
export const BookingModal: React.FC<BookingModalProps> = ({ charger, vehicles, visible, onClose, onConfirmBooking }) => {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<DayChoice>('Today');
  const [selectedTime, setSelectedTime] = useState<string>('18:00');
  const [durationHours, setDurationHours] = useState<number>(2);
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const dayLabel = useMemo(() => dayAfterLabel(), []);

  if (!charger) return null;

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId) ?? defaultVehicle;
  const accepted = PAYMENT_OPTIONS.filter((p) => (charger.acceptedPayments?.length ? charger.acceptedPayments.includes(p.id) : true));
  const selectedPayment: PaymentMethod = payment && accepted.some((p) => p.id === payment) ? payment : accepted.find((p) => p.id === 'raast')?.id ?? accepted[0]?.id ?? 'raast';

  // Slots: no past hours today (Asia/Karachi). 14:00 is taken by another booking in the demo data.
  const nowHour = karachiHour();
  const slots = SLOTS.map((time) => {
    const hour = parseInt(time.split(':')[0]!, 10);
    const isPast = selectedDate === 'Today' && hour <= nowHour;
    const isBooked = time === '14:00';
    return { time, label: to12h(time), disabled: isPast || isBooked, reason: isPast ? 'Past' : isBooked ? 'Booked' : undefined };
  });
  const firstOpen = slots.find((s) => !s.disabled)?.time;
  const effectiveTime = slots.some((s) => s.time === selectedTime && !s.disabled) ? selectedTime : firstOpen;

  // Energy: duration x power x 85% efficiency, capped at the battery size.
  const vehicleBattery = selectedVehicle?.batteryKwh || 60;
  const theoreticalEnergy = +(durationHours * charger.powerKw * 0.85).toFixed(1);
  const estimatedKwh = Math.min(vehicleBattery, theoreticalEnergy);

  // Integer paisa throughout.
  const commissionPercent = Math.round(ENV.COMMISSION_RATE * 100);
  const chargerFeePaisa = Math.round(estimatedKwh * charger.ratePerKwhPaisa);
  const platformFeePaisa = Math.round(chargerFeePaisa * ENV.COMMISSION_RATE);
  const totalCostPaisa = chargerFeePaisa + platformFeePaisa;

  const compatible = isCompatible(charger, selectedVehicle);
  const isInstant = !!charger.instantBook;
  const endTime = effectiveTime ? `${((parseInt(effectiveTime.split(':')[0]!, 10) + durationHours) % 24).toString().padStart(2, '0')}:00` : null;

  const handleConfirm = async () => {
    if (!effectiveTime || !endTime || submitting) return;
    const generatedGateCode = `PK-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      chargerId: charger.id,
      chargerName: charger.name,
      hostId: charger.hostId,
      hostName: charger.hostName,
      address: charger.address,
      exactAddress: isInstant ? `House 42-B, Street 14, ${charger.address}` : undefined,
      gateCode: isInstant ? generatedGateCode : undefined,
      accessInstructions: isInstant ? charger.parkingInfo : undefined,
      driverId: selectedVehicle?.userId || 'usr-901',
      vehicleId: selectedVehicle?.id || 'veh-default',
      vehicleName: selectedVehicle ? `${selectedVehicle.make} ${selectedVehicle.model} (${selectedVehicle.plateNumber})` : 'EV Vehicle',
      date: selectedDate,
      startTime: effectiveTime,
      endTime,
      durationHours,
      estimatedKwh,
      ratePerKwhPaisa: charger.ratePerKwhPaisa,
      chargerFeePaisa,
      platformFeePaisa,
      totalCostPaisa,
      status: isInstant ? 'approved' : 'pending',
      paymentMethod: selectedPayment,
      isRecurring,
      recurringDays: isRecurring ? ['Mon', 'Wed'] : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      await onConfirmBooking(newBooking);
      onClose();
      toast(
        isInstant
          ? { message: `Booked. Gate code ${generatedGateCode} and directions are in your booking.`, tone: 'success', duration: 5000 }
          : { message: `Request sent to ${charger.hostName}. The exact address unlocks once they approve.`, tone: 'success', duration: 5000 }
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
          {isInstant ? 'Confirmed straight away' : `${charger.hostName} approves requests`}
        </Text>
        <Text variant="bodyStrong" tabular>
          {formatPaisa(totalCostPaisa)}
        </Text>
      </Row>
      <Button
        title={isInstant ? 'Pay and book' : 'Request booking'}
        accessibilityLabel={isInstant ? `Pay ${formatPaisa(totalCostPaisa)} and book` : `Request booking, total ${formatPaisa(totalCostPaisa)}`}
        icon="shield-checkmark-outline"
        size="lg"
        fullWidth
        loading={submitting}
        disabled={!effectiveTime}
        onPress={handleConfirm}
      />
    </Stack>
  );

  return (
    <Sheet visible={visible} onClose={onClose} title="Book a charging slot" subtitle={`${charger.name} · ${formatKw(charger.powerKw)} ${charger.connectorType}`} footer={footer}>
      {/* Vehicle */}
      {vehicles.length > 0 ? (
        <Stack gap="sm">
          <Select
            label="Vehicle"
            value={selectedVehicle?.id ?? null}
            onChange={setVehicleId}
            options={vehicles.map((v) => ({
              label: `${v.make} ${v.model}`,
              value: v.id,
              description: `${v.plateNumber} · ${v.connectorType}${isCompatible(charger, v) ? '' : ' · needs an adapter'}`,
              icon: 'car-sport-outline' as const,
            }))}
          />
          {!compatible && selectedVehicle ? (
            <Callout
              tone="warning"
              icon="alert-circle"
              title="This connector does not fit your car"
              message={`Your ${selectedVehicle.make} ${selectedVehicle.model} uses ${selectedVehicle.connectorType}; this charger has ${charger.connectorType}. Only book if you carry an adapter.`}
            />
          ) : null}
        </Stack>
      ) : (
        <Callout tone="info" icon="car-sport-outline" title="No vehicle saved" message="Estimates assume a 60 kWh battery. Add your car in Garage for an exact estimate." />
      )}

      {/* Date */}
      <Stack gap="sm">
        <Text variant="label">Date</Text>
        <SegmentedControl<DayChoice>
          accessibilityLabel="Date"
          value={selectedDate}
          onChange={setSelectedDate}
          options={[
            { label: 'Today', value: 'Today' },
            { label: 'Tomorrow', value: 'Tomorrow' },
            { label: dayLabel, value: 'Day After' },
          ]}
        />
      </Stack>

      {/* Time */}
      <Stack gap="sm">
        <Row justify="space-between">
          <Text variant="label">Start time</Text>
          <Text variant="caption" tone="tertiary">
            Pakistan time
          </Text>
        </Row>
        {firstOpen ? (
          <View style={styles.slots} accessibilityRole="radiogroup" accessibilityLabel="Start time">
            {slots.map((s) => {
              const on = s.time === effectiveTime;
              return (
                <Pressable
                  key={s.time}
                  disabled={s.disabled}
                  onPress={() => setSelectedTime(s.time)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: s.disabled }}
                  accessibilityLabel={`${s.label}${s.reason ? `, ${s.reason.toLowerCase()}` : ''}`}
                  style={({ pressed }) => [styles.slot, on && styles.slotOn, s.disabled && styles.slotOff, pressed && !on && { backgroundColor: t.colors.pressed }]}
                >
                  <Text variant="subhead" weight={on ? 'semibold' : 'medium'} tabular style={{ color: on ? t.colors.textOnPrimary : s.disabled ? t.colors.textTertiary : t.colors.text }}>
                    {s.label}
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
          <Callout icon="moon-outline" title="No slots left today" message="Pick tomorrow or another day." />
        )}
      </Stack>

      {/* Duration */}
      <Stack gap="xs">
        <Stepper label="Duration" value={durationHours} onChange={setDurationHours} min={1} max={4} format={(v) => `${v} ${v === 1 ? 'hour' : 'hours'}`} />
        {effectiveTime && endTime ? (
          <Text variant="footnote" tone="secondary">
            {to12h(effectiveTime)} to {to12h(endTime)}
          </Text>
        ) : null}
      </Stack>

      <Row gap="md">
        <Stack flex={1} gap="xxs">
          <Text variant="body" weight="medium">
            Repeat every week
          </Text>
          <Text variant="footnote" tone="secondary">
            Keep this slot as your regular charging time
          </Text>
        </Stack>
        <Switch value={isRecurring} onValueChange={setIsRecurring} accessibilityLabel="Repeat every week" />
      </Row>

      {/* Price breakdown */}
      <View style={styles.breakdown}>
        <Stack gap="md">
          <Row justify="space-between" align="flex-start">
            <Stack flex={1} gap="xxs">
              <Text variant="label">Estimated energy</Text>
              <Text variant="footnote" tone="secondary">
                {durationHours} h at {formatKw(charger.powerKw)}, about 85% efficient{estimatedKwh < theoreticalEnergy ? `, capped at your ${vehicleBattery} kWh battery` : ''}
              </Text>
            </Stack>
            <Text variant="label" tabular>
              {estimatedKwh} kWh
            </Text>
          </Row>
          <Divider />
          <Row justify="space-between">
            <Text variant="callout" tone="secondary" style={styles.flex1}>
              Charging fee ({estimatedKwh} kWh × {formatPaisa(charger.ratePerKwhPaisa)})
            </Text>
            <Text variant="callout" tabular>
              {formatPaisa(chargerFeePaisa)}
            </Text>
          </Row>
          <Row justify="space-between">
            <Text variant="callout" tone="secondary" style={styles.flex1}>
              Platform fee ({commissionPercent}%)
            </Text>
            <Text variant="callout" tabular>
              {formatPaisa(platformFeePaisa)}
            </Text>
          </Row>
          <Divider />
          <Row justify="space-between">
            <Text variant="title3">Total</Text>
            <Text variant="title3" tabular>
              {formatPaisa(totalCostPaisa)}
            </Text>
          </Row>
          <Text variant="footnote" tone="secondary">
            You pay for the energy actually delivered, so the final total can be lower. An idle fee of {formatPaisa(charger.unattendedFeePaisa)} per hour applies only if you stay past your slot.
          </Text>
        </Stack>
      </View>

      {/* Payment */}
      <Stack gap="sm">
        <Text variant="label">Pay with</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Payment method" style={styles.payments}>
          {accepted.map((p, i) => {
            const on = p.id === selectedPayment;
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
        message="Full refund up to 2 hours before the start, 50% within 2 hours, no refund once the slot has started."
      />
    </Sheet>
  );
};

const useStyles = makeStyles((t) => ({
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
