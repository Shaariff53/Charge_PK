import React from 'react';
import { SafeAreaView, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { BookingsScreen } from '@/screens/BookingsScreen';
import { useBookings, useUpdateBookingStatus } from '@/hooks/useBookings';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useAppStore } from '@/store/appStore';
import { Booking } from '@/types';
import { THEME } from '@/theme';

export default function DriverBookingsRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { data: bookings = [], isLoading, refetch, isRefetching } = useBookings();
  const updateStatusMutation = useUpdateBookingStatus();
  const { startSession } = useActiveSession();

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(host)/(tabs)/dashboard');
  };

  const handleStartSession = async (booking: Booking) => {
    await updateStatusMutation.mutateAsync({ id: booking.id, status: 'active' });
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
    router.push('/(driver)/(tabs)/charge');
  };

  const handleCancelBooking = async (bookingId: string) => {
    await updateStatusMutation.mutateAsync({ id: bookingId, status: 'cancelled' });
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={0}
      />
      <BookingsScreen
        bookings={bookings}
        onStartSessionFromBooking={handleStartSession}
        onCancelBooking={handleCancelBooking}
        onSelectBooking={(id) => router.push(`/booking/${id}`)}
        onNewBookingClick={() => router.push('/(driver)/(tabs)/explore')}
        isLoading={isLoading}
        onRefresh={refetch}
        isRefreshing={isRefetching}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
});
