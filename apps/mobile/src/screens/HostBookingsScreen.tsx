import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useBookings } from '@/hooks/useBookings';
import { formatPaisa, type Booking } from '@/types';
import {
  Avatar,
  Badge,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  makeStyles,
  Row,
  Screen,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
} from '@/ui';
import { AppHaptics } from '@/utils/haptics';
import { HostHeader } from '@/features/host/HostHeader';
import { RequestCard, useRequestActions } from '@/features/host/requests';
import {
  bookingDay,
  bookingMoney,
  bookingTime,
  driverName,
  PAST_STATUSES,
  PAYMENT_LABEL,
  splitVehicle,
  statusBadge,
  UPCOMING_STATUSES,
} from '@/features/host/format';

type TabType = 'requests' | 'upcoming' | 'past';

function tabFromParam(tab?: string): TabType {
  if (tab === 'today' || tab === 'upcoming') return 'upcoming';
  if (tab === 'history' || tab === 'past') return 'past';
  return 'requests';
}

/** Today first, then tomorrow, then by date. */
function dayRank(b: Booking): string {
  if (b.date === 'Today') return '0';
  if (b.date === 'Tomorrow') return '1';
  return `2${b.date}`;
}

export const HostBookingsScreen: React.FC = () => {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<TabType>(tabFromParam(params.tab));
  // A link with a new ?tab= switches the tab.
  const [tabParam, setTabParam] = useState(params.tab);
  if (tabParam !== params.tab) {
    setTabParam(params.tab);
    if (params.tab) setActiveTab(tabFromParam(params.tab));
  }

  const { data: bookings = [], isLoading, isError, refetch, isRefetching } = useBookings();
  const { approve, startDecline, busyId, sheet } = useRequestActions();

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const upcomingBookings = bookings
    .filter((b) => UPCOMING_STATUSES.includes(b.status))
    .sort((a, b) => (dayRank(a) + a.startTime).localeCompare(dayRank(b) + b.startTime));
  const historyBookings = bookings.filter((b) => PAST_STATUSES.includes(b.status));

  const onTab = (tab: TabType) => {
    AppHaptics.selection();
    setActiveTab(tab);
  };

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <Stack gap="md">
        <Skeleton height={260} radius={16} />
        <Skeleton height={260} radius={16} />
      </Stack>
    );
  } else if (isError) {
    body = <ErrorState message="We could not load your bookings." onAction={() => refetch()} />;
  } else if (activeTab === 'requests') {
    body =
      pendingBookings.length === 0 ? (
        <EmptyState
          icon="checkmark-done-outline"
          title="No requests right now"
          message="Your chargers are live on the map. When a driver asks for a slot, it shows up here and you get a notification."
        />
      ) : (
        <Stack gap="lg">
          {pendingBookings.map((b) => (
            <RequestCard key={b.id} booking={b} onApprove={approve} onDecline={startDecline} busy={busyId === b.id} />
          ))}
        </Stack>
      );
  } else if (activeTab === 'upcoming') {
    body =
      upcomingBookings.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="Nothing coming up"
          message="Approved sessions show here with the driver's details and gate code."
        />
      ) : (
        <Stack gap="lg">
          {upcomingBookings.map((b) => (
            <UpcomingCard key={b.id} booking={b} />
          ))}
        </Stack>
      );
  } else {
    body =
      historyBookings.length === 0 ? (
        <EmptyState icon="time-outline" title="No past bookings yet" message="Completed, cancelled and declined bookings show here." />
      ) : (
        <Card padding="none">
          {historyBookings.map((b, i) => (
            <React.Fragment key={b.id}>
              {i > 0 ? <Divider /> : null}
              <PastRow booking={b} />
            </React.Fragment>
          ))}
        </Card>
      );
  }

  return (
    <Screen header={<HostHeader title="Bookings" />} refreshing={isRefetching} onRefresh={() => refetch()}>
      <Stack gap="xl">
        <SegmentedControl
          accessibilityLabel="Booking list"
          value={activeTab}
          onChange={onTab}
          options={[
            { label: pendingBookings.length > 0 ? `Requests (${pendingBookings.length})` : 'Requests', value: 'requests' },
            { label: 'Upcoming', value: 'upcoming' },
            { label: 'Past', value: 'past' },
          ]}
        />
        {body}
      </Stack>
      {sheet}
    </Screen>
  );
};

