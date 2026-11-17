import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChargingSession, formatPaisa } from '../types';
import { THEME } from '../theme';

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
  const [seconds, setSeconds] = useState(session?.durationSeconds || 0);
  const [energy, setEnergy] = useState(session?.energyKwh || 0);
  const [battery, setBattery] = useState(session?.batteryPercentage || 50);
  const [isCharging, setIsCharging] = useState(session?.status === 'charging');

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (session && isCharging) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
        setEnergy((prev) => +(prev + 0.006).toFixed(2));
        setBattery((prev) => Math.min(100, +(prev + 0.01).toFixed(1)));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [session, isCharging]);

  if (!session) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="flash-outline" size={48} color={THEME.colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>No Active Charging Session</Text>
        <Text style={styles.emptySub}>
          Book a verified charger in Lahore, Karachi, Islamabad or the M-2 Motorway corridor, then plug in to monitor live charging speed, solar telemetry, and billing in PKR.
        </Text>
      </View>
    );
  }

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs > 0 ? hrs + 'h ' : ''}${remMins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  const currentCostPaisa = session ? Math.round(energy * session.ratePerKwhPaisa) : 0;
  const solarPct = session.solarPercentage || 85;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Session Top Bar */}
      <View style={styles.topStatusCard}>
        <View style={styles.pulseContainer}>
          <View style={[styles.pulseDot, isCharging ? styles.dotGreen : styles.dotAmber]} />
          <Text style={styles.statusTitle}>
            {isCharging ? 'CHARGING IN PROGRESS' : 'SESSION PAUSED'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.chatButton}
          onPress={() => onMessageHost(session.hostName)}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={16} color={THEME.colors.primary} />
          <Text style={styles.chatText}>Message Host</Text>
        </TouchableOpacity>
      </View>

      {/* Main Dial & Battery Progress Card */}
      <View style={styles.mainCard}>
        <Text style={styles.chargerTitle}>{session.chargerName}</Text>
        <Text style={styles.vehicleSubtitle}>{session.vehicleName}</Text>

        {/* Circular Progress Gauge */}
        <View style={styles.gaugeContainer}>
          <View style={styles.gaugeOuter}>
            <View style={styles.gaugeInner}>
              <Ionicons name="flash" size={34} color={THEME.colors.primary} />
              <Text style={styles.gaugePercent}>{Math.round(battery)}%</Text>
              <Text style={styles.gaugeSub}>State of Charge</Text>
            </View>
          </View>
        </View>

        {/* Real-time Charging Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Delivery Speed</Text>
            <Text style={styles.metricValue}>{session.currentPowerKw} kW</Text>
            <Text style={styles.metricSub}>3-Phase AC Type 2</Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Time Elapsed</Text>
            <Text style={styles.metricValue}>{formatTime(seconds)}</Text>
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
            <Text style={styles.metricSub}>PKR per kWh</Text>
          </View>
        </View>
      </View>

      {/* Live PKR Billing Card */}
      <View style={styles.billingCard}>
        <View style={styles.billingHeader}>
          <View>
            <Text style={styles.billLabel}>Current Accrued Total</Text>
            <Text style={styles.billAmount}>
              {formatPaisa(currentCostPaisa)}
            </Text>
          </View>
          <View style={styles.autoPayPill}>
            <Ionicons name="shield-checkmark" size={14} color={THEME.colors.primary} />
            <Text style={styles.autoPayText}>Auto-Settle Active</Text>
          </View>
        </View>
        <Text style={styles.billSub}>
          Delivering continuous power. Billed at {formatPaisa(session.ratePerKwhPaisa)} / kWh. Auto-deducted via connected Easypaisa / Raast wallet upon stop.
        </Text>
      </View>

      {/* Solar Net-Metering & Power Grid Breakdown Card */}
      <View style={styles.solarCard}>
        <View style={styles.solarHeader}>
          <View style={styles.solarIconBadge}>
            <Text style={{ fontSize: 16 }}>☀️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.solarCardTitle}>Clean Energy Telemetry</Text>
            <Text style={styles.solarCardSub}>
              {session.powerGrid || 'LESCO Net-Metered Solar'}
            </Text>
          </View>
          <View style={styles.solarPercentBadge}>
            <Text style={styles.solarPercentText}>{solarPct}% Solar</Text>
          </View>
        </View>

        {/* Power Source Ratio Bar */}
        <View style={styles.powerRatioTrack}>
          <View style={[styles.powerRatioSolar, { width: `${solarPct}%` }]} />
          <View style={[styles.powerRatioGrid, { width: `${100 - solarPct}%` }]} />
        </View>

        <View style={styles.powerLegendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: THEME.colors.solarAmber }]} />
            <Text style={styles.legendText}>Solar Array: {(energy * (solarPct / 100)).toFixed(1)} kWh ({solarPct}%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#64748b' }]} />
            <Text style={styles.legendText}>Grid: {(energy * ((100 - solarPct) / 100)).toFixed(1)} kWh</Text>
          </View>
        </View>

        {/* Electrical specs */}
        <View style={styles.elecSpecsRow}>
          <Text style={styles.elecSpecText}>⚡ Voltage: {session.voltageVolts || 400}V (3-Phase)</Text>
          <Text style={styles.elecSpecText}>🔌 Amperage: {session.amperageAmps || 32}A Steady</Text>
        </View>
      </View>

      {/* Location & Host Notes Card */}
      <View style={styles.stationCard}>
        <Text style={styles.stationLabel}>Host & Bay Location</Text>
        <Text style={styles.stationHostName}>{session.hostName} • Verified Community Host</Text>
        <Text style={styles.stationInstructions}>
          Driveway Bay 1. Security guard is notified. Cable is 7 meters long. Ring bell if you need drinking water.
        </Text>
      </View>

      {/* Primary Actions: Pause & Emergency Stop */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.pauseBtn}
          onPress={() => setIsCharging(!isCharging)}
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
              `Are you sure you want to stop charging? Total cost of ${formatPaisa(currentCostPaisa)} will be settled.`,
              [
                { text: 'Continue Charging', style: 'cancel' },
                {
                  text: 'Stop & Pay Now',
                  style: 'destructive',
                  onPress: onStopSession,
                },
              ]
            );
          }}
        >
          <Ionicons name="power-outline" size={18} color="#ffffff" />
          <Text style={styles.stopBtnText}>Stop & Settle Session</Text>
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
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: THEME.colors.background,
  },
  emptyIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  topStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.md,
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
    gap: 8,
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
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.sm,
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
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
  },
  vehicleSubtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 3,
    marginBottom: 16,
  },
  gaugeContainer: {
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeOuter: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 12,
    borderColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugePercent: {
    fontSize: 40,
    fontWeight: '900',
    color: THEME.colors.primary,
    letterSpacing: -1,
    marginTop: 2,
  },
  gaugeSub: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textMuted,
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
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '600',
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
    fontWeight: '800',
    color: THEME.colors.primary,
    marginTop: 3,
  },
  metricSub: {
    fontSize: 10,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  billingCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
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
    marginBottom: 6,
  },
  billLabel: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  billAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  billCurrency: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
  autoPayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  autoPayText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  billSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    lineHeight: 16,
  },
  solarCard: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderRadius: THEME.radii.lg,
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
    backgroundColor: '#ffffff',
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
    color: '#78350f',
  },
  solarPercentBadge: {
    backgroundColor: THEME.colors.solarAmber,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  solarPercentText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  powerRatioTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  powerRatioSolar: {
    backgroundColor: THEME.colors.solarAmber,
    height: '100%',
  },
  powerRatioGrid: {
    backgroundColor: '#64748b',
    height: '100%',
  },
  powerLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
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
    color: '#78350f',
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
    fontWeight: '600',
    color: '#92400e',
  },
  stationCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.md,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  stationLabel: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  stationHostName: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  stationInstructions: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 4,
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
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  pauseBtnText: {
    fontSize: 14,
    fontWeight: '700',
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
    ...THEME.shadows.card,
  },
  stopBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
});
