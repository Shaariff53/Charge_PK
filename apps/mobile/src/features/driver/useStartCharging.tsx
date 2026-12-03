import React, { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useActiveSession } from '@/hooks/useActiveSession';
import type { Booking } from '@/types';
import { useConfirm, useToast } from '@/ui';
import { AppHaptics } from '@/utils/haptics';
import { MeterReadingSheet } from './MeterReadingSheet';

/**
 * Starts charging for a confirmed booking: asks for the charger's meter reading, starts the
 * session on the server, and opens the Charge tab. Render `meterSheet` where you use this.
 * If a session is already running it offers to open that instead.
 */
export function useStartCharging() {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const { session, startSession, isStarting } = useActiveSession();
  const [pending, setPending] = useState<Booking | null>(null);

  const start = useCallback(
    async (booking: Booking) => {
      if (session) {
        if (session.bookingId === booking.id) {
          router.push('/(driver)/(tabs)/charge');
          return;
        }
        const open = await confirm({
          title: 'You are already charging',
          message: `A session at ${session.chargerName} is still running. Finish it before starting another one.`,
          confirmLabel: 'Open the session',
          cancelLabel: 'Not now',
          icon: 'flash-outline',
        });
        if (open) router.push('/(driver)/(tabs)/charge');
        return;
      }
      setPending(booking);
    },
    [session, router, confirm]
  );

  const meterSheet = (
    <MeterReadingSheet
      visible={!!pending}
      mode="start"
      chargerName={pending?.chargerName ?? ''}
      submitting={isStarting}
      onClose={() => setPending(null)}
      onSubmit={async (meterKwh) => {
        if (!pending) return;
        try {
          await startSession({ bookingId: pending.id, meterKwh });
          AppHaptics.success();
          setPending(null);
          router.push('/(driver)/(tabs)/charge');
        } catch (err: unknown) {
          AppHaptics.error();
          toast({ message: err instanceof Error ? err.message : 'Could not start charging. Try again.', tone: 'danger' });
        }
      }}
    />
  );

  return { start, startingId: isStarting ? pending?.id ?? null : null, session, meterSheet };
}
