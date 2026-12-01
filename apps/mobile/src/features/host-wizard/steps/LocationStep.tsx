import React from 'react';
import { View } from 'react-native';
import { SegmentedControl, Select, Stack, TextField, useTheme } from '@/ui';
import { ChoiceTiles, FieldHint, FieldLabel, FormGroup, RowsCard, StepHeading, SwitchRow, useWizardForm, type StepProps } from '../form';
import { CITY_OPTIONS, PARKING_OPTIONS, STEPS } from '../meta';

export function LocationStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { errors, anchor } = useWizardForm();

  return (
    <Stack gap="xxxl">
      <StepHeading title={STEPS[1].title} helper={STEPS[1].helper} />

      <FormGroup title="Address">
        <View ref={anchor('city')}>
          <Select
            label="City"
            value={draft.city}
            options={CITY_OPTIONS}
            onChange={(city) => update({ city })}
            placeholder="Choose a city"
            error={errors.city}
          />
        </View>
        <TextField
          ref={anchor('area')}
          label="Area, sector or phase"
          placeholder="e.g. DHA Phase 5, Sector C"
          value={draft.area}
          onChangeText={(area) => update({ area })}
          error={errors.area}
        />
        <TextField
          ref={anchor('street')}
          label="Street or road"
          placeholder="e.g. Street 14, Main Boulevard"
          value={draft.street}
          onChangeText={(street) => update({ street })}
          error={errors.street}
        />
        <TextField
          ref={anchor('houseNo')}
          label="House, building or plot number"
          placeholder="e.g. House 24-B"
          value={draft.houseNo}
          onChangeText={(houseNo) => update({ houseNo })}
          error={errors.houseNo}
        />
      </FormGroup>

      <FormGroup title="Parking and access">
        <View ref={anchor('parkingType')} style={{ gap: t.space.sm }}>
          <FieldLabel label="Type of parking spot" />
          <ChoiceTiles label="Type of parking spot" value={draft.parkingType} options={PARKING_OPTIONS} onChange={(parkingType) => update({ parkingType })} />
        </View>

        <View ref={anchor('accessType')} style={{ gap: t.space.sm }}>
          <FieldLabel label="When can drivers reach the bay?" />
          <SegmentedControl
            accessibilityLabel="When can drivers reach the bay?"
            value={draft.accessType}
            onChange={(accessType) => update({ accessType })}
            options={[
              { value: '24_7', label: 'Any time, 24/7' },
              { value: 'restricted', label: 'Limited hours' },
            ]}
          />
          <FieldHint>
            {draft.accessType === '24_7'
              ? 'The bay can be reached day and night. Bookings still follow your weekly schedule.'
              : 'Drivers can only arrive during the hours you set in Availability.'}
          </FieldHint>
        </View>

        <RowsCard>
          <SwitchRow
            title="Gated community or checkpoint"
            description="Drivers show their plate number at the gate."
            icon="shield-outline"
            value={draft.isGatedCommunity}
            onChange={(isGatedCommunity) => update({ isGatedCommunity })}
          />
        </RowsCard>

        <TextField
          ref={anchor('accessInstructions')}
          label="Access instructions"
          placeholder="Gate code, which security post to stop at, where the bay is…"
          value={draft.accessInstructions}
          onChangeText={(accessInstructions) => update({ accessInstructions })}
          error={errors.accessInstructions}
          helper="Private. Shared with the driver only after a booking is confirmed."
          multiline
          numberOfLines={4}
        />
      </FormGroup>
    </Stack>
  );
}
