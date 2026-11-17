import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../theme';
import { Stepper, Button, Input } from '../components/ui';

interface PendingRequest {
  id: string;
  driverName: string;
  vehicle: string;
  plate: string;
  timeSlot: string;
  duration: string;
  estKwh: number;
  estEarningPkr: number;
}

const INITIAL_REQUESTS: PendingRequest[] = [
  {
    id: 'req-1',
    driverName: 'Bilal Ahmed',
    vehicle: 'Changan Deepal S07',
    plate: 'ICT-24-4180',
    timeSlot: 'Today, 20:00 - 22:30',
    duration: '2.5 hrs',
    estKwh: 45,
    estEarningPkr: 2925,
  },
  {
    id: 'req-2',
    driverName: 'Zainab Tariq',
    vehicle: 'MG 4 EV Excite',
    plate: 'LHR-23-1088',
    timeSlot: 'Tomorrow, 09:00 - 11:00',
    duration: '2.0 hrs',
    estKwh: 30,
    estEarningPkr: 1950,
  },
];

export const HostDashboardScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [isAvailable, setIsAvailable] = useState(true);
  const [autoApprove, setAutoApprove] = useState(false);
  const [ratePerKwh, setRatePerKwh] = useState(65);
  const [unattendedFee, setUnattendedFee] = useState(150);
  const [bankTitle, setBankTitle] = useState('Hamza Khan');
  const [iban, setIban] = useState('PK89MEZN00012345678901');
  const [requests, setRequests] = useState<PendingRequest[]>(INITIAL_REQUESTS);

  const handleApprove = (req: PendingRequest) => {
    Alert.alert(
      'Booking Approved & Gate Code Sent',
      `Confirmed slot for ${req.driverName} (${req.plate}). Digital gate pass and PIN dispatched via SMS/WhatsApp. ₨ ${req.estEarningPkr} reserved via Raast.`
    );
    setRequests(requests.filter((r) => r.id !== req.id));
  };

  const handleDecline = (id: string) => {
    Alert.alert('Booking Declined', 'The driver has been notified to pick another slot.');
    setRequests(requests.filter((r) => r.id !== id));
  };

  const handleDownloadSlips = () => {
    Alert.alert(
      'Tax & Payout Slips',
      'Generating FBR withholding tax certificate and Raast monthly settlement statement (PDF)...'
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Top Host Station Header (Stitch Screen 3) */}
          <View style={styles.hostHeaderCard}>
            <View style={styles.hostHeaderLeft}>
              <Text style={styles.stationTitle}>DHA Phase 5 Solar Hub</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.ratingText}>4.9 ★ (42 community reviews)</Text>
              </View>
            </View>

            {/* Visibility Toggle */}
            <View style={styles.toggleWrap}>
              <Text style={styles.toggleLabel}>
                {isAvailable ? 'Visible' : 'Hidden'}
              </Text>
              <Switch
                value={isAvailable}
                onValueChange={setIsAvailable}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={isAvailable ? THEME.colors.primary : '#94A3B8'}
              />
            </View>
          </View>

          {/* Monthly Revenue & Impact Hero Card (Emerald Gradient - Stitch Screen 3) */}
          <View style={styles.revenueCard}>
            <View style={styles.revenueHeader}>
              <Text style={styles.cardHeaderTitle}>HOST REVENUE & IMPACT</Text>
              <View style={styles.growthBadge}>
                <Ionicons name="arrow-up" size={12} color="#D1FAE5" />
                <Text style={styles.growthText}>+18% vs last month</Text>
              </View>
            </View>

            <Text style={styles.earningsAmount}>
              ₨ 48,650 <Text style={styles.pkrTag}>PKR</Text>
            </Text>
            <Text style={styles.earningsSubtitle}>
              Total payout earned this month • Settled automatically via Raast into Meezan Bank
            </Text>

            {/* 3 Metric Blocks */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>864 kWh</Text>
                <Text style={styles.statLbl}>Solar Shared</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statVal}>34</Text>
                <Text style={styles.statLbl}>Sessions</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statVal}>780 kg</Text>
                <Text style={styles.statLbl}>CO₂ Saved</Text>
              </View>
            </View>

            {/* Download Slips Link */}
            <TouchableOpacity
              style={styles.downloadLink}
              onPress={handleDownloadSlips}
              accessibilityRole="button"
              accessibilityLabel="Download Tax and Payout Slips"
            >
              <Ionicons name="document-text-outline" size={16} color="#D1FAE5" />
              <Text style={styles.downloadText}>Download Tax & Payout Slips (PDF)</Text>
            </TouchableOpacity>
          </View>

          {/* Real-time 20kW Solar Array Inverter Hub (Stitch Screen 3) */}
          <View style={styles.solarHubCard}>
            <View style={styles.solarHubHeader}>
              <View style={styles.solarBadgeIcon}>
                <Text style={{ fontSize: 16 }}>☀️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.solarHubTitle}>20kW On-Grid Solar Array</Text>
                <Text style={styles.solarHubSub}>
                  LESCO Net-Metering Active • Peak Generation
                </Text>
              </View>
              <View style={styles.inverterLiveBadge}>
                <View style={styles.inverterLiveDot} />
                <Text style={styles.inverterLiveText}>14.2 kW</Text>
              </View>
            </View>

            {/* 4 Inverter Telemetry Blocks */}
            <View style={styles.inverterGrid}>
              <View style={styles.inverterBox}>
                <Text style={styles.inverterLabel}>Live Gen</Text>
                <Text style={styles.inverterVal}>14.2 kW</Text>
                <Text style={styles.inverterSub}>Solar Panels</Text>
              </View>
              <View style={styles.inverterBox}>
                <Text style={styles.inverterLabel}>EV Draw</Text>
                <Text style={styles.inverterVal}>6.8 kW</Text>
                <Text style={styles.inverterSub}>Guest Car</Text>
              </View>
              <View style={styles.inverterBox}>
                <Text style={styles.inverterLabel}>Home Draw</Text>
                <Text style={styles.inverterVal}>3.2 kW</Text>
                <Text style={styles.inverterSub}>Residence</Text>
              </View>
              <View style={styles.inverterBox}>
                <Text style={styles.inverterLabel}>Net Export</Text>
                <Text style={[styles.inverterVal, { color: THEME.colors.primary }]}>+4.2 kW</Text>
                <Text style={styles.inverterSub}>LESCO Credit</Text>
              </View>
            </View>

            {/* Profit margin insight */}
            <View style={styles.solarProfitNote}>
              <Ionicons name="sparkles" size={14} color={THEME.colors.solarAmber} />
              <Text style={styles.solarProfitText}>
                ₨ {ratePerKwh}/kWh guest rate yields +₨ {(ratePerKwh - 27)}/kWh net profit over levelized solar capital cost.
              </Text>
            </View>
          </View>

          {/* Pending Driver Booking Requests (Stitch Screen 3) */}
          <Text style={styles.sectionHeader}>
            PENDING CHARGEE REQUESTS ({requests.length})
          </Text>

          {requests.length === 0 ? (
            <View style={styles.emptyRequests}>
              <Ionicons name="checkmark-circle-outline" size={32} color={THEME.colors.success} />
              <Text style={styles.emptyRequestsText}>
                All booking requests handled! New requests will notify you immediately.
              </Text>
            </View>
          ) : (
            requests.map((req) => (
              <View key={req.id} style={styles.requestCard}>
                <View style={styles.reqHeader}>
                  <View>
                    <Text style={styles.reqDriverName}>{req.driverName}</Text>
                    <Text style={styles.reqVehicle}>
                      {req.vehicle} ({req.plate})
                    </Text>
                  </View>
                  <View style={styles.estEarningBadge}>
                    <Text style={styles.estEarningText}>+₨ {req.estEarningPkr}</Text>
                  </View>
                </View>

                <View style={styles.reqDetailsRow}>
                  <View style={styles.reqDetailItem}>
                    <Ionicons name="time-outline" size={14} color={THEME.colors.textSecondary} />
                    <Text style={styles.reqDetailText}>{req.timeSlot}</Text>
                  </View>
                  <View style={styles.reqDetailItem}>
                    <Ionicons name="flash-outline" size={14} color={THEME.colors.primary} />
                    <Text style={styles.reqDetailText}>~{req.estKwh} kWh</Text>
                  </View>
                </View>

                {/* Actions: Decline & Approve & Send Gate Code */}
                <View style={styles.reqActions}>
                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => handleDecline(req.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Decline booking request"
                  >
                    <Text style={styles.declineText}>Decline</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => handleApprove(req)}
                    accessibilityRole="button"
                    accessibilityLabel="Approve and send gate code"
                  >
                    <Ionicons name="key-outline" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.approveText}>Approve & Send Gate Code</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          {/* Charger Hardware & Tariff Settings (Stitch Screen 3) */}
          <Text style={styles.sectionHeader}>CHARGER HARDWARE & TARIFF SETTINGS</Text>
          <View style={styles.settingsCard}>
            <View style={styles.settingToggleRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.settingTitle}>Instant Auto-Accept</Text>
                <Text style={styles.settingSub}>
                  Automatically approve verified bookings during off-peak hours (10:00 - 17:00)
                </Text>
              </View>
              <Switch
                value={autoApprove}
                onValueChange={setAutoApprove}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={autoApprove ? THEME.colors.primary : '#94A3B8'}
              />
            </View>

            {/* Steppers */}
            <Stepper
              label="CHARGING TARIFF (PKR PER kWh)"
              value={ratePerKwh}
              onChange={setRatePerKwh}
              min={40}
              max={120}
              step={5}
              prefix="₨ "
              unit="/ kWh"
            />
            <Text style={styles.tariffHint}>
              Recommended: ₨ 55 - 75 / kWh to cover solar capital + healthy host profit.
            </Text>

            <Stepper
              label="IDLE PARKING FEE (PKR PER HOUR)"
              value={unattendedFee}
              onChange={setUnattendedFee}
              min={50}
              max={500}
              step={25}
              prefix="₨ "
              unit="/ hr"
            />

            <Button
              title="Update Tariff & Policy"
              onPress={() => Alert.alert('Updated', 'Charger rates and access policies saved!')}
              variant="primary"
              style={{ marginTop: 14 }}
            />
          </View>

          {/* Instant Payout Settings (Raast / 1Link - Stitch Screen 3) */}
          <Text style={styles.sectionHeader}>INSTANT PAYOUT ACCOUNT (RAAST / 1LINK)</Text>
          <View style={styles.bankCard}>
            <Input
              label="ACCOUNT TITLE"
              value={bankTitle}
              onChangeText={setBankTitle}
              leftIcon={<Ionicons name="person-outline" size={18} color={THEME.colors.textMuted} />}
            />

            <Input
              label="RAAST ID / IBAN (24 CHARACTERS)"
              value={iban}
              onChangeText={setIban}
              leftIcon={<Ionicons name="card-outline" size={18} color={THEME.colors.textMuted} />}
              helperText="State Bank 10-minute automated payout settlement directly into Meezan Bank."
            />

            <Button
              title="Save Bank Account"
              onPress={() => Alert.alert('Saved', 'Bank payout credentials verified!')}
              variant="secondary"
            />
          </View>
        </ScrollView>
      </View>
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
    maxWidth: 480, // Mobile container rule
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
  hostHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  hostHeaderLeft: {
    flex: 1,
  },
  stationTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  toggleWrap: {
    alignItems: 'flex-end',
    gap: 2,
  },
  toggleLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    textTransform: 'uppercase',
  },
  revenueCard: {
    backgroundColor: THEME.colors.primaryDark,
    borderRadius: THEME.radii.xl,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    ...THEME.shadows.elevated,
  },
  revenueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.primaryLight,
    letterSpacing: 0.8,
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
  },
  growthText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D1FAE5',
  },
  earningsAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  pkrTag: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.primaryLight,
  },
  earningsSubtitle: {
    fontSize: 11,
    color: THEME.colors.primaryLight,
    marginTop: 4,
    lineHeight: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: THEME.radii.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginTop: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  statLbl: {
    fontSize: 10,
    color: THEME.colors.primaryLight,
    fontWeight: '600',
    marginTop: 2,
  },
  downloadLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 14,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
    minHeight: 44, // Touch target
  },
  downloadText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1FAE5',
  },
  solarHubCard: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
  solarHubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  solarBadgeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solarHubTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.solarAmber,
  },
  solarHubSub: {
    fontSize: 11,
    color: '#78350F',
    fontWeight: '500',
  },
  inverterLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.colors.solarAmber,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  inverterLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FEF3C7',
  },
  inverterLiveText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  inverterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  inverterBox: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.radii.md,
    padding: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  inverterLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    textTransform: 'uppercase',
  },
  inverterVal: {
    fontSize: 15,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  inverterSub: {
    fontSize: 10,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  solarProfitNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF9C3',
    padding: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#FDE047',
  },
  solarProfitText: {
    flex: 1,
    fontSize: 11,
    color: '#854D0E',
    fontWeight: '600',
    lineHeight: 16,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginTop: 10,
    marginBottom: 8,
  },
  emptyRequests: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 14,
  },
  emptyRequestsText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  requestCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  reqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reqDriverName: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  reqVehicle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  estEarningBadge: {
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.primaryLight,
  },
  estEarningText: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.primary,
  },
  reqDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: THEME.colors.borderLight,
    marginVertical: 8,
  },
  reqDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reqDetailText: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    fontWeight: '600',
  },
  reqActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44, // Touch target
  },
  declineText: {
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
    minHeight: 44, // Touch target
    ...THEME.shadows.card,
  },
  approveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  settingsCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  settingToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
    marginBottom: 12,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  settingSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  tariffHint: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginBottom: 10,
    lineHeight: 16,
  },
  bankCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
});
