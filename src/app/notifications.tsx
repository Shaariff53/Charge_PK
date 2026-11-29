import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { INITIAL_NOTIFICATIONS } from '@/data/mockData';
import { NotificationItem } from '@/types';
import { AppHaptics } from '@/utils/haptics';

export default function NotificationsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    AppHaptics.impactLight();
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  const handleItemPress = (n: NotificationItem) => {
    AppHaptics.selection();
    // Mark as read
    setNotifications(
      notifications.map((item) => (item.id === n.id ? { ...item, read: true } : item))
    );

    if (n.type === 'booking') {
      router.push('/booking/bk-101');
    } else if (n.type === 'session') {
      router.push('/(driver)/(tabs)/charge');
    } else if (n.type === 'payment') {
      router.push('/(host)/(tabs)/profile');
    }
  };

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'booking':
        return { name: 'calendar', color: THEME.colors.primary, bg: THEME.colors.primaryMint };
      case 'session':
        return { name: 'flash', color: THEME.colors.solarAmber, bg: THEME.colors.solarAmberBg };
      case 'payment':
        return { name: 'receipt', color: '#059669', bg: '#DCFCE7' };
      default:
        return { name: 'notifications', color: '#6B7280', bg: '#F3F4F6' };
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Notifications Center</Text>
            <Text style={styles.headerSub}>
              {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up!'}
            </Text>
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={handleMarkAllRead} style={styles.markReadHeaderBtn}>
              <Text style={styles.markReadHeaderText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {notifications.map((n) => {
            const iconMeta = getIcon(n.type);
            return (
              <TouchableOpacity
                key={n.id}
                style={[styles.itemCard, !n.read && styles.itemCardUnread]}
                onPress={() => handleItemPress(n)}
                activeOpacity={0.8}
              >
                <View style={[styles.iconWrap, { backgroundColor: iconMeta.bg }]}>
                  <Ionicons name={iconMeta.name as any} size={20} color={iconMeta.color} />
                </View>

                <View style={styles.itemTextWrap}>
                  <View style={styles.itemHeader}>
                    <Text style={[styles.itemTitle, !n.read && styles.itemTitleUnread]}>
                      {n.title}
                    </Text>
                    <Text style={styles.itemTime}>{n.time}</Text>
                  </View>
                  <Text style={styles.itemMessage}>{n.message}</Text>
                </View>

                {!n.read && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.colors.background },
  responsiveShell: { flex: 1, width: '100%' },
  responsiveShellTablet: { maxWidth: 640, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  backBtn: { padding: 6, marginRight: 8 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: THEME.colors.textPrimary },
  headerSub: { fontSize: 11, color: THEME.colors.textSecondary, marginTop: 1 },
  markReadHeaderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.full,
  },
  markReadHeaderText: { fontSize: 11, fontWeight: '700', color: THEME.colors.primary },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 60 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  itemCardUnread: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemTextWrap: { flex: 1 },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  itemTitle: { fontSize: 13, fontWeight: '700', color: THEME.colors.textPrimary },
  itemTitleUnread: { fontWeight: '900', color: THEME.colors.primaryDark },
  itemTime: { fontSize: 10, color: THEME.colors.textMuted },
  itemMessage: { fontSize: 12, color: THEME.colors.textSecondary, lineHeight: 16 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.colors.primary,
    marginLeft: 6,
    marginTop: 4,
  },
});
