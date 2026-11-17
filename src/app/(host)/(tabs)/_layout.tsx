import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { useAppStore } from '@/store/appStore';

export default function HostTabsLayout() {
  const user = useAppStore((state) => state.user);
  const token = useAppStore((state) => state.token);

  if (!user || !token) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!user.roles || !user.roles.includes('host')) {
    return <Redirect href="/(driver)/(tabs)/explore" />;
  }
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: THEME.colors.solarAmber,
        tabBarInactiveTintColor: THEME.colors.textMuted,
        tabBarStyle: {
          backgroundColor: THEME.colors.surface,
          borderTopColor: THEME.colors.border,
          height: 58,
          paddingBottom: 4,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginBottom: 2,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Host Hub',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'stats-chart' : 'stats-chart-outline'} size={22} color={color ? String(color) : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Requests',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={22} color={color ? String(color) : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="chargers"
        options={{
          title: 'My Charger',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'flash' : 'flash-outline'} size={22} color={color ? String(color) : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Payouts',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'wallet' : 'wallet-outline'} size={22} color={color ? String(color) : undefined} />
          ),
        }}
      />
    </Tabs>
  );
}
