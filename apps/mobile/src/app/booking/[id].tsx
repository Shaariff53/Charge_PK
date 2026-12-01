import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ReceiptModal } from '@/components/ReceiptModal';
import { ReportDisputeModal } from '@/components/ReportDisputeModal';
import {
  ARRIVAL_UNLOCKED,
  bookingPriceBreakdown,
  bookingStatusMeta,
  formatBookingDate,
  formatHours,
  formatKwh,
  formatSlot,
  PAYMENT_LABEL,
  refundPreview,
} from '@/features/driver/bookingUtils';
import { DetailRow, GroupLabel, IconTile, PriceRow, StatusTimeline } from '@/features/driver/parts';
import { ReviewSheet } from '@/features/driver/ReviewSheet';
import { useStartCharging } from '@/features/driver/useStartCharging';
import { useBooking, useCancelBooking } from '@/hooks/useBookings';
import { formatPaisa, type Booking } from '@/types';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  ListItem,
  makeStyles,
  Rating,
  Row,
  Screen,
  Skeleton,
  Stack,
  StarInput,
  Text,
  TopBar,
  useConfirm,
  useToast,
} from '@/ui';
import { AppHaptics } from '@/utils/haptics';

export default function BookingDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: booking, isLoading, isError, refetch } = useBooking(id);
  const header = <TopBar title="Booking details" />;

  if (isLoading) {
    return (
      <Screen header={header}>
        <DetailSkeleton />
      </Screen>
    );
  }
  if (isError) {
    return (
      <Screen header={header}>
        <ErrorState message="We could not load this booking. Check your connection and try again." onAction={() => refetch()} />
      </Screen>
    );
  }
  if (!booking) {
    return (
      <Screen header={header}>
        <EmptyState icon="search-outline" title="Booking not found" message="It may have been removed. Your other bookings are in the Bookings tab." />
      </Screen>
    );
  }
  return <BookingDetail booking={booking} header={header} />;
}

