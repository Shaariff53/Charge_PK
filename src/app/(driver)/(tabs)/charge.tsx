import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { ChargingSessionScreen } from '@/screens/ChargingSessionScreen';
import { ReceiptModal, ReceiptData } from '@/components/ReceiptModal';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';

export default function DriverChargeRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { session, stopSession } = useActiveSession();
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(host)/(tabs)/dashboard');
  };

  const handleStop = async () => {
    if (session) {
      const summary: ReceiptData = {
        chargerName: session.chargerName,
        hostName: session.hostName,
        deliveredKwh: session.energyKwh || 18.5,
        ratePerKwhPaisa: session.ratePerKwhPaisa || 6500,
        totalCostPaisa: Math.round((session.energyKwh || 18.5) * (session.ratePerKwhPaisa || 6500)),
        durationMinutes: 42,
        bookingId: 'bk-101',
      };
      await stopSession(session.id);
      setReceiptData(summary);
    }
  };

  const handleCloseReceipt = () => {
    setReceiptData(null);
    router.push('/(driver)/(tabs)/bookings');
  };

  const handleLeaveReview = () => {
    const bookingId = receiptData?.bookingId || 'bk-101';
    setReceiptData(null);
    router.push(`/booking/${bookingId}`);
  };

  const handleMessageHost = (hostName: string) => {
    Alert.alert('Host Message', `Starting encrypted WhatsApp / in-app chat with ${hostName}...`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={session ? 1 : 0}
      />
      <ChargingSessionScreen
        session={session}
        onStopSession={handleStop}
        onMessageHost={handleMessageHost}
      />
      <ReceiptModal
        visible={!!receiptData}
        data={receiptData}
        onClose={handleCloseReceipt}
        onLeaveReview={handleLeaveReview}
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
