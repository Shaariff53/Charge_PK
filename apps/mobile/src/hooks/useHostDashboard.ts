import { useQuery } from '@tanstack/react-query';
import { chargerRepository, bookingRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

export function useHostDashboard() {
  const user = useAppStore((state) => state.user);
  const hostId = user?.id || 'host-101';

  const chargersQuery = useQuery({
    queryKey: ['hostChargers', hostId],
    queryFn: () => chargerRepository.getHostChargers(hostId),
  });

  const bookingsQuery = useQuery({
    queryKey: ['hostBookings', hostId],
    queryFn: () => bookingRepository.getBookings(hostId, 'host'),
  });

  const chargers = chargersQuery.data || [];
  const bookings = bookingsQuery.data || [];

  // Aggregations in Paisa
  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const totalEarningsPaisa = completedBookings.reduce((sum, b) => sum + b.totalCostPaisa, 4825000); // base Rs 48,250
  const totalKwhDelivered = completedBookings.reduce((sum, b) => sum + b.estimatedKwh, 642.5);
  const solarSavingsPaisa = Math.round(totalEarningsPaisa * 0.42); // estimated 42% solar net-metered profit
  const pendingRequests = bookings.filter((b) => b.status === 'pending');

  return {
    chargers,
    bookings,
    pendingRequests,
    totalEarningsPaisa,
    totalKwhDelivered,
    solarSavingsPaisa,
    isLoading: chargersQuery.isLoading || bookingsQuery.isLoading,
  };
}
