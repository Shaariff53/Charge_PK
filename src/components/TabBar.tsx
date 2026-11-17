import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserRole } from '../types';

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
  const tabs: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }[] = [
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
      label: 'Live Session',
      icon: 'flash-outline',
      activeIcon: 'flash',
    },
    {
      key: 'garage',
      label: role === 'host' ? 'My Charger' : 'Vehicles',
      icon: role === 'host' ? 'hardware-chip-outline' : 'car-sport-outline',
      activeIcon: role === 'host' ? 'hardware-chip' : 'car-sport',
    },
    {
      key: 'profile',
      label: 'Account',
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
            <View style={styles.iconContainer}>
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={22}
                color={isActive ? '#059669' : '#9ca3af'}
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
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingVertical: 8,
    paddingBottom: 22,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  iconContainer: {
    position: 'relative',
    marginBottom: 4,
  },
  pulseDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
  },
  activeLabel: {
    color: '#059669',
    fontWeight: '700',
  },
});
