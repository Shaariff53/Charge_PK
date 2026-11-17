import React, { useState } from 'react';
import { View, StyleSheet, Alert, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Header } from './src/components/Header';
import { TabBar, TabKey } from './src/components/TabBar';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { ChargingSessionScreen } from './src/screens/ChargingSessionScreen';
import { BookingsScreen } from './src/screens/BookingsScreen';
import { MyVehiclesScreen } from './src/screens/MyVehiclesScreen';
import { HostDashboardScreen } from './src/screens/HostDashboardScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { HostDetailModal } from './src/components/HostDetailModal';
import { BookingModal } from './src/components/BookingModal';
import {
  INITIAL_CHARGERS,
  INITIAL_VEHICLES,
  INITIAL_BOOKINGS,
  INITIAL_ACTIVE_SESSION,
  INITIAL_NOTIFICATIONS,
} from './src/data/mockData';
import { UserRole, HostCharger, Booking, EVVehicle, ChargingSession, NotificationItem, formatPaisa } from './src/types';

export default function App() {
  const [role, setRole] = useState<UserRole>('driver');
  const [currentTab, setCurrentTab] = useState<TabKey>('explore');
  const [chargers] = useState<HostCharger[]>(INITIAL_CHARGERS);
  const [vehicles, setVehicles] = useState<EVVehicle[]>(INITIAL_VEHICLES);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [activeSession, setActiveSession] = useState<ChargingSession | null>(INITIAL_ACTIVE_SESSION);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  // Modals
  const [selectedCharger, setSelectedCharger] = useState<HostCharger | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [bookingModalVisible, setBookingModalVisible] = useState(false);

  // Switch role between Driver and Host
  const handleToggleRole = () => {
    const newRole = role === 'driver' ? 'host' : 'driver';
    setRole(newRole);
    if (newRole === 'host') {
      setCurrentTab('garage');
    } else {
      setCurrentTab('explore');
    }
  };

  // Open Charger details
  const handleOpenChargerDetails = (charger: HostCharger) => {
    setSelectedCharger(charger);
    setDetailModalVisible(true);
  };

  // Schedule booking modal trigger
  const handleOpenBookingModal = (charger: HostCharger) => {
    setSelectedCharger(charger);
    setBookingModalVisible(true);
  };

  // Instant charge action
  const handleInstantCharge = (charger: HostCharger) => {
    const defaultVeh = vehicles.find((v) => v.isDefault) || vehicles[0];
    const newSession: ChargingSession = {
      id: `sess-${Date.now()}`,
      chargerId: charger.id,
      chargerName: charger.name,
      hostName: charger.hostName,
      driverId: 'usr-901',
      vehicleName: `${defaultVeh.make} ${defaultVeh.model} (${defaultVeh.plateNumber})`,
      startedAt: new Date().toISOString(),
      durationSeconds: 0,
      energyKwh: 0.1,
      targetKwh: defaultVeh.batteryKwh,
      currentPowerKw: charger.powerKw,
      batteryPercentage: 35,
      currentCostPaisa: Math.round(0.1 * charger.ratePerKwhPaisa),
      ratePerKwhPaisa: charger.ratePerKwhPaisa,
      status: 'charging',
    };

    setActiveSession(newSession);
    setCurrentTab('charge');
    Alert.alert(
      'Charging Started!',
      `Connected to ${charger.name}. Delivering up to ${charger.powerKw} kW.`
    );
  };

  // Confirm and record booking
  const handleConfirmBooking = (newBooking: Booking) => {
    setBookings([newBooking, ...bookings]);
    setCurrentTab('bookings');
  };

  // Start session from an existing booking
  const handleStartFromBooking = (booking: Booking) => {
    const newSession: ChargingSession = {
      id: `sess-${Date.now()}`,
      bookingId: booking.id,
      chargerId: booking.chargerId,
      chargerName: booking.chargerName,
      hostName: booking.hostName,
      driverId: 'usr-901',
      vehicleName: booking.vehicleName,
      startedAt: new Date().toISOString(),
      durationSeconds: 0,
      energyKwh: 0.2,
      targetKwh: booking.estimatedKwh,
      currentPowerKw: 22,
      batteryPercentage: 42,
      currentCostPaisa: Math.round(0.2 * booking.ratePerKwhPaisa),
      ratePerKwhPaisa: booking.ratePerKwhPaisa,
      status: 'charging',
    };

    setBookings(
      bookings.map((b) => (b.id === booking.id ? { ...b, status: 'active' } : b))
    );
    setActiveSession(newSession);
    setCurrentTab('charge');
  };

  // Stop session
  const handleStopSession = () => {
    if (!activeSession) return;
    const finalKwh = activeSession.energyKwh;
    const finalBillPaisa = Math.round(finalKwh * activeSession.ratePerKwhPaisa);

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Session Completed & Paid',
      message: `Finished charging at ${activeSession.chargerName}. Consumed ${finalKwh} kWh (${formatPaisa(finalBillPaisa)}).`,
      time: 'Just now',
      read: false,
      type: 'payment',
      createdAt: new Date().toISOString(),
    };
    setNotifications([newNotif, ...notifications]);

    setActiveSession(null);
    Alert.alert(
      'Session Finished',
      `Delivered ${finalKwh} kWh. Total ${formatPaisa(finalBillPaisa)} charged to your default card.`
    );
    setCurrentTab('bookings');
  };

  const handleMessageHost = (hostName: string) => {
    Alert.alert('Host Contact', `Connecting chat with ${hostName}...`);
  };

  const handleAddVehicle = (newVeh: EVVehicle) => {
    setVehicles([...vehicles, newVeh]);
  };

  const handleSetDefaultVehicle = (id: string) => {
    setVehicles(vehicles.map((v) => ({ ...v, isDefault: v.id === id })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <Header
        role={role}
        onToggleRole={handleToggleRole}
        onOpenNotifications={() => {
          Alert.alert('Notifications', notifications.map((n) => `${n.title}: ${n.message}`).join('\n\n'));
        }}
        unreadCount={unreadCount}
      />

      <View style={styles.content}>
        {role === 'driver' ? (
          <>
            {currentTab === 'explore' && (
              <ExploreScreen
                chargers={chargers}
                onSelectCharger={handleOpenChargerDetails}
                onInstantCharge={handleInstantCharge}
              />
            )}
            {currentTab === 'charge' && (
              <ChargingSessionScreen
                session={activeSession}
                onStopSession={handleStopSession}
                onMessageHost={handleMessageHost}
              />
            )}
            {currentTab === 'bookings' && (
              <BookingsScreen
                bookings={bookings}
                onStartSessionFromBooking={handleStartFromBooking}
                onCancelBooking={(id) => setBookings(bookings.filter((b) => b.id !== id))}
                onNewBookingClick={() => setCurrentTab('explore')}
              />
            )}
            {currentTab === 'garage' && (
              <MyVehiclesScreen
                vehicles={vehicles}
                onAddVehicle={handleAddVehicle}
                onSetDefault={handleSetDefaultVehicle}
              />
            )}
            {currentTab === 'profile' && <ProfileScreen role={role} onSwitchRole={handleToggleRole} />}
          </>
        ) : (
          <>
            {currentTab === 'explore' && (
              <ExploreScreen
                chargers={chargers}
                onSelectCharger={handleOpenChargerDetails}
                onInstantCharge={handleInstantCharge}
              />
            )}
            {currentTab === 'charge' && (
              <ChargingSessionScreen
                session={activeSession}
                onStopSession={handleStopSession}
                onMessageHost={handleMessageHost}
              />
            )}
            {currentTab === 'bookings' && (
              <BookingsScreen
                bookings={bookings}
                onStartSessionFromBooking={handleStartFromBooking}
                onCancelBooking={(id) => setBookings(bookings.filter((b) => b.id !== id))}
                onNewBookingClick={() => setCurrentTab('explore')}
              />
            )}
            {currentTab === 'garage' && <HostDashboardScreen />}
            {currentTab === 'profile' && <ProfileScreen role={role} onSwitchRole={handleToggleRole} />}
          </>
        )}
      </View>

      <TabBar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isSessionActive={activeSession !== null}
        role={role}
      />

      <HostDetailModal
        charger={selectedCharger}
        visible={detailModalVisible}
        onClose={() => setDetailModalVisible(false)}
        onBook={handleOpenBookingModal}
        onInstantCharge={handleInstantCharge}
      />

      <BookingModal
        charger={selectedCharger}
        vehicles={vehicles}
        visible={bookingModalVisible}
        onClose={() => setBookingModalVisible(false)}
        onConfirmBooking={handleConfirmBooking}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    flex: 1,
  },
});
