import React from 'react';
import { View } from 'react-native';
import { DetailRow, PriceRow } from '@/features/driver/parts';
import { formatKwh, PAYMENT_LABEL } from '@/features/driver/bookingUtils';
import { formatPaisa, type PaymentMethodType } from '@/types';
import { Button, Card, Divider, Icon, Sheet, Stack, Text, useTheme } from '@/ui';

export interface ReceiptData {
  chargerName: string;
  hostName: string;
  deliveredKwh: number;
  ratePerKwhPaisa: number;
  totalCostPaisa: number;
  durationMinutes: number;
  bookingId?: string;
  /** Platform service fee included in the total, when there is one. */
  serviceFeePaisa?: number;
  paymentMethod?: PaymentMethodType;
  /** e.g. "Today" or "Nov 14, 2026". */
  dateLabel?: string;
}

interface ReceiptModalProps {
  visible: boolean;
  data: ReceiptData | null;
  onClose: () => void;
  /** Shown as "Rate your host" when given. */
  onLeaveReview?: () => void;
  /** Label of the close button (default "Done"). */
  closeLabel?: string;
}

function formatMinutes(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${m % 60} min` : `${m} min`;
}

/** Session receipt in a bottom sheet: what was delivered, the rate and every line of the total. */
export const ReceiptModal: React.FC<ReceiptModalProps> = ({ visible, data, onClose, onLeaveReview, closeLabel = 'Done' }) => {
  const t = useTheme();
  if (!data) return null;

  const fee = data.serviceFeePaisa ?? 0;
  const energyPaisa = data.totalCostPaisa - fee;
  const feePercent = fee > 0 && energyPaisa > 0 ? Math.round((fee / energyPaisa) * 100) : null;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Receipt"
      subtitle={data.bookingId ? `Booking ${data.bookingId}` : undefined}
      footer={
        <>
          {onLeaveReview ? <Button title="Rate your host" icon="star-outline" onPress={onLeaveReview} fullWidth /> : null}
          <Button title={closeLabel} variant={onLeaveReview ? 'ghost' : 'primary'} onPress={onClose} fullWidth />
        </>
      }
    >
      <Stack gap="sm" align="center">
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: t.colors.successSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="checkmark-circle-outline" size="xl" tone="success" />
        </View>
        <Text variant="callout" tone="secondary" align="center">
          Charging complete{data.paymentMethod ? `, paid with ${PAYMENT_LABEL[data.paymentMethod]}` : ''}
        </Text>
        <Text variant="numeric" tabular accessibilityLabel={`Total ${formatPaisa(data.totalCostPaisa)}`}>
          {formatPaisa(data.totalCostPaisa)}
        </Text>
      </Stack>

      <Card variant="filled">
        <Stack gap="xs">
          <DetailRow icon="flash-outline" label="Station" value={data.chargerName} />
          <DetailRow icon="person-outline" label="Host" value={data.hostName} />
          {data.dateLabel ? <DetailRow icon="calendar-outline" label="Date" value={data.dateLabel} /> : null}
          <DetailRow icon="time-outline" label="Duration" value={formatMinutes(data.durationMinutes)} />
          <DetailRow icon="battery-charging-outline" label="Energy delivered" value={formatKwh(data.deliveredKwh)} />
        </Stack>
      </Card>

      <Stack gap="md">
        <PriceRow
          label="Energy"
          hint={`${formatKwh(data.deliveredKwh)} at ${formatPaisa(data.ratePerKwhPaisa)}/kWh`}
          value={formatPaisa(energyPaisa)}
        />
        {fee > 0 ? <PriceRow label={`Service fee${feePercent ? ` (${feePercent}%)` : ''}`} value={formatPaisa(fee)} /> : null}
        <Divider />
        <PriceRow label="Total paid" value={formatPaisa(data.totalCostPaisa)} strong />
        <Text variant="footnote" tone="tertiary">
          No other charges. The rate was set by the host before you booked.
        </Text>
      </Stack>
    </Sheet>
  );
};
