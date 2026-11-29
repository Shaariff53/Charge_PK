import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { UserRole } from '@/types';
import { THEME } from '@/theme';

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
  const router = useRouter();

  const handleNotificationsPress = () => {
    if (onOpenNotifications) {
      onOpenNotifications();
    } else {
      router.push('/notifications');
    }
  };
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.logoBadge}>
          <Ionicons name="flash" size={18} color="#ffffff" />
        </View>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.brandTitle}>
              Charge<Text style={styles.brandDot}>.pk</Text>
            </Text>
            <View style={styles.countryBadge}>
              <Text style={styles.countryBadgeText}>🇵🇰</Text>
            </View>
          </View>
          <Text style={styles.brandSubtitle}>Pakistan's Clean EV Network</Text>
        </View>
      </View>

      <View style={styles.rightActions}>
        <TouchableOpacity
          style={[
            styles.roleSwitch,
            role === 'host' ? styles.hostSwitch : styles.driverSwitch,
          ]}
          onPress={onToggleRole}
          activeOpacity={0.8}
        >
          <Ionicons
            name={role === 'host' ? 'home-outline' : 'car-sport-outline'}
            size={14}
            color={role === 'host' ? THEME.colors.solarAmber : THEME.colors.primary}
          />
          <Text
            style={[
              styles.roleText,
              role === 'host' ? styles.hostText : styles.driverText,
            ]}
          >
            {role === 'host' ? 'Host Hub' : 'Driver'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.notifButton}
          onPress={handleNotificationsPress}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={22} color={THEME.colors.textPrimary} />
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.shadows.card,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandDot: {
    color: THEME.colors.primary,
  },
  countryBadge: {
    paddingHorizontal: 2,
  },
  countryBadgeText: {
    fontSize: 14,
  },
  brandSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    letterSpacing: 0.2,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  roleSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
  },
  driverSwitch: {
    backgroundColor: THEME.colors.primaryMint,
    borderColor: THEME.colors.primaryLight,
  },
  hostSwitch: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderColor: THEME.colors.solarAmberBorder,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  driverText: {
    color: THEME.colors.primary,
  },
  hostText: {
    color: THEME.colors.solarAmber,
  },
  notifButton: {
    position: 'relative',
    padding: 6,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: THEME.colors.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
});
