import React from 'react';
import { View } from 'react-native';
import { Card, Divider, Icon, Row, Stack, Stepper, Text, useTheme } from '@/ui';
import { formatPaisa, pkrToPaisa } from '@/types';
import { FieldError, FieldHint, FormGroup, RowsCard, StepHeading, useWizardForm, type StepProps } from '../form';
import { STEPS, splitEarnings } from '../meta';

const DEFAULT_KWH_PKR = 65;
const rupees = (pkr: number) => formatPaisa(pkrToPaisa(pkr));

export function PricingStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { errors, anchor } = useWizardForm();
  const kwhPkr = draft.pricePerKwhPkr ?? DEFAULT_KWH_PKR;
  const ratePct = Math.round(draft.commissionRate * 100);
  const energy = splitEarnings(pkrToPaisa(kwhPkr), draft.commissionRate);
  const parking = splitEarnings(pkrToPaisa(draft.pricePerHourPkr), draft.commissionRate);
  const overstay = splitEarnings(pkrToPaisa(draft.idleFeePerHourPkr), draft.commissionRate);

  return (
    <Stack gap="xxxl">
      <StepHeading title={STEPS[5].title} helper={STEPS[5].helper} />

      <FormGroup title="Your rates">
        <RowsCard>
          <View ref={anchor('pricePerKwhPkr')} style={{ padding: t.space.lg, gap: t.space.sm }}>
            <Stepper label="Energy" value={kwhPkr} min={20} max={250} step={5} format={rupees} onChange={(pricePerKwhPkr) => update({ pricePerKwhPkr })} />
            <FieldHint>Per kWh. Recommended: ₨ 55 to ₨ 75, enough to cover solar costs and a profit.</FieldHint>
            <FieldError message={errors.pricePerKwhPkr} />
          </View>
          <View ref={anchor('pricePerHourPkr')} style={{ padding: t.space.lg, gap: t.space.sm }}>
            <Stepper label="Parking" value={draft.pricePerHourPkr} min={50} max={1000} step={25} format={rupees} onChange={(pricePerHourPkr) => update({ pricePerHourPkr })} />
            <FieldHint>Per hour, for the time the car occupies your bay.</FieldHint>
            <FieldError message={errors.pricePerHourPkr} />
          </View>
          <View ref={anchor('idleFeePerHourPkr')} style={{ padding: t.space.lg, gap: t.space.sm }}>
            <Stepper label="Overstay" value={draft.idleFeePerHourPkr} min={0} max={500} step={25} format={rupees} onChange={(idleFeePerHourPkr) => update({ idleFeePerHourPkr })} />
            <FieldHint>Per hour, from 15 minutes after the battery is full. Set it to ₨ 0 to turn it off.</FieldHint>
            <FieldError message={errors.idleFeePerHourPkr} />
          </View>
        </RowsCard>
      </FormGroup>

      <Card variant="elevated" padding="xl">
        <Stack gap="lg">
          <Stack gap="xs">
            <Text variant="overline" tone="secondary">
              You earn per kWh
            </Text>
            <Text variant="numeric" tone="success" tabular accessibilityLiveRegion="polite">
              {formatPaisa(energy.netPaisa)}
            </Text>
          </Stack>
          <Stack gap="sm">
            <Row justify="space-between">
              <Text variant="subhead" tone="secondary">
                Your rate
              </Text>
              <Text variant="subhead" tabular>
                {formatPaisa(energy.grossPaisa)}
              </Text>
            </Row>
            <Row justify="space-between">
              <Text variant="subhead" tone="secondary">
                Platform fee ({ratePct}%)
              </Text>
              <Text variant="subhead" tabular>
                − {formatPaisa(energy.feePaisa)}
              </Text>
            </Row>
            <Divider />
            <Row justify="space-between">
              <Text variant="subhead" weight="semibold">
                You keep
              </Text>
              <Text variant="subhead" weight="semibold" tone="success" tabular>
                {formatPaisa(energy.netPaisa)}
              </Text>
            </Row>
          </Stack>
          <Stack gap="xs" style={{ paddingTop: t.space.md, borderTopWidth: 1, borderTopColor: t.colors.border }}>
            <Text variant="caption" tone="tertiary">
              Other fees, what you keep after the {ratePct}% fee
            </Text>
            <Row justify="space-between">
              <Text variant="subhead" tone="secondary">
                Parking, per hour
              </Text>
              <Text variant="subhead" tabular accessibilityLabel={`${formatPaisa(parking.netPaisa)} of ${formatPaisa(parking.grossPaisa)}`}>
                {formatPaisa(parking.netPaisa)}
              </Text>
            </Row>
            <Row justify="space-between">
              <Text variant="subhead" tone="secondary">
                Overstay, per hour
              </Text>
              <Text variant="subhead" tabular accessibilityLabel={`${formatPaisa(overstay.netPaisa)} of ${formatPaisa(overstay.grossPaisa)}`}>
                {formatPaisa(overstay.netPaisa)}
              </Text>
            </Row>
          </Stack>
          <Row gap="sm" align="flex-start">
            <Icon name="flash-outline" size="sm" tone="primary" />
            <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
              Paid to your Raast account after each completed session.
            </Text>
          </Row>
        </Stack>
      </Card>

      <FormGroup title="Booking rules">
        <View ref={anchor('minBookingHours')}>
          <RowsCard>
            <View style={{ padding: t.space.lg, gap: t.space.sm }}>
              <Stepper
                label="Minimum"
                value={draft.minBookingHours}
                min={1}
                max={12}
                format={(h) => `${h} ${h === 1 ? 'hour' : 'hours'}`}
                onChange={(minBookingHours) => update({ minBookingHours })}
              />
              <FieldHint>The shortest booking a driver can make.</FieldHint>
            </View>
          </RowsCard>
          <FieldError message={errors.minBookingHours} />
        </View>
      </FormGroup>
    </Stack>
  );
}
