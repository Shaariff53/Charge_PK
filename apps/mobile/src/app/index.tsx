import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';

export default function Index() {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const token = useAppStore((state) => state.token);
  const activeRole = useAppStore((state) => state.activeRole);
  const hasCompletedOnboarding = useAppStore((state) => state.hasCompletedOnboarding);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!user || !token) {
        if (!hasCompletedOnboarding) {
          router.replace('/(auth)/splash');
        } else {
          router.replace('/(auth)/login');
        }
      } else if (user.roles?.includes('host') && activeRole === 'host') {
        router.replace('/(host)/(tabs)/dashboard');
      } else {
        router.replace('/(driver)/(tabs)/explore');
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [user, token, activeRole, hasCompletedOnboarding, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={THEME.colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
