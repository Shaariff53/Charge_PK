import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Booking, formatPaisa, BookingStatus } from '@/types';
import { THEME } from '@/theme';
import { EmptyState, Skeleton } from '@/components/ui';
import { AppHaptics } from '@/utils/haptics';

interface BookingsScreenProps {
  bookings: Booking[];
  onStartSessionFromBooking: (booking: Booking) => void;
  onCancelBooking: (bookingId: string) => void;
  onSelectBooking?: (bookingId: string) => void;
  onNewBookingClick: () => void;
  isLoading?: boolean;
  onRefresh?: () => Promise<any> | void;
  isRefreshing?: boolean;
}

export const BookingsScreen: React.FC<BookingsScreenProps> = ({
  bookings,
  onStartSessionFromBooking,
  onCancelBooking,
  onSelectBooking,
  onNewBookingClick,
  isLoading = false,
  onRefresh,
  isRefreshing = false,
}) => {
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');

  const filteredBookings = bookings.filter((b) => {
    if (filter === 'upcoming') {
      return b.status === 'approved' || b.status === 'pending' || b.status === 'active';
    }
    if (filter === 'past') {
      return b.status === 'completed' || b.status === 'no_show';
    }
    if (filter === 'cancelled') {
      return b.status === 'cancelled' || b.status === 'rejected' || b.status === 'disputed';
    }
    return true;
  });

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'approved':
        return { label: 'CONFIRMED', bg: '#D1FAE5', text: '#065F46' };
      case 'pending':
        return { label: 'PENDING HOST', bg: '#FEF3C7', text: '#92400E' };
      case 'active':
        return { label: 'CHARGING NOW', bg: '#DBEAFE', text: '#1E40AF' };
      case 'completed':
        return { label: 'COMPLETED', bg: '#E5E7EB', text: '#374151' };
      case 'cancelled':
        return { label: 'CANCELLED', bg: '#FEE2E2', text: '#991B1B' };
      case 'rejected':
        return { label: 'DECLINED', bg: '#FEE2E2', text: '#991B1B' };
      case 'no_show':
        return { label: 'NO-SHOW', bg: '#FEF3C7', text: '#B45309' };
      case 'disputed':
        return { label: 'UNDER DISPUTE', bg: '#FEF3C7', text: '#B45309' };
      default:
        return { label: String(status).toUpperCase(), bg: '#F3F4F6', text: '#6B7280' };
    }
  };

  return (
    <View style={styles.container}>
      {/* 3-State Filter Tabs per requirements */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabChip, filter === 'upcoming' && styles.activeTabChip]}
          onPress={() => {
            AppHaptics.selection();
            setFilter('upcoming');
          }}
          accessibilityRole="tab"
          accessibilityLabel="Upcoming bookings"
        >
          <Text style={[styles.tabText, filter === 'upcoming' && styles.activeTabText]}>
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabChip, filter === 'past' && styles.activeTabChip]}
          onPress={() => {
            AppHaptics.selection();
            setFilter('past');
          }}
          accessibilityRole="tab"
          accessibilityLabel="Past bookings"
        >
          <Text style={[styles.tabText, filter === 'past' && styles.activeTabText]}>
            Past
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabChip, filter === 'cancelled' && styles.activeTabChip]}
          onPress={() => {
            AppHaptics.selection();
            setFilter('cancelled');
          }}
          accessibilityRole="tab"
          accessibilityLabel="Cancelled bookings"
        >
          <Text style={[styles.tabText, filter === 'cancelled' && styles.activeTabText]}>
            Cancelled
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                AppHaptics.impactLight();
                onRefresh();
              }}
              colors={[THEME.colors.primary]}
              tintColor={THEME.colors.primary}
            />
          ) : undefined
        }
      >
        {isLoading && bookings.length === 0 ? (
          <View style={{ gap: 14 }}>
            {[1, 2, 3].map((k) => (
              <View key={k} style={styles.bookingCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <Skeleton width="50%" height={18} />
                  <Skeleton width="25%" height={20} borderRadius={12} />
                </View>
                <Skeleton width="70%" height={14} style={{ marginBottom: 10 }} />
                <Skeleton width="100%" height={60} style={{ marginBottom: 12 }} />
                <Skeleton width="100%" height={40} borderRadius={8} />
              </View>
            ))}
          </View>
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title={
              filter === 'upcoming'
                ? 'No Upcoming Bookings'
                : filter === 'past'
                ? 'No Past Sessions'
                : 'No Cancelled Bookings'
            }
            description={
              filter === 'upcoming'
                ? 'You have no active or scheduled charging reservations. Explore nearby verified stations to book a slot.'
                : filter === 'past'
                ? 'Your completed charging receipts and session telemetry will appear here.'
                : 'You have no cancelled or refunded reservations.'
            }
            actionLabel={filter === 'upcoming' ? 'Book a Charger' : undefined}
            onAction={filter === 'upcoming' ? onNewBookingClick : undefined}
          />
        ) : (
          filteredBookings.map((b) => {
            const badge = getStatusBadge(b.status);
            return (
              <TouchableOpacity
                key={b.id}
                style={styles.bookingCard}
                activeOpacity={0.85}
                onPress={() => onSelectBooking && onSelectBooking(b.id)}
                accessibilityRole="button"
                accessibilityLabel={`Booking for ${b.chargerName}`}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.chargerName}>{b.chargerName}</Text>
                    <Text style={styles.hostSub}>Hosted by {b.hostName}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.statusText, { color: badge.text }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                {/* Schedule & Timing in Asia/Karachi */}
                <View style={styles.scheduleRow}>
                  <View style={styles.schedulePill}>
                    <Ionicons name="calendar-outline" size={13} color="#059669" />
                    <Text style={styles.scheduleText}>{b.date}</Text>
                  </View>
                  <View style={styles.schedulePill}>
                    <Ionicons name="time-outline" size={13} color="#059669" />
                    <Text style={styles.scheduleText}>
                      {b.startTime} - {b.endTime} PKT
                    </Text>
                  </View>
                  {b.isRecurring && (
                    <View style={styles.recurringPill}>
                      <Ionicons name="repeat" size={13} color="#6366F1" />
                      <Text style={styles.recurringText}>Weekly</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.vehicleInfo}>
                  <Ionicons name="car-outline" size={13} color="#6B7280" /> {b.vehicleName}
                </Text>

                {/* Cost Estimation & Breakdown */}
                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.footerLabel}>ESTIMATED USAGE</Text>
                    <Text style={styles.footerVal}>
                      ~{b.estimatedKwh} kWh @ {formatPaisa(b.ratePerKwhPaisa)}/kWh
                    </Text>
                  </View>
                  <View style={styles.costAlign}>
                    <Text style={styles.costLabel}>TOTAL PAID</Text>
                    <Text style={styles.costVal}>{formatPaisa(b.totalCostPaisa)}</Text>
                  </View>
                </View>

                {/* Quick Actions based on status */}
                {b.status === 'approved' && (
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        Alert.alert('Cancel Booking', 'Cancel this charging session and preview refund?', [
                          { text: 'Keep Slot', style: 'cancel' },
                          {
                            text: 'Cancel Booking',
                            style: 'destructive',
                            onPress: () => onCancelBooking(b.id),
                          },
                        ]);
                      }}
                      accessibilityRole="button"
                    >
                      <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.startSessionBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        onStartSessionFromBooking(b);
                      }}
                      accessibilityRole="button"
                    >
                      <Ionicons name="flash" size={14} color="#FFFFFF" />
                      <Text style={styles.startSessionText}>Start Charge</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {b.status === 'active' && (
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.liveChargeBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        onStartSessionFromBooking(b);
                      }}
                      accessibilityRole="button"
                    >
                      <Ionicons name="pulse" size={14} color="#FFFFFF" />
                      <Text style={styles.startSessionText}>Live Session Telemetry</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </TouchableOpacity>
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
    backgroundColor: '#F9FAFB',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 8,
  },
  tabChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  activeTabChip: {
    backgroundColor: '#059669',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 10,
    ...THEME.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  chargerName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  hostSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  scheduleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
  },
  recurringPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  recurringText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  vehicleInfo: {
    fontSize: 12,
    color: '#4B5563',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  footerLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  footerVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  costAlign: {
    alignItems: 'flex-end',
  },
  costLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  costVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#059669',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  startSessionBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#059669',
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 44,
  },
  liveChargeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 44,
  },
  startSessionText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
