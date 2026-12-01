import React from 'react';
import { View } from 'react-native';
import { Button, Card, Chip, Icon, Row, SegmentedControl, Stack, Text, useTheme } from '@/ui';
import { PAKISTAN_VEHICLE_CATALOG, checkVehicleCompatibility } from '@/data/vehicleCatalog';
import { FieldError, FieldHint, FieldLabel, Notice, StepHeading, useWizardForm, type StepProps } from '../form';
import { STEPS } from '../meta';

export function VehiclesStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { errors, anchor, goToStep } = useWizardForm();
  const compatible = PAKISTAN_VEHICLE_CATALOG.filter((v) => checkVehicleCompatibility(v, draft.connectors).isCompatible);
  const incompatible = PAKISTAN_VEHICLE_CATALOG.filter((v) => !checkVehicleCompatibility(v, draft.connectors).isCompatible);
  const selected = draft.selectedVehicleIds.filter((id) => compatible.some((v) => v.id === id));
  const custom = draft.compatibilityMode === 'custom_selection';

  const toggle = (id: string) =>
    update({
      selectedVehicleIds: draft.selectedVehicleIds.includes(id) ? draft.selectedVehicleIds.filter((x) => x !== id) : [...draft.selectedVehicleIds, id],
    });

  return (
    <Stack gap="xxl">
      <StepHeading title={STEPS[3].title} helper={STEPS[3].helper} />

      {draft.connectors.length === 0 ? (
        <Notice
          icon="warning-outline"
          tone="warning"
          title="No connectors selected"
          action={<Button title="Choose connectors" variant="secondary" size="sm" onPress={() => goToStep(3)} style={{ alignSelf: 'flex-start', marginTop: t.space.xs }} />}
        >
          Pick at least one connector in the hardware step, then come back to choose cars.
        </Notice>
      ) : null}

      <View ref={anchor('compatibilityMode')} style={{ gap: t.space.sm }}>
        <FieldLabel label="Cars you accept" />
        <SegmentedControl
          accessibilityLabel="Cars you accept"
          value={draft.compatibilityMode}
          onChange={(compatibilityMode) => update({ compatibilityMode })}
          options={[
            { value: 'all_compatible', label: 'All compatible' },
            { value: 'custom_selection', label: 'Choose models' },
          ]}
        />
        <FieldHint>
          {custom ? 'Only the models you pick can book your charger.' : 'Any car whose plug fits your connectors can book.'}
        </FieldHint>
      </View>

      {custom ? (
        <View ref={anchor('selectedVehicleIds')} style={{ gap: t.space.md }}>
          <FieldLabel
            label="Models"
            trailing={
              <Text variant="footnote" tone="secondary" tabular>
                {selected.length} selected
              </Text>
            }
          />
          <Row gap="sm" wrap>
            {compatible.map((v) => {
              const on = draft.selectedVehicleIds.includes(v.id);
              return <Chip key={v.id} label={`${v.make} ${v.model}`} selected={on} icon={on ? 'checkmark' : undefined} onPress={() => toggle(v.id)} />;
            })}
          </Row>
          <FieldError message={errors.selectedVehicleIds} />
          {compatible.length > 0 ? (
            <Row gap="sm" style={{ marginLeft: -t.space.md }}>
              <Button title="Select all" variant="ghost" size="sm" onPress={() => update({ selectedVehicleIds: compatible.map((v) => v.id) })} />
              <Button title="Clear" variant="ghost" size="sm" onPress={() => update({ selectedVehicleIds: [] })} />
            </Row>
          ) : null}
        </View>
      ) : (
        <Card padding="lg">
          <Stack gap="md">
            <Row gap="sm" align="flex-start">
              <Icon name="checkmark-circle-outline" size="md" tone="success" />
              <Text variant="bodyStrong" style={{ flex: 1 }}>
                {compatible.length} of {PAKISTAN_VEHICLE_CATALOG.length} popular cars in Pakistan can charge here
              </Text>
            </Row>
            {compatible.length ? (
              <Row gap="sm" wrap>
                {compatible.map((v) => (
                  <Chip key={v.id} label={`${v.make} ${v.model}`} />
                ))}
              </Row>
            ) : null}
          </Stack>
        </Card>
      )}

      {incompatible.length && draft.connectors.length ? (
        <Stack gap="xs">
          <Text variant="subhead" weight="semibold" tone="secondary">
            Not compatible with your connectors
          </Text>
          {incompatible.map((v) => (
            <Text key={v.id} variant="footnote" tone="secondary">
              {v.make} {v.model} needs {v.connectorType}
            </Text>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}
