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
import { NotificationsModal } from './src/components/NotificationsModal';
import {
  INITIAL_CHARGERS,
  INITIAL_VEHICLES,
  INITIAL_BOOKINGS,
  INITIAL_ACTIVE_SESSION,
  INITIAL_NOTIFICATIONS,
} from './src/data/mockData';
import { UserRole, HostCharger, Booking, EVVehicle, ChargingSession } from './src/types';

export default function App() {
  const [role, setRole] = useState<UserRole>('chargee');
  const [currentTab, setCurrentTab] = useState<TabKey>('explore');
  const [chargers] = useState<HostCharger[]>(INITIAL_CHARGERS);
  const [vehicles, setVehicles] = useState<EVVehicle[]>(INITIAL_VEHICLES);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [activeSession, setActiveSession] = useState<ChargingSession | null>(INITIAL_ACTIVE_SESSION);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  // Modals
  const [selectedCharger, setSelectedCharger] = useState<HostCharger | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [bookingModalVisible, setBookingModalVisible] = useState(false);
  const [notifModalVisible, setNotifModalVisible] = useState(false);

  // Switch role between Driver (Chargee) and Host (Charger owner)
  const handleToggleRole = () => {
    const newRole = role === 'chargee' ? 'host' : 'chargee';
    setRole(newRole);
    if (newRole === 'host') {
      setCurrentTab('garage'); // opens Host Charger settings in Host mode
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
      chargerName: charger.name,
      hostName: charger.hostName,
      vehicleName: `${defaultVeh.make} ${defaultVeh.model} (${defaultVeh.plateNumber})`,
      startedAt: 'Just now',
      durationSeconds: 0,
      energyKwh: 0.1,
      targetKwh: defaultVeh.batteryKwh,
      currentPowerKw: charger.powerKw,
      batteryPercentage: 35,
      currentCost: charger.ratePerKwh * 0.1,
      ratePerKwh: charger.ratePerKwh,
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
      chargerName: booking.chargerName,
      hostName: booking.hostName,
      vehicleName: booking.vehicleName,
      startedAt: 'Just now',
      durationSeconds: 0,
      energyKwh: 0.2,
      targetKwh: booking.estimatedKwh,
      currentPowerKw: 22,
      batteryPercentage: 42,
      currentCost: booking.ratePerKwh * 0.2,
      ratePerKwh: booking.ratePerKwh,
      status: 'charging',
    };

    // Update booking status
    setBookings(
      bookings.map((b) => (b.id === booking.id ? { ...b, status: 'in-progress' } : b))
    );
    setActiveSession(newSession);
    setCurrentTab('charge');
  };

  // Stop session
  const handleStopSession = () => {
    if (!activeSession) return;
    const finalKwh = activeSession.energyKwh;
    const finalBill = +(finalKwh * activeSession.ratePerKwh).toFixed(1);

    // Record in notifications
    const newNotif = {
      id: `notif-${Date.now()}`,
      title: 'Session Completed & Paid',
      message: `Finished charging at ${activeSession.chargerName}. Consumed ${finalKwh} kWh (PKR ${finalBill}).`,
      time: 'Just now',
      read: false,
      type: 'payment' as const,
    };
    setNotifications([newNotif, ...notifications]);

    setActiveSession(null);
    Alert.alert(
      'Session Finished',
      `Delivered ${finalKwh} kWh. Total PKR ${finalBill} charged to your default card.`
    );
    setCurrentTab('bookings');
  };

  // Vehicles management
  const handleAddVehicle = (newVeh: EVVehicle) => {
    setVehicles([...vehicles, newVeh]);
  };

  const handleSetDefaultVehicle = (vehicleId: string) => {
    setVehicles(
      vehicles.map((v) => ({
        ...v,
        isDefault: v.id === vehicleId,
      }))
    );
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />

      {/* Top Header */}
      <Header
        role={role}
        onToggleRole={handleToggleRole}
        unreadCount={unreadNotifCount}
        onOpenNotifications={() => setNotifModalVisible(true)}
      />

      {/* Main View Area */}
      <View style={styles.content}>
        {currentTab === 'explore' && (
          <ExploreScreen
            chargers={chargers}
            onSelectCharger={handleOpenChargerDetails}
            onInstantCharge={handleInstantCharge}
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

        {currentTab === 'charge' && (
          <ChargingSessionScreen
            session={activeSession}
            onStopSession={handleStopSession}
            onMessageHost={(host) => Alert.alert('Chat', `Open message thread with ${host}`)}
          />
        )}

        {currentTab === 'garage' && (
          role === 'host' ? (
            <HostDashboardScreen />
          ) : (
            <MyVehiclesScreen
              vehicles={vehicles}
              onAddVehicle={handleAddVehicle}
              onSetDefault={handleSetDefaultVehicle}
            />
          )
        )}

        {currentTab === 'profile' && (
          <ProfileScreen role={role} onSwitchRole={handleToggleRole} />
        )}
      </View>

      {/* Bottom Navigation */}
      <TabBar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isSessionActive={activeSession !== null}
        role={role}
      />

      {/* Modals */}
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

      <NotificationsModal
        visible={notifModalVisible}
        onClose={() => setNotifModalVisible(false)}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications(notifications.map((n) => ({ ...n, read: true })))
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
  },
});
