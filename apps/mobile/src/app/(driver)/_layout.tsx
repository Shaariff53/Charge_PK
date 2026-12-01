import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '@/ui';

export default function DriverLayout() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
