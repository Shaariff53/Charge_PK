import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useBookings } from '@/hooks/useBookings';
import { useHostChargers, useToggleChargerAvailability } from '@/hooks/useChargers';
import type { Booking, HostCharger } from '@/types';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  makeStyles,
  Row,
  Screen,
  Skeleton,
  Stack,
  Switch,
  Text,
  useTheme,
  useToast,
} from '@/ui';
import { HostHeader } from '@/features/host/HostHeader';
import { CalendarSheet, EditChargerSheet } from '@/features/host/chargerSheets';
import {
  chargerLiveState,
  isSmartCharger,
  LIVE_STATE_BADGE,
  nextDays,
  ratePerUnit,
  verificationBadge,
} from '@/features/host/format';

export const HostChargersScreen: React.FC = () => {
  const router = useRouter();
  const toast = useToast();
  const { data: chargers = [], isLoading, isError, refetch, isRefetching } = useHostChargers();
  const { data: bookings = [] } = useBookings();
  const toggleAvailabilityMutation = useToggleChargerAvailability();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [calendarId, setCalendarId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Old links to the "Calendar" tab open the availability sheet of the first charger.
  const [linkChecked, setLinkChecked] = useState<{ tab?: string; count: number } | null>(null);
  if (!linkChecked || linkChecked.tab !== params.tab || linkChecked.count !== chargers.length) {
    setLinkChecked({ tab: params.tab, count: chargers.length });
    if (params.tab === 'calendar' && chargers.length > 0 && !calendarId) setCalendarId(chargers[0]!.id);
  }

  const handleToggleOnline = async (charger: HostCharger) => {
    setTogglingId(charger.id);
    try {
      await toggleAvailabilityMutation.mutateAsync(charger.id);
      toast({
        message: charger.available ? `${charger.name} is paused. Drivers cannot book it.` : `${charger.name} is accepting bookings.`,
        tone: charger.available ? 'neutral' : 'success',
      });
    } catch {
      toast({ message: 'Could not update availability. Try again.', tone: 'danger' });
    } finally {
      setTogglingId(null);
    }
  };

  const live = chargers.filter((c) => c.available).length;
  const addCharger = () => router.push('/(host)/wizard');

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <Stack gap="lg">
        <Skeleton height={320} radius={16} />
        <Skeleton height={320} radius={16} />
      </Stack>
    );
  } else if (isError) {
    body = <ErrorState message="We could not load your chargers." onAction={() => refetch()} />;
  } else if (chargers.length === 0) {
    body = (
      <EmptyState
        icon="flash-outline"
        title="List your first charger"
        message="Earn when EV drivers nearby need a charge. Listing takes about 10 minutes and goes live after a quick check."
        actionLabel="Add a charger"
        onAction={addCharger}
      />
    );
  } else {
    body = (
      <Stack gap="lg">
        <Row gap="md">
          <Text variant="subhead" tone="secondary" style={{ flex: 1 }}>
            {chargers.length} {chargers.length === 1 ? 'charger' : 'chargers'} · {live} live
          </Text>
          <Button title="Add a charger" icon="add" size="sm" variant="secondary" onPress={addCharger} />
        </Row>
        {chargers.map((ch) => (
          <ChargerCard
            key={ch.id}
            charger={ch}
            bookings={bookings}
            toggling={togglingId === ch.id}
            onToggle={() => handleToggleOnline(ch)}
            onEdit={() => setEditingId(ch.id)}
            onCalendar={() => setCalendarId(ch.id)}
          />
        ))}
        <Card variant="filled">
          <Row gap="md" align="flex-start">
            <Icon name="bulb-outline" size="lg" tone="solar" />
            <Stack flex={1} gap="xxs">
              <Text variant="body" weight="semibold">
                Want to earn more?
              </Text>
              <Text variant="footnote" tone="secondary">
                A second socket or your office wallbox lets you serve more drivers at the same time.
              </Text>
            </Stack>
          </Row>
        </Card>
      </Stack>
    );
  }

  return (
    <Screen header={<HostHeader title="Chargers" />} refreshing={isRefetching} onRefresh={() => refetch()}>
      {body}
      <EditChargerSheet charger={chargers.find((c) => c.id === editingId) ?? null} onClose={() => setEditingId(null)} />
      <CalendarSheet charger={chargers.find((c) => c.id === calendarId) ?? null} onClose={() => setCalendarId(null)} />
    </Screen>
  );
};

