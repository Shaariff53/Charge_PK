import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookingRepository } from '@/services';
import { Booking, BookingStatus } from '@/types';
import { useAppStore } from '@/store/appStore';

export function useBookings() {
  const user = useAppStore((state) => state.user);
  const activeRole = useAppStore((state) => state.activeRole);
  const userId = user?.id || 'usr-901';

  return useQuery({
    queryKey: ['bookings', userId, activeRole],
    queryFn: () => bookingRepository.getBookings(userId, activeRole),
  });
}

export function useBooking(id: string | undefined) {
  return useQuery({
    queryKey: ['booking', id],
    queryFn: () => (id ? bookingRepository.getBookingById(id) : null),
    enabled: !!id,
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (newBooking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>) =>
      bookingRepository.createBooking(newBooking),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      extra,
    }: {
      id: string;
      status: BookingStatus;
      extra?: { cancelReason?: string; gateCode?: string; exactAddress?: string };
    }) => bookingRepository.updateBookingStatus(id, status, extra),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking'] });
    },
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      bookingRepository.cancelBooking(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking'] });
    },
  });
}

export function useAddBookingReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      bookingId,
      rating,
      comment,
    }: {
      bookingId: string;
      rating: number;
      comment: string;
    }) => bookingRepository.addReview(bookingId, rating, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking'] });
    },
  });
}
