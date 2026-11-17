import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { BookingsScreen } from '@/screens/BookingsScreen';
import { useBookings, useUpdateBookingStatus } from '@/hooks/useBookings';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';

export default function HostBookingsRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { data: bookings = [] } = useBookings();
  const updateStatusMutation = useUpdateBookingStatus();

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(driver)/(tabs)/explore');
  };

  const handleCancel = async (bookingId: string) => {
    await updateStatusMutation.mutateAsync({ id: bookingId, status: 'rejected' });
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
        onStartSessionFromBooking={() => {}}
        onCancelBooking={handleCancel}
        onNewBookingClick={() => {}}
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