function ChargerCard({
  charger: ch,
  bookings,
  toggling,
  onToggle,
  onEdit,
  onCalendar,
}: {
  charger: HostCharger;
  bookings: Booking[];
  toggling: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onCalendar: () => void;
}) {
  const t = useTheme();
  const styles = useStyles();
  const smart = isSmartCharger(ch);
  const state = LIVE_STATE_BADGE[chargerLiveState(ch, bookings)];
  const verified = verificationBadge(ch);
  const blockedSoon = nextDays(14).filter((d) => (ch.blockedDates ?? []).includes(d.isoDate)).length;

  const specs = [
    { label: 'Power', value: `${ch.powerKw} kW` },
    { label: 'Connector', value: ch.connectorType },
    { label: 'Price', value: ratePerUnit(ch.ratePerKwhPaisa, 'kWh') },
    { label: 'Idle fee', value: ratePerUnit(ch.unattendedFeePaisa, 'h') },
  ];

  return (
    <Card variant="elevated">
      <Stack gap="lg">
        <Row gap="md" align="flex-start">
          <View style={[styles.iconWrap, { backgroundColor: ch.isSolarNetMetered ? t.colors.solarSoft : t.colors.primarySoft }]}>
            <Icon
              name={ch.isSolarNetMetered ? 'sunny-outline' : 'flash-outline'}
              size="lg"
              color={ch.isSolarNetMetered ? t.colors.solar : t.colors.primarySoftText}
            />
          </View>
          <Stack flex={1} gap="xxs">
            <Text variant="title3" numberOfLines={2} accessibilityRole="header">
              {ch.name}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              {ch.address} · {ch.city}
            </Text>
          </Stack>
        </Row>

        <Row gap="sm" wrap style={{ rowGap: t.space.sm }}>
          <Badge label={state.label} tone={state.tone} dot />
          <Badge label={verified.label} tone={verified.tone} icon={verified.icon} />
          {smart ? <Badge label="Smart (OCPP)" tone="info" icon="hardware-chip-outline" /> : null}
          {ch.isSolarNetMetered ? <Badge label="Solar" tone="solar" icon="sunny" /> : null}
        </Row>

        <View style={styles.specs}>
          {specs.map((s) => (
            <View key={s.label} style={styles.spec}>
              <Text variant="caption" tone="secondary">
                {s.label}
              </Text>
              <Text variant="subhead" weight="semibold" tabular numberOfLines={1}>
                {s.value}
              </Text>
            </View>
          ))}
        </View>

        <Row gap="md">
          <Stack flex={1} gap="xxs">
            <Text variant="body" weight="medium">
              Accepting bookings
            </Text>
            <Text variant="footnote" tone="secondary">
              {ch.available ? 'Drivers can find and book this charger.' : 'Paused. Hidden from drivers.'}
            </Text>
          </Stack>
          <Switch
            value={ch.available}
            onValueChange={onToggle}
            disabled={toggling}
            accessibilityLabel={`Accepting bookings at ${ch.name}`}
          />
        </Row>

        <Divider />

        <Stack gap="sm">
          <Row gap="xs">
            <Icon name={blockedSoon ? 'lock-closed-outline' : 'calendar-outline'} size="sm" tone="tertiary" />
            <Text variant="footnote" tone="secondary">
              {blockedSoon === 0
                ? 'Open every day for the next 2 weeks'
                : `${blockedSoon} ${blockedSoon === 1 ? 'day' : 'days'} blocked in the next 2 weeks`}
              {` · ${ch.bufferMinutes ?? 15} min between bookings`}
            </Text>
          </Row>
          <Row gap="sm">
            <Button title="Edit price" icon="pricetag-outline" variant="outline" size="sm" onPress={onEdit} style={{ flex: 1 }} accessibilityLabel={`Edit price and details of ${ch.name}`} />
            <Button title="Block dates" icon="calendar-outline" variant="outline" size="sm" onPress={onCalendar} style={{ flex: 1 }} accessibilityLabel={`Block dates for ${ch.name}`} />
          </Row>
        </Stack>
      </Stack>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  iconWrap: { width: 48, height: 48, borderRadius: t.radius.md, alignItems: 'center', justifyContent: 'center' },
  specs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: t.space.md,
    paddingVertical: t.space.md,
    paddingHorizontal: t.space.md,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surfaceMuted,
  },
  spec: { width: '50%', gap: t.space.xxs },
}));
