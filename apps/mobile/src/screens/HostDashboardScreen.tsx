import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useBookings } from '@/hooks/useBookings';
import { useUpdateCharger } from '@/hooks/useChargers';
import { useHostDashboard } from '@/hooks/useHostDashboard';
import { useEarnings } from '@/hooks/usePayouts';
import { useAppStore } from '@/store/appStore';
import { formatPaisa, type Booking, type HostCharger } from '@/types';
import {
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  makeStyles,
  Row,
  Screen,
  SectionHeader,
  Skeleton,
  Stack,
  Stepper,
  Switch,
  Text,
  useTheme,
  useToast,
} from '@/ui';
import { HostHeader } from '@/features/host/HostHeader';
import { RequestCard, useRequestActions } from '@/features/host/requests';
import {
  bookingTime,
  chargerLiveState,
  driverName,
  isSmartCharger,
  isTodayBooking,
  LIVE_STATE_BADGE,
  splitVehicle,
  statusBadge,
} from '@/features/host/format';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const HostDashboardScreen: React.FC = () => {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const { chargers, totalEarningsPaisa, totalKwhDelivered, isLoading: dashLoading } = useHostDashboard();
  const bookingsQuery = useBookings();
  const bookings = bookingsQuery.data ?? [];
  const { data: earnings } = useEarnings();
  const { approve, startDecline, busyId, sheet } = useRequestActions();

  const pending = bookings.filter((b) => b.status === 'pending');
  const today = bookings
    .filter((b) => isTodayBooking(b) && (b.status === 'approved' || b.status === 'active'))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const firstName = user?.name?.split(' ')[0];
  const loading = dashLoading || bookingsQuery.isLoading;

  return (
    <Screen
      header={<HostHeader title={firstName ? `${greeting()}, ${firstName}` : greeting()} />}
      refreshing={bookingsQuery.isRefetching}
      onRefresh={() => bookingsQuery.refetch()}
    >
      <Stack gap="xxxl">
        <EarningsCard
          loading={dashLoading}
          totalPaisa={totalEarningsPaisa}
          kwh={totalKwhDelivered}
          availablePaisa={earnings?.availablePaisa}
          onPayouts={() => router.push('/(host)/(tabs)/profile')}
        />

        {bookingsQuery.isError ? (
          <Card>
            <ErrorState compact message="We could not load your bookings." onAction={() => bookingsQuery.refetch()} />
          </Card>
        ) : (
          <>
            <Stack gap="md">
              <SectionHeader
                title="Needs your action"
                actionLabel={pending.length > 2 ? `See all ${pending.length}` : undefined}
                onAction={() => router.push('/(host)/(tabs)/bookings')}
              />
              {loading ? (
                <Skeleton height={220} radius={16} />
              ) : pending.length === 0 ? (
                <Card>
                  <EmptyState
                    compact
                    icon="checkmark-done-outline"
                    title="You're all caught up"
                    message="New booking requests appear here. We also let you know by notification."
                  />
                </Card>
              ) : (
                pending.slice(0, 2).map((b) => (
                  <RequestCard key={b.id} booking={b} compact onApprove={approve} onDecline={startDecline} busy={busyId === b.id} />
                ))
              )}
            </Stack>

            <Stack gap="md">
              <SectionHeader title="Today's sessions" actionLabel="Schedule" onAction={() => router.push({ pathname: '/(host)/(tabs)/bookings', params: { tab: 'upcoming' } })} />
              {loading ? <Skeleton height={76} radius={16} /> : <TodaySessions sessions={today} />}
            </Stack>
          </>
        )}

        <Stack gap="md">
          <SectionHeader title="Your chargers" actionLabel="Manage" onAction={() => router.push('/(host)/(tabs)/chargers')} />
          {dashLoading ? (
            <Skeleton height={160} radius={16} />
          ) : chargers.length === 0 ? (
            <Card>
              <EmptyState
                compact
                icon="flash-outline"
                title="No chargers yet"
                message="List your charger and start earning from EV drivers nearby."
                actionLabel="Add a charger"
                onAction={() => router.push('/(host)/wizard')}
              />
            </Card>
          ) : (
            <Card padding="none">
              {chargers.map((c, i) => (
                <React.Fragment key={c.id}>
                  {i > 0 ? <Divider /> : null}
                  <ChargerStatusRow charger={c} bookings={bookings} />
                </React.Fragment>
              ))}
            </Card>
          )}
        </Stack>

        {chargers.length > 0 ? <PricingCard chargers={chargers} /> : null}
      </Stack>
      {sheet}
    </Screen>
  );
};

/* ---------- Earnings ---------- */

