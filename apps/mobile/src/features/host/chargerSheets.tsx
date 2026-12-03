import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSetDateBlocked, useUpdateCharger } from '@/hooks/useChargers';
import type { HostCharger } from '@/types';
import {
  Button,
  Chip,
  Divider,
  Icon,
  IconButton,
  makeStyles,
  Row,
  Sheet,
  Stack,
  Stepper,
  Text,
  TextField,
  useTheme,
  useToast,
} from '@/ui';
import { AppHaptics } from '@/utils/haptics';
import { nextDays } from './format';

/* ---------- Edit charger (price, idle fee, parking, house rules) ---------- */

export function EditChargerSheet({ charger, onClose }: { charger: HostCharger | null; onClose: () => void }) {
  const t = useTheme();
  const toast = useToast();
  const update = useUpdateCharger();
  const [name, setName] = useState('');
  const [rate, setRate] = useState(65);
  const [bay, setBay] = useState(100);
  const [idle, setIdle] = useState(150);
  const [parking, setParking] = useState('');
  const [rules, setRules] = useState<string[]>([]);
  const [newRule, setNewRule] = useState('');
  const [tried, setTried] = useState(false);

  // Fill the form each time the sheet opens for a charger.
  const chargerId = charger?.id;
  const [filledFor, setFilledFor] = useState<string | undefined>();
  if (filledFor !== chargerId) {
    setFilledFor(chargerId);
    if (charger) {
      setName(charger.name);
      setRate(charger.ratePerKwhPaisa / 100);
      setBay((charger.parkingPerHourPaisa ?? 10_000) / 100);
      setIdle(charger.unattendedFeePaisa / 100);
      setParking(charger.accessInstructions ?? '');
      setRules(charger.houseRules ?? []);
      setNewRule('');
      setTried(false);
    }
  }

  const nameError = name.trim().length < 3 ? 'Give your charger a name of at least 3 letters.' : null;
  // A live listing's name, place and hardware were checked by our team, so they are fixed.
  const nameLocked = charger?.status === 'approved';

  const addRule = () => {
    const r = newRule.trim();
    if (!r) return;
    setRules((prev) => [...prev, r]);
    setNewRule('');
  };

  const save = async () => {
    setTried(true);
    if (!charger || nameError) return;
    try {
      await update.mutateAsync({
        id: charger.id,
        updates: {
          ...(nameLocked || name.trim() === charger.name ? {} : { name: name.trim() }),
          pricing: {
            energyPerKwhPaisa: Math.round(rate * 100),
            parkingPerHourPaisa: Math.round(bay * 100),
            overstayPerHourPaisa: Math.round(idle * 100),
            minBookingMinutes: charger.minBookingMinutes ?? 60,
          },
          accessInstructions: parking.trim(),
          houseRules: rules,
        },
      });
      onClose();
      toast({ message: 'Charger details saved.', tone: 'success' });
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not save the charger. Try again.', tone: 'danger' });
    }
  };

  return (
    <Sheet
      visible={!!charger}
      onClose={onClose}
      title="Edit charger"
      subtitle={charger?.name}
      footer={<Button title="Save changes" fullWidth loading={update.isPending} onPress={save} />}
    >
      <TextField
        label="Charger name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. DHA Phase 5 Solar EV Bay"
        error={tried && !nameLocked ? nameError : null}
        helper={nameLocked ? 'Checked by our team, so it cannot change on a live listing. Contact support to rename it.' : undefined}
        editable={!nameLocked}
        maxLength={80}
      />
      <Stack gap="md">
        <Text variant="label">Pricing</Text>
        <Stepper label="Energy per kWh" value={rate} onChange={setRate} min={20} max={250} step={5} format={(v) => `₨ ${v}`} />
        <Stepper label="Bay per hour" value={bay} onChange={setBay} min={50} max={1000} step={25} format={(v) => `₨ ${v}`} />
        <Stepper label="Overstay per hour" value={idle} onChange={setIdle} min={0} max={500} step={25} format={(v) => `₨ ${v}`} />
        <Text variant="footnote" tone="tertiary">
          New prices apply to new bookings. Overstay is charged after a 15-minute grace period when a car stays past its booking.
        </Text>
      </Stack>
      <TextField
        label="Access instructions"
        optional
        helper="Private: drivers see these only once you accept their booking."
        value={parking}
        onChangeText={setParking}
        placeholder="e.g. Gate code 4421. Park on the left of the porch. Cable provided."
        multiline
        maxLength={1000}
      />
      <Stack gap="sm">
        <Text variant="label">House rules</Text>
        {rules.length > 0 ? (
          <View style={{ borderRadius: t.radius.md, borderWidth: 1, borderColor: t.colors.border }}>
            {rules.map((rule, idx) => (
              <React.Fragment key={`${rule}-${idx}`}>
                {idx > 0 ? <Divider /> : null}
                <Row gap="sm" style={{ paddingLeft: t.space.md, paddingRight: t.space.xs, minHeight: 52 }}>
                  <Text variant="callout" style={{ flex: 1 }}>
                    {rule}
                  </Text>
                  <IconButton
                    icon="trash-outline"
                    tone="danger"
                    size={40}
                    accessibilityLabel={`Remove rule: ${rule}`}
                    onPress={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                  />
                </Row>
              </React.Fragment>
            ))}
          </View>
        ) : (
          <Text variant="footnote" tone="tertiary">
            No house rules yet.
          </Text>
        )}
        <TextField
          label="Add a rule"
          value={newRule}
          onChangeText={setNewRule}
          placeholder="e.g. Ring the bell on arrival"
          returnKeyType="done"
          onSubmitEditing={addRule}
          trailing={
            <IconButton icon="add" variant="filled" size={36} accessibilityLabel="Add rule" disabled={!newRule.trim()} onPress={addRule} />
          }
        />
      </Stack>
    </Sheet>
  );
}

/* ---------- Availability calendar (blocked dates + buffer) ---------- */

const BUFFERS = [15, 30, 45] as const;

export function CalendarSheet({ charger, onClose }: { charger: HostCharger | null; onClose: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const setBlocked = useSetDateBlocked();
  const update = useUpdateCharger();
  const [pendingDate, setPendingDate] = useState<string | null>(null);
  const days = nextDays(14);
  const blocked = charger?.blockedDates ?? [];
  const blockedSoon = days.filter((d) => blocked.includes(d.isoDate)).length;
  const buffer = charger?.bufferMinutes ?? 15;

  const onDay = async (iso: string) => {
    if (!charger || pendingDate) return;
    setPendingDate(iso);
    try {
      AppHaptics.selection();
      await setBlocked.mutateAsync({ chargerId: charger.id, date: iso, blocked: !blocked.includes(iso) });
    } catch {
      toast({ message: 'Could not update blocked dates. Try again.', tone: 'danger' });
    } finally {
      setPendingDate(null);
    }
  };

  const onBuffer = async (mins: number) => {
    if (!charger || mins === buffer) return;
    try {
      await update.mutateAsync({ id: charger.id, updates: { bufferMinutes: mins } });
      toast({ message: `Buffer set to ${mins} minutes.`, tone: 'success' });
    } catch {
      toast({ message: 'Could not save the buffer time. Try again.', tone: 'danger' });
    }
  };

  const first = days[0]!;
  const last = days[days.length - 1]!;

  return (
    <Sheet
      visible={!!charger}
      onClose={onClose}
      title="Availability"
      subtitle={charger?.name}
      footer={<Button title="Done" fullWidth onPress={onClose} />}
    >
      <Stack gap="sm">
        <Row justify="space-between">
          <Text variant="label">
            {first.dayNum} {first.monthName} – {last.dayNum} {last.monthName}
          </Text>
          <Text variant="footnote" tone="secondary" tabular>
            {blockedSoon === 0 ? 'All days open' : `${blockedSoon} blocked`}
          </Text>
        </Row>
        <Text variant="footnote" tone="secondary">
          Tap a day to block it for maintenance or a private event. Tap it again to open it.
        </Text>
      </Stack>

      <View style={styles.grid} accessibilityLabel="Next 14 days">
        {days.map((d) => {
          const isBlocked = blocked.includes(d.isoDate);
          const busy = pendingDate === d.isoDate;
          return (
            <View key={d.isoDate} style={styles.cellWrap}>
              <Pressable
                onPress={() => onDay(d.isoDate)}
                disabled={!!pendingDate}
                accessibilityRole="button"
                accessibilityLabel={`${d.dayName} ${d.dayNum} ${d.monthName}${d.isToday ? ', today' : ''}: ${isBlocked ? 'blocked' : 'open'}`}
                accessibilityHint={isBlocked ? 'Opens this day for bookings' : 'Blocks this day'}
                accessibilityState={{ selected: isBlocked, busy }}
                style={({ pressed }) => [
                  styles.cell,
                  isBlocked ? styles.cellBlocked : styles.cellOpen,
                  d.isToday && !isBlocked && styles.cellToday,
                  pressed && { opacity: 0.75 },
                  busy && { opacity: 0.5 },
                ]}
              >
                <Text variant="caption" tone={isBlocked ? 'danger' : 'secondary'}>
                  {d.dayName.slice(0, 2)}
                </Text>
                <Text variant="bodyStrong" tabular tone={isBlocked ? 'danger' : 'default'}>
                  {d.dayNum}
                </Text>
                <Icon
                  name={isBlocked ? 'lock-closed' : 'checkmark'}
                  size="xs"
                  color={isBlocked ? t.colors.danger : t.colors.success}
                />
              </Pressable>
            </View>
          );
        })}
      </View>

      <Row gap="lg" wrap>
        <Row gap="xs">
          <Icon name="checkmark" size="xs" tone="success" />
          <Text variant="footnote" tone="secondary">
            Open for bookings
          </Text>
        </Row>
        <Row gap="xs">
          <Icon name="lock-closed" size="xs" tone="danger" />
          <Text variant="footnote" tone="secondary">
            Blocked
          </Text>
        </Row>
      </Row>

      <Divider />

      <Stack gap="sm">
        <Text variant="label">Time between bookings</Text>
        <Text variant="footnote" tone="secondary">
          Gives the last driver time to unplug and drive out before the next one arrives.
        </Text>
        <Row gap="sm" wrap>
          {BUFFERS.map((m) => (
            <Chip key={m} label={`${m} min`} icon="timer-outline" selected={buffer === m} onPress={() => onBuffer(m)} disabled={update.isPending} />
          ))}
        </Row>
      </Stack>
    </Sheet>
  );
}

const useStyles = makeStyles((t) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  cellWrap: { width: `${100 / 7}%`, padding: 3 },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 72,
    borderRadius: t.radius.md,
    borderWidth: 1,
  },
  cellOpen: { backgroundColor: t.colors.surface, borderColor: t.colors.border },
  cellToday: { borderColor: t.colors.primary, borderWidth: 2 },
  cellBlocked: { backgroundColor: t.colors.dangerSoft, borderColor: t.colors.danger },
}));
