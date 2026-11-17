import React, { useEffect } from 'react';
import { I18nManager } from 'react-native';
import { Stack } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { queryClient } from '@/services/queryClient';
import { useAppStore } from '@/store/appStore';

export default function RootLayout() {
  const language = useAppStore((state) => state.language);

  useEffect(() => {
    const isUrdu = language === 'ur';
    if (I18nManager.isRTL !== isUrdu) {
      I18nManager.allowRTL(isUrdu);
      I18nManager.forceRTL(isUrdu);
    }
  }, [language]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(driver)" />
          <Stack.Screen name="(host)" />
          <Stack.Screen
            name="charger/[id]"
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="booking/[id]"
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
        </Stack>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
