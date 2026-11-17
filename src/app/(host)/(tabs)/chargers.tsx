import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { ExploreScreen } from '@/screens/ExploreScreen';
import { useChargers } from '@/hooks/useChargers';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';

export default function HostChargersRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { data: chargers = [] } = useChargers();

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(driver)/(tabs)/explore');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={0}
      />
      <ExploreScreen
        chargers={chargers}
        onSelectCharger={(c) => router.push(`/charger/${c.id}`)}
        onInstantCharge={() => {}}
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
