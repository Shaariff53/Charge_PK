import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Booking, formatPaisa } from '../types';

interface BookingsScreenProps {
  bookings: Booking[];
  onStartSessionFromBooking: (booking: Booking) => void;
  onCancelBooking: (bookingId: string) => void;
  onNewBookingClick: () => void;
}

export const BookingsScreen: React.FC<BookingsScreenProps> = ({
  bookings,
  onStartSessionFromBooking,
  onCancelBooking,
  onNewBookingClick,
}) => {
  const [filter, setFilter] = useState<'upcoming' | 'recurring' | 'history'>('upcoming');

  const filteredBookings = bookings.filter((b) => {
    if (filter === 'upcoming') return b.status === 'approved' || b.status === 'pending';
    if (filter === 'recurring') return b.isRecurring;
    if (filter === 'history') return b.status === 'completed' || b.status === 'cancelled';
    return true;
  });

  const getStatusBadge = (status: Booking['status']) => {
    switch (status) {
      case 'approved':
        return { label: 'CONFIRMED', bg: '#d1fae5', text: '#065f46' };
      case 'pending':
        return { label: 'PENDING HOST', bg: '#fef3c7', text: '#92400e' };
      case 'completed':
        return { label: 'COMPLETED', bg: '#e5e7eb', text: '#374151' };
      case 'cancelled':
        return { label: 'CANCELLED', bg: '#fee2e2', text: '#991b1b' };
      default:
        return { label: status.toUpperCase(), bg: '#f3f4f6', text: '#6b7280' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Tab Filter */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabChip, filter === 'upcoming' && styles.activeTabChip]}
          onPress={() => setFilter('upcoming')}
        >
          <Text style={[styles.tabText, filter === 'upcoming' && styles.activeTabText]}>
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabChip, filter === 'recurring' && styles.activeTabChip]}
          onPress={() => setFilter('recurring')}
        >
          <Text style={[styles.tabText, filter === 'recurring' && styles.activeTabText]}>
            Recurring
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabChip, filter === 'history' && styles.activeTabChip]}
          onPress={() => setFilter('history')}
        >
          <Text style={[styles.tabText, filter === 'history' && styles.activeTabText]}>
            History
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No Bookings Found</Text>
            <Text style={styles.emptySub}>You have no bookings matching this tab.</Text>
            <TouchableOpacity style={styles.createBtn} onPress={onNewBookingClick}>
              <Text style={styles.createBtnText}>Book a Charger</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredBookings.map((b) => {
            const badge = getStatusBadge(b.status);
            return (
              <View key={b.id} style={styles.bookingCard}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.chargerName}>{b.chargerName}</Text>
                    <Text style={styles.hostSub}>Host: {b.hostName}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.statusText, { color: badge.text }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                {/* Date & Time pill */}
                <View style={styles.scheduleRow}>
                  <View style={styles.schedulePill}>
                    <Ionicons name="calendar" size={13} color="#059669" />
                    <Text style={styles.scheduleText}>{b.date}</Text>
                  </View>
                  <View style={styles.schedulePill}>
                    <Ionicons name="time" size={13} color="#059669" />
                    <Text style={styles.scheduleText}>{b.startTime} - {b.endTime}</Text>
                  </View>
                  {b.isRecurring && (
                    <View style={styles.recurringPill}>
                      <Ionicons name="repeat" size={13} color="#6366f1" />
                      <Text style={styles.recurringText}>Weekly</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.vehicleInfo}>
                  <Ionicons name="car-outline" size={13} color="#6b7280" /> {b.vehicleName}
                </Text>

                {/* Cost Estimation */}
                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.footerLabel}>ESTIMATED USAGE</Text>
                    <Text style={styles.footerVal}>{b.estimatedKwh} kWh @ {formatPaisa(b.ratePerKwhPaisa)}/kWh</Text>
                  </View>
                  <View style={styles.costAlign}>
                    <Text style={styles.costLabel}>EST. COST</Text>
                    <Text style={styles.costVal}>{formatPaisa(b.totalCostPaisa)}</Text>
                  </View>
                </View>

                {/* Actions */}
                {b.status === 'approved' && (
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      onPress={() => {
                        Alert.alert('Cancel Booking', 'Cancel this charging session?', [
                          { text: 'Keep', style: 'cancel' },
                          { text: 'Cancel Booking', style: 'destructive', onPress: () => onCancelBooking(b.id) },
                        ]);
                      }}
                    >
                      <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.startSessionBtn}
                      onPress={() => onStartSessionFromBooking(b)}
                    >
                      <Ionicons name="flash" size={14} color="#ffffff" />
                      <Text style={styles.startSessionText}>Start Charge</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 8,
  },
  tabChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  activeTabChip: {
    backgroundColor: '#059669',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  activeTabText: {
    color: '#ffffff',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  bookingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  chargerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  hostSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  scheduleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#065f46',
  },
  recurringPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eef2ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  recurringText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4338ca',
  },
  vehicleInfo: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  footerLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9ca3af',
  },
  footerVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginTop: 2,
  },
  costAlign: {
    alignItems: 'flex-end',
  },
  costLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9ca3af',
  },
  costVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#059669',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
  },
  startSessionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#059669',
  },
  startSessionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  createBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 16,
  },
  createBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
