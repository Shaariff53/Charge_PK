import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  useWindowDimensions,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button, Card, Badge } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';
import { ChargerStatus, ChargerListingDraft, VerificationDocument } from '@/types';
import { DraftService } from '@/services/draftService';
import { CONTACT } from '@/config/contact';

export default function VerificationStatusScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const isTablet = width >= 768;

  const [draft, setDraft] = useState<ChargerListingDraft | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    const d = await DraftService.loadDraft();
    setDraft(d);
  };

  if (!draft) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading verification status...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Helper for simulating different states
  const handleSimulateStatus = async (status: ChargerStatus) => {
    let reasons: Record<string, string> | undefined;
    if (status === 'changes_requested') {
      reasons = {
        utilityBill: 'Electricity bill reference number is blurred. Please re-take in clear daylight.',
        breakerPhoto: 'Breaker amperage rating is cut off. Ensure the 32A/63A mark is clearly visible.',
      };
    }
    const updated = await DraftService.setStatus(status, reasons);
    setDraft(updated);
  };

  // Re-capture rejected document
  const handleRecapture = async (docKey: keyof ChargerListingDraft, title: string) => {
    const newUri =
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop';
    const updated = await DraftService.resubmitRejectedDoc(docKey, newUri);
    setDraft(updated);
    Alert.alert('Document Updated', `${title} has been re-captured and submitted for re-audit.`);
  };

  const handleResubmitAll = async () => {
    setLoading(true);
    try {
      const updated = await DraftService.setStatus('in_review');
      setDraft(updated);
      Alert.alert(
        'Resubmission Received',
        'Your updated verification documents have been resubmitted to our audit team.'
      );
    } finally {
      setLoading(false);
    }
  };

  const status = draft.status || 'draft';

  // Status configuration details
  const getStatusConfig = () => {
    switch (status) {
      case 'draft':
        return {
          icon: 'document-text-outline',
          iconColor: THEME.colors.textSecondary,
          bgColor: THEME.colors.surfaceVariant,
          badgeText: 'DRAFT LISTING',
          badgeBg: THEME.colors.border,
          badgeColor: THEME.colors.textSecondary,
          title: 'Listing In Progress',
          subtitle:
            'You have saved draft progress. Complete all 9 steps to submit your charger for public verification.',
          actionText: `Resume Listing (Step ${draft.currentStep || 1})`,
          action: () => router.push('/(host)/wizard'),
        };
      case 'submitted':
        return {
          icon: 'paper-plane',
          iconColor: '#2563EB',
          bgColor: '#EFF6FF',
          badgeText: 'SUBMITTED',
          badgeBg: '#DBEAFE',
          badgeColor: '#1E40AF',
          title: 'Application Queued',
          subtitle:
            'Your charger details and electrical declarations have been safely received by our Lahore team.',
          actionText: 'Review Submitted Details',
          action: () => router.push('/(host)/wizard'),
        };
      case 'in_review':
        return {
          icon: 'time',
          iconColor: THEME.colors.solarAmber,
          bgColor: THEME.colors.solarAmberBg,
          badgeText: 'UNDER AUDIT',
          badgeBg: THEME.colors.solarAmberBorder,
          badgeColor: '#78350F',
          title: 'Safety & CNIC Audit in Progress',
          subtitle:
            'Our verification desk is checking your earthing declaration, RCBO breaker rating, and utility bill. Turnaround: 4-6 business hours.',
          actionText: 'Edit Contact Details',
          action: () => router.push('/(host)/wizard'),
        };
      case 'changes_requested':
        return {
          icon: 'alert-circle',
          iconColor: THEME.colors.error,
          bgColor: THEME.colors.errorBg,
          badgeText: 'CHANGES REQUIRED',
          badgeBg: '#FEE2E2',
          badgeColor: THEME.colors.error,
          title: 'Document Corrections Required',
          subtitle:
            'Our audit team identified issues with one or more documents. Please inspect the feedback below, re-capture the photos, and resubmit.',
          actionText: 'Resubmit Corrected Documents',
          action: handleResubmitAll,
        };
      case 'approved':
        return {
          icon: 'checkmark-circle',
          iconColor: THEME.colors.primary,
          bgColor: THEME.colors.primaryMint,
          badgeText: 'VERIFIED & LIVE',
          badgeBg: THEME.colors.primaryFixed,
          badgeColor: THEME.colors.primaryDark,
          title: 'Charger Approved & Live!',
          subtitle:
            'Congratulations! Your charging bay is officially live on the Charge.pk map. Drivers in Lahore can now discover and book sessions.',
          actionText: 'Go to Host Revenue Hub',
          action: () => router.replace('/(host)/(tabs)/dashboard'),
        };
      case 'rejected':
        return {
          icon: 'close-circle',
          iconColor: THEME.colors.error,
          bgColor: THEME.colors.errorBg,
          badgeText: 'REJECTED',
          badgeBg: '#FEE2E2',
          badgeColor: THEME.colors.error,
          title: 'Verification Declined',
          subtitle:
            'This installation does not meet mandatory electrical safety standards or the submitted CNIC could not be validated.',
          actionText: 'Appeal / Contact Support',
          action: () =>
            Alert.alert(
              'Verification Support',
              `Please contact our 24/7 host verification team at ${CONTACT.hostVerificationEmail} or WhatsApp ${CONTACT.whatsappNumber}.`
            ),
        };
      case 'suspended':
        return {
          icon: 'pause-circle',
          iconColor: '#D97706',
          bgColor: '#FEF3C7',
          badgeText: 'SUSPENDED',
          badgeBg: '#FDE68A',
          badgeColor: '#92400E',
          title: 'Temporarily Suspended',
          subtitle:
            'This charger is temporarily delisted from public search due to routine maintenance or host inquiry.',
          actionText: 'Request Re-Activation',
          action: () =>
            Alert.alert(
              'Re-Activation Request',
              'Your re-activation request has been logged. Our operations team will verify and re-enable within 2 hours.'
            ),
        };
      default:
        return {
          icon: 'help-circle',
          iconColor: THEME.colors.textSecondary,
          bgColor: THEME.colors.surfaceVariant,
          badgeText: 'UNKNOWN',
          badgeBg: THEME.colors.border,
          badgeColor: THEME.colors.textSecondary,
          title: 'Status Pending',
          subtitle: 'Check back shortly.',
          actionText: 'Refresh',
          action: loadStatus,
        };
    }
  };

  const config = getStatusConfig();

  // Document list for verification inspect
  const docList = [
    { key: 'cnicFront', title: 'CNIC (Front Photo)', doc: draft.cnicFront },
    { key: 'cnicBack', title: 'CNIC (Back Photo)', doc: draft.cnicBack },
    { key: 'selfie', title: 'Host Live Selfie', doc: draft.selfie },
    { key: 'utilityBill', title: 'Electricity Utility Bill (DISCO)', doc: draft.utilityBill },
    { key: 'chargerNameplatePhoto', title: 'Charger Nameplate & CE Mark', doc: draft.chargerNameplatePhoto },
    { key: 'breakerPhoto', title: 'Circuit Breaker & Earthing Box', doc: draft.breakerPhoto },
  ];

  const hasRejectedDocs = docList.some((d) => d.doc?.status === 'rejected');

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, isTablet && styles.containerTablet]}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.replace('/(host)/(tabs)/chargers')}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verification Status</Text>
          <TouchableOpacity onPress={loadStatus} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color={THEME.colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Status Hero Card */}
          <Card variant="elevated" style={[styles.heroCard, { backgroundColor: config.bgColor }]}>
            <View style={styles.heroTop}>
              <View style={[styles.iconCircle, { backgroundColor: '#ffffff' }]}>
                <Ionicons name={config.icon as any} size={36} color={config.iconColor} />
              </View>
              <View style={[styles.statusBadge, { backgroundColor: config.badgeBg }]}>
                <Text style={[styles.statusBadgeText, { color: config.badgeColor }]}>
                  {config.badgeText}
                </Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>{config.title}</Text>
            <Text style={styles.heroSubtitle}>{config.subtitle}</Text>

            {/* Station snapshot */}
            <View style={styles.stationSnippet}>
              <Ionicons name="flash" size={16} color={THEME.colors.primary} />
              <Text style={styles.stationName}>{draft.name || 'DHA Phase 5 Solar EV Bay'}</Text>
              <Text style={styles.stationCity}>• {draft.city}</Text>
            </View>

            {/* Primary Action Button */}
            <View style={styles.heroActionBtn}>
              <Button
                title={config.actionText}
                variant="primary"
                size="lg"
                loading={loading}
                disabled={loading}
                fullWidth
                onPress={config.action}
              />
            </View>
          </Card>

          {/* Audit Timeline */}
          <View style={styles.timelineSection}>
            <Text style={styles.sectionHeading}>VERIFICATION AUDIT PROGRESS</Text>
            <View style={styles.timelineCard}>
              {[
                {
                  title: '1. Listing Details Submitted',
                  sub: 'Hardware ratings & address logged',
                  isDone: status !== 'draft',
                  isActive: status === 'submitted',
                },
                {
                  title: '2. Electrical & Safety Inspection',
                  sub: 'Dedicated earthing & dedicated breaker verified',
                  isDone: status === 'approved',
                  isActive: status === 'in_review' || status === 'changes_requested',
                },
                {
                  title: '3. Station Live on Charge.pk Map',
                  sub: 'Ready for public bookings & Raast payouts',
                  isDone: status === 'approved',
                  isActive: status === 'approved',
                },
              ].map((step, idx) => (
                <View key={idx} style={styles.timelineItem}>
                  <View style={styles.timelineIconCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        step.isDone && styles.timelineDotDone,
                        step.isActive && styles.timelineDotActive,
                      ]}
                    >
                      {step.isDone ? (
                        <Ionicons name="checkmark" size={14} color="#ffffff" />
                      ) : (
                        <Text style={styles.timelineNum}>{idx + 1}</Text>
                      )}
                    </View>
                    {idx < 2 && <View style={styles.timelineConnector} />}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>{step.title}</Text>
                    <Text style={styles.timelineSub}>{step.sub}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Document Status Breakdown */}
          <View style={styles.docSection}>
            <Text style={styles.sectionHeading}>DOCUMENT COMPLIANCE AUDIT</Text>

            {docList.map((item) => {
              const doc = item.doc;
              const isRejected = doc?.status === 'rejected';
              const isApproved = doc?.status === 'approved' || status === 'approved';

              return (
                <View
                  key={item.key}
                  style={[
                    styles.docCard,
                    isRejected && styles.docCardRejected,
                    isApproved && styles.docCardApproved,
                  ]}
                >
                  <View style={styles.docInfoRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docCardTitle}>{item.title}</Text>

                      {/* Status pill */}
                      {isRejected ? (
                        <View style={styles.rejectPill}>
                          <Ionicons name="close-circle" size={14} color={THEME.colors.error} />
                          <Text style={styles.rejectPillText}>Action Required</Text>
                        </View>
                      ) : isApproved ? (
                        <View style={styles.approvedPill}>
                          <Ionicons name="checkmark-circle" size={14} color={THEME.colors.primary} />
                          <Text style={styles.approvedPillText}>Verified by Auditor</Text>
                        </View>
                      ) : (
                        <View style={styles.pendingPill}>
                          <Ionicons name="time" size={14} color={THEME.colors.solarAmber} />
                          <Text style={styles.pendingPillText}>Pending Inspection</Text>
                        </View>
                      )}

                      {/* Rejection Reason if any */}
                      {isRejected && doc?.reason && (
                        <View style={styles.reasonBox}>
                          <Text style={styles.reasonLabel}>Auditor Feedback:</Text>
                          <Text style={styles.reasonText}>{doc.reason}</Text>
                        </View>
                      )}
                    </View>

                    {/* Thumbnail if available */}
                    {doc?.uri && (
                      <Image source={{ uri: doc.uri }} style={styles.docThumb} />
                    )}
                  </View>

                  {/* Resubmit button if rejected */}
                  {isRejected && (
                    <TouchableOpacity
                      style={styles.recaptureBtn}
                      onPress={() => handleRecapture(item.key as any, item.title)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="camera" size={16} color="#ffffff" />
                      <Text style={styles.recaptureBtnText}>Re-Capture & Replace Photo</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>

          {/* Interactive State Simulator (for development and review) */}
          <View style={styles.simulatorSection}>
            <View style={styles.simHeader}>
              <Ionicons name="flask" size={16} color={THEME.colors.primaryDark} />
              <Text style={styles.simTitle}>Interactive Status Simulator (Dev / Review)</Text>
            </View>
            <Text style={styles.simSub}>
              Switch between the 7 verification states to preview UI behavior and test resubmissions:
            </Text>
            <View style={styles.simButtonsRow}>
              {[
                { id: 'draft', label: 'Draft' },
                { id: 'submitted', label: 'Submitted' },
                { id: 'in_review', label: 'In Review' },
                { id: 'changes_requested', label: 'Changes Req' },
                { id: 'approved', label: 'Approved' },
                { id: 'rejected', label: 'Rejected' },
                { id: 'suspended', label: 'Suspended' },
              ].map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.simBtn,
                    status === s.id && styles.simBtnActive,
                  ]}
                  onPress={() => handleSimulateStatus(s.id as ChargerStatus)}
                >
                  <Text
                    style={[
                      styles.simBtnText,
                      status === s.id && styles.simBtnTextActive,
                    ]}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  container: {
    flex: 1,
    width: '100%',
  },
  containerTablet: {
    maxWidth: 640,
    alignSelf: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 56,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  refreshBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  heroCard: {
    padding: 20,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    marginBottom: 20,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  stationSnippet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    marginBottom: 16,
  },
  stationName: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  stationCity: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
  },
  heroActionBtn: {
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  timelineSection: {
    marginBottom: 24,
  },
  timelineCard: {
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  timelineIconCol: {
    alignItems: 'center',
    width: 28,
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: THEME.colors.border,
  },
  timelineDotDone: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  timelineDotActive: {
    backgroundColor: THEME.colors.solarAmber,
    borderColor: THEME.colors.solarAmber,
  },
  timelineNum: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  timelineConnector: {
    width: 2,
    height: 36,
    backgroundColor: THEME.colors.border,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 24,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  timelineSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  docSection: {
    marginBottom: 24,
  },
  docCard: {
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 10,
  },
  docCardRejected: {
    borderColor: THEME.colors.error,
    backgroundColor: THEME.colors.errorBg,
  },
  docCardApproved: {
    borderColor: THEME.colors.primaryMint,
  },
  docInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  docCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 4,
  },
  rejectPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  rejectPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.error,
  },
  approvedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  approvedPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.solarAmberBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78350F',
  },
  reasonBox: {
    backgroundColor: '#ffffff',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: THEME.colors.error,
  },
  reasonLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.error,
  },
  reasonText: {
    fontSize: 12,
    color: THEME.colors.textPrimary,
    marginTop: 2,
    lineHeight: 16,
  },
  docThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  recaptureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.error,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    marginTop: 10,
    minHeight: 40,
  },
  recaptureBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  simulatorSection: {
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginTop: 8,
  },
  simHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  simTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  simSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginBottom: 10,
    lineHeight: 16,
  },
  simButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  simBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simBtnActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  simBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  simBtnTextActive: {
    color: '#ffffff',
  },
});
