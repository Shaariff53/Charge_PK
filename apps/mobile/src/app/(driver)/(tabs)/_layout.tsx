import React, { useEffect, useState } from 'react';
import { Animated, Platform, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useAppStore } from '@/store/appStore';
import { Icon, useReducedMotion, useTheme, type IconName } from '@/ui';

/** Small pulsing dot on the Charge tab while a session is running. */
function LiveDot() {
  const t = useTheme();
  const reduced = useReducedMotion();
  const pulse = useState(() => new Animated.Value(1))[0];
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: -2,
        right: -6,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: t.colors.successSolid,
        borderWidth: 2,
        borderColor: t.colors.surface,
        opacity: pulse,
      }}
    />
  );
}

function tabIcon(outline: IconName, filled: IconName, live?: boolean) {
  function TabIcon({ color, focused }: { color: unknown; focused: boolean }) {
    return (
      <View>
        <Icon name={focused ? filled : outline} size="lg" color={String(color)} />
        {live ? <LiveDot /> : null}
      </View>
    );
  }
  return TabIcon;
}

export default function DriverTabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAppStore((state) => state.user);
  const isSignedIn = useAppStore((state) => state.isSignedIn);
  const { session } = useActiveSession();
  const isCharging = session !== null;

  if (!user || !isSignedIn) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.colors.primary,
        tabBarInactiveTintColor: t.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: t.colors.surface,
          borderTopColor: t.colors.border,
          borderTopWidth: 1,
          height: 72 + insets.bottom,
          paddingTop: t.space.sm,
          paddingBottom: insets.bottom + t.space.sm,
          elevation: 0,
        },
        tabBarItemStyle: { minHeight: 48 },
        tabBarLabelStyle: { fontFamily: t.font('semibold'), fontSize: 12, lineHeight: 16 },
        sceneStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: tabIcon('map-outline', 'map') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar-outline', 'calendar') }} />
      <Tabs.Screen
        name="charge"
        options={{
          title: 'Charge',
          tabBarIcon: tabIcon('flash-outline', 'flash', isCharging),
          tabBarAccessibilityLabel: isCharging ? 'Charge, session in progress' : 'Charge',
        }}
      />
      <Tabs.Screen name="garage" options={{ title: 'Garage', tabBarIcon: tabIcon('car-sport-outline', 'car-sport') }} />
      <Tabs.Screen name="profile" options={{ title: 'Account', tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  );
}
