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
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) =>
      bookingRepository.updateBookingStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}
