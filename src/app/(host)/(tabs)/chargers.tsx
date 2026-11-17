import React, { useState, useEffect } from 'react';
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
import { Header } from '@/components/Header';
import { useAppStore } from '@/store/appStore';
import { THEME } from '@/theme';
import { Button, Card, Badge } from '@/components/ui';
import { DraftService } from '@/services/draftService';
import { ChargerListingDraft } from '@/types';

export default function HostChargersRoute() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const [draft, setDraft] = useState<ChargerListingDraft | null>(null);

  useEffect(() => {
    DraftService.loadDraft().then(setDraft);
  }, []);

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(driver)/(tabs)/explore');
  };

  const status = draft?.status || 'draft';

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={0}
      />

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={[
          styles.content,
          isTablet && styles.contentTablet,
        ]}
      >
        {/* Top Title & Action Row */}
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.pageTitle}>My Listed Stations</Text>
            <Text style={styles.pageSub}>Manage chargers, tariffs & verification</Text>
          </View>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push('/(host)/wizard')}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Ionicons name="add" size={18} color="#ffffff" />
            <Text style={styles.addBtnText}>List Charger</Text>
          </TouchableOpacity>
        </View>

        {/* Verification Status Banner Card */}
        {draft && (
          <TouchableOpacity
            style={[
              styles.statusBanner,
              status === 'changes_requested' && styles.statusBannerAlert,
              status === 'approved' && styles.statusBannerApproved,
            ]}
            onPress={() => router.push('/(host)/verification')}
            activeOpacity={0.85}
          >
            <View style={styles.statusLeft}>
              <View
                style={[
                  styles.statusIconCircle,
                  status === 'changes_requested' && { backgroundColor: '#FEE2E2' },
                  status === 'approved' && { backgroundColor: THEME.colors.primaryMint },
                ]}
              >
                <Ionicons
                  name={
                    status === 'approved'
                      ? 'checkmark-circle'
                      : status === 'changes_requested'
                      ? 'alert-circle'
                      : status === 'in_review'
                      ? 'time'
                      : 'document-text'
                  }
                  size={24}
                  color={
                    status === 'approved'
                      ? THEME.colors.primary
                      : status === 'changes_requested'
                      ? THEME.colors.error
                      : THEME.colors.solarAmber
                  }
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.badgeRow}>
                  <Text style={styles.statusStationName}>{draft.name || 'DHA Phase 5 Solar EV Bay'}</Text>
                  <View
                    style={[
                      styles.statusPill,
                      status === 'approved' && { backgroundColor: THEME.colors.primaryFixed },
                      status === 'changes_requested' && { backgroundColor: '#FEE2E2' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        status === 'approved' && { color: THEME.colors.primaryDark },
                        status === 'changes_requested' && { color: THEME.colors.error },
                      ]}
                    >
                      {status.toUpperCase().replace('_', ' ')}
                    </Text>
                  </View>
                </View>

                <Text style={styles.statusDesc}>
                  {status === 'draft'
                    ? `Draft saved at Step ${draft.currentStep || 1} of 9 • Tap to resume`
                    : status === 'in_review'
                    ? 'Documents under audit by Lahore verification desk • 4-6 hrs'
                    : status === 'changes_requested'
                    ? 'Action needed: 2 documents require correction'
                    : status === 'approved'
                    ? 'Station is active and accepting bookings • Tap for details'
                    : 'Tap to view live audit status'}
                </Text>
              </View>
            </View>

            <Ionicons name="chevron-forward" size={18} color={THEME.colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* Charger Summary Card */}
        <Card variant="elevated" style={styles.chargerCard}>
          <View style={styles.cardHeader}>
            <View style={styles.chargerIconBox}>
              <Ionicons name="flash" size={24} color={THEME.colors.solarAmber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.chargerTitle}>{draft?.name || 'DHA Phase 5 Solar EV Bay'}</Text>
              <Text style={styles.chargerAddress}>
                {draft?.street || 'Street 14'}, {draft?.area || 'DHA Phase 5'}, {draft?.city || 'Lahore'}
              </Text>
            </View>
            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>VISIBLE</Text>
            </View>
          </View>

          <View style={styles.specsGrid}>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>POWER</Text>
              <Text style={styles.specVal}>{draft?.powerKw || 11} kW</Text>
              <Text style={styles.specSub}>{draft?.phase || 'three'}-phase</Text>
            </View>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>CONNECTOR</Text>
              <Text style={styles.specVal}>{draft?.connectors?.[0] || 'Type 2'}</Text>
              <Text style={styles.specSub}>Tethered</Text>
            </View>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>TARIFF</Text>
              <Text style={styles.specVal}>₨ {draft?.pricePerKwhPkr || 65}</Text>
              <Text style={styles.specSub}>/ kWh</Text>
            </View>
          </View>

          <View style={styles.cardActionsRow}>
            <TouchableOpacity
              style={styles.actionOutlineBtn}
              onPress={() => router.push('/(host)/wizard')}
            >
              <Ionicons name="create-outline" size={16} color={THEME.colors.primary} />
              <Text style={styles.actionOutlineText}>Edit Listing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionFillBtn}
              onPress={() => router.push('/(host)/verification')}
            >
              <Ionicons name="shield-checkmark-outline" size={16} color="#ffffff" />
              <Text style={styles.actionFillText}>Verification Desk</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Benefits Note */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={18} color={THEME.colors.primaryDark} />
          <Text style={styles.infoText}>
            Verified hosts earn an average of ₨ 48,650 PKR monthly with automated Raast settlements and
            guaranteed zero load-shedding uptime.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  scrollBody: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  contentTablet: {
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  pageSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    minHeight: 40,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.solarAmberBorder,
    marginBottom: 16,
  },
  statusBannerAlert: {
    borderColor: THEME.colors.error,
    backgroundColor: THEME.colors.errorBg,
  },
  statusBannerApproved: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  statusIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.solarAmberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  statusStationName: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  statusPill: {
    backgroundColor: THEME.colors.solarAmberBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#78350F',
  },
  statusDesc: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    lineHeight: 15,
  },
  chargerCard: {
    padding: 16,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  chargerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.solarAmberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chargerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  chargerAddress: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.colors.primary,
  },
  onlineText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  specsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  specBox: {
    flex: 1,
    backgroundColor: THEME.colors.surfaceVariant,
    padding: 10,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
  },
  specLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 2,
  },
  specVal: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  specSub: {
    fontSize: 10,
    color: THEME.colors.textMuted,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.surface,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
    minHeight: 42,
  },
  actionOutlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  actionFillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    minHeight: 42,
  },
  actionFillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primaryMint,
    padding: 12,
    borderRadius: THEME.radii.md,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.primaryDark,
    lineHeight: 18,
  },
});