function EarningsCard({
  loading,
  totalPaisa,
  kwh,
  availablePaisa,
  onPayouts,
}: {
  loading: boolean;
  totalPaisa: number;
  kwh: number;
  availablePaisa?: number;
  onPayouts: () => void;
}) {
  const styles = useStyles();
  return (
    <Card variant="elevated" padding="xl">
      <Stack gap="lg">
        <Stack gap="xs">
          <Text variant="overline" tone="secondary">
            Total earned
          </Text>
          {loading ? (
            <Skeleton height={38} width="60%" />
          ) : (
            <Text variant="display" tabular accessibilityLabel={`Total earned: ${formatPaisa(totalPaisa)}`}>
              {formatPaisa(totalPaisa)}
            </Text>
          )}
          <Text variant="footnote" tone="tertiary">
            What you kept from completed sessions, after the Charge.pk fee
          </Text>
        </Stack>
        <Divider />
        <Row gap="lg" align="flex-start">
          <Stack flex={1} gap="xxs">
            <Text variant="caption" tone="secondary">
              Energy delivered
            </Text>
            <Text variant="title3" tabular>
              {kwh.toLocaleString('en-PK', { maximumFractionDigits: 1 })} kWh
            </Text>
          </Stack>
          <View style={styles.vline} />
          <Stack flex={1} gap="xxs">
            <Text variant="caption" tone="secondary">
              Ready to withdraw
            </Text>
            {availablePaisa === undefined ? (
              <Skeleton height={24} width="70%" />
            ) : (
              <Text variant="title3" tone="success" tabular>
                {formatPaisa(availablePaisa)}
              </Text>
            )}
          </Stack>
        </Row>
        <Button title="Payouts" variant="secondary" size="sm" iconRight="chevron-forward" onPress={onPayouts} style={{ alignSelf: 'flex-start' }} />
      </Stack>
    </Card>
  );
}

/* ---------- Today's sessions ---------- */

function TodaySessions({ sessions }: { sessions: Booking[] }) {
  const styles = useStyles();
  if (sessions.length === 0) {
    return (
      <Card variant="filled">
        <Row gap="md">
          <Icon name="calendar-clear-outline" size="lg" tone="tertiary" />
          <Text variant="callout" tone="secondary" style={{ flex: 1 }}>
            No sessions booked for today.
          </Text>
        </Row>
      </Card>
    );
  }
  return (
    <Card padding="none">
      {sessions.map((b, i) => {
        const status = statusBadge(b.status);
        const { model } = splitVehicle(b.vehicleName);
        return (
          <React.Fragment key={b.id}>
            {i > 0 ? <Divider inset={88} /> : null}
            <View style={styles.sessionRow} accessible accessibilityLabel={`${bookingTime(b)}, ${driverName(b)}, ${model}, ${status.label}`}>
              <View style={styles.timeBox}>
                <Text variant="bodyStrong" tabular>
                  {b.startTime}
                </Text>
                <Text variant="caption" tone="tertiary" tabular>
                  to {b.endTime}
                </Text>
              </View>
              <Stack flex={1} gap="xxs">
                <Text variant="body" weight="medium" numberOfLines={1}>
                  {driverName(b)}
                </Text>
                <Text variant="footnote" tone="secondary" numberOfLines={2}>
                  {model}
                  {b.gateCode ? ` · Gate code ${b.gateCode}` : ''}
                </Text>
              </Stack>
              <Badge label={status.label} tone={status.tone} dot />
            </View>
          </React.Fragment>
        );
      })}
    </Card>
  );
}

/* ---------- Charger status ---------- */

function ChargerStatusRow({ charger: c, bookings }: { charger: HostCharger; bookings: Booking[] }) {
  const t = useTheme();
  const styles = useStyles();
  const state = LIVE_STATE_BADGE[chargerLiveState(c, bookings)];
  const smart = isSmartCharger(c);

  return (
    <Stack gap="md" padding="lg">
      <Row gap="md" align="flex-start">
        <View style={[styles.iconWrap, { backgroundColor: smart ? t.colors.solarSoft : t.colors.primarySoft }]}>
          <Icon name={smart ? 'sunny-outline' : 'flash-outline'} size="md" color={smart ? t.colors.solar : t.colors.primarySoftText} />
        </View>
        <Stack flex={1} gap="xxs">
          <Text variant="body" weight="semibold" numberOfLines={2}>
            {c.name}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {c.powerKw} kW · {c.connectorType}
            {smart ? ' · Smart (OCPP)' : ''}
          </Text>
        </Stack>
        <Badge label={state.label} tone={state.tone} dot />
      </Row>

      {smart ? (
        <Row gap="sm" align="flex-start" style={styles.note}>
          <Icon name="pulse-outline" size="sm" tone="tertiary" />
          <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
            Smart (OCPP) charger. Live readings appear here once it is connected to Charge.pk.
          </Text>
        </Row>
      ) : null}
    </Stack>
  );
}

