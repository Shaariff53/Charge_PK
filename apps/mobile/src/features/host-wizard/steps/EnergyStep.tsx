import React from 'react';
import { View } from 'react-native';
import { Stack, Stepper, useTheme } from '@/ui';
import type { ChargerListingDraft } from '@/types';
import { CheckRow, FormGroup, RowsCard, StepHeading, SwitchRow, useWizardForm, type StepProps } from '../form';
import { STEPS, formatKw } from '../meta';

type DeclarationKey = 'earthingConfirmed' | 'breakerConfirmed' | 'electricianInstalled' | 'safetyAcknowledged';

const DECLARATIONS: { key: DeclarationKey; title: string; description: string }[] = [
  { key: 'earthingConfirmed', title: 'Dedicated earth rod (5 ohms or less)', description: 'The charger is properly grounded, so no current can leak to the car body.' },
  { key: 'breakerConfirmed', title: 'Dedicated MCB and 30 mA RCBO', description: 'The charger is on its own circuit, separate from the household load.' },
  { key: 'electricianInstalled', title: 'Installed by a certified electrician', description: 'Wiring is rated for a continuous 32 A or 63 A load without overheating.' },
  { key: 'safetyAcknowledged', title: 'I will follow the safety routine', description: 'I will inspect the cable and socket, and stop charging if anything overheats.' },
];

export function EnergyStep({ draft, update }: StepProps) {
  const t = useTheme();
  const { errors, anchor } = useWizardForm();
  const missing = DECLARATIONS.some((d) => errors[d.key]);

  return (
    <Stack gap="xxxl">
      <StepHeading title={STEPS[4].title} helper={STEPS[4].helper} />

      <FormGroup title="Energy source">
        <RowsCard>
          <SwitchRow
            title="Rooftop solar"
            description="Net-metered solar with LESCO, K-Electric, IESCO or another DISCO."
            icon="sunny-outline"
            iconTone="solar"
            value={draft.isSolar}
            onChange={(isSolar) => update({ isSolar, solarCapacityKw: isSolar ? draft.solarCapacityKw ?? 10 : draft.solarCapacityKw })}
          />
          {draft.isSolar ? (
            <View style={{ paddingHorizontal: t.space.lg, paddingVertical: t.space.md }}>
              <Stepper
                label="Solar capacity"
                value={draft.solarCapacityKw ?? 10}
                min={3}
                max={50}
                format={formatKw}
                onChange={(solarCapacityKw) => update({ solarCapacityKw })}
              />
            </View>
          ) : null}
          <SwitchRow
            title="Backup power"
            description="UPS or generator keeps the charger on during load-shedding."
            icon="battery-charging-outline"
            iconTone="success"
            value={draft.hasBackupPower}
            onChange={(hasBackupPower) => update({ hasBackupPower })}
          />
        </RowsCard>
      </FormGroup>

      <FormGroup title="Safety declarations" description="All four are required before your charger can go live.">
        <RowsCard invalid={missing}>
          {DECLARATIONS.map((d) => (
            <View key={d.key} ref={anchor(d.key)}>
              <CheckRow
                title={d.title}
                description={d.description}
                checked={!!draft[d.key]}
                onChange={(v) => update({ [d.key]: v } as Partial<ChargerListingDraft>)}
                error={errors[d.key]}
              />
            </View>
          ))}
        </RowsCard>
      </FormGroup>
    </Stack>
  );
}
