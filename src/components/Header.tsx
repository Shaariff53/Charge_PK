import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserRole } from '../types';

interface HeaderProps {
  role: UserRole;
  onToggleRole: () => void;
  unreadCount?: number;
  onOpenNotifications?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  onToggleRole,
  unreadCount = 2,
  onOpenNotifications,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.logoBadge}>
          <Ionicons name="flash" size={18} color="#059669" />
        </View>
        <View>
          <Text style={styles.brandTitle}>Charge<Text style={styles.brandDot}>.pk</Text></Text>
          <Text style={styles.brandSubtitle}>Community EV Network</Text>
        </View>
      </View>

      <View style={styles.rightActions}>
        <TouchableOpacity
          style={[styles.roleSwitch, role === 'host' ? styles.hostSwitch : styles.driverSwitch]}
          onPress={onToggleRole}
          activeOpacity={0.8}
        >
          <Ionicons
            name={role === 'host' ? 'home-outline' : 'car-sport-outline'}
            size={14}
            color={role === 'host' ? '#b45309' : '#047857'}
          />
          <Text style={[styles.roleText, role === 'host' ? styles.hostText : styles.driverText]}>
            {role === 'host' ? 'Host Mode' : 'Driver'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.notifButton}
          onPress={onOpenNotifications}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={22} color="#1f2937" />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.5,
  },
  brandDot: {
    color: '#059669',
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6b7280',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roleSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  driverSwitch: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  hostSwitch: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  driverText: {
    color: '#065f46',
  },
  hostText: {
    color: '#92400e',
  },
  notifButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f9fafb',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
});
