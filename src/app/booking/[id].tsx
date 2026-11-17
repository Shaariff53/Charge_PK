import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useBooking } from '@/hooks/useBookings';
import { formatPaisa } from '@/types';
import { THEME } from '@/theme';

export default function BookingDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: booking, isLoading } = useBooking(id);

  if (isLoading || !booking) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.colors.primary} />
          <Text style={styles.loadingText}>Loading Booking {id}...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={THEME.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Receipt</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Status Card */}
        <View style={styles.receiptCard}>
          <View style={styles.statusRow}>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{booking.status.toUpperCase()}</Text>
            </View>
            <Text style={styles.bookingId}>ID: {booking.id}</Text>
          </View>

          <Text style={styles.chargerName}>{booking.chargerName}</Text>
          <Text style={styles.hostSub}>Hosted by {booking.hostName}</Text>
          <Text style={styles.addressText}>{booking.address}</Text>

          <View style={styles.divider} />

          {/* Vehicle & Slot */}
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Vehicle</Text>
            <Text style={styles.metaValue}>{booking.vehicleName}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Date & Time</Text>
            <Text style={styles.metaValue}>
              {booking.date} · {booking.startTime} - {booking.endTime}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Estimated Energy</Text>
            <Text style={styles.metaValue}>{booking.estimatedKwh} kWh</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Host Rate</Text>
            <Text style={styles.metaValue}>{formatPaisa(booking.ratePerKwhPaisa)} / kWh</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Payment Method</Text>
            <Text style={styles.metaValue}>{booking.paymentMethod.toUpperCase()}</Text>
          </View>

          <View style={[styles.metaRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Estimated Cost</Text>
            <Text style={styles.totalValue}>{formatPaisa(booking.totalCostPaisa)}</Text>
          </View>
        </View>

        {/* Raast Settlement Note */}
        <View style={styles.raastNote}>
          <Ionicons name="shield-checkmark" size={18} color={THEME.colors.primary} />
          <Text style={styles.raastText}>
            Secured via State Bank Raast instant settlement. Payments deduct automatically upon session completion.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: THEME.colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  receiptCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusBadge: {
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.sm,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.primary,
  },
  bookingId: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '600',
  },
  chargerName: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  hostSub: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  addressText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.colors.borderLight,
    marginVertical: 14,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  metaLabel: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: THEME.colors.primary,
  },
  raastNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.colors.primaryMint,
    padding: 14,
    borderRadius: THEME.radii.md,
  },
  raastText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.primaryDark,
    lineHeight: 18,
  },
});
