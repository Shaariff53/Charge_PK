import React from 'react';
import { Stack } from 'expo-router';

export default function HostLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="wizard" options={{ presentation: 'card', headerShown: false }} />
      <Stack.Screen name="verification" options={{ presentation: 'card', headerShown: false }} />
    </Stack>
  );
}
