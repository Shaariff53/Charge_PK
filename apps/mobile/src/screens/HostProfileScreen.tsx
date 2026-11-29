import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Card, Badge, Button, Input } from '@/components/ui';
import { usePayoutSummary, useUpdatePayoutAccount, useRequestPayout } from '@/hooks/usePayouts';
import { useHostChargers, useAddReviewReply } from '@/hooks/useChargers';
import { useAppStore } from '@/store/appStore';
import { formatPaisa, PayoutAccount } from '@/types';
import { ENV } from '@/config/env';

export const HostProfileScreen: React.FC = () => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const user = useAppStore((state) => state.user);
  const toggleRole = useAppStore((state) => state.toggleRole);
  const logout = useAppStore((state) => state.logout);

  // Repositories & hooks
  const { data: payoutSummary, isLoading: isLoadingPayout } = usePayoutSummary();
  const { data: hostChargers = [] } = useHostChargers();
  const updateAccountMutation = useUpdatePayoutAccount();
  const requestPayoutMutation = useRequestPayout();
  const addReviewReplyMutation = useAddReviewReply();

  // Primary charger for reviews
  const primaryCharger = hostChargers[0];
  const reviewsList = primaryCharger?.reviewsList || [];

  // Payout Account Modal state
  const [isEditAccountModalOpen, setIsEditAccountModalOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'raast' | 'jazzcash' | 'easypaisa'>(
    payoutSummary?.payoutAccount?.method || 'raast'
  );
  const [accountTitle, setAccountTitle] = useState(
    payoutSummary?.payoutAccount?.accountTitle || 'Hamza Khan'
  );
  const [accountNumber, setAccountNumber] = useState(
    payoutSummary?.payoutAccount?.accountNumber || 'PK89MEZN00098765432101'
  );
  const [bankName, setBankName] = useState(
    payoutSummary?.payoutAccount?.bankName || 'Meezan Bank Limited'
  );

  // Review Reply State
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyTextInput, setReplyTextInput] = useState('');

  // Host Settings state
  const [instantBook, setInstantBook] = useState(false);
  const [bufferTime, setBufferTime] = useState<15 | 30 | 45>(15);
  const [notifySms, setNotifySms] = useState(true);
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(driver)/(tabs)/explore');
  };

  const handleWithdraw = async () => {
    if (!payoutSummary || payoutSummary.availableBalancePaisa <= 0) {
      Alert.alert('No Balance', 'You have no settled balance available for withdrawal right now.');
      return;
    }
    try {
      const result = await requestPayoutMutation.mutateAsync(payoutSummary.availableBalancePaisa);
      Alert.alert(
        'Payout Initiated via Raast',
        `Successfully transferred ${formatPaisa(result.amountPaisa)} to ${result.accountDetails}. Reference: ${result.referenceNo || 'RAAST-SBP-892109'}. Instant settlement in 10 minutes.`
      );
    } catch {
      Alert.alert('Error', 'Could not process payout. Please try again later.');
    }
  };

  const handleSavePayoutAccount = async () => {
    try {
      const newAccount: PayoutAccount = {
        method: selectedMethod,
        accountTitle,
        accountNumber,
        bankName: selectedMethod === 'raast' ? bankName : undefined,
        isDefault: true,
      };
      await updateAccountMutation.mutateAsync(newAccount);
      setIsEditAccountModalOpen(false);
      Alert.alert('Updated', 'Payout credentials updated successfully.');
    } catch {
      Alert.alert('Error', 'Failed to update payout account.');
    }
  };

  const handleSubmitReply = async (reviewId: string) => {
    if (!replyTextInput.trim() || !primaryCharger) return;
    try {
      await addReviewReplyMutation.mutateAsync({
        chargerId: primaryCharger.id,
        reviewId,
        replyText: replyTextInput.trim(),
      });
      setReplyingReviewId(null);
      setReplyTextInput('');
      Alert.alert('Reply Posted', 'Your reply has been published on the charger listing.');
    } catch {
      Alert.alert('Error', 'Failed to post reply.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Host Profile Header Card */}
          <View style={styles.profileHeaderCard}>
            <View style={styles.profileRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>HK</Text>
              </View>
              <View style={{ flex: 1, paddingLeft: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.hostName}>{user?.name || 'Hamza Khan'}</Text>
                  <View style={styles.verifiedBadge}>
                    <Ionicons name="checkmark-circle" size={13} color={THEME.colors.primary} />
                    <Text style={styles.verifiedText}>Verified</Text>
                  </View>
                </View>
                <Text style={styles.hostSub}>
                  {user?.phone || '+92 300 9876543'} • Lahore, Pakistan
                </Text>
                <Text style={styles.hostRating}>⭐ 4.9 Host Rating (54 Sessions Completed)</Text>
              </View>
            </View>

            {/* Seamless Role Switcher Banner */}
            <View style={styles.roleSwitcherBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.roleSwitcherTitle}>Switch Role: Driver Mode</Text>
                <Text style={styles.roleSwitcherSub}>
                  Charge your EV at other community stations across Pakistan
                </Text>
              </View>
              <TouchableOpacity
                style={styles.roleSwitcherBtn}
                onPress={handleRoleToggle}
                activeOpacity={0.8}
              >
                <Ionicons name="car-outline" size={16} color="#FFFFFF" />
                <Text style={styles.roleSwitcherBtnText}>Switch</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Earnings & Payouts Card */}
          <Text style={styles.sectionHeader}>EARNINGS & PAYOUT WALLET</Text>
          <Card variant="elevated" style={styles.walletCard}>
            <View style={styles.walletTopRow}>
              <View>
                <Text style={styles.walletLabel}>AVAILABLE FOR WITHDRAWAL</Text>
                <Text style={styles.walletAmount}>
                  {formatPaisa(payoutSummary?.availableBalancePaisa || 3892000)}
                </Text>
              </View>
              <View style={styles.escrowBox}>
                <Text style={styles.escrowLabel}>PENDING SESSIONS</Text>
                <Text style={styles.escrowVal}>
                  {formatPaisa(payoutSummary?.pendingBalancePaisa || 973000)}
                </Text>
              </View>
            </View>

            <View style={styles.statsSummaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Settled</Text>
                <Text style={styles.summaryVal}>
                  {formatPaisa(payoutSummary?.totalPaidPaisa || 14500000)}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Gross Bookings</Text>
                <Text style={styles.summaryVal}>
                  {formatPaisa(payoutSummary?.grossEarnedPaisa || 21975000)}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>12% Service Fee</Text>
                <Text style={[styles.summaryVal, { color: THEME.colors.textMuted }]}>
                  {formatPaisa(payoutSummary?.commissionDeductedPaisa || 2637000)}
                </Text>
              </View>
            </View>

            {/* Instant Withdrawal Button */}
            <TouchableOpacity
              style={styles.withdrawBtn}
              onPress={handleWithdraw}
              activeOpacity={0.8}
            >
              <Ionicons name="flash" size={16} color="#FFFFFF" />
              <Text style={styles.withdrawBtnText}>Withdraw via Raast / 1Link Now</Text>
            </TouchableOpacity>
          </Card>

          {/* Payout Destination Account */}
          <Text style={styles.sectionHeader}>SETTLEMENT DESTINATION</Text>
          <View style={styles.payoutAccountCard}>
            <View style={styles.payoutAccountLeft}>
              <View style={styles.bankIconBox}>
                <Ionicons
                  name={
                    payoutSummary?.payoutAccount?.method === 'raast'
                      ? 'business'
                      : 'wallet'
                  }
                  size={20}
                  color={THEME.colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.accountMethodTitle}>
                  {payoutSummary?.payoutAccount?.method.toUpperCase()} Settlement
                </Text>
                <Text style={styles.accountTitleText}>
                  {payoutSummary?.payoutAccount?.accountTitle || 'Hamza Khan'}
                </Text>
                <Text style={styles.accountNumText}>
                  {payoutSummary?.payoutAccount?.accountNumber || 'PK89MEZN00098765432101'}
                </Text>
                {payoutSummary?.payoutAccount?.bankName && (
                  <Text style={styles.bankNameText}>
                    {payoutSummary.payoutAccount.bankName}
                  </Text>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={styles.editAccountBtn}
              onPress={() => setIsEditAccountModalOpen(true)}
            >
              <Text style={styles.editAccountBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>

          {/* Payout History List */}
          <Text style={styles.sectionHeader}>PAYOUT & SETTLEMENT HISTORY</Text>
          {(payoutSummary?.history || []).map((po) => (
            <View key={po.id} style={styles.payoutRecordCard}>
              <View style={styles.recordHeader}>
                <View>
                  <Text style={styles.recordAmount}>{formatPaisa(po.amountPaisa)}</Text>
                  <Text style={styles.recordSub}>
                    Gross: {formatPaisa(po.grossPaisa)} • {Math.round(ENV.COMMISSION_RATE * 100)}% Fee: -{formatPaisa(po.commissionPaisa)}
                  </Text>
                </View>
                <Badge
                  variant={po.status === 'paid' ? 'status-approved' : 'status-pending'}
                  text={po.status.toUpperCase()}
                />
              </View>

              <View style={styles.recordFooter}>
                <Text style={styles.recordAccount}>{po.accountDetails}</Text>
                <Text style={styles.recordDate}>
                  {new Date(po.createdAt).toLocaleDateString('en-PK', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              </View>
              {po.referenceNo && (
                <Text style={styles.refNoText}>Ref: {po.referenceNo}</Text>
              )}
            </View>
          ))}

          {/* Commission Note */}
          <View style={styles.commissionExplanationCard}>
            <Ionicons name="information-circle" size={18} color={THEME.colors.primaryDark} />
            <Text style={styles.commissionExplanationText}>
              Charge.pk applies a transparent 12% host platform fee on completed sessions. This covers 24/7 emergency customer support, State Bank Raast transaction costs, and the ₨ 500,000 Host Damage Protection Guarantee.
            </Text>
          </View>

          {/* Reviews Received with Host Reply */}
          <Text style={styles.sectionHeader}>REVIEWS RECEIVED ({reviewsList.length})</Text>
          {reviewsList.length === 0 ? (
            <View style={styles.emptyReviews}>
              <Text style={styles.emptyReviewsText}>No driver reviews received yet.</Text>
            </View>
          ) : (
            reviewsList.map((rev) => (
              <Card key={rev.id} variant="elevated" style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reviewAuthor}>{rev.author}</Text>
                    <Text style={styles.reviewVehicle}>{rev.vehicle}</Text>
                  </View>
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.ratingBadgeText}>{rev.rating} ★</Text>
                  </View>
                </View>

                <Text style={styles.reviewComment}>"{rev.comment}"</Text>
                <Text style={styles.reviewDate}>
                  {new Date(rev.date).toLocaleDateString('en-PK', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </Text>

                {/* Host Reply */}
                {rev.hostReply ? (
                  <View style={styles.hostReplyBox}>
                    <View style={styles.hostReplyHeader}>
                      <Ionicons name="chatbubble-ellipses" size={13} color={THEME.colors.primary} />
                      <Text style={styles.hostReplyTitle}>Your Response</Text>
                    </View>
                    <Text style={styles.hostReplyText}>{rev.hostReply.replyText}</Text>
                  </View>
                ) : replyingReviewId === rev.id ? (
                  <View style={styles.replyForm}>
                    <TextInput
                      style={styles.replyInput}
                      placeholder="Type your public response to this driver..."
                      value={replyTextInput}
                      onChangeText={setReplyTextInput}
                      multiline
                    />
                    <View style={styles.replyFormActions}>
                      <TouchableOpacity
                        style={styles.replyCancelBtn}
                        onPress={() => {
                          setReplyingReviewId(null);
                          setReplyTextInput('');
                        }}
                      >
                        <Text style={styles.replyCancelText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.replySubmitBtn}
                        onPress={() => handleSubmitReply(rev.id)}
                      >
                        <Text style={styles.replySubmitText}>Post Reply</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.replyPromptBtn}
                    onPress={() => {
                      setReplyingReviewId(rev.id);
                      setReplyTextInput('');
                    }}
                  >
                    <Ionicons name="return-down-forward" size={14} color={THEME.colors.primary} />
                    <Text style={styles.replyPromptText}>Reply to Driver</Text>
                  </TouchableOpacity>
                )}
              </Card>
            ))
          )}

          {/* Host Settings */}
          <Text style={styles.sectionHeader}>HOST POLICIES & NOTIFICATIONS</Text>
          <Card variant="elevated" style={styles.settingsCard}>
            <View style={styles.settingRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.settingLabel}>Instant Auto-Accept</Text>
                <Text style={styles.settingSub}>
                  Instantly confirm bookings without manual review
                </Text>
              </View>
              <Switch
                value={instantBook}
                onValueChange={setInstantBook}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={instantBook ? THEME.colors.primary : '#94A3B8'}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>Buffer Between Bookings</Text>
                <Text style={styles.settingSub}>
                  Time allowed for car departure before next arrival
                </Text>
              </View>
              <View style={styles.bufferPills}>
                {([15, 30, 45] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.bufferPill, bufferTime === m && styles.bufferPillActive]}
                    onPress={() => setBufferTime(m)}
                  >
                    <Text
                      style={[
                        styles.bufferPillText,
                        bufferTime === m && styles.bufferPillTextActive,
                      ]}
                    >
                      {m}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>SMS Booking Alerts</Text>
                <Text style={styles.settingSub}>Receive instant SMS on new booking requests</Text>
              </View>
              <Switch
                value={notifySms}
                onValueChange={setNotifySms}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={notifySms ? THEME.colors.primary : '#94A3B8'}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>WhatsApp Gate Pass Dispatch</Text>
                <Text style={styles.settingSub}>
                  Automatically dispatch gate code PIN to approved drivers
                </Text>
              </View>
              <Switch
                value={notifyWhatsapp}
                onValueChange={setNotifyWhatsapp}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={notifyWhatsapp ? THEME.colors.primary : '#94A3B8'}
              />
            </View>
          </Card>

          {/* Support & Settings Links */}
          <Text style={styles.sectionHeader}>SUPPORT & PLATFORM SETTINGS</Text>
          <View style={styles.settingsCard}>
            <TouchableOpacity
              style={styles.settingRow}
              onPress={() => router.push('/settings')}
            >
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="settings-outline" size={18} color={THEME.colors.primary} />
                <Text style={styles.settingLabel}>App Settings & Push Notifications</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.settingRow}
              onPress={() => router.push('/support')}
            >
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="help-buoy-outline" size={18} color={THEME.colors.primary} />
                <Text style={styles.settingLabel}>24/7 WhatsApp Support & FAQ</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.settingRow}
              onPress={() => router.push('/legal/host-agreement')}
            >
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="document-text-outline" size={18} color={THEME.colors.primary} />
                <Text style={styles.settingLabel}>Host Electricity Agreement (Draft)</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Logout Action */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              logout();
              router.replace('/(auth)/welcome');
            }}
          >
            <Ionicons name="log-out-outline" size={18} color={THEME.colors.error} />
            <Text style={styles.logoutBtnText}>Log Out</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Edit Payout Account Modal */}
      <Modal
        visible={isEditAccountModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsEditAccountModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Payout Method</Text>
              <TouchableOpacity onPress={() => setIsEditAccountModalOpen(false)}>
                <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={styles.modalMethodLabel}>SELECT SETTLEMENT METHOD:</Text>
              <View style={styles.methodPillRow}>
                {(['raast', 'jazzcash', 'easypaisa'] as const).map((method) => (
                  <TouchableOpacity
                    key={method}
                    style={[
                      styles.methodPill,
                      selectedMethod === method && styles.methodPillActive,
                    ]}
                    onPress={() => setSelectedMethod(method)}
                  >
                    <Text
                      style={[
                        styles.methodPillText,
                        selectedMethod === method && styles.methodPillTextActive,
                      ]}
                    >
                      {method.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="ACCOUNT TITLE / FULL NAME"
                value={accountTitle}
                onChangeText={setAccountTitle}
                placeholder="Hamza Khan"
              />

              <Input
                label={
                  selectedMethod === 'raast'
                    ? 'RAAST ID / IBAN (24 CHARS)'
                    : `${selectedMethod.toUpperCase()} MOBILE NUMBER`
                }
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder={
                  selectedMethod === 'raast'
                    ? 'PK89MEZN00098765432101'
                    : '03009876543'
                }
              />

              {selectedMethod === 'raast' && (
                <Input
                  label="BANK NAME"
                  value={bankName}
                  onChangeText={setBankName}
                  placeholder="Meezan Bank Limited"
                />
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsEditAccountModalOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSavePayoutAccount}
              >
                <Text style={styles.modalSaveText}>Save Account</Text>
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
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 90,
  },
  profileHeaderCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: THEME.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hostName: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  hostSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  hostRating: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.solarAmber,
    marginTop: 3,
  },
  roleSwitcherBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginTop: 14,
  },
  roleSwitcherTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  roleSwitcherSub: {
    fontSize: 10,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  roleSwitcherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.full,
    ...THEME.shadows.card,
  },
  roleSwitcherBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginTop: 8,
    marginBottom: 8,
  },
  walletCard: {
    backgroundColor: THEME.colors.primaryDark,
    borderRadius: THEME.radii.xl,
    padding: 18,
    marginBottom: 14,
    ...THEME.shadows.elevated,
  },
  walletTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  walletLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.primaryLight,
    letterSpacing: 0.8,
  },
  walletAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
  },
  escrowBox: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
  },
  escrowLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.primaryLight,
  },
  escrowVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  statsSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: THEME.radii.md,
    padding: 10,
    marginBottom: 14,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 9,
    color: THEME.colors.primaryLight,
    fontWeight: '600',
  },
  summaryVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    minHeight: 44,
  },
  withdrawBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  payoutAccountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  payoutAccountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  bankIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountMethodTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.primary,
    letterSpacing: 0.5,
  },
  accountTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  accountNumText: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    fontFamily: 'monospace',
  },
  bankNameText: {
    fontSize: 10,
    color: THEME.colors.textMuted,
  },
  editAccountBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  editAccountBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  payoutRecordCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  recordAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  recordSub: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  recordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recordAccount: {
    fontSize: 10,
    color: THEME.colors.textSecondary,
  },
  recordDate: {
    fontSize: 10,
    color: THEME.colors.textMuted,
  },
  refNoText: {
    fontSize: 9,
    fontFamily: 'monospace',
    color: THEME.colors.primary,
    marginTop: 4,
  },
  commissionExplanationCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: THEME.radii.lg,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  commissionExplanationText: {
    flex: 1,
    fontSize: 11,
    color: THEME.colors.textSecondary,
    lineHeight: 16,
  },
  emptyReviews: {
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.lg,
    alignItems: 'center',
    marginBottom: 10,
  },
  emptyReviewsText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
  },
  reviewCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  reviewAuthor: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  reviewVehicle: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
  },
  ratingBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  reviewComment: {
    fontSize: 12,
    color: THEME.colors.textPrimary,
    lineHeight: 16,
    fontStyle: 'italic',
    marginVertical: 4,
  },
  reviewDate: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    marginBottom: 8,
  },
  hostReplyBox: {
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    marginTop: 4,
  },
  hostReplyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  hostReplyTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  hostReplyText: {
    fontSize: 11,
    color: THEME.colors.textPrimary,
    lineHeight: 15,
  },
  replyPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  replyPromptText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  replyForm: {
    marginTop: 6,
  },
  replyInput: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    padding: 8,
    fontSize: 12,
    minHeight: 50,
    backgroundColor: '#F8FAFC',
  },
  replyFormActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 6,
  },
  replyCancelBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  replyCancelText: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
  },
  replySubmitBtn: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
  },
  replySubmitText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  settingsCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  settingLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  settingSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.colors.borderLight,
    marginVertical: 10,
  },
  bufferPills: {
    flexDirection: 'row',
    gap: 6,
  },
  bufferPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  bufferPillActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  bufferPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  bufferPillTextActive: {
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: THEME.radii.lg,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 20,
    minHeight: 44,
  },
  logoutBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.error,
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
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.radii.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  modalMethodLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  methodPillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  methodPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  methodPillActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  methodPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  methodPillTextActive: {
    color: '#FFFFFF',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
    paddingTop: 12,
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
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
