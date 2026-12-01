import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { ChargingSessionScreen } from '@/screens/ChargingSessionScreen';
import { ReceiptModal, ReceiptData } from '@/components/ReceiptModal';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useBookings, useUpdateBookingStatus } from '@/hooks/useBookings';
import { useToast } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

export default function DriverChargeRoute() {
  const router = useRouter();
  const toast = useToast();
  const { session, isLoading, stopSession, isStopping } = useActiveSession();
  const { data: bookings = [] } = useBookings();
  const updateStatus = useUpdateBookingStatus();
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const nextBooking = bookings.find((b) => b.status === 'approved') ?? null;

  const handleStop = async (elapsedSeconds: number) => {
    if (!session) return;
    try {
      const { session: done, invoicePaisa } = await stopSession(session.id);
      if (done.bookingId) {
        // The booking was marked active when charging started; close it now so it moves to Past.
        await updateStatus.mutateAsync({ id: done.bookingId, status: 'completed' }).catch(() => undefined);
      }
      AppHaptics.success();
      setReceipt({
        chargerName: done.chargerName,
        hostName: done.hostName,
        deliveredKwh: +done.energyKwh.toFixed(2),
        ratePerKwhPaisa: done.ratePerKwhPaisa,
        totalCostPaisa: invoicePaisa || Math.round(done.energyKwh * done.ratePerKwhPaisa),
        durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60)),
        bookingId: done.bookingId,
        dateLabel: 'Today',
      });
    } catch (err: unknown) {
      AppHaptics.error();
      toast({ message: err instanceof Error ? err.message : 'Could not stop charging. Try again.', tone: 'danger' });
    }
  };

  const bookingId = session?.bookingId;

  return (
    <>
      <ChargingSessionScreen
        session={session}
        isLoading={isLoading}
        isStopping={isStopping}
        onStopSession={handleStop}
        onMessageHost={bookingId ? () => router.push(`/chat/${bookingId}`) : undefined}
        onOpenBooking={bookingId ? () => router.push(`/booking/${bookingId}`) : undefined}
        onFindCharger={() => router.push('/(driver)/(tabs)/explore')}
        nextBooking={nextBooking}
        onOpenNextBooking={nextBooking ? () => router.push(`/booking/${nextBooking.id}`) : undefined}
      />
      <ReceiptModal
        visible={!!receipt}
        data={receipt}
        onClose={() => {
          setReceipt(null);
          router.push('/(driver)/(tabs)/bookings');
        }}
        closeLabel="Done"
        onLeaveReview={
          receipt?.bookingId
            ? () => {
                const id = receipt.bookingId;
                setReceipt(null);
                router.push(`/booking/${id}`);
              }
            : undefined
        }
      />
    </>
  );
}
