import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { formatBookingDate, formatSlot } from '@/features/driver/bookingUtils';
import { IconTile } from '@/features/driver/parts';
import { Booking, ChargingSession, formatPaisa } from '@/types';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  Icon,
  makeStyles,
  ProgressBar,
  Row,
  Screen,
  Skeleton,
  Stack,
  Text,
  useConfirm,
  useTheme,
  type IconName,
} from '@/ui';

interface ChargingSessionScreenProps {
  session: ChargingSession | null;
  isLoading?: boolean;
  isStopping?: boolean;
  /** Called after the driver confirms. Receives the elapsed seconds shown on screen. */
  onStopSession: (elapsedSeconds: number) => void;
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
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Live charging: a glanceable battery level, energy, power, time and running cost. */
export const ChargingSessionScreen: React.FC<ChargingSessionScreenProps> = (props) => {
  const { session, isLoading } = props;
  const header = <AppHeader title="Charge" />;

  if (isLoading && !session) {
    return (
      <Screen header={header}>
        <Stack gap="lg">
          <Skeleton height={220} radius={16} />
          <Row gap="md">
            <Skeleton height={96} radius={16} style={{ flex: 1 }} />
            <Skeleton height={96} radius={16} style={{ flex: 1 }} />
          </Row>
          <Skeleton height={120} radius={16} />
        </Stack>
      </Screen>
    );
  }
  if (!session) return <NoSession {...props} header={header} />;
  return <LiveSession {...props} session={session} header={header} />;
};

function LiveSession({
  session,
  header,
  isStopping,
  onStopSession,
  onMessageHost,
  onOpenBooking,
}: ChargingSessionScreenProps & { session: ChargingSession; header: React.ReactNode }) {
  const t = useTheme();
  const styles = useStyles();
  const confirm = useConfirm();

  const [paused, setPaused] = useState(session.status === 'paused');
  const [elapsed, setElapsed] = useState(session.durationSeconds);
  // While paused, the numbers on screen hold still at the moment of pausing.
  const [frozen, setFrozen] = useState<ChargingSession | null>(null);

  // Only when a different session starts.
  const [sessionId, setSessionId] = useState(session.id);
  if (sessionId !== session.id) {
    setSessionId(session.id);
    setElapsed(session.durationSeconds);
    setPaused(session.status === 'paused');
  }

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [paused]);

  const live = paused && frozen ? frozen : session;
  const energy = live.energyKwh;
  const battery = Math.min(100, live.batteryPercentage);
  const costPaisa = Math.round(energy * live.ratePerKwhPaisa);
  const power = paused ? 0 : live.currentPowerKw;
  const solarPct = Math.max(0, Math.min(100, Math.round(live.solarPercentage ?? 0)));
  const gridPct = 100 - solarPct;
  const solarKwh = (energy * solarPct) / 100;
  const targetPct = 80;

  const togglePause = () => {
    setFrozen(paused ? null : session);
    setPaused((p) => !p);
  };

  const stop = async () => {
    const ok = await confirm({
      title: 'Stop charging?',
      // Use the latest reading from the charger, not the numbers held on screen while paused.
      message: `You will pay about ${formatPaisa(Math.round(session.energyKwh * session.ratePerKwhPaisa))} for the ${session.energyKwh.toFixed(1)} kWh delivered so far. Unplug your car after stopping.`,
      confirmLabel: 'Stop charging',
      cancelLabel: 'Keep charging',
      destructive: true,
      icon: 'stop-circle-outline',
    });
    if (ok) onStopSession(elapsed);
  };

