import React from 'react';
import { Stack } from 'expo-router';
import { useReducedMotion, useTheme } from '@/ui';

export default function AuthLayout() {
  const t = useTheme();
  const reduced = useReducedMotion();
  const sheet = reduced ? 'none' : 'slide_from_bottom';
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduced ? 'none' : 'slide_from_right',
        animationDuration: t.motion.slow,
        // Matches the screen background so transitions never flash white in dark mode.
        contentStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Stack.Screen name="splash" options={{ animation: reduced ? 'none' : 'fade' }} />
      <Stack.Screen name="language" />
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="profile-setup" />
      <Stack.Screen name="role-selection" />
      <Stack.Screen name="terms" options={{ animation: sheet }} />
      <Stack.Screen name="privacy" options={{ animation: sheet }} />
    </Stack>
  );
}
