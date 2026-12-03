import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { ChargingSessionScreen } from '@/screens/ChargingSessionScreen';
import { ReceiptModal } from '@/components/ReceiptModal';
import { MeterReadingSheet } from '@/features/driver/MeterReadingSheet';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useBookings } from '@/hooks/useBookings';
import type { Booking } from '@/types';
import { useToast } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

export default function DriverChargeRoute() {
  const router = useRouter();
  const toast = useToast();
  const { session, isLoading, finishSession, isFinishing } = useActiveSession();
  const { data: bookings = [] } = useBookings('driver');
  const [finishing, setFinishing] = useState(false);
  const [receipt, setReceipt] = useState<Booking | null>(null);

  const nextBooking = bookings.filter((b) => b.status === 'approved').sort((a, b) => (a.startAt ?? '').localeCompare(b.startAt ?? ''))[0] ?? null;
  const bookingId = session?.bookingId;

  return (
    <>
      <ChargingSessionScreen
        session={session}
        isLoading={isLoading}
        isFinishing={isFinishing}
        onFinish={() => setFinishing(true)}
        onMessageHost={bookingId ? () => router.push(`/chat/${bookingId}`) : undefined}
        onOpenBooking={bookingId ? () => router.push(`/booking/${bookingId}`) : undefined}
        onFindCharger={() => router.push('/(driver)/(tabs)/explore')}
        nextBooking={nextBooking}
        onOpenNextBooking={nextBooking ? () => router.push(`/booking/${nextBooking.id}`) : undefined}
      />
      <MeterReadingSheet
        visible={finishing && !!session}
        mode="finish"
        chargerName={session?.chargerName ?? ''}
        startKwh={session?.startMeterKwh}
        submitting={isFinishing}
        onClose={() => setFinishing(false)}
        onSubmit={async (meterKwh) => {
          if (!session) return;
          try {
            const done = await finishSession({ bookingId: session.bookingId, meterKwh });
            AppHaptics.success();
            setFinishing(false);
            setReceipt(done);
          } catch (err: unknown) {
            AppHaptics.error();
            toast({ message: err instanceof Error ? err.message : 'Could not finish charging. Try again.', tone: 'danger' });
          }
        }}
      />
      <ReceiptModal
        visible={!!receipt}
        booking={receipt}
        onClose={() => {
          setReceipt(null);
          router.push('/(driver)/(tabs)/bookings');
        }}
        onLeaveReview={
          receipt
            ? () => {
                const id = receipt.id;
                setReceipt(null);
                router.push(`/booking/${id}`);
              }
            : undefined
        }
      />
    </>
  );
}
