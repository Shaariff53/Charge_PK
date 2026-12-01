import React, { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@/store/appStore';
import { Screen, Stack, useTheme } from '@/ui';
import { BrandMark } from '@/features/auth/BrandMark';

export default function Index() {
  const router = useRouter();
  const theme = useTheme();
  const user = useAppStore((state) => state.user);
  const isSignedIn = useAppStore((state) => state.isSignedIn);
  const sessionReady = useAppStore((state) => state.sessionReady);
  const activeRole = useAppStore((state) => state.activeRole);
  const hasCompletedOnboarding = useAppStore((state) => state.hasCompletedOnboarding);

  useEffect(() => {
    // Wait until startup has checked the stored session before deciding where to go.
    if (!sessionReady) return;
    const timer = setTimeout(() => {
      if (!user || !isSignedIn) {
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
  }, [user, isSignedIn, sessionReady, activeRole, hasCompletedOnboarding, router]);

  return (
    <Screen scroll={false} contentStyle={{ alignItems: 'center', justifyContent: 'center' }}>
      <Stack gap="xxl" align="center" accessible accessibilityLabel="Loading Charge.pk" accessibilityRole="progressbar">
        <BrandMark size={64} />
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </Stack>
    </Screen>
  );
}
