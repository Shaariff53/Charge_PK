import React from 'react';
import { View } from 'react-native';
import { SegmentedControl, Stack, Stepper, useTheme } from '@/ui';
import { FieldHint, FieldLabel, FormGroup, Notice, RowsCard, StepHeading, SwitchRow, useWizardForm, type StepProps } from '../form';
import { DAY_LABELS, STEPS } from '../meta';

export function AvailabilityStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { anchor } = useWizardForm();
  const days = Object.keys(draft.schedule);
  const openCount = days.filter((d) => draft.schedule[d]?.enabled).length;

  return (
    <Stack gap="xxxl">
      <StepHeading title={STEPS[6].title} helper={STEPS[6].helper} />

      <FormGroup title="Bookings">
        <View ref={anchor('bookingMode')} style={{ gap: t.space.sm }}>
          <FieldLabel label="How bookings are accepted" />
          <SegmentedControl
            accessibilityLabel="How bookings are accepted"
            value={draft.bookingMode}
            onChange={(bookingMode) => update({ bookingMode })}
            options={[
              { value: 'instant', label: 'Instant book' },
              { value: 'manual', label: 'I approve each' },
            ]}
          />
          <FieldHint>
            {draft.bookingMode === 'instant'
              ? 'Drivers are confirmed straight away, with no waiting.'
              : 'You get a request and accept or decline it. Drivers wait for your answer.'}
          </FieldHint>
        </View>
        <View ref={anchor('bufferMinutes')}>
          <RowsCard>
            <View style={{ padding: t.space.lg, gap: t.space.sm }}>
              <Stepper
                label="Buffer"
                value={draft.bufferMinutes}
                min={0}
                max={120}
                step={15}
                format={(m) => (m === 0 ? 'None' : `${m} min`)}
                onChange={(bufferMinutes) => update({ bufferMinutes })}
              />
              <FieldHint>Gap between bookings, to unplug, move cars and tidy the cable.</FieldHint>
            </View>
          </RowsCard>
        </View>
      </FormGroup>

      <FormGroup title="Open days" description={`Open ${openCount} of 7 days. Turn a day off to keep the bay for yourself.`}>
        {openCount === 0 ? (
          <Notice icon="warning-outline" tone="warning">
            Your bay is closed every day, so drivers cannot book it. Turn on at least one day.
          </Notice>
        ) : null}
        <View ref={anchor('schedule')}>
          <RowsCard>
            {days.map((key) => {
              const day = draft.schedule[key]!;
              return (
                <SwitchRow
                  key={key}
                  title={DAY_LABELS[key] ?? key}
                  description={day.enabled ? `${day.startTime} to ${day.endTime}` : 'Closed'}
                  value={day.enabled}
                  onChange={(enabled) => update({ schedule: { ...draft.schedule, [key]: { ...day, enabled } } })}
                />
              );
            })}
          </RowsCard>
        </View>
      </FormGroup>
    </Stack>
  );
}
