import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '@/ui';

export default function HostLayout() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="wizard" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="verification" options={{ presentation: 'card', headerShown: false }} />
    </Stack>
  );
}
