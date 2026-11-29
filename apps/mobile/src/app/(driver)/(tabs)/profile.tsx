import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';

export default function DriverProfileRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(host)/(tabs)/dashboard');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={0}
      />
      <ProfileScreen role={activeRole} onSwitchRole={handleRoleToggle} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
});
