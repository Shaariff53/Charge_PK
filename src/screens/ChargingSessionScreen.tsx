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
import { ChargingSession } from '../types';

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
          <Ionicons name="battery-charging-outline" size={48} color="#9ca3af" />
        </View>
        <Text style={styles.emptyTitle}>No Active Charging Session</Text>
        <Text style={styles.emptySub}>
          Book a charger or start an instant charge to monitor real-time charging status, energy metrics, and billing here.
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

  const currentCost = +(energy * session.ratePerKwh).toFixed(1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Session Header Card */}
      <View style={styles.card}>
        <View style={styles.topStatusRow}>
          <View style={styles.statusIndicator}>
            <View style={[styles.pulseCircle, isCharging ? styles.pulseGreen : styles.pulseAmber]} />
            <Text style={styles.statusText}>
              {isCharging ? 'CHARGING IN PROGRESS' : 'SESSION PAUSED'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => onMessageHost(session.hostName)}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={16} color="#059669" />
            <Text style={styles.chatText}>Host</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.chargerName}>{session.chargerName}</Text>
        <Text style={styles.vehicleSubtitle}>{session.vehicleName}</Text>

        {/* Circular Battery Progress Graphic */}
        <View style={styles.gaugeContainer}>
          <View style={styles.gaugeOuter}>
            <View style={styles.gaugeInner}>
              <Ionicons name="flash" size={32} color="#059669" />
              <Text style={styles.gaugePercent}>{Math.round(battery)}%</Text>
              <Text style={styles.gaugeSub}>Current Level</Text>
            </View>
          </View>
        </View>

        {/* Real-time stats grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>DELIVERED</Text>
            <Text style={styles.metricValue}>{energy} <Text style={styles.metricUnit}>kWh</Text></Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>SPEED</Text>
            <Text style={styles.metricValue}>{session.currentPowerKw} <Text style={styles.metricUnit}>kW</Text></Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>TIME ELAPSED</Text>
            <Text style={styles.metricValue}>{formatTime(seconds)}</Text>
          </View>
        </View>

        {/* Cost Accumulator */}
        <View style={styles.costBox}>
          <View>
            <Text style={styles.costLabel}>ESTIMATED TOTAL DUE</Text>
            <Text style={styles.costRateNote}>PKR {session.ratePerKwh}/kWh standard community rate</Text>
          </View>
          <Text style={styles.costValue}>PKR {currentCost}</Text>
        </View>
      </View>

      {/* Safety & Session Controls */}
      <View style={styles.controlsSection}>
        <TouchableOpacity
          style={[styles.pauseBtn, !isCharging && styles.resumeBtn]}
          onPress={() => setIsCharging(!isCharging)}
        >
          <Ionicons
            name={isCharging ? 'pause-circle-outline' : 'play-circle-outline'}
            size={20}
            color={isCharging ? '#4b5563' : '#059669'}
          />
          <Text style={[styles.pauseText, !isCharging && styles.resumeText]}>
            {isCharging ? 'Pause Charging' : 'Resume Charging'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.stopButton}
          onPress={() => {
            Alert.alert(
              'End Charging Session',
              `Stop charging now? Total energy consumed is ${energy} kWh (PKR ${currentCost}).`,
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'End Session & Pay',
                  style: 'destructive',
                  onPress: () => onStopSession(),
                },
              ]
            );
          }}
        >
          <Ionicons name="stop-circle" size={20} color="#ffffff" />
          <Text style={styles.stopText}>Stop & Complete Session</Text>
        </TouchableOpacity>
      </View>

      {/* Host Guidance Note */}
      <View style={styles.guidanceCard}>
        <Ionicons name="information-circle-outline" size={20} color="#0284c7" />
        <View style={styles.guidanceTextContainer}>
          <Text style={styles.guidanceTitle}>Parking Etiquette</Text>
          <Text style={styles.guidanceBody}>
            When battery is full, please disconnect the cable and move your vehicle promptly to free the charger for other community drivers.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    elevation: 3,
  },
  topStatusRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pulseGreen: {
    backgroundColor: '#10b981',
  },
  pulseAmber: {
    backgroundColor: '#f59e0b',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#374151',
    letterSpacing: 0.5,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  chatText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  chargerName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  vehicleSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  gaugeContainer: {
    marginVertical: 20,
  },
  gaugeOuter: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 10,
    borderColor: '#a7f3d0',
    borderTopColor: '#059669',
    borderRightColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0fdf4',
  },
  gaugeInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugePercent: {
    fontSize: 32,
    fontWeight: '900',
    color: '#065f46',
    marginTop: -2,
  },
  gaugeSub: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 12,
    justifyContent: 'space-around',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9ca3af',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
    marginTop: 4,
  },
  metricUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
  },
  costBox: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  costLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4b5563',
  },
  costRateNote: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 2,
  },
  costValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#059669',
  },
  controlsSection: {
    gap: 10,
  },
  pauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f3f4f6',
    paddingVertical: 14,
    borderRadius: 14,
  },
  resumeBtn: {
    backgroundColor: '#ecfdf5',
  },
  pauseText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
  },
  resumeText: {
    color: '#059669',
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 14,
  },
  stopText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  guidanceCard: {
    flexDirection: 'row',
    backgroundColor: '#f0f9ff',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  guidanceTextContainer: {
    flex: 1,
  },
  guidanceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0369a1',
  },
  guidanceBody: {
    fontSize: 11,
    color: '#0c4a6e',
    lineHeight: 16,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#f9fafb',
  },
  emptyIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  emptySub: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
});
