import React from 'react';
import { Image, View } from 'react-native';
import { Badge, Button, Card, Divider, Row, Stack, Text, makeStyles, useTheme } from '@/ui';
import { formatPaisa, pkrToPaisa, type ChargerListingDraft } from '@/types';
import { PAKISTAN_VEHICLE_CATALOG, checkVehicleCompatibility } from '@/data/vehicleCatalog';
import { FieldError, Notice, StepHeading, useWizardForm } from '../form';
import { CITY_OPTIONS, DAY_LABELS, HARDWARE_OPTIONS, PARKING_OPTIONS, STEPS, documentsFor, formatKw, splitEarnings } from '../meta';
import { validateStep } from '../validation';

const yesNo = (v: boolean) => (v ? 'Yes' : 'No');

export function ReviewStep({ draft, lang }: { draft: ChargerListingDraft; lang: 'en' | 'ur' }) {
  const { goToStep } = useWizardForm();
  const styles = useStyles();
  const t = useTheme();

  const city = CITY_OPTIONS.find((c) => c.value === draft.city)?.label ?? draft.city;
  const parking = PARKING_OPTIONS.find((p) => p.value === draft.parkingType)?.label ?? draft.parkingType;
  const hardware = HARDWARE_OPTIONS.find((h) => h.value === draft.hardwareType)?.label ?? draft.hardwareType;
  const compatible = PAKISTAN_VEHICLE_CATALOG.filter((v) => checkVehicleCompatibility(v, draft.connectors).isCompatible);
  const chosen = PAKISTAN_VEHICLE_CATALOG.filter((v) => draft.selectedVehicleIds.includes(v.id));
  const declarations = [draft.earthingConfirmed, draft.breakerConfirmed, draft.electricianInstalled, draft.safetyAcknowledged].filter(Boolean).length;
  const energy = splitEarnings(pkrToPaisa(draft.pricePerKwhPkr ?? 65), draft.commissionRate);
  const openDays = Object.keys(draft.schedule).filter((d) => draft.schedule[d]?.enabled);
  const docs = documentsFor(draft);
  const docsAdded = docs.filter((d) => !!draft[d.key]?.uri).length;

  const issues = Array.from({ length: 8 }, (_, i) => validateStep(i + 1, draft, lang));
  const problemCount = issues.filter((e) => Object.keys(e).length > 0).length;

  const section = (step: number, rows: [string, string][], extra?: React.ReactNode) => {
    const errs = Object.values(issues[step - 1] ?? {});
    return (
      <Card key={step} padding="lg" style={errs.length ? { borderColor: t.colors.danger } : undefined}>
        <Stack gap="md">
          <Row gap="sm" justify="space-between">
            <Stack gap="xxs" flex={1}>
              <Text variant="caption" tone="tertiary">
                Step {step}
              </Text>
              <Text variant="bodyStrong" accessibilityRole="header">
                {STEPS[step - 1]!.short}
              </Text>
            </Stack>
            {errs.length ? <Badge label="Needs attention" tone="danger" dot /> : null}
            <Button title="Edit" variant="ghost" size="sm" onPress={() => goToStep(step)} accessibilityLabel={`Edit ${STEPS[step - 1]!.short}`} />
          </Row>
          {errs.length ? (
            <Stack gap="xs">
              {errs.map((m) => (
                <FieldError key={m} message={m} />
              ))}
            </Stack>
          ) : null}
          <Divider />
          <Stack gap="sm">
            {rows.map(([label, value]) => (
              <View key={label} style={styles.kv}>
                <Text variant="subhead" tone="secondary" style={styles.k}>
                  {label}
                </Text>
                <Text variant="subhead" style={styles.v}>
                  {value || 'Not set'}
                </Text>
              </View>
            ))}
          </Stack>
          {extra}
        </Stack>
      </Card>
    );
  };

  return (
    <Stack gap="lg">
      <StepHeading title={STEPS[8].title} helper={STEPS[8].helper} />

      {problemCount > 0 ? (
        <Notice icon="alert-circle-outline" tone="danger" title={`${problemCount} ${problemCount === 1 ? 'section needs' : 'sections need'} attention`}>
          Fix the sections marked below before you submit.
        </Notice>
      ) : (
        <Notice icon="checkmark-circle-outline" tone="success" title="Everything is filled in">
          Submit when you are ready. You can still edit your listing while it is in review.
        </Notice>
      )}

      {section(
        1,
        [
          ['Name', draft.name],
          ['Description', draft.description],
          ['Photos', `${draft.photos.length} (sample images)`],
        ],
        draft.photos.length ? (
          <Row gap="sm" wrap>
            {draft.photos.slice(0, 6).map((p, i) => (
              <Image key={`${p.uri}-${i}`} source={{ uri: p.uri }} style={styles.thumb} accessibilityLabel={`Photo ${i + 1}`} />
            ))}
          </Row>
        ) : null
      )}
      {section(2, [
        ['Address', [draft.houseNo, draft.street, draft.area, city].filter(Boolean).join(', ')],
        ['Parking', parking],
        ['Access', draft.accessType === '24_7' ? 'Any time, 24/7' : 'Limited hours'],
        ['Gated', yesNo(draft.isGatedCommunity)],
        ['Instructions', draft.accessInstructions ? 'Added (private)' : ''],
      ])}
      {section(3, [
        ['Charger', `${draft.brand} ${draft.model}`.trim()],
        ['Type', `${hardware}, ${draft.currentType}`],
        ['Connectors', draft.connectors.join(', ')],
        ['Power', `${formatKw(draft.powerKw)}, ${draft.phase === 'three' ? 'three phase' : 'single phase'}`],
        ['Cable attached', yesNo(draft.cableTethered)],
        ['Smart (OCPP)', yesNo(draft.ocppSmart)],
      ])}
      {section(4, [
        ['Accepts', draft.compatibilityMode === 'all_compatible' ? `All compatible cars (${compatible.length})` : `${chosen.length} chosen models`],
        ...(draft.compatibilityMode === 'custom_selection' ? ([['Models', chosen.map((v) => `${v.make} ${v.model}`).join(', ')]] as [string, string][]) : []),
      ])}
      {section(5, [
        ['Solar', draft.isSolar ? `Yes, ${formatKw(draft.solarCapacityKw ?? 10)}` : 'No'],
        ['Backup power', yesNo(draft.hasBackupPower)],
        ['Safety', `${declarations} of 4 declarations confirmed`],
      ])}
      {section(6, [
        ['Energy', `${formatPaisa(energy.grossPaisa)} per kWh`],
        ['You keep', `${formatPaisa(energy.netPaisa)} per kWh`],
        ['Parking', `${formatPaisa(pkrToPaisa(draft.pricePerHourPkr))} per hour`],
        ['Overstay', `${formatPaisa(pkrToPaisa(draft.idleFeePerHourPkr))} per hour`],
        ['Minimum booking', `${draft.minBookingHours} ${draft.minBookingHours === 1 ? 'hour' : 'hours'}`],
      ])}
      {section(7, [
        ['Bookings', draft.bookingMode === 'instant' ? 'Instant book' : 'You approve each'],
        ['Buffer', draft.bufferMinutes ? `${draft.bufferMinutes} min` : 'None'],
        ['Open', openDays.length === 7 ? 'Every day' : openDays.map((d) => (DAY_LABELS[d] ?? d).slice(0, 3)).join(', ') || 'Closed'],
      ])}
      {section(8, [
        ['Documents', `${docsAdded} of ${docs.length} added (sample images)`],
        ['Rented property', yesNo(draft.isRentedProperty)],
      ])}

      <Text variant="footnote" tone="tertiary" align="center" style={{ marginTop: t.space.sm }}>
        By submitting, you confirm these details are accurate and your installation is safe.
      </Text>
    </Stack>
  );
}

const useStyles = makeStyles((t) => ({
  kv: { flexDirection: 'row', gap: t.space.md, alignItems: 'flex-start' },
  k: { width: 116 },
  v: { flex: 1 },
  thumb: { width: 56, height: 56, borderRadius: t.radius.sm, backgroundColor: t.colors.surfaceMuted },
}));
