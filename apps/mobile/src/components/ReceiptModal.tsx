import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { formatPaisa } from '@/types';
import { Button } from './ui';

export interface ReceiptData {
  chargerName: string;
  hostName: string;
  deliveredKwh: number;
  ratePerKwhPaisa: number;
  totalCostPaisa: number;
  durationMinutes: number;
  bookingId?: string;
}

interface ReceiptModalProps {
  visible: boolean;
  data: ReceiptData | null;
  onClose: () => void;
  onLeaveReview: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  visible,
  data,
  onClose,
  onLeaveReview,
}) => {
  if (!data) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.content}>
            {/* Success Icon */}
            <View style={styles.iconCircle}>
              <Ionicons name="checkmark-circle" size={48} color={THEME.colors.primary} />
            </View>

            <Text style={styles.title}>Charging Complete & Settled</Text>
            <Text style={styles.subtitle}>Session summary and payment slip</Text>

            {/* Total Paid Hero */}
            <View style={styles.heroBox}>
              <Text style={styles.heroLabel}>TOTAL SETTLED</Text>
              <Text style={styles.heroAmount}>{formatPaisa(data.totalCostPaisa)}</Text>
              <Text style={styles.heroSampleTag}>Direct settlement via Raast</Text>
            </View>

            {/* Receipt Details Card */}
            <View style={styles.detailsCard}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Station</Text>
                <Text style={styles.rowVal}>{data.chargerName}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.rowLabel}>Host</Text>
                <Text style={styles.rowVal}>{data.hostName}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.rowLabel}>Energy Delivered</Text>
                <Text style={styles.rowVal}>{data.deliveredKwh} kWh</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.rowLabel}>Tariff Rate</Text>
                <Text style={styles.rowVal}>{formatPaisa(data.ratePerKwhPaisa)} / kWh</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.rowLabel}>Duration</Text>
                <Text style={styles.rowVal}>{data.durationMinutes} minutes</Text>
              </View>
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <Button
                title="Rate & Review Host"
                variant="primary"
                onPress={onLeaveReview}
                style={{ marginBottom: 10 }}
              />
              <Button
                title="Done & View Bookings"
                variant="secondary"
                onPress={onClose}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: THEME.colors.surface,
    borderTopLeftRadius: THEME.radii.xl,
    borderTopRightRadius: THEME.radii.xl,
    maxHeight: '90%',
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginBottom: 18,
    textAlign: 'center',
  },
  heroBox: {
    width: '100%',
    backgroundColor: THEME.colors.background,
    borderRadius: THEME.radii.lg,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: THEME.colors.primaryDark,
  },
  heroSampleTag: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 4,
  },
  detailsCard: {
    width: '100%',
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  rowLabel: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
  },
  rowVal: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },
  actions: {
    width: '100%',
  },
});