function BookingDetail({ booking: stored, header }: { booking: Booking; header: React.ReactNode }) {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const styles = useStyles();
  const cancelBooking = useCancelBooking();
  const { start, startingId, session } = useStartCharging();
  const isLive = !!session && session.bookingId === stored.id;
  // A running session means this booking is charging, even if its status has not caught up yet.
  const booking: Booking = isLive && stored.status === 'approved' ? { ...stored, status: 'active' } : stored;

  const [disputeOpen, setDisputeOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [draftRating, setDraftRating] = useState(0);

  const status = bookingStatusMeta(booking);
  const price = bookingPriceBreakdown(booking);
  const unlocked = ARRIVAL_UNLOCKED.includes(booking.status);
  // Before and during the visit the arrival card leads; afterwards the address and chat stay available but quieter.
  const arriving = booking.status === 'approved' || booking.status === 'active';
  const canCancel = booking.status === 'pending' || booking.status === 'approved';
  const hasReceipt = booking.status === 'completed' || booking.status === 'disputed';
  const address = booking.exactAddress || booking.address;

  const openDirections = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
    Linking.openURL(url).catch(() => toast({ message: 'Could not open maps on this device.', tone: 'danger' }));
  };

  const handleCancel = async () => {
    const refund = refundPreview(booking);
    const ok = await confirm({
      title: 'Cancel this booking?',
      message: `You will get ${formatPaisa(refund.amountPaisa)} back (${refund.percent}% of ${formatPaisa(booking.totalCostPaisa)}) to your ${PAYMENT_LABEL[booking.paymentMethod]} account. ${refund.rule}`,
      confirmLabel: 'Cancel booking',
      cancelLabel: 'Keep booking',
      destructive: true,
    });
    if (!ok) return;
    try {
      const res = await cancelBooking.mutateAsync({ id: booking.id, reason: 'Cancelled by the driver' });
      AppHaptics.success();
      toast({
        message: `Booking cancelled. ${formatPaisa(res.refundPaisa)} is on its way to your ${PAYMENT_LABEL[booking.paymentMethod]} account.`,
        tone: 'success',
        duration: 4500,
      });
    } catch {
      AppHaptics.error();
      toast({ message: 'Could not cancel the booking. Try again.', tone: 'danger' });
    }
  };

  let footer: React.ReactNode;
  if (isLive || booking.status === 'active') {
    footer = <Button title="View live session" icon="pulse-outline" onPress={() => router.push('/(driver)/(tabs)/charge')} fullWidth size="lg" />;
  } else if (booking.status === 'approved') {
    footer = <Button title="Start charging" icon="flash" onPress={() => start(booking)} loading={startingId === booking.id} fullWidth size="lg" />;
  } else if (booking.status === 'completed') {
    footer = <Button title="Book again" icon="refresh-outline" variant="secondary" onPress={() => router.push(`/charger/${booking.chargerId}`)} fullWidth size="lg" />;
  } else if (booking.status === 'cancelled' || booking.status === 'rejected') {
    footer = <Button title="Find another charger" icon="search-outline" variant="secondary" onPress={() => router.push('/(driver)/(tabs)/explore')} fullWidth size="lg" />;
  }

  return (
    <Screen header={header} footer={footer}>
      <Stack gap="xl">
        {/* Status and what happens next */}
        <Card variant="elevated" padding="xl">
          <Stack gap="lg">
            <Stack gap="sm">
              <Row justify="space-between" gap="md">
                <Badge label={status.label} tone={status.tone} dot size="md" />
                <Text variant="caption" tone="tertiary" selectable>
                  {booking.id.toUpperCase()}
                </Text>
              </Row>
              <Text variant="title2" accessibilityRole="header">
                {status.title}
              </Text>
              <Text variant="callout" tone="secondary">
                {status.next}
              </Text>
            </Stack>
            <StatusTimeline booking={booking} />
          </Stack>
        </Card>

        {/* Charger and slot */}
        <Card variant="outlined">
          <Stack gap="md">
            <Row gap="md">
              <IconTile icon="flash-outline" />
              <Stack flex={1} gap="xxs">
                <Text variant="title3">{booking.chargerName}</Text>
                <Text variant="footnote" tone="secondary">
                  Hosted by {booking.hostName}
                </Text>
              </Stack>
            </Row>
            <Divider />
            <Stack gap="xxs">
              <DetailRow icon="calendar-outline" label="Date" value={formatBookingDate(booking)} />
              <DetailRow icon="time-outline" label="Time" value={`${formatSlot(booking)} (${formatHours(booking.durationHours)})`} />
              {booking.isRecurring ? (
                <DetailRow icon="repeat" label="Repeats" value={booking.recurringDays?.length ? `Every ${booking.recurringDays.join(', ')}` : 'Weekly'} />
              ) : null}
              <DetailRow icon="car-sport-outline" label="Vehicle" value={booking.vehicleName} />
              {!unlocked ? <DetailRow icon="location-outline" label="Area" value={booking.address} /> : null}
              {unlocked && !arriving ? <DetailRow icon="location-outline" label="Address" value={address} selectable /> : null}
            </Stack>
          </Stack>
        </Card>

        {/* Arrival: exact address, gate code and chat only after the host accepts */}
        {arriving ? (
          <Stack gap="sm">
            <GroupLabel>Arrival</GroupLabel>
            <Card variant="outlined">
              <Stack gap="lg">
                <Row gap="md" align="flex-start">
                  <Icon name="location-outline" size="md" tone="primary" />
                  <Stack flex={1} gap="xxs">
                    <Text variant="caption" tone="secondary">
                      Exact address
                    </Text>
                    <Text variant="body" weight="medium" selectable>
                      {address}
                    </Text>
                  </Stack>
                </Row>
                <Row gap="md" align="flex-start">
                  <Icon name="key-outline" size="md" tone="primary" />
                  <Stack flex={1} gap="xxs">
                    <Text variant="caption" tone="secondary">
                      Gate code
                    </Text>
                    {booking.gateCode ? (
                      <Text variant="title2" tabular selectable style={styles.code}>
                        {booking.gateCode}
                      </Text>
                    ) : (
                      <Text variant="callout" tone="secondary">
                        No code needed, or the host shares it in chat before you arrive.
                      </Text>
                    )}
                  </Stack>
                </Row>
                <Row gap="md" align="flex-start">
                  <Icon name="information-circle-outline" size="md" tone="primary" />
                  <Stack flex={1} gap="xxs">
                    <Text variant="caption" tone="secondary">
                      Host instructions
                    </Text>
                    <Text variant="callout">
                      {booking.accessInstructions || 'Park in the marked charging bay. The host will be around to help you plug in.'}
                    </Text>
                  </Stack>
                </Row>
                <Row gap="sm">
                  <Button title="Directions" icon="navigate-outline" variant="outline" onPress={openDirections} style={styles.flex} />
                  <Button
                    title="Chat with host"
                    icon="chatbubbles-outline"
                    variant="outline"
                    onPress={() => router.push(`/chat/${booking.id}`)}
                    style={styles.flex}
                  />
                </Row>
              </Stack>
            </Card>
          </Stack>
        ) : booking.status === 'pending' ? (
          <Card variant="filled">
            <Row gap="md" align="flex-start">
              <Icon name="lock-closed-outline" size="md" tone="secondary" />
              <Stack flex={1} gap="xxs">
                <Text variant="bodyStrong">Address and chat unlock after approval</Text>
                <Text variant="footnote" tone="secondary">
                  For the host&apos;s privacy, the exact address, gate code and chat appear here once {booking.hostName} accepts.
                </Text>
              </Stack>
            </Row>
          </Card>
        ) : null}

        {/* Full price breakdown */}
        <Stack gap="sm">
          <GroupLabel>Price details</GroupLabel>
          <Card variant="outlined">
            <Stack gap="md">
              <PriceRow
                label="Energy"
                hint={`About ${formatKwh(booking.estimatedKwh)} at ${formatPaisa(booking.ratePerKwhPaisa)}/kWh`}
                value={formatPaisa(price.energyPaisa)}
              />
              <PriceRow
                label={price.serviceFeePercent ? `Service fee (${price.serviceFeePercent}%)` : 'Service fee'}
                hint="Payment protection and support"
                value={price.serviceFeePaisa > 0 ? formatPaisa(price.serviceFeePaisa) : 'Free'}
              />
              <Divider />
              <PriceRow label={booking.status === 'pending' ? 'Total' : 'Total paid'} value={formatPaisa(price.totalPaisa)} strong />
              {booking.refundPaisa ? <PriceRow label="Refunded" value={`− ${formatPaisa(booking.refundPaisa)}`} tone="success" /> : null}
              <Row gap="sm">
                <Icon name="wallet-outline" size="sm" tone="tertiary" />
                <Text variant="footnote" tone="secondary" style={styles.flex}>
                  {`Paid with ${PAYMENT_LABEL[booking.paymentMethod]}. No other charges.`}
                </Text>
              </Row>
            </Stack>
          </Card>
        </Stack>

        {/* Review after completion */}
        {booking.status === 'completed' ? (
          <Stack gap="sm">
            <GroupLabel>Your review</GroupLabel>
            <Card variant="outlined">
              {booking.rating ? (
                <Stack gap="sm">
                  <Rating value={booking.rating} size="md" />
                  {booking.review ? <Text variant="callout">{booking.review}</Text> : null}
                </Stack>
              ) : (
                <Stack gap="md" align="center">
                  <Text variant="bodyStrong" align="center">
                    How was charging with {booking.hostName}?
                  </Text>
                  <StarInput
                    value={draftRating}
                    onChange={(v) => {
                      setDraftRating(v);
                      setReviewOpen(true);
                    }}
                  />
                  <Text variant="footnote" tone="secondary" align="center">
                    Your rating helps other drivers choose.
                  </Text>
                </Stack>
              )}
            </Card>
          </Stack>
        ) : null}

        {/* Help and other actions */}
        <Stack gap="sm">
          <GroupLabel>Help</GroupLabel>
          <Card variant="outlined" padding="none">
            {hasReceipt ? (
              <>
                <ListItem title="View receipt" icon="receipt-outline" iconTone="primary" onPress={() => setReceiptOpen(true)} />
                <Divider inset={68} />
              </>
            ) : null}
            <ListItem
              title="Report a problem"
              subtitle="Blocked bay, charger not working, wrong amount"
              icon="alert-circle-outline"
              iconTone="warning"
              onPress={() => setDisputeOpen(true)}
            />
            <Divider inset={68} />
            {unlocked && !arriving ? (
              <>
                <ListItem title="Chat with host" icon="chatbubbles-outline" iconTone="primary" onPress={() => router.push(`/chat/${booking.id}`)} />
                <Divider inset={68} />
              </>
            ) : null}
            <ListItem title="Help and support" icon="help-buoy-outline" onPress={() => router.push('/support')} />
            {canCancel ? (
              <>
                <Divider inset={68} />
                <ListItem
                  title={booking.status === 'pending' ? 'Cancel request' : 'Cancel booking'}
                  subtitle={`Refund ${formatPaisa(refundPreview(booking).amountPaisa)} (${refundPreview(booking).percent}%)`}
                  icon="close-circle-outline"
                  destructive
                  disabled={cancelBooking.isPending}
                  onPress={handleCancel}
                />
              </>
            ) : null}
          </Card>
        </Stack>
      </Stack>

      <ReportDisputeModal
        visible={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        bookingId={booking.id}
        chargerId={booking.chargerId}
        stationName={booking.chargerName}
      />
      <ReviewSheet
        visible={reviewOpen}
        onClose={() => setReviewOpen(false)}
        bookingId={booking.id}
        hostName={booking.hostName}
        chargerName={booking.chargerName}
        initialRating={draftRating}
      />
      <ReceiptModal
        visible={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        data={{
          chargerName: booking.chargerName,
          hostName: booking.hostName,
          deliveredKwh: booking.estimatedKwh,
          ratePerKwhPaisa: booking.ratePerKwhPaisa,
          totalCostPaisa: booking.totalCostPaisa,
          serviceFeePaisa: price.serviceFeePaisa,
          durationMinutes: booking.durationHours * 60,
          bookingId: booking.id,
          paymentMethod: booking.paymentMethod,
          dateLabel: formatBookingDate(booking),
        }}
      />
    </Screen>
  );
}

function DetailSkeleton() {
  return (
    <Stack gap="xl">
      <Card variant="elevated" padding="xl">
        <Stack gap="md">
          <Skeleton width={110} height={28} radius={14} />
          <Skeleton width="60%" height={24} />
          <Skeleton height={14} />
          <Skeleton width="80%" height={14} />
          <View style={{ height: 8 }} />
          <Skeleton height={44} />
        </Stack>
      </Card>
      <Card variant="outlined">
        <Stack gap="md">
          <Skeleton width="50%" height={18} />
          <Skeleton height={14} />
          <Skeleton height={14} />
          <Skeleton height={14} />
        </Stack>
      </Card>
      <Card variant="outlined">
        <Stack gap="md">
          <Skeleton height={14} />
          <Skeleton height={14} />
          <Skeleton width="40%" height={22} />
        </Stack>
      </Card>
    </Stack>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  code: { letterSpacing: 2, color: t.colors.text },
}));
