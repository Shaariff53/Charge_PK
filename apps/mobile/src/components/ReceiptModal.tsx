import React from 'react';
import { View } from 'react-native';
import { formatPaisa, type Booking } from '@/types';
import { Button, Card, Divider, Icon, Row, Sheet, Stack, Text, useTheme, type IconName } from '@/ui';
import { paymentLabel } from '@/features/explore/chargerUtils';

interface ReceiptModalProps {
  visible: boolean;
  /** A completed booking: its final bill comes from the meter readings. */
  booking: Booking | null;
  onClose: () => void;
  /** Shown as "Rate your session" when given. */
  onLeaveReview?: () => void;
  closeLabel?: string;
}

const formatKwh = (kwh: number) => `${Number.isInteger(kwh) ? kwh : kwh.toFixed(2)} kWh`;

function minutesBetween(a?: string | null, b?: string | null): number | null {
  if (!a || !b) return null;
  return Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 60_000));
}

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  return h > 0 ? `${h} h ${min % 60} min` : `${min} min`;
}

function DetailRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <Row gap="md">
      <Icon name={icon} size="sm" tone="secondary" />
      <Text variant="callout" tone="secondary" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="callout" tabular numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </Row>
  );
}

function PriceRow({ label, hint, value, strong }: { label: string; hint?: string; value: string; strong?: boolean }) {
  return (
    <Row justify="space-between" align="flex-start">
      <Stack flex={1} gap="xxs">
        <Text variant={strong ? 'title3' : 'callout'} tone={strong ? 'default' : 'secondary'}>
          {label}
        </Text>
        {hint ? (
          <Text variant="footnote" tone="tertiary">
            {hint}
          </Text>
        ) : null}
      </Stack>
      <Text variant={strong ? 'title3' : 'callout'} tabular>
        {value}
      </Text>
    </Row>
  );
}

/** The final bill of a completed session: bay, metered energy, any overstay, and the total. */
export const ReceiptModal: React.FC<ReceiptModalProps> = ({ visible, booking, onClose, onLeaveReview, closeLabel = 'Done' }) => {
  const t = useTheme();
  if (!booking) return null;
  const lines = booking.priceLines ?? { bayPaisa: 0, energyPaisa: 0, overstayPaisa: 0 };
  const minutes = minutesBetween(booking.meter?.startedAt, booking.meter?.endedAt);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Receipt"
      subtitle={booking.chargerName}
      footer={
        <>
          {onLeaveReview ? <Button title="Rate your session" icon="star-outline" onPress={onLeaveReview} fullWidth /> : null}
          <Button title={closeLabel} variant={onLeaveReview ? 'ghost' : 'primary'} onPress={onClose} fullWidth />
        </>
      }
    >
      <Stack gap="sm" align="center">
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="checkmark-circle-outline" size="xl" tone="success" />
        </View>
        <Text variant="callout" tone="secondary" align="center">
          Charging complete
        </Text>
        <Text variant="numeric" tabular accessibilityLabel={`Total ${formatPaisa(booking.totalCostPaisa)}`}>
          {formatPaisa(booking.totalCostPaisa)}
        </Text>
      </Stack>

      <Card variant="filled">
        <Stack gap="xs">
          <DetailRow icon="person-outline" label="Host" value={booking.hostName} />
          <DetailRow icon="car-sport-outline" label="Vehicle" value={booking.vehicleName} />
          {minutes ? <DetailRow icon="time-outline" label="Plugged in" value={formatMinutes(minutes)} /> : null}
          {booking.meter?.startKwh != null && booking.meter.endKwh != null ? (
            <DetailRow icon="speedometer-outline" label="Meter" value={`${booking.meter.startKwh} → ${booking.meter.endKwh} kWh`} />
          ) : null}
          <DetailRow icon="battery-charging-outline" label="Energy delivered" value={formatKwh(booking.estimatedKwh)} />
        </Stack>
      </Card>

      <Stack gap="md">
        <PriceRow label="Bay" hint={`${booking.durationHours} h at ${formatPaisa(booking.parkingPerHourPaisa ?? 0)}/h`} value={formatPaisa(lines.bayPaisa)} />
        <PriceRow label="Energy" hint={`${formatKwh(booking.estimatedKwh)} at ${formatPaisa(booking.ratePerKwhPaisa)}/kWh`} value={formatPaisa(lines.energyPaisa)} />
        {lines.overstayPaisa > 0 ? <PriceRow label="Overstay" hint="After the 15-minute grace period" value={formatPaisa(lines.overstayPaisa)} /> : null}
        <Divider />
        <PriceRow label="Total" value={formatPaisa(booking.totalCostPaisa)} strong />
        <Text variant="footnote" tone="tertiary">
          {paymentLabel(booking.paymentMethod)} · online payments are not live yet, so nothing has been charged. Prices were set by the host before you booked.
        </Text>
      </Stack>
    </Sheet>
  );
};
