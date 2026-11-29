import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Header } from '@/components/Header';
import { ExploreScreen } from '@/screens/ExploreScreen';
import { HostDetailModal } from '@/components/HostDetailModal';
import { BookingModal } from '@/components/BookingModal';
import { useChargers, useVehicles, useCreateBooking } from '@/hooks';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useAppStore } from '@/store/appStore';
import { HostCharger, Booking } from '@/types';
import { THEME } from '@/theme';

export default function DriverExploreRoute() {
  const router = useRouter();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { data: chargers = [], isLoading, refetch, isRefetching } = useChargers();
  const { data: vehicles = [] } = useVehicles();
  const defaultVeh = vehicles.find((v) => v.isDefault) || vehicles[0];
  const { startSession } = useActiveSession();
  const createBookingMutation = useCreateBooking();

  const [selectedCharger, setSelectedCharger] = useState<HostCharger | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [bookingVisible, setBookingVisible] = useState(false);

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(host)/(tabs)/dashboard');
  };

  const handleOpenDetails = (charger: HostCharger) => {
    // Navigate via router deep link or modal
    setSelectedCharger(charger);
    setDetailVisible(true);
  };

  const handleOpenBooking = (charger: HostCharger) => {
    setSelectedCharger(charger);
    setBookingVisible(true);
  };

  const handleInstantCharge = async (charger: HostCharger) => {
    const defaultVeh = vehicles.find((v) => v.isDefault) || vehicles[0];
    await startSession({
      chargerId: charger.id,
      chargerName: charger.name,
      hostName: charger.hostName,
      driverId: 'usr-901',
      vehicleName: defaultVeh ? `${defaultVeh.make} ${defaultVeh.model}` : 'EV Vehicle',
      ratePerKwhPaisa: charger.ratePerKwhPaisa,
      solarPercentage: charger.solarPercentage,
      powerKw: charger.powerKw,
    });
    router.push('/(driver)/(tabs)/charge');
  };

  const handleConfirmBooking = async (booking: Booking) => {
    await createBookingMutation.mutateAsync(booking);
    router.push('/(driver)/(tabs)/bookings');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={2}
      />
      <ExploreScreen
        chargers={chargers}
        defaultVehicle={defaultVeh}
        onSelectCharger={handleOpenDetails}
        onInstantCharge={handleInstantCharge}
        initialViewMode={view === 'map' ? 'map' : 'list'}
        isLoading={isLoading}
        onRefresh={refetch}
        isRefreshing={isRefetching}
      />
      <HostDetailModal
        charger={selectedCharger}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        onBook={handleOpenBooking}
        onInstantCharge={handleInstantCharge}
      />
      <BookingModal
        charger={selectedCharger}
        vehicles={vehicles}
        visible={bookingVisible}
        onClose={() => setBookingVisible(false)}
        onConfirmBooking={handleConfirmBooking}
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
