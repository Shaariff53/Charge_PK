import React from 'react';
import { SafeAreaView, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { ChargingSessionScreen } from '@/screens/ChargingSessionScreen';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';

export default function DriverChargeRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { session, stopSession } = useActiveSession();

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(host)/(tabs)/dashboard');
  };

  const handleStop = async () => {
    if (session) {
      await stopSession(session.id);
      Alert.alert('Session Settled', 'Payment deducted automatically via Raast / Easypaisa.');
      router.push('/(driver)/(tabs)/bookings');
    }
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
});
