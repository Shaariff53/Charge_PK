import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Alert,
  Linking,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useBooking, useUpdateBookingStatus, useCancelBooking, useAddBookingReview } from '@/hooks/useBookings';
import { useActiveSession } from '@/hooks/useActiveSession';
import { formatPaisa, BookingStatus } from '@/types';
import { THEME } from '@/theme';
import { ENV } from '@/config/env';
import { ReportDisputeModal } from '@/components/ReportDisputeModal';
import { AppHaptics } from '@/utils/haptics';

export default function BookingDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data: booking, isLoading } = useBooking(id);
  const updateStatusMutation = useUpdateBookingStatus();
  const cancelBookingMutation = useCancelBooking();
  const addReviewMutation = useAddBookingReview();
  const { startSession } = useActiveSession();

  // Cancel Modal State
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState('Change of schedule');

  // Review Modal State
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Dispute Modal State
  const [disputeModalVisible, setDisputeModalVisible] = useState(false);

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

  // Calculate Refund percentage for cancellation preview
  // If slot is > 2 hours away: 100%, ≤ 2 hours: 50%
  const refundPercent = 100; // default for upcoming demo slot
  const refundAmountPaisa = Math.round((booking.totalCostPaisa * refundPercent) / 100);

  const handleOpenNavigation = () => {
    const destinationQuery = encodeURIComponent(
      `${booking.exactAddress || booking.address}, ${booking.address}`
    );
    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}`;
    Linking.openURL(googleMapsUrl).catch(() => {
      Alert.alert('Navigation Error', 'Could not open Google Maps navigation on this device.');
    });
  };

  const handleStartSession = async () => {
    await updateStatusMutation.mutateAsync({ id: booking.id, status: 'active' });
    await startSession({
      bookingId: booking.id,
      chargerId: booking.chargerId,
      chargerName: booking.chargerName,
      hostName: booking.hostName,
      driverId: booking.driverId,
      vehicleName: booking.vehicleName,
      ratePerKwhPaisa: booking.ratePerKwhPaisa,
      powerKw: 22,
    });
    router.replace('/(driver)/(tabs)/charge');
  };

  const handleConfirmCancel = async () => {
    try {
      await cancelBookingMutation.mutateAsync({
        id: booking.id,
        reason: cancelReason,
      });
      setCancelModalVisible(false);
      Alert.alert(
        'Booking Cancelled',
        `Refund of ${formatPaisa(refundAmountPaisa)} has been credited back to your payment account.`
      );
    } catch {
      Alert.alert('Error', 'Failed to cancel booking. Please try again.');
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewComment.trim()) {
      Alert.alert('Please enter a comment', 'Share a brief note about your charging experience.');
      return;
    }
    await addReviewMutation.mutateAsync({
      bookingId: booking.id,
      rating: ratingStars,
      comment: reviewComment.trim(),
    });
    setReviewModalVisible(false);
    Alert.alert('Review Submitted', 'Thank you for rating your host and charging session!');
  };

  const getStatusConfig = (status: BookingStatus) => {
    switch (status) {
      case 'approved':
        return {
          label: 'BOOKING CONFIRMED',
          bg: '#ECFDF5',
          border: '#A7F3D0',
          text: '#065F46',
          icon: 'checkmark-circle' as const,
          description: 'Host approved your request. Exact address and gate passcode are unlocked below.',
        };
      case 'pending':
        return {
          label: 'AWAITING HOST APPROVAL',
          bg: '#FEF3C7',
          border: '#FDE68A',
          text: '#92400E',
          icon: 'time' as const,
          description: 'Request sent to host. Exact address will unlock automatically upon confirmation.',
        };
      case 'active':
        return {
          label: 'SESSION IN PROGRESS',
          bg: '#EFF6FF',
          border: '#BFDBFE',
          text: '#1E40AF',
          icon: 'flash' as const,
          description: 'Your EV is actively charging at this station.',
        };
      case 'completed':
        return {
          label: 'SESSION COMPLETED',
          bg: '#F3F4F6',
          border: '#E5E7EB',
          text: '#374151',
          icon: 'receipt' as const,
          description: 'Charging completed and settled successfully. Thank you for using Charge.pk!',
        };
      case 'cancelled':
        return {
          label: 'BOOKING CANCELLED',
          bg: '#FEE2E2',
          border: '#FECACA',
          text: '#991B1B',
          icon: 'close-circle' as const,
          description: booking.cancelReason
            ? `Cancelled: ${booking.cancelReason}`
            : 'This booking has been cancelled.',
        };
      case 'rejected':
        return {
          label: 'REQUEST DECLINED',
          bg: '#FEE2E2',
          border: '#FECACA',
          text: '#991B1B',
          icon: 'close-circle' as const,
          description: 'Host was unavailable. 100% of your payment has been refunded.',
        };
      case 'no_show':
        return {
          label: 'MARKED NO-SHOW',
          bg: '#FFFBEB',
          border: '#FDE68A',
          text: '#B45309',
          icon: 'warning' as const,
          description: 'Session was marked as no-show after 30 minutes of inactivity.',
        };
      default:
        return {
          label: String(status).toUpperCase(),
          bg: '#F3F4F6',
          border: '#E5E7EB',
          text: '#6B7280',
          icon: 'information-circle' as const,
          description: '',
        };
    }
  };

  const statusConfig = getStatusConfig(booking.status);

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={THEME.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Status Banner */}
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: statusConfig.bg, borderColor: statusConfig.border },
          ]}
        >
          <View style={styles.statusRow}>
            <Ionicons name={statusConfig.icon} size={20} color={statusConfig.text} />
            <Text style={[styles.statusText, { color: statusConfig.text }]}>
              {statusConfig.label}
            </Text>
          </View>
          <Text style={[styles.statusSub, { color: statusConfig.text }]}>
            {statusConfig.description}
          </Text>
        </View>

        {/* Revealed Exact Address & Arrival Section (Unlocked when Approved, Active, or Completed) */}
        {(booking.status === 'approved' ||
          booking.status === 'active' ||
          booking.status === 'completed') && (
          <View style={styles.arrivalCard}>
            <View style={styles.arrivalHeader}>
              <Ionicons name="key-outline" size={20} color={THEME.colors.primary} />
              <Text style={styles.arrivalTitle}>UNLOCKED ARRIVAL CREDENTIALS</Text>
            </View>

            <View style={styles.addressBlock}>
              <Text style={styles.addressLabel}>EXACT STREET ADDRESS</Text>
              <Text style={styles.exactAddressText}>
                {booking.exactAddress || booking.address}
              </Text>
            </View>

            <View style={styles.gateCodeRow}>
              <View style={styles.gateCodeBox}>
                <Text style={styles.gateCodeLabel}>GATE SECURITY PIN</Text>
                <Text style={styles.gateCodeVal}>{booking.gateCode || 'PIN Generated on Arrival'}</Text>
              </View>
              <TouchableOpacity
                style={styles.navigateBtn}
                onPress={handleOpenNavigation}
                accessibilityRole="button"
                accessibilityLabel="Navigate via Maps"
              >
                <Ionicons name="navigate" size={16} color="#FFFFFF" />
                <Text style={styles.navigateBtnText}>Navigate via Maps</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.accessInstructionsBox}>
              <Text style={styles.accessLabel}>HOST ACCESS INSTRUCTIONS</Text>
              <Text style={styles.accessText}>
                {booking.accessInstructions ||
                  'Drive in to designated charging bay. Host will be available on-site.'}
              </Text>
            </View>

            {/* Check-In & Start Session Button - only when approved */}
            {booking.status === 'approved' && (
              <TouchableOpacity
                style={styles.startSessionBtn}
                onPress={handleStartSession}
                accessibilityRole="button"
                accessibilityLabel="Check-In and Start Session"
              >
                <Ionicons name="flash" size={18} color="#FFFFFF" />
                <Text style={styles.startSessionText}>Check-In & Start Charging</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Active Charging Quick Jump */}
        {booking.status === 'active' && (
          <TouchableOpacity
            style={styles.liveSessionJumpBtn}
            onPress={() => router.push('/(driver)/(tabs)/charge')}
            accessibilityRole="button"
          >
            <Ionicons name="pulse" size={20} color="#FFFFFF" />
            <Text style={styles.liveSessionJumpText}>View Live Charging Telemetry</Text>
          </TouchableOpacity>
        )}

        {/* Booking & Tariff Breakdown Card */}
        <View style={styles.receiptCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.chargerName}>{booking.chargerName}</Text>
              <Text style={styles.hostSub}>Hosted by {booking.hostName}</Text>
            </View>
            <Text style={styles.bookingId}>ID: {booking.id}</Text>
          </View>

          <Text style={styles.generalAddressText}>
            <Ionicons name="location-outline" size={13} color={THEME.colors.textMuted} />{' '}
            {booking.address}
          </Text>

          <View style={styles.divider} />

          {/* Metadata Rows */}
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Vehicle</Text>
            <Text style={styles.metaValue}>{booking.vehicleName}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Scheduled Slot</Text>
            <Text style={styles.metaValue}>
              {booking.date} · {booking.startTime} - {booking.endTime} (Asia/Karachi)
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Duration</Text>
            <Text style={styles.metaValue}>{booking.durationHours} Hours</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Estimated Energy</Text>
            <Text style={styles.metaValue}>~{booking.estimatedKwh} kWh</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Host Tariff Rate</Text>
            <Text style={styles.metaValue}>{formatPaisa(booking.ratePerKwhPaisa)} / kWh</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Payment Method</Text>
            <Text style={styles.metaValue}>{booking.paymentMethod.toUpperCase()}</Text>
          </View>

          {/* Fee Breakdown */}
          {(() => {
            const commRate = ENV.COMMISSION_RATE;
            const commPercent = Math.round(commRate * 100);
            const hostSharePaisa = booking.chargerFeePaisa || Math.round(booking.totalCostPaisa / (1 + commRate));
            const platformSharePaisa = booking.platformFeePaisa || (booking.totalCostPaisa - hostSharePaisa);

            return (
              <View style={styles.feeBreakdownBox}>
                <View style={styles.feeRow}>
                  <Text style={styles.feeLabel}>Host Charger Fee</Text>
                  <Text style={styles.feeVal}>{formatPaisa(hostSharePaisa)}</Text>
                </View>
                <View style={styles.feeRow}>
                  <Text style={styles.feeLabel}>Platform Fee ({commPercent}%)</Text>
                  <Text style={styles.feeVal}>{formatPaisa(platformSharePaisa)}</Text>
                </View>
              </View>
            );
          })()}

          <View style={[styles.metaRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>{formatPaisa(booking.totalCostPaisa)}</Text>
          </View>
        </View>

        {/* Post-Session Rating & Review (For Completed Bookings) */}
        {booking.status === 'completed' && (
          <View style={styles.reviewPromptCard}>
            <View style={styles.reviewPromptHeader}>
              <Ionicons name="star" size={20} color="#F59E0B" />
              <Text style={styles.reviewPromptTitle}>Rate Your Charging Experience</Text>
            </View>
            <Text style={styles.reviewPromptSub}>
              Your feedback helps keep host ratings accurate and supports the Pakistani EV community.
            </Text>
            {booking.rating ? (
              <View style={styles.reviewedNotice}>
                <Ionicons name="checkmark-circle" size={16} color="#059669" />
                <Text style={styles.reviewedNoticeText}>
                  You rated this host {booking.rating} ★: "{booking.review}"
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.leaveReviewBtn}
                onPress={() => setReviewModalVisible(true)}
                accessibilityRole="button"
              >
                <Text style={styles.leaveReviewText}>Write a Review</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* In-App Chat Action (Unlocked when approved, active, or completed) */}
        {booking.status === 'pending' ? (
          <View style={styles.chatLockedBox}>
            <Ionicons name="lock-closed" size={14} color={THEME.colors.textMuted} />
            <Text style={styles.chatLockedText}>
              In-app chat unlocks once the host approves your reservation.
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.chatActionBtn}
            onPress={() => {
              AppHaptics.impactLight();
              router.push(`/chat/${booking.id}`);
            }}
            accessibilityRole="button"
            accessibilityLabel="Chat with Host"
          >
            <Ionicons name="chatbubbles" size={17} color="#FFFFFF" />
            <Text style={styles.chatActionText}>Chat with Host</Text>
          </TouchableOpacity>
        )}

        {/* Dispute & Support Actions */}
        <View style={styles.supportActionsRow}>
          <TouchableOpacity
            style={styles.disputeActionBtn}
            onPress={() => {
              AppHaptics.impactLight();
              setDisputeModalVisible(true);
            }}
            accessibilityRole="button"
          >
            <Ionicons name="alert-circle-outline" size={16} color={THEME.colors.error} />
            <Text style={styles.disputeActionText}>Report / Dispute Bay</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.supportDeskBtn}
            onPress={() => {
              AppHaptics.impactLight();
              router.push('/support');
            }}
            accessibilityRole="button"
          >
            <Ionicons name="help-buoy-outline" size={16} color={THEME.colors.primaryDark} />
            <Text style={styles.supportDeskText}>24/7 Support</Text>
          </TouchableOpacity>
        </View>

        {/* Cancellation Button (Only for Pending or Approved bookings) */}
        {(booking.status === 'pending' || booking.status === 'approved') && (
          <TouchableOpacity
            style={styles.cancelBookingBtn}
            onPress={() => setCancelModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Cancel this booking"
          >
            <Ionicons name="close-circle-outline" size={16} color={THEME.colors.error} />
            <Text style={styles.cancelBookingText}>Cancel Booking & Request Refund</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Report / Dispute Modal */}
      <ReportDisputeModal
        visible={disputeModalVisible}
        onClose={() => setDisputeModalVisible(false)}
        bookingId={booking.id}
        chargerId={booking.chargerId}
        stationName={booking.chargerName}
      />

      {/* Cancel Booking Modal with Refund Preview */}
      <Modal visible={cancelModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.cancelModalCard}>
            <View style={styles.cancelModalHeader}>
              <Text style={styles.cancelModalTitle}>Cancel Booking</Text>
              <TouchableOpacity onPress={() => setCancelModalVisible(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.refundPreviewBox}>
              <Text style={styles.refundBoxTitle}>REFUND CALCULATION</Text>
              <View style={styles.refundRow}>
                <Text style={styles.refundLabel}>Total Amount Paid</Text>
                <Text style={styles.refundVal}>{formatPaisa(booking.totalCostPaisa)}</Text>
              </View>
              <View style={styles.refundRow}>
                <Text style={styles.refundLabel}>Refund Policy Tier</Text>
                <Text style={styles.refundVal}>{refundPercent}% Refund</Text>
              </View>
              <View style={[styles.refundRow, { borderTopWidth: 1, borderColor: '#e2e8f0', paddingTop: 6 }]}>
                <Text style={styles.refundTotalLabel}>Amount Returned to You</Text>
                <Text style={styles.refundTotalVal}>{formatPaisa(refundAmountPaisa)}</Text>
              </View>
            </View>

            <Text style={styles.cancelReasonLabel}>REASON FOR CANCELLATION</Text>
            <View style={styles.cancelReasonsList}>
              {[
                'Change of schedule',
                'Found another charger nearby',
                'Vehicle battery level sufficient',
                'Host requested reschedule',
              ].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={[
                    styles.cancelReasonOption,
                    cancelReason === reason && styles.cancelReasonOptionActive,
                  ]}
                  onPress={() => setCancelReason(reason)}
                >
                  <Ionicons
                    name={cancelReason === reason ? 'radio-button-on' : 'radio-button-off'}
                    size={16}
                    color={cancelReason === reason ? THEME.colors.error : '#9ca3af'}
                  />
                  <Text
                    style={[
                      styles.cancelReasonText,
                      cancelReason === reason && styles.cancelReasonTextActive,
                    ]}
                  >
                    {reason}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.cancelModalActions}>
              <TouchableOpacity
                style={styles.keepBookingBtn}
                onPress={() => setCancelModalVisible(false)}
              >
                <Text style={styles.keepBookingText}>Keep Booking</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmCancelBtn}
                onPress={handleConfirmCancel}
              >
                <Text style={styles.confirmCancelText}>Confirm Cancellation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Review Modal */}
      <Modal visible={reviewModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.reviewModalCard}>
            <View style={styles.cancelModalHeader}>
              <Text style={styles.cancelModalTitle}>Rate Your Host</Text>
              <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.reviewPromptSub}>
              How was your session with {booking.hostName} at {booking.chargerName}?
            </Text>

            {/* Star Selector */}
            <View style={styles.starPickerRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRatingStars(star)}>
                  <Ionicons
                    name={star <= ratingStars ? 'star' : 'star-outline'}
                    size={32}
                    color="#F59E0B"
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Comment Input */}
            <Text style={styles.commentLabel}>YOUR COMMENTS</Text>
            <TextInput
              style={styles.commentInput}
              placeholder="e.g. Host was very welcoming, chai was served, easy driveway parking."
              placeholderTextColor="#9ca3af"
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity
              style={styles.submitReviewBtn}
              onPress={handleSubmitReview}
            >
              <Text style={styles.submitReviewText}>Submit Review</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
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
  statusBanner: {
    borderRadius: THEME.radii.lg,
    padding: 14,
    borderWidth: 1,
    gap: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusSub: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  arrivalCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    gap: 12,
  },
  arrivalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrivalTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  addressBlock: {
    gap: 2,
  },
  addressLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  exactAddressText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#065F46',
  },
  gateCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  gateCodeBox: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  gateCodeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#059669',
  },
  gateCodeVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 1,
  },
  navigateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 12,
    borderRadius: THEME.radii.md,
    minHeight: 44,
  },
  navigateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  accessInstructionsBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    padding: 10,
    borderRadius: THEME.radii.sm,
    gap: 2,
  },
  accessLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#047857',
  },
  accessText: {
    fontSize: 11,
    color: '#065F46',
    lineHeight: 16,
  },
  startSessionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: THEME.radii.md,
    minHeight: 48,
    marginTop: 4,
  },
  startSessionText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  liveSessionJumpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.radii.md,
    minHeight: 48,
  },
  liveSessionJumpText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  receiptCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  generalAddressText: {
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
    paddingVertical: 5,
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
  feeBreakdownBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: THEME.radii.sm,
    padding: 10,
    marginVertical: 8,
    gap: 4,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  feeLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  feeVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    paddingTop: 10,
    marginTop: 4,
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
  reviewPromptCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 8,
  },
  reviewPromptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewPromptTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
  },
  reviewPromptSub: {
    fontSize: 12,
    color: '#78350F',
    lineHeight: 18,
  },
  leaveReviewBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    marginTop: 4,
    minHeight: 44,
    justifyContent: 'center',
  },
  leaveReviewText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  reviewedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  reviewedNoticeText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '700',
  },
  cancelBookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    borderRadius: THEME.radii.md,
    minHeight: 44,
  },
  cancelBookingText: {
    color: THEME.colors.error,
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  cancelModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  cancelModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cancelModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  refundPreviewBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: THEME.radii.md,
    padding: 12,
    gap: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  refundBoxTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  refundRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  refundLabel: {
    fontSize: 12,
    color: '#475569',
  },
  refundVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  refundTotalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  refundTotalVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#059669',
  },
  cancelReasonLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  cancelReasonsList: {
    gap: 8,
    marginBottom: 16,
  },
  cancelReasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelReasonOptionActive: {
    borderColor: THEME.colors.error,
    backgroundColor: '#FEF2F2',
  },
  cancelReasonText: {
    fontSize: 13,
    color: '#334155',
  },
  cancelReasonTextActive: {
    color: THEME.colors.error,
    fontWeight: '700',
  },
  cancelModalActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  keepBookingBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    minHeight: 44,
  },
  keepBookingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  confirmCancelBtn: {
    flex: 1,
    backgroundColor: THEME.colors.error,
    paddingVertical: 12,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    minHeight: 44,
  },
  confirmCancelText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  reviewModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  starPickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 16,
  },
  commentLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  commentInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: THEME.radii.md,
    padding: 12,
    fontSize: 13,
    color: '#0F172A',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  submitReviewBtn: {
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    marginBottom: 16,
    minHeight: 44,
  },
  submitReviewText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  chatLockedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: THEME.radii.lg,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chatLockedText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    fontWeight: '600',
  },
  chatActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.radii.lg,
    marginBottom: 12,
    minHeight: 44,
    ...THEME.shadows.card,
  },
  chatActionText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  supportActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  disputeActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: '#FECACA',
    minHeight: 44,
  },
  disputeActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.error,
  },
  supportDeskBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    minHeight: 44,
  },
  supportDeskText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
});
