import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../theme';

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
  const [isAvailable, setIsAvailable] = useState(true);
  const [autoApprove, setAutoApprove] = useState(false);
  const [ratePerKwh, setRatePerKwh] = useState('65');
  const [unattendedFee, setUnattendedFee] = useState('150');
  const [bankTitle, setBankTitle] = useState('Hamza Khan');
  const [iban, setIban] = useState('PK89MEZN00012345678901');
  const [requests, setRequests] = useState<PendingRequest[]>(INITIAL_REQUESTS);

  const handleApprove = (req: PendingRequest) => {
    Alert.alert('Booking Approved', `Confirmed slot for ${req.driverName}. PKR ${req.estEarningPkr} reserved.`);
    setRequests(requests.filter((r) => r.id !== req.id));
  };

  const handleDecline = (id: string) => {
    Alert.alert('Booking Declined', 'The driver has been notified to pick another slot.');
    setRequests(requests.filter((r) => r.id !== id));
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Earnings Overview Card */}
      <View style={styles.earningsCard}>
        <View style={styles.earningsHeader}>
          <Text style={styles.cardHeaderTitle}>HOST REVENUE & IMPACT</Text>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={12} color="#f59e0b" />
            <Text style={styles.ratingText}>4.9 ★ (42 reviews)</Text>
          </View>
        </View>

        <Text style={styles.earningsAmount}>₨ 48,650 <Text style={styles.pkrTag}>PKR</Text></Text>
        <Text style={styles.earningsSubtitle}>
          Total payout earned this month • Settled automatically via Raast
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>864 kWh</Text>
            <Text style={styles.statLbl}>Solar Energy Shared</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>34</Text>
            <Text style={styles.statLbl}>Sessions Hosted</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>780 kg</Text>
            <Text style={styles.statLbl}>CO₂ Prevented</Text>
          </View>
        </View>
      </View>

      {/* Real-time Solar & Power Hub Card */}
      <View style={styles.solarCard}>
        <View style={styles.solarCardHeader}>
          <View style={styles.solarIconBadge}>
            <Text style={{ fontSize: 16 }}>☀️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.solarTitle}>20kW On-Grid Solar Array</Text>
            <Text style={styles.solarSub}>LESCO Net-Metering Active • Peak Generation</Text>
          </View>
          <View style={styles.liveGenerationBadge}>
            <Text style={styles.liveGenerationText}>14.2 kW Live</Text>
          </View>
        </View>

        <View style={styles.solarMetricsGrid}>
          <View style={styles.solarMetric}>
            <Text style={styles.solarMetricLbl}>EV Charger Draw</Text>
            <Text style={styles.solarMetricVal}>6.8 kW</Text>
            <Text style={styles.solarMetricSub}>Supplied to Chargee</Text>
          </View>
          <View style={styles.solarDivider} />
          <View style={styles.solarMetric}>
            <Text style={styles.solarMetricLbl}>Home Consumption</Text>
            <Text style={styles.solarMetricVal}>3.2 kW</Text>
            <Text style={styles.solarMetricSub}>Fans, ACs & Lights</Text>
          </View>
          <View style={styles.solarDivider} />
          <View style={styles.solarMetric}>
            <Text style={styles.solarMetricLbl}>Export to LESCO</Text>
            <Text style={styles.solarMetricValGreen}>+4.2 kW</Text>
            <Text style={styles.solarMetricSub}>Net Metering Credits</Text>
          </View>
        </View>
      </View>

      {/* Pending Chargee Requests */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Pending Chargee Requests ({requests.length})</Text>
      </View>

      {requests.length === 0 ? (
        <View style={styles.emptyRequests}>
          <Ionicons name="checkmark-done-circle-outline" size={32} color={THEME.colors.primary} />
          <Text style={styles.emptyRequestsText}>All pending booking requests approved!</Text>
        </View>
      ) : (
        requests.map((req) => (
          <View key={req.id} style={styles.requestCard}>
            <View style={styles.reqHeader}>
              <View>
                <Text style={styles.reqDriver}>{req.driverName}</Text>
                <Text style={styles.reqVehicle}>{req.vehicle} ({req.plate})</Text>
              </View>
              <View style={styles.earningBadge}>
                <Text style={styles.earningText}>+₨ {req.estEarningPkr}</Text>
              </View>
            </View>

            <View style={styles.reqDetailsRow}>
              <Text style={styles.reqTime}>
                <Ionicons name="time-outline" size={13} color={THEME.colors.textSecondary} /> {req.timeSlot} ({req.duration})
              </Text>
              <Text style={styles.reqKwh}>~{req.estKwh} kWh</Text>
            </View>

            <View style={styles.reqActions}>
              <TouchableOpacity
                style={styles.declineBtn}
                onPress={() => handleDecline(req.id)}
              >
                <Text style={styles.declineText}>Decline</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => handleApprove(req)}
              >
                <Ionicons name="checkmark" size={16} color="#ffffff" style={{ marginRight: 4 }} />
                <Text style={styles.approveText}>Approve Slot</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      {/* Charger Settings & Pricing */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Charger Hardware & Tariff</Text>

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextGroup}>
            <Text style={styles.settingTitle}>Public Network Visibility</Text>
            <Text style={styles.settingSub}>
              {isAvailable ? 'Visible to drivers in Lahore & DHA' : 'Temporarily hidden'}
            </Text>
          </View>
          <Switch
            value={isAvailable}
            onValueChange={setIsAvailable}
            trackColor={{ false: '#d1d5db', true: THEME.colors.primaryLight }}
            thumbColor={isAvailable ? THEME.colors.primary : '#9ca3af'}
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextGroup}>
            <Text style={styles.settingTitle}>Instant Auto-Accept</Text>
            <Text style={styles.settingSub}>
              Automatically approve bookings during off-peak hours
            </Text>
          </View>
          <Switch
            value={autoApprove}
            onValueChange={setAutoApprove}
            trackColor={{ false: '#d1d5db', true: THEME.colors.primaryLight }}
            thumbColor={autoApprove ? THEME.colors.primary : '#9ca3af'}
          />
        </View>

        <Text style={styles.inputLabel}>CHARGING TARIFF (PKR PER kWh)</Text>
        <TextInput
          style={styles.input}
          value={ratePerKwh}
          onChangeText={setRatePerKwh}
          keyboardType="numeric"
          placeholder="e.g. 65"
        />
        <Text style={styles.inputHint}>
          Recommended for Lahore DHA: ₨ 55 - 75 / kWh to cover solar capital + healthy host profit.
        </Text>

        <Text style={styles.inputLabel}>IDLE PARKING FEE (PKR PER HOUR)</Text>
        <TextInput
          style={styles.input}
          value={unattendedFee}
          onChangeText={setUnattendedFee}
          keyboardType="numeric"
          placeholder="e.g. 150"
        />

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={() => Alert.alert('Rates Saved', 'Your charging rates have been updated across Charge.pk network.')}
        >
          <Text style={styles.saveBtnText}>Update Tariff & Policy</Text>
        </TouchableOpacity>
      </View>

      {/* Raast & Bank Settlement */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Instant Payout (Raast / 1Link)</Text>

        <Text style={styles.inputLabel}>ACCOUNT TITLE</Text>
        <TextInput
          style={styles.input}
          value={bankTitle}
          onChangeText={setBankTitle}
        />

        <Text style={styles.inputLabel}>RAAST ID / IBAN (24 CHARACTERS)</Text>
        <TextInput
          style={styles.input}
          value={iban}
          onChangeText={setIban}
          autoCapitalize="characters"
        />
        <Text style={styles.inputHint}>
          Payouts settle automatically into your Pakistani bank account within 10 minutes of session completion.
        </Text>

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={() => Alert.alert('Bank Updated', 'Your Raast payout details are verified and active.')}
        >
          <Text style={styles.saveBtnText}>Save Bank Account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 90,
  },
  earningsCard: {
    backgroundColor: THEME.colors.primaryDark,
    borderRadius: THEME.radii.xl,
    padding: 20,
    marginBottom: 14,
    ...THEME.shadows.card,
  },
  earningsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.primaryLight,
    letterSpacing: 1,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  earningsAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 4,
  },
  pkrTag: {
    fontSize: 16,
    fontWeight: '600',
    color: THEME.colors.primaryLight,
  },
  earningsSubtitle: {
    fontSize: 12,
    color: THEME.colors.primaryLight,
    marginTop: 4,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  statLbl: {
    fontSize: 10,
    color: THEME.colors.primaryLight,
    marginTop: 2,
    textAlign: 'center',
  },
  solarCard: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderRadius: THEME.radii.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
  solarCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  solarIconBadge: {
    width: 32,
    height: 32,
    borderRadius: THEME.radii.md,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solarTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.solarAmber,
  },
  solarSub: {
    fontSize: 11,
    color: '#78350f',
  },
  liveGenerationBadge: {
    backgroundColor: THEME.colors.solarAmber,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  liveGenerationText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  solarMetricsGrid: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: THEME.radii.md,
    padding: 12,
    alignItems: 'center',
  },
  solarMetric: {
    flex: 1,
    alignItems: 'center',
  },
  solarDivider: {
    width: 1,
    height: 28,
    backgroundColor: THEME.colors.border,
  },
  solarMetricLbl: {
    fontSize: 9,
    color: THEME.colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  solarMetricVal: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  solarMetricValGreen: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.primary,
    marginTop: 2,
  },
  solarMetricSub: {
    fontSize: 9,
    color: THEME.colors.textSecondary,
    marginTop: 1,
    textAlign: 'center',
  },
  sectionHeaderRow: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  emptyRequests: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.md,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  emptyRequestsText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    fontWeight: '600',
  },
  requestCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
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
  reqDriver: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  reqVehicle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  earningBadge: {
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  earningText: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.primary,
  },
  reqDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  reqTime: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
  },
  reqKwh: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  reqActions: {
    flexDirection: 'row',
    gap: 10,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
  },
  declineText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  approveBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primary,
  },
  approveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  card: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
    marginBottom: 10,
  },
  toggleTextGroup: {
    flex: 1,
    marginRight: 10,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  settingSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: THEME.colors.textPrimary,
    backgroundColor: THEME.colors.surfaceVariant,
  },
  inputHint: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 4,
    lineHeight: 16,
  },
  saveBtn: {
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.radii.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
