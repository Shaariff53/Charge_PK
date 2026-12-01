import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useUpdateBookingStatus } from '@/hooks/useBookings';
import { formatPaisa, type Booking } from '@/types';
import { useConfirm, useToast } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

/**
 * Starts a charging session for a confirmed booking: asks first (the car must be plugged in),
 * marks the booking active, starts the session and opens the live Charge tab.
 * If a session is already running it opens that instead of starting a second one.
 */
export function useStartCharging() {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const { session, startSession } = useActiveSession();
  const updateStatus = useUpdateBookingStatus();
  const [startingId, setStartingId] = useState<string | null>(null);

  const start = useCallback(
    async (booking: Booking) => {
      if (session) {
        if (session.bookingId === booking.id) {
          router.push('/(driver)/(tabs)/charge');
          return;
        }
        const open = await confirm({
          title: 'You are already charging',
          message: `A session at ${session.chargerName} is still running. Stop it before starting another one.`,
          confirmLabel: 'Open live session',
          cancelLabel: 'Not now',
          icon: 'flash-outline',
        });
        if (open) router.push('/(driver)/(tabs)/charge');
        return;
      }
      const ok = await confirm({
        title: 'Start charging?',
        message: `Plug the connector into your car first. You pay ${formatPaisa(booking.ratePerKwhPaisa)} for each kWh delivered, and you can stop at any time.`,
        confirmLabel: 'Start charging',
        cancelLabel: 'Not yet',
        icon: 'flash-outline',
      });
      if (!ok) return;
      setStartingId(booking.id);
      try {
        await updateStatus.mutateAsync({ id: booking.id, status: 'active' });
        await startSession({
          bookingId: booking.id,
          chargerId: booking.chargerId,
          chargerName: booking.chargerName,
          hostName: booking.hostName,
          driverId: booking.driverId,
          vehicleName: booking.vehicleName,
          ratePerKwhPaisa: booking.ratePerKwhPaisa,
          powerKw: 22,
        });
        AppHaptics.success();
        router.push('/(driver)/(tabs)/charge');
      } catch (err: unknown) {
        AppHaptics.error();
        toast({ message: err instanceof Error ? err.message : 'Could not start charging. Try again.', tone: 'danger' });
      } finally {
        setStartingId(null);
      }
    },
    [session, router, confirm, toast, updateStatus, startSession]
  );

  return { start, startingId, session };
}
