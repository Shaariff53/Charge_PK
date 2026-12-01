import React, { useEffect, useState } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBookings } from '@/hooks/useBookings';
import { useAppStore } from '@/store/appStore';
import { Icon, useTheme, type IconName } from '@/ui';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'dashboard', title: 'Dashboard', icon: 'grid-outline', iconActive: 'grid' },
  { name: 'bookings', title: 'Bookings', icon: 'calendar-outline', iconActive: 'calendar' },
  { name: 'chargers', title: 'Chargers', icon: 'flash-outline', iconActive: 'flash' },
  { name: 'profile', title: 'Account', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

export default function HostTabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAppStore((state) => state.user);
  const isSignedIn = useAppStore((state) => state.isSignedIn);
  const activeRole = useAppStore((state) => state.activeRole);
  const switchActiveRole = useAppStore((state) => state.switchActiveRole);
  const isHost = !!user?.roles?.includes('host');

  // Opening the host area directly (deep link, web URL) while the app was in driving mode:
  // switch to hosting first, so the header and the role-based data queries match this area.
  // Only on mount, so switching to driving from here is never undone.
  useEffect(() => {
    if (isHost && useAppStore.getState().activeRole !== 'host') switchActiveRole('host');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Show the tabs once hosting is active, and keep them shown after that.
  const [ready, setReady] = useState(activeRole === 'host');
  if (!ready && activeRole === 'host') setReady(true);

  const { data: bookings = [] } = useBookings();
  const pending = bookings.filter((b) => b.status === 'pending').length;

  if (!user || !isSignedIn) {
    return <Redirect href="/(auth)/login" />;
  }
  if (!isHost) {
    return <Redirect href="/(driver)/(tabs)/explore" />;
  }
  if (!ready) return null;

  const bottom = Math.max(insets.bottom, t.space.sm);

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
          height: 66 + bottom,
          paddingTop: t.space.xs,
          paddingBottom: bottom,
          elevation: 0,
        },
        tabBarLabelStyle: { ...t.text.caption, fontFamily: t.font('semibold'), marginTop: 2 },
        tabBarBadgeStyle: {
          backgroundColor: t.colors.danger,
          color: t.isDark ? t.colors.background : t.colors.textOnDark,
          fontFamily: t.font('bold'),
          fontSize: 12,
          minWidth: 20,
          height: 20,
          lineHeight: 20,
          borderRadius: 10,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarAccessibilityLabel:
              tab.name === 'bookings' && pending > 0 ? `Bookings, ${pending} waiting for your answer` : tab.title,
            tabBarBadge: tab.name === 'bookings' && pending > 0 ? pending : undefined,
            tabBarIcon: ({ color, focused }) => <Icon name={focused ? tab.iconActive : tab.icon} size="lg" color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
