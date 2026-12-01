import React from 'react';
import { Pressable, View } from 'react-native';
import { formatPaisa, type Booking } from '@/types';
import { Badge, Button, Card, Divider, Icon, makeStyles, Row, Skeleton, Stack, Text, useTheme, type IconName } from '@/ui';
import { bookingStatusMeta, formatBookingDate, formatKwh, formatSlot } from './bookingUtils';
import { IconTile } from './parts';

export interface BookingCardAction {
  label: string;
  icon: IconName;
  onPress: () => void;
  loading?: boolean;
}

/** A booking in the list: charger, when, status and the total. Tapping opens the details. */
export function BookingCard({ booking, onPress, action }: { booking: Booking; onPress: () => void; action?: BookingCardAction }) {
  const t = useTheme();
  const styles = useStyles();
  const status = bookingStatusMeta(booking);
  const when = `${formatBookingDate(booking)} · ${formatSlot(booking)}`;
  const faded = booking.status === 'cancelled' || booking.status === 'rejected';

  return (
    <Card variant="elevated" padding="none" style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${booking.chargerName}, ${status.label}, ${when}, total ${formatPaisa(booking.totalCostPaisa)}`}
        accessibilityHint="Opens the booking details"
        style={({ pressed }) => [styles.main, pressed && { backgroundColor: t.colors.pressed }]}
      >
        <Row gap="md" align="flex-start">
          <IconTile icon={booking.status === 'active' ? 'flash' : 'flash-outline'} tone={faded ? 'neutral' : 'primary'} />
          <Stack flex={1} gap="xxs">
            <Text variant="bodyStrong" numberOfLines={2}>
              {booking.chargerName}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              Hosted by {booking.hostName}
            </Text>
          </Stack>
          <Badge label={status.label} tone={status.tone} dot />
        </Row>

        <Stack gap="xs" style={styles.meta}>
          <Row gap="sm">
            <Icon name="calendar-outline" size="sm" tone="tertiary" />
            <Text variant="subhead" tabular style={styles.flex} numberOfLines={1}>
              {when}
            </Text>
            {booking.isRecurring ? <Badge label="Repeats" icon="repeat" tone="info" /> : null}
          </Row>
          <Row gap="sm">
            <Icon name="car-sport-outline" size="sm" tone="tertiary" />
            <Text variant="subhead" tone="secondary" style={styles.flex} numberOfLines={1}>
              {booking.vehicleName}
            </Text>
          </Row>
        </Stack>

        <Divider />

        <Row justify="space-between" gap="md" style={styles.footer}>
          <Text variant="footnote" tone="secondary" tabular style={styles.flex}>
            About {formatKwh(booking.estimatedKwh)} at {formatPaisa(booking.ratePerKwhPaisa)}/kWh
          </Text>
          <Text variant="bodyStrong" tabular style={faded ? styles.struck : undefined}>
            {formatPaisa(booking.totalCostPaisa)}
          </Text>
        </Row>
      </Pressable>

      {action ? (
        <View style={styles.actionArea}>
          <Button title={action.label} icon={action.icon} onPress={action.onPress} loading={action.loading} variant="secondary" size="sm" fullWidth />
        </View>
      ) : null}
    </Card>
  );
}

export function BookingCardSkeleton() {
  const styles = useStyles();
  return (
    <Card variant="elevated" padding="none" style={styles.card}>
      <View style={styles.main}>
        <Row gap="md">
          <Skeleton width={44} height={44} radius={12} />
          <Stack flex={1} gap="sm">
            <Skeleton width="70%" height={16} />
            <Skeleton width="40%" height={12} />
          </Stack>
          <Skeleton width={84} height={24} radius={12} />
        </Row>
        <Stack gap="sm" style={styles.meta}>
          <Skeleton width="55%" height={14} />
          <Skeleton width="45%" height={14} />
        </Stack>
        <Row justify="space-between" style={styles.footer}>
          <Skeleton width="45%" height={12} />
          <Skeleton width={72} height={18} />
        </Row>
      </View>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  card: {},
  main: { padding: t.space.lg, gap: t.space.md, borderRadius: t.radius.lg },
  meta: { paddingLeft: 44 + t.space.md },
  footer: { paddingTop: t.space.xxs },
  flex: { flex: 1 },
  struck: { textDecorationLine: 'line-through', color: t.colors.textTertiary },
  actionArea: { paddingHorizontal: t.space.lg, paddingBottom: t.space.lg },
}));