/* ---------- Upcoming ---------- */

function UpcomingCard({ booking: b }: { booking: Booking }) {
  const styles = useStyles();
  const status = statusBadge(b.status);
  const name = driverName(b);
  const { model, plate } = splitVehicle(b.vehicleName);
  const { net } = bookingMoney(b);

  return (
    <Card variant="elevated">
      <Stack gap="md">
        <Row gap="md" align="flex-start">
          <Stack flex={1} gap="xxs">
            <Text variant="overline" tone="primary">
              {bookingDay(b)}
            </Text>
            <Text variant="title2" tabular>
              {bookingTime(b)}
            </Text>
          </Stack>
          <Badge label={status.label} tone={status.tone} dot />
        </Row>

        <Row gap="md">
          <Avatar name={name} size={40} />
          <Stack flex={1} gap="xxs">
            <Text variant="body" weight="medium" numberOfLines={1}>
              {name}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              {model}
              {plate ? ` · ${plate}` : ''} · {b.chargerName}
            </Text>
          </Stack>
        </Row>

        {b.gateCode ? (
          <View style={styles.gate} accessible accessibilityLabel={`Gate code ${b.gateCode.split('').join(' ')}`}>
            <Icon name="key-outline" size="md" tone="primary" />
            <Text variant="subhead" tone="secondary" style={{ flex: 1 }}>
              Gate code sent to driver
            </Text>
            <Text variant="title3" tabular>
              {b.gateCode}
            </Text>
          </View>
        ) : null}

        <Divider />
        <Row justify="space-between" gap="md" align="flex-end">
          <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
            Paid by {PAYMENT_LABEL[b.paymentMethod] ?? b.paymentMethod}
            {'\n'}About {b.estimatedKwh} kWh
          </Text>
          <Stack gap="xxs" align="flex-end">
            <Text variant="caption" tone="secondary">
              You earn
            </Text>
            <Text variant="title3" tone="success" tabular>
              {formatPaisa(net)}
            </Text>
          </Stack>
        </Row>
      </Stack>
    </Card>
  );
}

/* ---------- Past ---------- */

function PastRow({ booking: b }: { booking: Booking }) {
  const styles = useStyles();
  const status = statusBadge(b.status);
  const { model } = splitVehicle(b.vehicleName);
  const { gross, net } = bookingMoney(b);

  let outcome: { text: string; tone: 'success' | 'secondary' };
  if (b.status === 'completed') outcome = { text: `You earned ${formatPaisa(net)}`, tone: 'success' };
  else if (b.status === 'no_show') outcome = { text: 'The driver did not arrive', tone: 'secondary' };
  else if (b.status === 'disputed') outcome = { text: 'Payment on hold while we review', tone: 'secondary' };
  else outcome = { text: `Driver refunded ${formatPaisa(b.refundPaisa ?? gross)}`, tone: 'secondary' };

  return (
    <View style={styles.pastRow}>
      <Row gap="md" align="flex-start">
        <Stack flex={1} gap="xxs">
          <Text variant="body" weight="medium" numberOfLines={1}>
            {model}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {driverName(b)} · {bookingDay(b)}, {b.startTime}
          </Text>
        </Stack>
        <Badge label={status.label} tone={status.tone} dot />
      </Row>
      <Text variant="subhead" tone={outcome.tone} weight={outcome.tone === 'success' ? 'semibold' : 'medium'} tabular>
        {outcome.text}
      </Text>
      {b.cancelReason ? (
        <Row gap="xs" align="flex-start">
          <Icon name="information-circle-outline" size="sm" tone="tertiary" />
          <Text variant="footnote" tone="tertiary" style={{ flex: 1 }}>
            {b.cancelReason}
          </Text>
        </Row>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  gate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    padding: t.space.md,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.primarySoft,
  },
  pastRow: { gap: t.space.xs, paddingHorizontal: t.space.lg, paddingVertical: t.space.md },
}));
