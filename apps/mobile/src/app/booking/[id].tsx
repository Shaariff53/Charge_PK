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
import { MeterReadingSheet } from '@/features/driver/MeterReadingSheet';
import { ReviewSheet } from '@/features/driver/ReviewSheet';
import { useStartCharging } from '@/features/driver/useStartCharging';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useApproveBooking, useBooking, useCancelBooking, useRejectBooking } from '@/hooks/useBookings';
import { useMarkChatRead } from '@/hooks/useChat';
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
  const approve = useApproveBooking();
  const reject = useRejectBooking();
  const markRead = useMarkChatRead();
  const { start, startingId, meterSheet } = useStartCharging();
  const { finishSession, isFinishing } = useActiveSession();
  const booking = stored;
  const isHost = booking.viewerRole === 'host';
  const other = isHost ? (booking.driverName ?? 'the driver') : booking.hostName;
  const [finishOpen, setFinishOpen] = useState(false);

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
      message: isHost
        ? `${other} will be told straight away. Cancelling confirmed bookings affects how drivers see your listing.`
        : `${refund.rule} Online payments are not live yet, so no money has been taken.`,
      confirmLabel: 'Cancel booking',
      cancelLabel: 'Keep booking',
      destructive: true,
    });
    if (!ok) return;
    try {
      await cancelBooking.mutateAsync({ id: booking.id, reason: isHost ? 'Cancelled by the host' : 'Cancelled by the driver' });
      AppHaptics.success();
      toast({ message: `Booking cancelled. ${other} has been told.`, tone: 'success', duration: 4000 });
    } catch (err: unknown) {
      AppHaptics.error();
      toast({ message: err instanceof Error ? err.message : 'Could not cancel the booking. Try again.', tone: 'danger' });
    }
  };

  const decide = async (accept: boolean) => {
    try {
      if (accept) await approve.mutateAsync(booking.id);
      else await reject.mutateAsync({ id: booking.id });
      AppHaptics.success();
      toast({ message: accept ? `Accepted. ${other} can now see your address.` : 'Request declined.', tone: accept ? 'success' : 'neutral' });
    } catch (err: unknown) {
      AppHaptics.error();
      toast({ message: err instanceof Error ? err.message : 'Could not update the request. Try again.', tone: 'danger' });
    }
  };

  const openChat = () => {
    if (booking.unreadMessages) markRead.mutate(booking.id);
    router.push(`/chat/${booking.id}`);
  };

  let footer: React.ReactNode;
  if (isHost && booking.status === 'pending') {
    footer = (
      <Row gap="sm">
        <Button title="Decline" variant="outline" onPress={() => decide(false)} loading={reject.isPending} style={styles.flex} />
        <Button title="Accept" icon="checkmark" onPress={() => decide(true)} loading={approve.isPending} style={styles.flex} />
      </Row>
    );
  } else if (booking.status === 'active') {
    footer = <Button title="Finish charging" icon="checkmark-circle-outline" onPress={() => setFinishOpen(true)} loading={isFinishing} fullWidth size="lg" />;
  } else if (booking.status === 'approved') {
    footer = <Button title="Start charging" icon="flash" onPress={() => start(booking)} loading={startingId === booking.id} fullWidth size="lg" />;
  } else if (isHost) {
    footer = undefined;
  } else if (booking.status === 'completed') {
    footer = <Button title="Book again" icon="refresh-outline" variant="secondary" onPress={() => router.push(`/charger/${booking.chargerId}`)} fullWidth size="lg" />;
  } else if (booking.status === 'cancelled' || booking.status === 'rejected' || booking.status === 'expired') {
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
                  {isHost ? `Booked by ${other}` : `Hosted by ${booking.hostName}`}
                </Text>
              </Stack>
            </Row>
            <Divider />
            <Stack gap="xxs">
              <DetailRow icon="calendar-outline" label="Date" value={formatBookingDate(booking)} />
              <DetailRow icon="time-outline" label="Time" value={`${formatSlot(booking)} (${formatHours(booking.durationHours)})`} />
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
                  <Icon name="information-circle-outline" size="md" tone="primary" />
                  <Stack flex={1} gap="xxs">
                    <Text variant="caption" tone="secondary">
                      Access instructions
                    </Text>
                    <Text variant="callout" selectable>
                      {booking.accessInstructions || 'No special instructions. Message the host if you need help finding the bay.'}
                    </Text>
                  </Stack>
                </Row>
                <Row gap="sm">
                  <Button title="Directions" icon="navigate-outline" variant="outline" onPress={openDirections} style={styles.flex} />
                  <Button
                    title={booking.unreadMessages ? `Messages (${booking.unreadMessages})` : isHost ? 'Message driver' : 'Message host'}
                    icon="chatbubbles-outline"
                    variant="outline"
                    onPress={openChat}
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
                <Text variant="bodyStrong">{isHost ? 'Your address is hidden until you accept' : 'Address unlocks after approval'}</Text>
                <Text variant="footnote" tone="secondary">
                  {isHost
                    ? `${other} sees your street, house number and access instructions only after you accept.`
                    : `For the host's privacy, the exact address and access instructions appear here once ${booking.hostName} accepts. You can message them now.`}
                </Text>
                <Button title={booking.unreadMessages ? `Messages (${booking.unreadMessages})` : 'Message'} icon="chatbubbles-outline" variant="ghost" size="sm" onPress={openChat} style={{ alignSelf: 'flex-start' }} />
              </Stack>
            </Row>
          </Card>
        ) : null}

        {/* Full price breakdown */}
        <Stack gap="sm">
          <GroupLabel>Price details</GroupLabel>
          <Card variant="outlined">
            <Stack gap="md">
              <PriceRow label="Bay" hint={`${formatHours(booking.durationHours)} at ${formatPaisa(booking.parkingPerHourPaisa ?? 0)}/h`} value={formatPaisa(price.bayPaisa)} />
              <PriceRow
                label="Energy"
                hint={`${booking.isFinal ? '' : 'About '}${formatKwh(booking.estimatedKwh)} at ${formatPaisa(booking.ratePerKwhPaisa)}/kWh${booking.isFinal ? ', from the meter' : ''}`}
                value={formatPaisa(price.energyPaisa)}
              />
              {price.overstayPaisa > 0 ? <PriceRow label="Overstay" hint="After the 15-minute grace period" value={formatPaisa(price.overstayPaisa)} /> : null}
              <Divider />
              <PriceRow label={booking.isFinal ? 'Total' : 'Estimated total'} value={formatPaisa(price.totalPaisa)} strong />
              {isHost ? (
                <>
                  <PriceRow label="Charge.pk fee (12%)" value={`− ${formatPaisa(price.commissionPaisa)}`} />
                  <PriceRow label={booking.isFinal ? 'You earn' : 'You would earn'} value={formatPaisa(price.hostPaisa)} strong />
                </>
              ) : null}
              {booking.meter?.startKwh != null ? (
                <Text variant="footnote" tone="secondary">
                  Meter: {booking.meter.startKwh} kWh at the start{booking.meter.endKwh != null ? `, ${booking.meter.endKwh} kWh at the end` : ''}.
                </Text>
              ) : null}
              <Row gap="sm">
                <Icon name="wallet-outline" size="sm" tone="tertiary" />
                <Text variant="footnote" tone="secondary" style={styles.flex}>
                  {`${PAYMENT_LABEL[booking.paymentMethod]} · not charged yet. Online payments go live soon.`}
                </Text>
              </Row>
            </Stack>
          </Card>
        </Stack>
        {/* Review after completion */}
        {booking.status === 'completed' && (!isHost || booking.rating) ? (
          <Stack gap="sm">
            <GroupLabel>{isHost ? 'Driver review' : 'Your review'}</GroupLabel>
            <Card variant="outlined">
              {booking.rating ? (
                <Stack gap="sm">
                  <Rating value={booking.rating} size="md" />
                  {booking.review ? <Text variant="callout">{booking.review}</Text> : null}
                  {booking.hostReply ? (
                    <Text variant="footnote" tone="secondary">
                      Host reply: {booking.hostReply}
                    </Text>
                  ) : null}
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
                <ListItem title={isHost ? 'Messages with the driver' : 'Messages with the host'} icon="chatbubbles-outline" iconTone="primary" onPress={openChat} />
                <Divider inset={68} />
              </>
            ) : null}
            <ListItem title="Help and support" icon="help-buoy-outline" onPress={() => router.push('/support')} />
            {canCancel ? (
              <>
                <Divider inset={68} />
                <ListItem
                  title={booking.status === 'pending' ? 'Cancel request' : 'Cancel booking'}
                  subtitle={isHost ? `${other} is told straight away` : refundPreview(booking).percent === 100 ? 'Free cancellation' : 'Within 2 hours of the start: half the estimate stays due'}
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
      <ReceiptModal visible={receiptOpen} onClose={() => setReceiptOpen(false)} booking={booking} />
      {meterSheet}
      <MeterReadingSheet
        visible={finishOpen}
        mode="finish"
        chargerName={booking.chargerName}
        startKwh={booking.meter?.startKwh}
        submitting={isFinishing}
        onClose={() => setFinishOpen(false)}
        onSubmit={async (meterKwh) => {
          try {
            await finishSession({ bookingId: booking.id, meterKwh });
            AppHaptics.success();
            setFinishOpen(false);
            setReceiptOpen(true);
          } catch (err: unknown) {
            AppHaptics.error();
            toast({ message: err instanceof Error ? err.message : 'Could not finish charging. Try again.', tone: 'danger' });
          }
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
