import React, { useState } from 'react';
import { View } from 'react-native';
import * as Location from 'expo-location';
import { PK_BOUNDS } from '@charge-pk/shared';
import { InteractiveMap } from '@/components/InteractiveMap';
import { centerCamera } from '@/features/explore/geo';
import { Button, SegmentedControl, Select, Stack, Text, TextField, useTheme } from '@/ui';
import { ChoiceTiles, FieldError, FieldHint, FieldLabel, FormGroup, RowsCard, StepHeading, SwitchRow, useWizardForm, type StepProps } from '../form';
import { CITY_OPTIONS, PARKING_OPTIONS, STEPS } from '../meta';

export function LocationStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { errors, anchor } = useWizardForm();
  const [locating, setLocating] = useState(false);
  const [pasted, setPasted] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const inPakistan = (lat: number, lng: number) => lat >= PK_BOUNDS.minLat && lat <= PK_BOUNDS.maxLat && lng >= PK_BOUNDS.minLng && lng <= PK_BOUNDS.maxLng;

  const locateMe = async () => {
    setLocating(true);
    setPinError(null);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setPinError('Location is off for Charge.pk. Turn it on, or paste the coordinates instead.');
        return;
      }
      const here = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude: lat, longitude: lng } = here.coords;
      if (!inPakistan(lat, lng)) {
        setPinError('That location is outside Pakistan. Stand at the charger and try again, or paste its coordinates.');
        return;
      }
      update({ coordinates: { lat, lng } });
    } catch {
      setPinError('Could not get your location. Try again, or paste the coordinates.');
    } finally {
      setLocating(false);
    }
  };

  const applyPasted = () => {
    const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(pasted);
    const lat = m ? Number(m[1]) : NaN;
    const lng = m ? Number(m[2]) : NaN;
    if (!m || !inPakistan(lat, lng)) {
      setPinError('Paste them as "latitude, longitude", for example 31.4628, 74.4085 (a place in Pakistan).');
      return;
    }
    setPinError(null);
    update({ coordinates: { lat, lng } });
  };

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

      <FormGroup title="Exact location">
        <View ref={anchor('coordinates')} style={{ gap: t.space.md }}>
          <FieldHint>
            Drivers see only the area (about 300 m around the charger) until you accept their booking. Stand next to the charger and use
            your location, or open Google Maps, long-press the spot and paste the numbers it shows.
          </FieldHint>
          {draft.coordinates ? (
            <View style={{ height: 160, borderRadius: t.radius.lg, overflow: 'hidden' }}>
              <InteractiveMap
                interactive={false}
                userLocation={draft.coordinates}
                initialCamera={(_size, i) => centerCamera(draft.coordinates!, 0.0015, i)}
                accessibilityLabel="Where your charger is"
              />
            </View>
          ) : null}
          {draft.coordinates ? (
            <Text variant="footnote" tone="secondary" tabular>
              {draft.coordinates.lat.toFixed(5)}, {draft.coordinates.lng.toFixed(5)}
            </Text>
          ) : null}
          <Button title={draft.coordinates ? 'Update to my current location' : 'Use my current location'} icon="locate-outline" variant="secondary" loading={locating} onPress={locateMe} />
          <TextField
            label="Or paste coordinates"
            placeholder="31.4628, 74.4085"
            value={pasted}
            onChangeText={setPasted}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={applyPasted}
            trailing={<Button title="Set" size="sm" variant="ghost" disabled={!pasted.trim()} onPress={applyPasted} />}
          />
          <FieldError message={pinError ?? errors.coordinates} />
        </View>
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