/* ---------- Pricing ---------- */

function PricingCard({ chargers }: { chargers: HostCharger[] }) {
  const toast = useToast();
  const update = useUpdateCharger();
  const [selectedId, setSelectedId] = useState(chargers[0]!.id);
  const charger = chargers.find((c) => c.id === selectedId) ?? chargers[0]!;

  const [rate, setRate] = useState(charger.ratePerKwhPaisa / 100);
  const [bay, setBay] = useState((charger.parkingPerHourPaisa ?? 10_000) / 100);
  const [idle, setIdle] = useState(charger.unattendedFeePaisa / 100);
  const [autoAccept, setAutoAccept] = useState(!!charger.instantBook);

  // Show the saved values again when another charger is picked or its saved values change.
  const saved = { id: charger.id, rate: charger.ratePerKwhPaisa, bay: charger.parkingPerHourPaisa ?? 10_000, idle: charger.unattendedFeePaisa, instantBook: charger.instantBook };
  const [shown, setShown] = useState(saved);
  if (shown.id !== saved.id || shown.rate !== saved.rate || shown.bay !== saved.bay || shown.idle !== saved.idle || shown.instantBook !== saved.instantBook) {
    setShown(saved);
    setRate(saved.rate / 100);
    setBay(saved.bay / 100);
    setIdle(saved.idle / 100);
    setAutoAccept(!!saved.instantBook);
  }

  const dirty = useMemo(
    () => rate * 100 !== charger.ratePerKwhPaisa || bay * 100 !== saved.bay || idle * 100 !== charger.unattendedFeePaisa || autoAccept !== !!charger.instantBook,
    [rate, bay, idle, autoAccept, charger, saved.bay]
  );

  const save = async () => {
    try {
      await update.mutateAsync({
        id: charger.id,
        updates: {
          pricing: {
            energyPerKwhPaisa: Math.round(rate * 100),
            parkingPerHourPaisa: Math.round(bay * 100),
            overstayPerHourPaisa: Math.round(idle * 100),
            minBookingMinutes: charger.minBookingMinutes ?? 60,
          },
          instantBook: autoAccept,
        },
      });
      toast({ message: `Pricing saved for ${charger.name}. It applies to new bookings.`, tone: 'success' });
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not save pricing. Try again.', tone: 'danger' });
    }
  };

  return (
    <Stack gap="md">
      <SectionHeader title="Pricing and policy" />
      <Card>
        <Stack gap="lg">
          {chargers.length > 1 ? (
            <Row gap="sm" wrap accessibilityLabel="Charger">
              {chargers.map((c) => (
                <Chip key={c.id} label={c.name} selected={c.id === charger.id} onPress={() => setSelectedId(c.id)} />
              ))}
            </Row>
          ) : null}
          <Stack gap="xs">
            <Stepper label="Energy per kWh" value={rate} onChange={setRate} min={20} max={250} step={5} format={(v) => `₨ ${v}`} />
            <Stepper label="Bay per hour" value={bay} onChange={setBay} min={50} max={1000} step={25} format={(v) => `₨ ${v}`} />
          </Stack>
          <Stack gap="xs">
            <Stepper label="Overstay per hour" value={idle} onChange={setIdle} min={0} max={500} step={25} format={(v) => `₨ ${v}`} />
            <Text variant="footnote" tone="tertiary">
              Charged per hour when a car stays plugged in after charging.
            </Text>
          </Stack>
          <Divider />
          <Row gap="md">
            <Stack flex={1} gap="xxs">
              <Text variant="body" weight="medium">
                Auto-accept off-peak
              </Text>
              <Text variant="footnote" tone="secondary">
                Approve verified drivers automatically from 10:00 to 17:00.
              </Text>
            </Stack>
            <Switch value={autoAccept} onValueChange={setAutoAccept} accessibilityLabel="Auto-accept off-peak bookings" />
          </Row>
          <Button title="Save pricing" onPress={save} loading={update.isPending} disabled={!dirty} fullWidth />
        </Stack>
      </Card>
    </Stack>
  );
}

const useStyles = makeStyles((t) => ({
  vline: { width: 1, alignSelf: 'stretch', backgroundColor: t.colors.border },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: t.space.md, paddingHorizontal: t.space.lg, paddingVertical: t.space.md, minHeight: 64 },
  timeBox: { width: 60 },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  telemetry: { gap: t.space.sm, padding: t.space.md, borderRadius: t.radius.md, backgroundColor: t.colors.solarSoft },
  teleGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.space.sm, marginTop: t.space.xs },
  teleCell: { width: '50%', gap: t.space.xxs },
  note: { paddingHorizontal: t.space.md, paddingVertical: t.space.sm, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceMuted },
}));
