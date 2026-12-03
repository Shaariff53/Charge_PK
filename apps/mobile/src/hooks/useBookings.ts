import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PaymentMethod } from '@charge-pk/shared';
import { bookingRepository, type BookingSlot } from '@/services';
import { useAppStore } from '@/store/appStore';

/** The user's bookings for their current role: as a driver, or for their chargers as a host. */
export function useBookings(role?: 'driver' | 'host') {
  const activeRole = useAppStore((state) => state.activeRole);
  const userId = useAppStore((state) => state.user?.id);
  const r = role ?? activeRole;
  return useQuery({
    queryKey: ['bookings', userId, r],
    queryFn: () => bookingRepository.getBookings(r),
    enabled: !!userId,
    // Requests and replies arrive from the other side: keep the list fresh.
    refetchInterval: 30_000,
  });
}

export function useBooking(id: string | undefined) {
  return useQuery({
    queryKey: ['booking', id],
    queryFn: () => (id ? bookingRepository.getBookingById(id) : null),
    enabled: !!id,
    refetchInterval: 15_000,
  });
}

export function useAvailability(chargerId: string | undefined, fromDate: string, days = 14) {
  return useQuery({
    queryKey: ['availability', chargerId, fromDate, days],
    queryFn: () => bookingRepository.getAvailability(chargerId!, fromDate, days),
    enabled: !!chargerId,
  });
}

/** The server's price for a slot; null means nothing is chosen yet. */
export function useQuote(slot: BookingSlot | null) {
  return useQuery({
    queryKey: ['quote', slot],
    queryFn: () => bookingRepository.quote(slot!),
    enabled: !!slot,
    retry: false,
  });
}

function useInvalidateBookings() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of ['bookings', 'booking', 'availability', 'notifications', 'earnings', 'activeSession']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}

export function useCreateBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: (input: BookingSlot & { paymentMethod: PaymentMethod }) => bookingRepository.createBooking(input),
    onSuccess: invalidate,
  });
}

export function useApproveBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: (id: string) => bookingRepository.approve(id), onSuccess: invalidate });
}

export function useRejectBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: ({ id, reason }: { id: string; reason?: string }) => bookingRepository.reject(id, reason), onSuccess: invalidate });
}

export function useCancelBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => bookingRepository.cancelBooking(id, reason), onSuccess: invalidate });
}

export function useConfirmReadings() {
  const invalidate = useInvalidateBookings();
  return useMutation({ mutationFn: (id: string) => bookingRepository.confirmReadings(id), onSuccess: invalidate });
}

export function useAddBookingReview() {
  const invalidate = useInvalidateBookings();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, rating, comment }: { bookingId: string; rating: number; comment: string }) => bookingRepository.addReview(bookingId, rating, comment),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ['charger'] });
    },
  });
}
