import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChargingSession, formatPaisa } from '@/types';
import { THEME } from '@/theme';
import { EmptyState } from '@/components/ui';

interface ChargingSessionScreenProps {
  session: ChargingSession | null;
  onStopSession: () => void;
  onMessageHost: (hostName: string) => void;
}

export const ChargingSessionScreen: React.FC<ChargingSessionScreenProps> = ({
  session,
  onStopSession,
  onMessageHost,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [seconds, setSeconds] = useState(session?.durationSeconds || 2340);
  const [energy, setEnergy] = useState(session?.energyKwh || 18.4);
  const [battery, setBattery] = useState(session?.batteryPercentage || 68);
  const [isCharging, setIsCharging] = useState(session?.status === 'charging');

  useEffect(() => {
    if (!session || !isCharging) return;

    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
      setEnergy((prev) => +(prev + 0.005).toFixed(3));
      setBattery((prev) => Math.min(100, +(prev + 0.004).toFixed(2)));
    }, 1000);

    return () => clearInterval(timer);
  }, [session, isCharging]);

  if (!session) {
    return (
      <View style={styles.container}>
        <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
          <EmptyState
            icon="flash-off-outline"
            title="No Active Charging Session"
            description="Book a verified charger in Lahore, Karachi, Islamabad or the M-2 Motorway corridor, then plug in to monitor live telemetry."
            actionLabel="Find a Nearby Charger"
            onAction={() => { }}
          />
        </View>
      </View>
    );
  }

  const formatTimer = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs > 0 ? hrs.toString().padStart(2, '0') + ':' : ''}${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentCostPaisa = Math.round(energy * session.ratePerKwhPaisa);
  const solarPct: number =
    typeof session.solarPercentage === 'number' && session.solarPercentage > 0
      ? session.solarPercentage
      : 0;
  const hasSolar = solarPct > 0;

  // Fuel Savings calculation: Petrol equivalent in Pakistan (~Rs. 280/L @ 12 km/L vs EV 6.5 km/kWh)
  const petrolSavedPkr = Math.round(energy * 6.5 * (280 / 12) - (currentCostPaisa / 100));
  const co2AvoidedKg = +(energy * 0.77).toFixed(1);

  return (
    <View style={styles.container}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Top Session Status Bar (Stitch Screen 2) */}
          <View style={styles.topStatusCard}>
            <View style={styles.pulseContainer}>
              <View style={[styles.pulseDot, isCharging ? styles.dotGreen : styles.dotAmber]} />
              <View>
                <Text style={styles.statusTitle}>
                  {isCharging ? 'CHARGING IN PROGRESS' : 'SESSION PAUSED'}
                </Text>
                <Text style={styles.timerSub}>{formatTimer(seconds)} elapsed</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.chatButton}
              onPress={() => onMessageHost(session.hostName)}
              accessibilityRole="button"
              accessibilityLabel="Message Host"
            >
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={THEME.colors.primary} />
              <Text style={styles.chatText}>Message Host</Text>
            </TouchableOpacity>
          </View>

          {/* Hero Circular Battery Gauge Cockpit (Stitch Screen 2) */}
          <View style={styles.mainCard}>
            <Text style={styles.chargerTitle}>{session.chargerName}</Text>
            <Text style={styles.vehicleSubtitle}>
              {session.vehicleName} • Target 80%
            </Text>

            {/* Circular Gauge */}
            <View style={styles.gaugeContainer}>
              <View style={styles.gaugeOuter}>
                <View style={styles.gaugeInner}>
                  <Ionicons name="flash" size={32} color={THEME.colors.primary} />
                  <Text style={styles.gaugePercent}>{Math.round(battery)}%</Text>
                  <Text style={styles.gaugeSub}>State of Charge</Text>
                </View>
              </View>

              {/* Added SOC Pill */}
              <View style={styles.socPill}>
                <Ionicons name="trending-up" size={12} color="#065F46" />
                <Text style={styles.socPillText}>+35% added • ~24 mins to 80%</Text>
              </View>
            </View>

            {/* 4-Quadrant Charging Telemetry Grid */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Delivery Speed</Text>
                <Text style={styles.metricValue}>{session.currentPowerKw} kW</Text>
                <Text style={styles.metricSub}>3-Phase AC Type 2</Text>
              </View>

              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Time Elapsed</Text>
                <Text style={styles.metricValue}>{formatTimer(seconds)}</Text>
                <Text style={styles.metricSub}>~24 mins to 80%</Text>
              </View>

              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Energy Delivered</Text>
                <Text style={styles.metricValue}>{energy.toFixed(1)} kWh</Text>
                <Text style={styles.metricSub}>Target {session.targetKwh} kWh</Text>
              </View>

              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Tariff Rate</Text>
                <Text style={styles.rateValue}>{formatPaisa(session.ratePerKwhPaisa)}</Text>
                <Text style={styles.metricSub}>Fixed Host Rate</Text>
              </View>
            </View>
          </View>

          {/* Live PKR Billing & Financial Savings Card (Stitch Screen 2) */}
          <View style={styles.billingCard}>
            <View style={styles.billingHeader}>
              <View>
                <Text style={styles.billLabel}>Current Accrued Total</Text>
                <Text style={styles.billAmount}>{formatPaisa(currentCostPaisa)}</Text>
              </View>
              <View style={styles.autoPayPill}>
                <Ionicons name="shield-checkmark" size={14} color={THEME.colors.primary} />
                <Text style={styles.autoPayText}>Auto-Settle Active</Text>
              </View>
            </View>

            {/* Savings & Eco Impact */}
            <View style={styles.savingsRow}>
              <View style={styles.savingPill}>
                <Text style={styles.savingIcon}>💰</Text>
                <Text style={styles.savingText}>
                  ₨ {petrolSavedPkr.toLocaleString()} saved vs petrol (Rs 280/L)
                </Text>
              </View>
              <View style={styles.savingPillEco}>
                <Text style={styles.savingIcon}>🌱</Text>
                <Text style={styles.savingTextEco}>{co2AvoidedKg} kg CO₂ avoided</Text>
              </View>
            </View>

            <Text style={styles.billSub}>
              Delivering continuous power. Billed at {formatPaisa(session.ratePerKwhPaisa)} / kWh.
              Auto-deducted via connected Easypaisa / Raast wallet upon stop.
            </Text>
          </View>

          {/* Solar / Grid Telemetry Card (Stitch Screen 2) */}
          <View style={styles.solarCard}>
            <View style={styles.solarHeader}>
              <View style={styles.solarIconBadge}>
                <Text style={{ fontSize: 16 }}>{hasSolar ? '☀️' : '⚡'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.solarCardTitle}>
                  {hasSolar ? 'Clean Energy Telemetry' : 'Power Grid Telemetry'}
                </Text>
                <Text style={styles.solarCardSub}>
                  {session.powerGrid || (hasSolar ? 'LESCO Net-Metered Solar' : 'Standard 3-Phase Grid')}
                </Text>
              </View>
              {hasSolar ? (
                <View style={styles.solarPercentBadge}>
                  <Text style={styles.solarPercentText}>{solarPct}% Solar</Text>
                </View>
              ) : (
                <View style={[styles.solarPercentBadge, { backgroundColor: THEME.colors.surfaceDim }]}>
                  <Text style={[styles.solarPercentText, { color: THEME.colors.textSecondary }]}>Grid 100%</Text>
                </View>
              )}
            </View>

            {hasSolar && (
              <>
                {/* Power Source Split Ratio Bar */}
                <View style={styles.powerRatioTrack}>
                  <View style={[styles.powerRatioSolar, { width: `${solarPct}%` }]} />
                  <View style={[styles.powerRatioGrid, { width: `${100 - solarPct}%` }]} />
                </View>

                <View style={styles.powerLegendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: THEME.colors.solarAmber }]} />
                    <Text style={styles.legendText}>
                      Solar Array: {(energy * (solarPct / 100)).toFixed(1)} kWh ({solarPct}%)
                    </Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#64748B' }]} />
                    <Text style={styles.legendText}>
                      Grid: {(energy * ((100 - solarPct) / 100)).toFixed(1)} kWh
                    </Text>
                  </View>
                </View>
              </>
            )}

            {/* Electrical specs */}
            <View style={styles.elecSpecsRow}>
              <Text style={styles.elecSpecText}>
                ⚡ {session.voltageVolts || 400}V (3-Phase)
              </Text>
              <Text style={styles.elecSpecText}>
                🔌 {session.amperageAmps || 31.8}A Steady
              </Text>
              <Text style={styles.elecSpecText}>
                🌐 {session.gridFrequencyHz || 50.1} Hz Grid
              </Text>
            </View>
          </View>

          {/* Driveway Location & Gate Pass Clearance (Stitch Screen 2) */}
          <View style={styles.stationCard}>
            <View style={styles.stationHeader}>
              <Text style={styles.stationLabel}>Host & Bay Location</Text>
              <View style={styles.gatePassBadge}>
                <Ionicons name="checkmark-circle" size={13} color="#065F46" />
                <Text style={styles.gatePassText}>Gate Pass Cleared: LEA-24-9102</Text>
              </View>
            </View>
            <Text style={styles.stationHostName}>
              {session.hostName} • Verified Community Host
            </Text>
            <Text style={styles.stationInstructions}>
              Driveway Bay 1. Security guard is notified with your plate number. 7-meter Type 2
              cable provided. Ring bell on arrival if you need drinking water.
            </Text>
          </View>

          {/* Action Buttons: Min 44px Touch Targets */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.pauseBtn}
              onPress={() => setIsCharging(!isCharging)}
              accessibilityRole="button"
              accessibilityLabel={isCharging ? 'Pause Charging Session' : 'Resume Charging Session'}
            >
              <Ionicons
                name={isCharging ? 'pause-outline' : 'play-outline'}
                size={18}
                color={THEME.colors.textPrimary}
              />
              <Text style={styles.pauseBtnText}>
                {isCharging ? 'Pause Session' : 'Resume Session'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.stopBtn}
              onPress={() => {
                Alert.alert(
                  'Stop & Settle Session?',
                  `Are you sure you want to stop charging? Total cost of ${formatPaisa(
                    currentCostPaisa
                  )} will be settled via your connected wallet.`,
                  [
                    { text: 'Continue Charging', style: 'cancel' },
                    {
                      text: 'Stop & Settle',
                      style: 'destructive',
                      onPress: onStopSession,
                    },
                  ]
                );
              }}
              accessibilityRole="button"
              accessibilityLabel="Stop and Settle Charging Session"
            >
              <Ionicons name="power-outline" size={18} color="#FFFFFF" />
              <Text style={styles.stopBtnText}>Stop & Settle Session</Text>
            </TouchableOpacity>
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
  topStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  pulseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotGreen: {
    backgroundColor: THEME.colors.success,
  },
  dotAmber: {
    backgroundColor: THEME.colors.warning,
  },
  statusTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    letterSpacing: 0.5,
  },
  timerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    minHeight: 44, // 44px min touch target
  },
  chatText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  mainCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    ...THEME.shadows.card,
  },
  chargerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
  },
  vehicleSubtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
    fontWeight: '600',
  },
  gaugeContainer: {
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeOuter: {
    width: 184,
    height: 184,
    borderRadius: 92,
    borderWidth: 12,
    borderColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    ...THEME.shadows.elevated,
  },
  gaugeInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugePercent: {
    fontSize: 42,
    fontWeight: '900',
    color: THEME.colors.primary,
    letterSpacing: -1,
    marginTop: 2,
  },
  gaugeSub: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textMuted,
  },
  socPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  socPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  metricItem: {
    width: '50%',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  metricLabel: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginTop: 3,
  },
  rateValue: {
    fontSize: 17,
    fontWeight: '900',
    color: THEME.colors.primary,
    marginTop: 3,
  },
  metricSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  billingCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  billingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  billLabel: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  billAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  autoPayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
  },
  autoPayText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  savingsRow: {
    gap: 6,
    marginVertical: 8,
  },
  savingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF9C3',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#FDE047',
  },
  savingIcon: {
    fontSize: 12,
  },
  savingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#854D0E',
  },
  savingPillEco: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  savingTextEco: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  billSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    lineHeight: 16,
    marginTop: 4,
  },
  solarCard: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
  solarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  solarIconBadge: {
    width: 32,
    height: 32,
    borderRadius: THEME.radii.md,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solarCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.solarAmber,
  },
  solarCardSub: {
    fontSize: 11,
    color: '#78350F',
    fontWeight: '500',
  },
  solarPercentBadge: {
    backgroundColor: THEME.colors.solarAmber,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  solarPercentText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  powerRatioTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  powerRatioSolar: {
    backgroundColor: THEME.colors.solarAmber,
    height: '100%',
  },
  powerRatioGrid: {
    backgroundColor: '#64748B',
    height: '100%',
  },
  powerLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#78350F',
  },
  elecSpecsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(180, 83, 9, 0.2)',
  },
  elecSpecText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  stationCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  stationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  stationLabel: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  gatePassBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.sm,
  },
  gatePassText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065F46',
  },
  stationHostName: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginTop: 4,
  },
  stationInstructions: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  actionsContainer: {
    gap: 10,
  },
  pauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    minHeight: 44, // Touch target
  },
  pauseBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: THEME.colors.error,
    borderRadius: THEME.radii.lg,
    minHeight: 44, // Touch target
    ...THEME.shadows.card,
  },
  stopBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
