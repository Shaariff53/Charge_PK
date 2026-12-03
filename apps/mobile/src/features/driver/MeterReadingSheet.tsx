import React, { useState } from 'react';
import { Button, Sheet, Stack, Text, TextField } from '@/ui';
import { Callout } from '@/features/explore/DetailParts';

export interface MeterReadingSheetProps {
  visible: boolean;
  mode: 'start' | 'finish';
  chargerName: string;
  /** The start reading, when finishing: the end reading cannot be lower. */
  startKwh?: number | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (meterKwh: number) => void | Promise<void>;
}

/** Parses "1,520.4" or "1520.4" kWh. */
export function parseKwh(input: string): number | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(cleaned)) return null;
  return Number(cleaned);
}

/**
 * Asks for the charger's energy meter reading (the kWh counter on the charger or its meter).
 * Home chargers cannot report energy to the app, so the bill comes from the start and end readings.
 * Both the driver and the host see every reading, and either can report a problem with one.
 */
export function MeterReadingSheet({ visible, mode, chargerName, startKwh, submitting, onClose, onSubmit }: MeterReadingSheetProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const start = mode === 'start';

  const submit = async () => {
    const kwh = parseKwh(value);
    if (kwh === null) return setError('Enter the number shown on the meter, for example 1520.4');
    if (!start && startKwh != null && kwh < startKwh) return setError(`The end reading cannot be lower than the start reading (${startKwh} kWh).`);
    setError(null);
    await onSubmit(kwh);
    setValue('');
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={start ? 'Start charging' : 'Finish charging'}
      subtitle={chargerName}
      footer={<Button title={start ? 'Start session' : 'Finish and see the bill'} icon={start ? 'flash-outline' : 'checkmark-circle-outline'} size="lg" fullWidth loading={submitting} disabled={!value.trim()} onPress={submit} />}
    >
      <Stack gap="lg">
        <Text variant="body" tone="secondary">
          {start
            ? 'Plug in your car, then read the energy counter (kWh) on the charger or its meter and enter it here.'
            : 'Unplug your car, then enter the energy counter (kWh) now. The energy you pay for is the difference from the start reading.'}
        </Text>
        <TextField
          label="Meter reading (kWh)"
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder={startKwh != null ? `${startKwh} or more` : 'e.g. 1520.4'}
          error={error ?? undefined}
          icon="speedometer-outline"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        {!start && startKwh != null ? (
          <Text variant="footnote" tone="secondary">
            Start reading: {startKwh} kWh
          </Text>
        ) : null}
        <Callout
          icon="eye-outline"
          title="Both of you see every reading"
          message="The host sees the readings too. If a reading looks wrong, either of you can report it from the booking."
        />
      </Stack>
    </Sheet>
  );
}
