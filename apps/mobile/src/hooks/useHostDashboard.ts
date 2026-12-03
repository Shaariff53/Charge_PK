import { useBookings } from './useBookings';
import { useHostChargers } from './useChargers';
import { useEarnings } from './usePayouts';

/** The host's real numbers: listings, booking requests, and earnings from completed sessions. */
export function useHostDashboard() {
  const chargersQuery = useHostChargers();
  const bookingsQuery = useBookings('host');
  const earningsQuery = useEarnings();
  const chargers = chargersQuery.data ?? [];
  const bookings = bookingsQuery.data ?? [];
  const completed = bookings.filter((b) => b.status === 'completed');
  return {
    chargers,
    bookings,
    pendingRequests: bookings.filter((b) => b.status === 'pending'),
    /** What the host keeps from completed sessions (after the Charge.pk commission). */
    totalEarningsPaisa: earningsQuery.data?.netPaisa ?? 0,
    totalKwhDelivered: Math.round(completed.reduce((sum, b) => sum + b.estimatedKwh, 0) * 10) / 10,
    completedCount: completed.length,
    isLoading: chargersQuery.isLoading || bookingsQuery.isLoading || earningsQuery.isLoading,
  };
}
