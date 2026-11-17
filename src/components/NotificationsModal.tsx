import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NotificationItem } from '../types';

interface NotificationsModalProps {
  visible: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  visible,
  onClose,
  notifications,
  onMarkAllRead,
}) => {
  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'booking':
        return { name: 'calendar', color: '#059669', bg: '#ecfdf5' };
      case 'session':
        return { name: 'flash', color: '#0284c7', bg: '#f0f9ff' };
      case 'payment':
        return { name: 'receipt', color: '#d97706', bg: '#fffbeb' };
      default:
        return { name: 'notifications', color: '#6b7280', bg: '#f3f4f6' };
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Notifications</Text>
              <Text style={styles.subtitle}>Updates on your bookings and charging activity</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {notifications.map((n) => {
              const iconMeta = getIcon(n.type);
              return (
                <View key={n.id} style={[styles.itemCard, !n.read && styles.unreadCard]}>
                  <View style={[styles.iconWrap, { backgroundColor: iconMeta.bg }]}>
                    <Ionicons name={iconMeta.name as any} size={18} color={iconMeta.color} />
                  </View>
                  <View style={styles.itemText}>
                    <View style={styles.itemTop}>
                      <Text style={styles.itemTitle}>{n.title}</Text>
                      <Text style={styles.itemTime}>{n.time}</Text>
                    </View>
                    <Text style={styles.itemMessage}>{n.message}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.markReadBtn} onPress={onMarkAllRead}>
            <Text style={styles.markReadText}>Mark all as read</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  list: {
    paddingHorizontal: 16,
  },
  listContent: {
    paddingVertical: 14,
    gap: 10,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  unreadCard: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    flex: 1,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  itemTime: {
    fontSize: 10,
    color: '#9ca3af',
  },
  itemMessage: {
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 16,
    marginTop: 2,
  },
  markReadBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginHorizontal: 20,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
  },
  markReadText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4b5563',
  },
});