  return (
    <Screen
      header={header}
      footer={
        <Row gap="sm">
          <Button
            title={paused ? 'Resume' : 'Pause'}
            icon={paused ? 'play' : 'pause'}
            variant="outline"
            onPress={togglePause}
            disabled={isStopping}
            style={styles.pauseBtn}
          />
          <Button title="Stop charging" icon="stop-circle-outline" variant="danger" onPress={stop} loading={isStopping} style={styles.flex} />
        </Row>
      }
    >
      <Stack gap="lg">
        {/* Hero: battery level */}
        <Card variant="elevated" padding="xl">
          <Stack gap="lg">
            <Row justify="space-between" gap="md">
              <Badge
                label={paused ? 'Paused' : 'Charging'}
                tone={paused ? 'warning' : 'success'}
                icon={paused ? 'pause' : 'flash'}
                size="md"
              />
              <Stack align="flex-end" accessible accessibilityLabel={`Elapsed time ${formatTimer(elapsed)}`}>
                <Text variant="caption" tone="secondary">
                  Elapsed
                </Text>
                <Text variant="title3" tabular>
                  {formatTimer(elapsed)}
                </Text>
              </Stack>
            </Row>

            <View accessible accessibilityLabel={`Battery ${Math.round(battery)} percent`}>
              <Text variant="caption" tone="secondary">
                Battery
              </Text>
              <Row align="flex-end" gap="xs">
                <Text variant="display" tabular style={styles.hero}>
                  {Math.round(battery)}
                </Text>
                <Text variant="title2" tone="secondary" style={styles.heroUnit}>
                  %
                </Text>
              </Row>
            </View>
            <Stack gap="sm">
              <ProgressBar value={battery / 100} tone="success" height={12} label={`Battery ${Math.round(battery)}%`} />
              <Row justify="space-between">
                <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
                  {session.vehicleName}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {battery >= targetPct ? 'Target reached' : `Target ${targetPct}%`}
                </Text>
              </Row>
            </Stack>
          </Stack>
        </Card>

        {/* Key numbers */}
        <Row gap="md" align="stretch">
          <Metric icon="battery-charging-outline" label="Energy delivered" value={energy.toFixed(1)} unit="kWh" />
          <Metric icon="speedometer-outline" label="Power" value={power.toFixed(1)} unit="kW" />
        </Row>

        {/* Running cost with the full breakdown */}
        <Card variant="outlined">
          <Stack gap="md">
            <Row justify="space-between" align="flex-start" gap="md">
              <Stack gap="xxs" flex={1}>
                <Text variant="caption" tone="secondary">
                  Cost so far
                </Text>
                <Text variant="numeric" tabular accessibilityLabel={`Cost so far ${formatPaisa(costPaisa)}`}>
                  {formatPaisa(costPaisa)}
                </Text>
              </Stack>
              <Badge label="Pay per kWh" icon="shield-checkmark-outline" tone="primary" />
            </Row>
            <Divider />
            <Row justify="space-between" gap="md">
              <Text variant="callout" tone="secondary" style={styles.flex}>
                {energy.toFixed(1)} kWh × {formatPaisa(live.ratePerKwhPaisa)}/kWh
              </Text>
              <Text variant="callout" weight="medium" tabular>
                {formatPaisa(costPaisa)}
              </Text>
            </Row>
            <Text variant="footnote" tone="tertiary">
              You are charged only for energy delivered, settled when you stop. No other fees.
            </Text>
          </Stack>
        </Card>

        {/* Solar / grid mix */}
        <Card variant="outlined">
          <Stack gap="md">
            <Row justify="space-between" gap="md">
              <Text variant="bodyStrong" accessibilityRole="header">
                Energy mix
              </Text>
              {solarPct > 0 ? <Badge label={`${solarPct}% solar`} icon="sunny-outline" tone="solar" /> : <Badge label="Grid power" icon="flash-outline" />}
            </Row>
            <View
              style={styles.mixTrack}
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Energy mix: ${solarPct} percent solar, ${gridPct} percent grid`}
            >
              {solarPct > 0 ? <View style={[styles.mixSolar, { flex: solarPct }]} /> : null}
              {gridPct > 0 ? <View style={[styles.mixGrid, { flex: gridPct }]} /> : null}
            </View>
            <Row gap="xl" wrap>
              <Legend color={t.colors.solar} label="Solar" value={`${solarKwh.toFixed(1)} kWh`} />
              <Legend color={t.colors.borderStrong} label="Grid" value={`${(energy - solarKwh).toFixed(1)} kWh`} />
            </Row>
            {session.powerGrid ? (
              <Text variant="footnote" tone="tertiary">
                {session.powerGrid}
              </Text>
            ) : null}
          </Stack>
        </Card>

        {/* Where and with whom */}
        <Card variant="outlined">
          <Stack gap="md">
            <Row gap="md">
              <IconTile icon="flash-outline" />
              <Stack flex={1} gap="xxs">
                <Text variant="bodyStrong" numberOfLines={2}>
                  {session.chargerName}
                </Text>
                <Text variant="footnote" tone="secondary">
                  Hosted by {session.hostName} · {formatPaisa(session.ratePerKwhPaisa)}/kWh
                </Text>
              </Stack>
            </Row>
            {onMessageHost || onOpenBooking ? (
              <Row gap="sm">
                {onMessageHost ? (
                  <Button title="Message host" icon="chatbubbles-outline" variant="outline" size="sm" onPress={onMessageHost} style={styles.flex} />
                ) : null}
                {onOpenBooking ? (
                  <Button title="Booking" icon="document-text-outline" variant="outline" size="sm" onPress={onOpenBooking} style={styles.flex} />
                ) : null}
              </Row>
            ) : null}
          </Stack>
        </Card>
      </Stack>
    </Screen>
  );
}

function Metric({ icon, label, value, unit }: { icon: IconName; label: string; value: string; unit: string }) {
  const styles = useStyles();
  return (
    <Card variant="outlined" style={styles.flex}>
      <Stack gap="sm" accessible accessibilityLabel={`${label} ${value} ${unit}`}>
        <Row gap="xs">
          <Icon name={icon} size="sm" tone="primary" />
          <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.flex}>
            {label}
          </Text>
        </Row>
        <Row align="flex-end" gap="xs">
          <Text variant="title1" tabular>
            {value}
          </Text>
          <Text variant="subhead" tone="secondary" style={styles.metricUnit}>
            {unit}
          </Text>
        </Row>
      </Stack>
    </Card>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <Row gap="sm">
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text variant="footnote" tone="secondary">
        {label}
      </Text>
      <Text variant="footnote" weight="semibold" tabular>
        {value}
      </Text>
    </Row>
  );
}

function NoSession({
  header,
  onFindCharger,
  nextBooking,
  onOpenNextBooking,
}: ChargingSessionScreenProps & { header: React.ReactNode }) {
  const steps: { icon: IconName; title: string; text: string }[] = [
    { icon: 'search-outline', title: 'Book a charger', text: 'Pick a charger and a time that suits you.' },
    { icon: 'checkmark-circle-outline', title: 'Get confirmed', text: 'The host accepts and you get the address and gate code.' },
    { icon: 'flash-outline', title: 'Plug in and start', text: 'Open the booking and tap Start charging. Follow it live here.' },
  ];
  return (
    <Screen header={header}>
      <Stack gap="xl">
        <EmptyState
          icon="flash-outline"
          title="Nothing charging right now"
          message="When you start a session, your battery level, energy and cost update here live."
          actionLabel="Find a charger"
          onAction={onFindCharger}
          compact
        />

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
  pauseBtn: { minWidth: 120 },
  hero: { fontSize: 64, lineHeight: 68, letterSpacing: -1.5, color: t.colors.text },
  heroUnit: { marginBottom: t.space.sm },
  metricUnit: { marginBottom: 5 },
  mixTrack: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: t.colors.surfaceMuted, gap: 2 },
  mixSolar: { backgroundColor: t.colors.solar },
  mixGrid: { backgroundColor: t.colors.borderStrong },
}));
