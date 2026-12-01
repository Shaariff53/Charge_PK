import React from 'react';
import { useRouter } from 'expo-router';
import { BookingsScreen } from '@/screens/BookingsScreen';
import { useBookings } from '@/hooks/useBookings';
import { useStartCharging } from '@/features/driver/useStartCharging';

export default function DriverBookingsRoute() {
  const router = useRouter();
  const { data: bookings = [], isLoading, isError, refetch, isRefetching } = useBookings();
  const { start, startingId, session } = useStartCharging();

  return (
    <BookingsScreen
      bookings={bookings}
      onStartSessionFromBooking={start}
      startingBookingId={startingId}
      liveBookingId={session?.bookingId ?? null}
      onSelectBooking={(id) => router.push(`/booking/${id}`)}
      onNewBookingClick={() => router.push('/(driver)/(tabs)/explore')}
      onOpenLiveSession={() => router.push('/(driver)/(tabs)/charge')}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => {
        refetch();
      }}
      isRefreshing={isRefetching}
    />
  );
}
