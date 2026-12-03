import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { formatBookingDate, formatSlot } from '@/features/driver/bookingUtils';
import { IconTile } from '@/features/driver/parts';
import { Booking, ChargingSession, formatPaisa } from '@/types';
import { Badge, Button, Card, Divider, EmptyState, Icon, makeStyles, Row, Screen, Skeleton, Stack, Text, useTheme, type IconName } from '@/ui';

interface ChargingSessionScreenProps {
  session: ChargingSession | null;
  isLoading?: boolean;
  isFinishing?: boolean;
  /** Opens the end-of-session meter reading. */
  onFinish: () => void;
  onMessageHost?: () => void;
  onOpenBooking?: () => void;
  onFindCharger: () => void;
  /** The next confirmed booking, shown as a shortcut when nothing is charging. */
  nextBooking?: Booking | null;
  onOpenNextBooking?: () => void;
}

function formatTimer(totalSecs: number): string {
  const s = Math.max(0, Math.floor(totalSecs));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatClock(iso: string): string {
  const local = new Date(Date.parse(iso) + 5 * 3_600_000);
  const h = local.getUTCHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(local.getUTCMinutes()).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** The session in progress: time plugged in, time left in the booking, the start reading and what is already billed. */
export const ChargingSessionScreen: React.FC<ChargingSessionScreenProps> = (props) => {
  const { session, isLoading } = props;
  const header = <AppHeader title="Charge" />;
  if (isLoading && !session) {
    return (
      <Screen header={header}>
        <Stack gap="lg">
          <Skeleton height={200} radius={16} />
          <Skeleton height={120} radius={16} />
        </Stack>
      </Screen>
    );
  }
  if (!session) return <NoSession {...props} header={header} />;
  return <LiveSession {...props} session={session} header={header} />;
};

function LiveSession({ session, header, isFinishing, onFinish, onMessageHost, onOpenBooking }: ChargingSessionScreenProps & { session: ChargingSession; header: React.ReactNode }) {
  const t = useTheme();
  const styles = useStyles();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = (now - Date.parse(session.startedAt)) / 1000;
  const leftSecs = (Date.parse(session.endAt) - now) / 1000;
  const over = leftSecs < 0;
  const graceLeft = leftSecs + 15 * 60;

  return (
    <Screen header={header}>
      <Stack gap="xl">
        <Card variant="elevated">
          <Stack gap="lg" align="center">
            <Badge label="Charging" tone="success" dot size="md" />
            <Text style={styles.hero} tabular accessibilityLabel={`Plugged in for ${formatTimer(elapsed)}`}>
              {formatTimer(elapsed)}
            </Text>
            <Text variant="callout" tone="secondary" align="center">
              {session.chargerName}
              {'\n'}
              {session.vehicleName}
            </Text>
            <View style={[styles.pill, over && { backgroundColor: t.colors.warningSoft }]}>
              <Icon name={over ? 'alert-circle-outline' : 'time-outline'} size="sm" tone={over ? 'warning' : 'secondary'} />
              <Text variant="label" tone={over ? 'warning' : 'secondary'} tabular>
                {over
                  ? graceLeft > 0
                    ? `Booking ended · ${Math.ceil(graceLeft / 60)} min until overstay`
                    : 'Overstay is being charged'
                  : `${formatTimer(leftSecs)} left · until ${formatClock(session.endAt)}`}
              </Text>
            </View>
          </Stack>
        </Card>

        <Card variant="filled">
          <Stack gap="md">
            <Row justify="space-between">
              <Text variant="callout" tone="secondary">
                Meter at start
              </Text>
              <Text variant="label" tabular>
                {session.startMeterKwh} kWh
              </Text>
            </Row>
            <Row justify="space-between">
              <Text variant="callout" tone="secondary">
                Bay ({formatPaisa(session.parkingPerHourPaisa)}/h)
              </Text>
              <Text variant="label" tabular>
                {formatPaisa(session.bayPaisa)}
              </Text>
            </Row>
            <Row justify="space-between">
              <Text variant="callout" tone="secondary">
                Energy
              </Text>
              <Text variant="label" tabular>
                {formatPaisa(session.ratePerKwhPaisa)} per kWh
              </Text>
            </Row>
            <Divider />
            <Text variant="footnote" tone="secondary">
              This charger does not report live power, so the energy is worked out from the meter when you finish. Expect about {session.estimatedKwh} kWh for your booking.
            </Text>
          </Stack>
        </Card>

        <Stack gap="sm">
          <Button title="Finish charging" icon="checkmark-circle-outline" size="lg" fullWidth loading={isFinishing} onPress={onFinish} />
          <Row gap="sm">
            {onMessageHost ? <Button title="Message host" icon="chatbubble-outline" variant="outline" onPress={onMessageHost} style={styles.flex} /> : null}
            {onOpenBooking ? <Button title="Booking" icon="receipt-outline" variant="outline" onPress={onOpenBooking} style={styles.flex} /> : null}
          </Row>
        </Stack>
      </Stack>
    </Screen>
  );
}

function NoSession({ header, onFindCharger, nextBooking, onOpenNextBooking }: ChargingSessionScreenProps & { header: React.ReactNode }) {
  const steps: { icon: IconName; title: string; text: string }[] = [
    { icon: 'search-outline', title: 'Book a charger', text: 'Pick a charger and a time that suits you.' },
    { icon: 'checkmark-circle-outline', title: 'Get confirmed', text: 'The host accepts. The exact address and access details appear 2 hours before your slot.' },
    { icon: 'speedometer-outline', title: 'Plug in and enter the meter', text: 'Open the booking, tap Start charging and enter the charger’s kWh reading. Enter it again when you finish.' },
  ];
  return (
    <Screen header={header}>
      <Stack gap="xl">
        <EmptyState icon="flash-outline" title="Nothing charging right now" message="When you start a session, your time and bill show here." actionLabel="Find a charger" onAction={onFindCharger} compact />
        {nextBooking ? (
          <Card variant="elevated" onPress={onOpenNextBooking} accessibilityLabel={`Next booking at ${nextBooking.chargerName}. Open to start charging.`}>
            <Row gap="md">
              <IconTile icon="calendar-outline" tone="success" />
              <Stack flex={1} gap="xxs">
                <Text variant="caption" tone="secondary">
                  Your next booking
                </Text>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {nextBooking.chargerName}
                </Text>
                <Text variant="footnote" tone="secondary" tabular>
                  {formatBookingDate(nextBooking)} · {formatSlot(nextBooking)}
                </Text>
              </Stack>
              <Icon name="chevron-forward" size="md" tone="tertiary" />
            </Row>
          </Card>
        ) : null}
        <Card variant="outlined">
          <Stack gap="lg">
            <Text variant="bodyStrong" accessibilityRole="header">
              How charging works
            </Text>
            {steps.map((s, i) => (
              <Row key={s.title} gap="md" align="flex-start">
                <IconTile icon={s.icon} size={36} />
                <Stack flex={1} gap="xxs">
                  <Text variant="label">{`${i + 1}. ${s.title}`}</Text>
                  <Text variant="footnote" tone="secondary">
                    {s.text}
                  </Text>
                </Stack>
              </Row>
            ))}
          </Stack>
        </Card>
      </Stack>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  hero: { fontSize: 56, lineHeight: 62, letterSpacing: -1.5, color: t.colors.text, fontFamily: t.font('bold') },
  pill: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs, paddingHorizontal: t.space.md, paddingVertical: t.space.xs, borderRadius: t.radius.full, backgroundColor: t.colors.surfaceMuted },
}));
