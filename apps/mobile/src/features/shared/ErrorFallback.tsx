import React from 'react';
import { Pressable, useColorScheme, View } from 'react-native';
import { useAppStore } from '@/store/appStore';
import { Icon, palettes, radius, space, Text, type ColorScheme } from '@/ui';

/**
 * The ErrorBoundary sits outside AppThemeProvider, so the theme context is not available here.
 * Colours come straight from the palettes, following the user's saved choice or the phone setting.
 */
function useFallbackScheme(): ColorScheme {
  const system = useColorScheme();
  let preference: 'system' | 'light' | 'dark' = 'system';
  try {
    preference = useAppStore.getState().themePreference ?? 'system';
  } catch {
    // The store itself may be what failed: fall back to the phone setting.
  }
  if (preference === 'light' || preference === 'dark') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

export function ErrorFallback({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  const c = palettes[useFallbackScheme()];
  return (
    <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
      <View style={{ width: '100%', maxWidth: 400, alignItems: 'center', gap: space.md }} accessibilityRole="alert">
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: c.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: space.xs,
          }}
        >
          <Icon name="refresh-outline" size="xl" color={c.primarySoftText} />
        </View>
        <Text variant="title2" align="center" accessibilityRole="header" style={{ color: c.text }}>
          Something went wrong
        </Text>
        <Text variant="callout" align="center" style={{ color: c.textSecondary }}>
          This screen stopped working. Your bookings and payments are safe. Try again, and if it keeps happening, contact support.
        </Text>
        {__DEV__ && error?.message ? (
          <View
            style={{
              alignSelf: 'stretch',
              padding: space.md,
              borderRadius: radius.md,
              backgroundColor: c.surfaceMuted,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text variant="footnote" numberOfLines={4} style={{ color: c.danger }}>
              {error.message}
            </Text>
          </View>
        ) : null}
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Try again"
          style={({ pressed }) => ({
            alignSelf: 'stretch',
            minHeight: 48,
            marginTop: space.sm,
            borderRadius: radius.md,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: space.sm,
            backgroundColor: pressed ? c.primaryPressed : c.primary,
          })}
        >
          <Icon name="refresh" size="md" color={c.textOnPrimary} />
          <Text variant="label" style={{ color: c.textOnPrimary }}>
            Try again
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
