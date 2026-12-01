import React from 'react';
import { View } from 'react-native';
import { Card, Chip, Row, SegmentedControl, Stack, Stepper, TextField, useTheme } from '@/ui';
import type { ChargerConnectorType } from '@/types';
import { FieldError, FieldHint, FieldLabel, FormGroup, RowsCard, StepHeading, SwitchRow, useWizardForm, type StepProps } from '../form';
import { CONNECTOR_OPTIONS, HARDWARE_OPTIONS, POWER_PRESETS, STEPS, formatKw } from '../meta';

export function HardwareStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { errors, anchor } = useWizardForm();
  const hardware = HARDWARE_OPTIONS.find((h) => h.value === draft.hardwareType) ?? HARDWARE_OPTIONS[0]!;
  const singlePhaseTooHigh = draft.phase === 'single' && draft.hardwareType !== 'dc_fast' && draft.powerKw > 7.4;

  const toggleConnector = (c: ChargerConnectorType) =>
    update({ connectors: draft.connectors.includes(c) ? draft.connectors.filter((x) => x !== c) : [...draft.connectors, c] });

  return (
    <Stack gap="xxxl">
      <StepHeading title={STEPS[2].title} helper={STEPS[2].helper} />

      <FormGroup title="Make and model">
        <TextField
          ref={anchor('brand')}
          label="Brand"
          placeholder="e.g. Wallbox, ABB, Autel"
          value={draft.brand}
          onChangeText={(brand) => update({ brand })}
          error={errors.brand}
          autoCapitalize="words"
        />
        <TextField
          ref={anchor('model')}
          label="Model"
          placeholder="e.g. Pulsar Plus, 3-phase"
          value={draft.model}
          onChangeText={(model) => update({ model })}
          error={errors.model}
        />
        <View ref={anchor('hardwareType')} style={{ gap: t.space.sm }}>
          <FieldLabel label="Charger type" />
          <SegmentedControl
            accessibilityLabel="Charger type"
            value={draft.hardwareType}
            // DC fast chargers deliver direct current; the others are AC.
            onChange={(hardwareType) => update({ hardwareType, currentType: hardwareType === 'dc_fast' ? 'DC' : 'AC' })}
            options={HARDWARE_OPTIONS.map((h) => ({ value: h.value, label: h.label }))}
          />
          <FieldHint>{hardware.helper}</FieldHint>
        </View>
      </FormGroup>

      <FormGroup title="Connectors and power">
        <View ref={anchor('connectors')} style={{ gap: t.space.md }}>
          <FieldLabel
            label="Connectors"
            helper="Select every plug your charger offers."
          />
          <Row gap="sm" wrap accessibilityLabel="Connectors">
            {CONNECTOR_OPTIONS.map((c) => {
              const selected = draft.connectors.includes(c);
              return <Chip key={c} label={c} selected={selected} icon={selected ? 'checkmark' : undefined} onPress={() => toggleConnector(c)} />;
            })}
          </Row>
          <FieldError message={errors.connectors} />
        </View>

        <View ref={anchor('powerKw')}>
          <Card padding="lg">
            <Stack gap="md">
              <Stepper
                label="Max power"
                value={draft.powerKw}
                min={1}
                max={350}
                step={1}
                format={formatKw}
                onChange={(powerKw) => update({ powerKw: Math.round(powerKw * 10) / 10 })}
              />
              <Row gap="sm" wrap accessibilityLabel="Common power ratings">
                {POWER_PRESETS.map((kw) => (
                  <Chip key={kw} label={formatKw(kw)} selected={draft.powerKw === kw} onPress={() => update({ powerKw: kw })} />
                ))}
              </Row>
              <FieldHint tone={singlePhaseTooHigh ? 'warning' : 'tertiary'}>
                {singlePhaseTooHigh
                  ? 'Single-phase supply usually tops out at 7.4 kW. Check the rating on the nameplate.'
                  : 'Use the rating printed on the charger nameplate.'}
              </FieldHint>
            </Stack>
          </Card>
          <FieldError message={errors.powerKw} />
        </View>

        <View ref={anchor('phase')} style={{ gap: t.space.sm }}>
          <FieldLabel label="Electrical supply" />
          <SegmentedControl
            accessibilityLabel="Electrical supply"
            value={draft.phase}
            onChange={(phase) => update({ phase })}
            options={[
              { value: 'single', label: 'Single phase' },
              { value: 'three', label: 'Three phase' },
            ]}
          />
          <FieldHint>{draft.phase === 'single' ? '230 V, up to 7.4 kW.' : '400 V, 11 kW to 22 kW and more.'}</FieldHint>
        </View>
      </FormGroup>

      <FormGroup title="Features">
        <RowsCard>
          <SwitchRow
            title="Cable attached"
            description="Drivers do not need to bring their own cable."
            icon="git-commit-outline"
            value={draft.cableTethered}
            onChange={(cableTethered) => update({ cableTethered })}
          />
          <SwitchRow
            title="Smart charger (OCPP)"
            description="Reports live energy use, so billing is exact."
            icon="pulse-outline"
            value={draft.ocppSmart}
            onChange={(ocppSmart) => update({ ocppSmart })}
          />
        </RowsCard>
      </FormGroup>
    </Stack>
  );
}
