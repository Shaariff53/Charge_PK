import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserRole } from '../types';
import { THEME } from '../theme';

export type TabKey = 'explore' | 'bookings' | 'charge' | 'garage' | 'profile';

interface TabBarProps {
  currentTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  isSessionActive?: boolean;
  role: UserRole;
}

export const TabBar: React.FC<TabBarProps> = ({
  currentTab,
  onSelectTab,
  isSessionActive = false,
  role,
}) => {
  const tabs: {
    key: TabKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }[] = [
    {
      key: 'explore',
      label: role === 'host' ? 'Network' : 'Find Charger',
      icon: 'map-outline',
      activeIcon: 'map',
    },
    {
      key: 'bookings',
      label: 'Bookings',
      icon: 'calendar-outline',
      activeIcon: 'calendar',
    },
    {
      key: 'charge',
      label: 'Live Charge',
      icon: 'flash-outline',
      activeIcon: 'flash',
    },
    {
      key: 'garage',
      label: role === 'host' ? 'Host Hub' : 'My EVs',
      icon: role === 'host' ? 'hardware-chip-outline' : 'car-sport-outline',
      activeIcon: role === 'host' ? 'hardware-chip' : 'car-sport',
    },
    {
      key: 'profile',
      label: 'Profile',
      icon: 'person-outline',
      activeIcon: 'person',
    },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = currentTab === tab.key;
        const isLiveTab = tab.key === 'charge' && isSessionActive;

        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabButton}
            onPress={() => onSelectTab(tab.key)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
                color={isActive ? THEME.colors.primary : THEME.colors.textMuted}
              />
              {isLiveTab && <View style={styles.pulseDot} />}
            </View>
            <Text style={[styles.label, isActive && styles.activeLabel]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    paddingVertical: 8,
    paddingBottom: 22,
    ...THEME.shadows.dock,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    position: 'relative',
    padding: 4,
    borderRadius: THEME.radii.sm,
  },
  activeIconContainer: {
    backgroundColor: THEME.colors.primaryMint,
  },
  pulseDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.colors.success,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  activeLabel: {
    color: THEME.colors.primary,
    fontWeight: '800',
  },
});
