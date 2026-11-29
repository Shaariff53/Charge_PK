import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  useWindowDimensions,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Badge, Button, Skeleton } from '@/components/ui';
import { useBookings, useUpdateBookingStatus } from '@/hooks/useBookings';
import { Booking, formatPaisa } from '@/types';
import { ENV } from '@/config/env';
import { AppHaptics } from '@/utils/haptics';

type TabType = 'pending' | 'today' | 'history';

export const HostBookingsScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<TabType>(
    params.tab === 'today' ? 'today' : params.tab === 'history' ? 'history' : 'pending'
  );
  const { data: bookings = [], isLoading, refetch, isRefetching } = useBookings();
  const updateStatusMutation = useUpdateBookingStatus();

  // Decline Modal State
  const [selectedBookingForDecline, setSelectedBookingForDecline] = useState<Booking | null>(null);
  const [declineReason, setDeclineReason] = useState<string>('Driveway occupied offline');

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const todayBookings = bookings.filter(
    (b) => b.status === 'approved' && (b.date === 'Today' || b.date.includes('2026-11-17'))
  );
  const historyBookings = bookings.filter(
    (b) => b.status === 'completed' || b.status === 'cancelled' || b.status === 'rejected' || b.status === 'no_show'
  );

  const handleApprove = async (booking: Booking) => {
    try {
      const generatedGateCode = `PK-${Math.floor(1000 + Math.random() * 9000)}`;
      await updateStatusMutation.mutateAsync({
        id: booking.id,
        status: 'approved',
        extra: {
          gateCode: generatedGateCode,
          exactAddress: 'House 24-B, Street 14, Sector C, DHA Phase 5, Lahore',
        },
      });
      Alert.alert(
        'Booking Approved',
        `Confirmed session for ${booking.vehicleName}. Digital gate code #${generatedGateCode} dispatched to the driver via SMS/WhatsApp.`
      );
    } catch {
      Alert.alert('Error', 'Could not approve booking. Please check your network connection.');
    }
  };

  const handleConfirmDecline = async () => {
    if (!selectedBookingForDecline) return;
    try {
      await updateStatusMutation.mutateAsync({
        id: selectedBookingForDecline.id,
        status: 'rejected',
        extra: { cancelReason: declineReason },
      });
      setSelectedBookingForDecline(null);
      Alert.alert(
        'Booking Rejected',
        'The driver has been notified and 100% of their payment has been refunded.'
      );
    } catch {
      Alert.alert('Error', 'Could not decline booking.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        {/* Title Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Host Booking Desk</Text>
          <Text style={styles.headerSub}>
            Review driver requests, issue gate passes & manage daily charging slots
          </Text>
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'pending' && styles.tabBtnActive]}
            onPress={() => {
              AppHaptics.selection();
              setActiveTab('pending');
            }}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Pending requests"
          >
            <Text style={[styles.tabText, activeTab === 'pending' && styles.tabTextActive]}>
              Requests
            </Text>
            {pendingBookings.length > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{pendingBookings.length}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'today' && styles.tabBtnActive]}
            onPress={() => {
              AppHaptics.selection();
              setActiveTab('today');
            }}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Today's bookings"
          >
            <Text style={[styles.tabText, activeTab === 'today' && styles.tabTextActive]}>
              Today ({todayBookings.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'history' && styles.tabBtnActive]}
            onPress={() => {
              AppHaptics.selection();
              setActiveTab('history');
            }}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityLabel="Booking history"
          >
            <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
              History ({historyBookings.length})
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                AppHaptics.impactLight();
                refetch();
              }}
              colors={[THEME.colors.primary]}
              tintColor={THEME.colors.primary}
            />
          }
        >
          {/* TAB 1: PENDING REQUESTS */}
          {activeTab === 'pending' && (
            <View>
              {pendingBookings.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="checkmark-done" size={32} color={THEME.colors.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No Pending Booking Requests</Text>
                  <Text style={styles.emptyBody}>
                    Your station is live on the Charge.pk map! When drivers request a charging slot,
                    you will receive an instant push notification and SMS.
                  </Text>
                  <View style={styles.guidanceBox}>
                    <Ionicons name="bulb-outline" size={16} color={THEME.colors.solarAmber} />
                    <Text style={styles.guidanceText}>
                      Tip: Hosts who enable "Instant Auto-Accept" during daytime solar hours receive up to 2.5x more bookings.
                    </Text>
                  </View>
                </View>
              ) : (
                pendingBookings.map((b) => {
                  const grossPaisa = b.totalCostPaisa || 292500;
                  const commissionPercent = Math.round(ENV.COMMISSION_RATE * 100);
                  const platformFeePaisa = b.platformFeePaisa || Math.round(grossPaisa * ENV.COMMISSION_RATE);
                  const hostNetPaisa = b.chargerFeePaisa || (grossPaisa - platformFeePaisa);

                  return (
                    <View key={b.id} style={styles.requestCard}>
                      {/* Driver & Station */}
                      <View style={styles.cardTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.driverName}>
                            {b.driverId === 'usr-901'
                              ? 'Hamza Khan'
                              : b.driverId === 'usr-driver-2'
                              ? 'Bilal Ahmed'
                              : 'Zainab Tariq'}
                          </Text>
                          <Text style={styles.vehicleName}>{b.vehicleName}</Text>
                        </View>
                        <Badge variant="status-pending" text="Pending Approval" />
                      </View>

                      {/* Time & Specs */}
                      <View style={styles.specsRow}>
                        <View style={styles.specItem}>
                          <Ionicons name="calendar-outline" size={15} color={THEME.colors.textSecondary} />
                          <Text style={styles.specText}>{b.date}, {b.startTime} - {b.endTime}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Ionicons name="time-outline" size={15} color={THEME.colors.textSecondary} />
                          <Text style={styles.specText}>{b.durationHours} hrs</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Ionicons name="flash-outline" size={15} color={THEME.colors.primary} />
                          <Text style={styles.specText}>~{b.estimatedKwh} kWh</Text>
                        </View>
                      </View>

                      {/* Commission & Net Host Payout Breakdown */}
                      <View style={styles.payoutBreakdownCard}>
                        <View style={styles.breakdownRow}>
                          <Text style={styles.breakdownLabel}>Driver Payment (Gross):</Text>
                          <Text style={styles.breakdownVal}>{formatPaisa(grossPaisa)}</Text>
                        </View>
                        <View style={styles.breakdownRow}>
                          <Text style={styles.breakdownLabel}>Charge.pk Service Fee ({commissionPercent}%):</Text>
                          <Text style={[styles.breakdownVal, { color: THEME.colors.error }]}>
                            -{formatPaisa(platformFeePaisa)}
                          </Text>
                        </View>
                        <View style={styles.breakdownDivider} />
                        <View style={styles.breakdownRow}>
                          <Text style={styles.breakdownNetLabel}>Net Host Payout:</Text>
                          <Text style={styles.breakdownNetVal}>{formatPaisa(hostNetPaisa)}</Text>
                        </View>
                        <Text style={styles.breakdownSub}>
                          {commissionPercent}% fee covers 24/7 host roadside dispute assistance & automated Raast bank routing.
                        </Text>
                      </View>

                      {/* Auto-expire countdown */}
                      <View style={styles.countdownRow}>
                        <Ionicons name="hourglass-outline" size={13} color={THEME.colors.solarAmber} />
                        <Text style={styles.countdownText}>
                          Auto-expires in 1h 45m if unanswered (funds returned to driver)
                        </Text>
                      </View>

                      {/* Action Buttons */}
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.declineBtn}
                          onPress={() => setSelectedBookingForDecline(b)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.declineBtnText}>Decline</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleApprove(b)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="shield-checkmark" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                          <Text style={styles.approveBtnText}>Approve & Issue Gate Pass</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {/* TAB 2: TODAY'S SCHEDULE */}
          {activeTab === 'today' && (
            <View>
              {todayBookings.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="calendar-outline" size={32} color={THEME.colors.textMuted} />
                  </View>
                  <Text style={styles.emptyTitle}>No Confirmed Slots Today</Text>
                  <Text style={styles.emptyBody}>
                    Approved charging sessions for today will appear here in chronological order with driver contact and gate codes.
                  </Text>
                </View>
              ) : (
                todayBookings.map((b) => (
                  <View key={b.id} style={styles.confirmedCard}>
                    <View style={styles.confirmedHeader}>
                      <View>
                        <Text style={styles.confirmedTime}>{b.startTime} - {b.endTime}</Text>
                        <Text style={styles.confirmedDate}>Today (Asia/Karachi PKT)</Text>
                      </View>
                      <Badge variant="status-approved" text="Confirmed" />
                    </View>

                    <View style={styles.confirmedVehicleRow}>
                      <Ionicons name="car-sport" size={18} color={THEME.colors.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.confirmedVehicleName}>{b.vehicleName}</Text>
                        <Text style={styles.confirmedStationName}>{b.chargerName}</Text>
                      </View>
                    </View>

                    {b.gateCode && (
                      <View style={styles.gatePassBox}>
                        <View style={styles.gatePassLeft}>
                          <Ionicons name="key" size={16} color={THEME.colors.primaryDark} />
                          <Text style={styles.gatePassLabel}>GATE ACCESS CODE:</Text>
                        </View>
                        <Text style={styles.gatePassCode}>{b.gateCode}</Text>
                      </View>
                    )}

                    <View style={styles.confirmedFooter}>
                      <Text style={styles.confirmedEarning}>
                        Estimated Payout: {formatPaisa(b.chargerFeePaisa || b.totalCostPaisa * 0.88)}
                      </Text>
                      <Text style={styles.paymentMethodTag}>
                        Paid via {b.paymentMethod.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {/* TAB 3: BOOKING HISTORY */}
          {activeTab === 'history' && (
            <View>
              {historyBookings.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>No Booking History</Text>
                  <Text style={styles.emptyBody}>Completed and settled bookings will show up here.</Text>
                </View>
              ) : (
                historyBookings.map((b) => {
                  const isCompleted = b.status === 'completed';
                  const isCancelled = b.status === 'cancelled';
                  return (
                    <View key={b.id} style={styles.historyCard}>
                      <View style={styles.historyTop}>
                        <View>
                          <Text style={styles.historyVehicle}>{b.vehicleName}</Text>
                          <Text style={styles.historyDate}>{b.date} • {b.startTime}</Text>
                        </View>
                        <Badge
                          variant={isCompleted ? 'status-completed' : 'status-busy'}
                          text={b.status.toUpperCase()}
                        />
                      </View>

                      {b.cancelReason && (
                        <View style={styles.reasonBadge}>
                          <Ionicons name="information-circle-outline" size={13} color={THEME.colors.textMuted} />
                          <Text style={styles.reasonBadgeText}>Reason: {b.cancelReason}</Text>
                        </View>
                      )}

                      <View style={styles.historyFooter}>
                        <Text style={styles.historyAmount}>
                          {isCompleted
                            ? `Net Paid: ${formatPaisa(b.chargerFeePaisa || b.totalCostPaisa * 0.88)}`
                            : `Refunded: ${formatPaisa(b.totalCostPaisa)}`}
                        </Text>
                        <Text style={styles.historyMethod}>via {b.paymentMethod.toUpperCase()}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>
      </View>

      {/* Decline Reason Selection Modal */}
      <Modal
        visible={Boolean(selectedBookingForDecline)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBookingForDecline(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Decline Booking Request</Text>
            <Text style={styles.modalSub}>
              Please select a cancellation reason. The driver will be notified and 100% of their payment will be returned immediately:
            </Text>

            {[
              'Driveway occupied offline',
              'Grid load-shedding / Inverter maintenance',
              'Host travelling or unavailable',
              'Vehicle connector mismatch',
              'Personal / Private event at home',
            ].map((reason) => (
              <TouchableOpacity
                key={reason}
                style={[
                  styles.reasonOption,
                  declineReason === reason && styles.reasonOptionSelected,
                ]}
                onPress={() => setDeclineReason(reason)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={declineReason === reason ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={declineReason === reason ? THEME.colors.primary : THEME.colors.textMuted}
                />
                <Text
                  style={[
                    styles.reasonText,
                    declineReason === reason && styles.reasonTextSelected,
                  ]}
                >
                  {reason}
                </Text>
              </TouchableOpacity>
            ))}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSelectedBookingForDecline(null)}
              >
                <Text style={styles.modalCancelText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmDecline}
              >
                <Text style={styles.modalConfirmText}>Confirm Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
    alignItems: 'center',
  },
  responsiveShell: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
  },
  responsiveShellTablet: {
    maxWidth: 640,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  headerSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.lg,
    padding: 4,
    marginHorizontal: 16,
    marginVertical: 10,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    ...THEME.shadows.card,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textMuted,
  },
  tabTextActive: {
    color: THEME.colors.primary,
  },
  tabBadge: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: THEME.radii.full,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 90,
  },
  emptyCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginTop: 20,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 6,
  },
  emptyBody: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  guidanceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF9C3',
    padding: 12,
    borderRadius: THEME.radii.md,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FDE047',
  },
  guidanceText: {
    flex: 1,
    fontSize: 11,
    color: '#854D0E',
    fontWeight: '600',
    lineHeight: 15,
  },
  requestCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  vehicleName: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: THEME.colors.borderLight,
    marginBottom: 12,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: 12,
    color: THEME.colors.textPrimary,
    fontWeight: '600',
  },
  payoutBreakdownCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: THEME.radii.md,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 2,
  },
  breakdownLabel: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    fontWeight: '500',
  },
  breakdownVal: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: THEME.colors.borderLight,
    marginVertical: 6,
  },
  breakdownNetLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  breakdownNetVal: {
    fontSize: 14,
    fontWeight: '900',
    color: THEME.colors.primary,
  },
  breakdownSub: {
    fontSize: 9,
    color: THEME.colors.textMuted,
    marginTop: 6,
    lineHeight: 13,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 12,
  },
  countdownText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.solarAmber,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 44,
  },
  declineBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  approveBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    ...THEME.shadows.card,
  },
  approveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  confirmedCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  confirmedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  confirmedTime: {
    fontSize: 16,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
  },
  confirmedDate: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  confirmedVehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: THEME.radii.md,
    marginBottom: 10,
  },
  confirmedVehicleName: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  confirmedStationName: {
    fontSize: 11,
    color: THEME.colors.textMuted,
  },
  gatePassBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.primaryMint,
    padding: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.primaryLight,
    marginBottom: 10,
  },
  gatePassLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gatePassLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  gatePassCode: {
    fontSize: 14,
    fontWeight: '900',
    color: THEME.colors.primary,
    letterSpacing: 1,
  },
  confirmedFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  confirmedEarning: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  paymentMethodTag: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
  },
  historyCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  historyVehicle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  historyDate: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  reasonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.surfaceVariant,
    padding: 6,
    borderRadius: THEME.radii.sm,
    marginVertical: 6,
  },
  reasonBadgeText: {
    fontSize: 10,
    color: THEME.colors.textSecondary,
  },
  historyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  historyAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  historyMethod: {
    fontSize: 10,
    color: THEME.colors.textMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.radii.xl,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 6,
  },
  modalSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginBottom: 14,
    lineHeight: 18,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 8,
  },
  reasonOptionSelected: {
    borderColor: THEME.colors.primary,
    backgroundColor: '#F0FDF4',
  },
  reasonText: {
    fontSize: 13,
    color: THEME.colors.textPrimary,
    fontWeight: '600',
  },
  reasonTextSelected: {
    color: THEME.colors.primary,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
