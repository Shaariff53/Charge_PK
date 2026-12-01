import React, { useEffect, useMemo } from 'react';
import { I18nManager, View } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import {
  NotoNastaliqUrdu_400Regular,
  NotoNastaliqUrdu_500Medium,
  NotoNastaliqUrdu_600SemiBold,
  NotoNastaliqUrdu_700Bold,
} from '@expo-google-fonts/noto-nastaliq-urdu';
import { queryClient } from '@/services/queryClient';
import { useAppStore } from '@/store/appStore';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useSessionBootstrap } from '@/hooks/useSessionBootstrap';
import { AppThemeProvider, ConfirmProvider, ToastProvider, useTheme } from '@/ui';

/** Gives the navigation layer our colours, so screen transitions never flash white in dark mode. */
function ThemedNavigation() {
  const t = useTheme();
  const navTheme = useMemo(() => {
    const base = t.isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: t.colors.primary,
        background: t.colors.background,
        card: t.colors.surface,
        text: t.colors.text,
        border: t.colors.border,
        notification: t.colors.danger,
      },
    };
  }, [t]);

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(driver)" />
        <Stack.Screen name="(host)" />
        <Stack.Screen name="charger/[id]" />
        <Stack.Screen name="booking/[id]" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="support" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="legal/terms" />
        <Stack.Screen name="legal/privacy" />
        <Stack.Screen name="legal/host-agreement" />
        <Stack.Screen name="legal/driver-guidelines" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const language = useAppStore((state) => state.language);
  useSessionBootstrap();

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    NotoNastaliqUrdu_400Regular,
    NotoNastaliqUrdu_500Medium,
    NotoNastaliqUrdu_600SemiBold,
    NotoNastaliqUrdu_700Bold,
  });

  useEffect(() => {
    const isUrdu = language === 'ur';
    if (I18nManager.isRTL !== isUrdu) {
      I18nManager.allowRTL(isUrdu);
      I18nManager.forceRTL(isUrdu);
    }
  }, [language]);

  // Wait for fonts so text never jumps from the system font to Inter. If fonts fail to load,
  // carry on with system fonts rather than showing a blank screen.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1 }} />;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AppThemeProvider>
            <ToastProvider>
              <ConfirmProvider>
                <ThemedNavigation />
              </ConfirmProvider>
            </ToastProvider>
          </AppThemeProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
