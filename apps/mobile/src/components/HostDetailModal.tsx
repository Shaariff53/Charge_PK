import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HostCharger, formatPaisa } from '@/types';
import { THEME } from '@/theme';
import { useAppStore } from '@/store/appStore';

interface HostDetailModalProps {
  charger: HostCharger | null;
  visible: boolean;
  onClose: () => void;
  onBook: (charger: HostCharger) => void;
  onInstantCharge: (charger: HostCharger) => void;
}

export const HostDetailModal: React.FC<HostDetailModalProps> = ({
  charger,
  visible,
  onClose,
  onBook,
  onInstantCharge,
}) => {
  const favorites = useAppStore((state) => state.favorites);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);

  if (!charger) return null;

  const isFav = favorites.includes(charger.id);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.dragBar} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TouchableOpacity
                onPress={() => toggleFavorite(charger.id)}
                style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}
                accessibilityRole="button"
                accessibilityLabel={isFav ? 'Remove Favorite' : 'Save Favorite'}
              >
                <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={24} color={isFav ? '#EF4444' : '#6b7280'} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
            {/* Host Profile Bar */}
            <View style={styles.hostRow}>
              <Image source={{ uri: charger.avatar }} style={styles.avatar} />
              <View style={styles.hostInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.chargerTitle}>{charger.name}</Text>
                  {charger.isVerified && (
                    <Ionicons name="shield-checkmark" size={16} color="#059669" />
                  )}
                </View>
                <Text style={styles.hostSub}>Hosted by {charger.hostName}</Text>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color="#f59e0b" />
                  <Text style={styles.ratingText}>{charger.rating} ({charger.reviewCount} community reviews)</Text>
                </View>
              </View>
            </View>

            {/* Address */}
            <View style={styles.addressBox}>
              <Ionicons name="location" size={18} color={THEME.colors.primary} />
              <View style={styles.addressTextGroup}>
                <Text style={styles.addressVal}>{charger.address}</Text>
                <Text style={styles.cityVal}>{charger.city} · {charger.distanceKm} km from your current location</Text>
              </View>
            </View>

            {/* Solar Net-Metered Notice */}
            {charger.isSolarNetMetered && (
              <View style={styles.solarModalBox}>
                <Text style={styles.solarModalTitle}>☀️ {charger.solarPercentage}% Solar Net-Metered</Text>
                <Text style={styles.solarModalSub}>
                  Powered by on-grid residential solar ({charger.powerGrid || 'LESCO Net-Metered'}). Clean, sustainable Pakistani energy.
                </Text>
              </View>
            )}

            {/* Technical Specs */}
            <Text style={styles.sectionTitle}>CHARGER SPECIFICATIONS</Text>
            <View style={styles.specsGrid}>
              <View style={styles.specCard}>
                <Ionicons name="flash-outline" size={20} color="#059669" />
                <Text style={styles.specHeading}>CONNECTOR</Text>
                <Text style={styles.specData}>{charger.connectorType}</Text>
              </View>
              <View style={styles.specCard}>
                <Ionicons name="speedometer-outline" size={20} color="#0284c7" />
                <Text style={styles.specHeading}>MAX OUTPUT</Text>
                <Text style={styles.specData}>{charger.powerKw} kW</Text>
              </View>
              <View style={styles.specCard}>
                <Ionicons name="pricetag-outline" size={20} color="#d97706" />
                <Text style={styles.specHeading}>UNIT RATE</Text>
                <Text style={styles.specData}>{formatPaisa(charger.ratePerKwhPaisa)}/kWh</Text>
              </View>
              <View style={styles.specCard}>
                <Ionicons name="time-outline" size={20} color="#8b5cf6" />
                <Text style={styles.specHeading}>IDLE FEE</Text>
                <Text style={styles.specData}>{formatPaisa(charger.unattendedFeePaisa)}/hr</Text>
              </View>
            </View>

            {/* Parking Instructions */}
            <Text style={styles.sectionTitle}>PARKING & ACCESS INSTRUCTIONS</Text>
            <View style={styles.instructionCard}>
              <Ionicons name="information-circle-outline" size={20} color="#3b82f6" />
              <Text style={styles.instructionText}>{charger.parkingInfo}</Text>
            </View>

            {/* About Charger */}
            <Text style={styles.sectionTitle}>ABOUT THIS HOST CHARGER</Text>
            <Text style={styles.descText}>{charger.description}</Text>
          </ScrollView>

          {/* Bottom Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.bookBtn}
              onPress={() => {
                onClose();
                onBook(charger);
              }}
            >
              <Ionicons name="calendar-outline" size={18} color="#059669" />
              <Text style={styles.bookText}>Schedule Booking</Text>
            </TouchableOpacity>

            {charger.available && (
              <TouchableOpacity
                style={styles.instantBtn}
                onPress={() => {
                  onClose();
                  onInstantCharge(charger);
                }}
              >
                <Ionicons name="flash" size={18} color="#ffffff" />
                <Text style={styles.instantText}>Charge Now</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    paddingBottom: 24,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e5e7eb',
  },
  closeBtn: {
    position: 'absolute',
    right: 16,
    top: 10,
    padding: 6,
  },
  content: {
    paddingHorizontal: 20,
  },
  scrollContent: {
    gap: 16,
    paddingBottom: 20,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  hostInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chargerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
  },
  hostSub: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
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
    color: '#4b5563',
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  addressTextGroup: {
    flex: 1,
  },
  addressVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  cityVal: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.5,
    marginTop: 6,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  specCard: {
    width: '48%',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'flex-start',
    gap: 4,
  },
  specHeading: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9ca3af',
    marginTop: 4,
  },
  specData: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
  },
  instructionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  instructionText: {
    flex: 1,
    fontSize: 12,
    color: '#1e40af',
    lineHeight: 18,
  },
  descText: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  bookBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingVertical: 14,
    borderRadius: 14,
  },
  bookText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#065f46',
  },
  instantBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 14,
  },
  instantText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  solarModalBox: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fcd34d',
    borderRadius: 12,
    padding: 12,
    gap: 2,
  },
  solarModalTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#b45309',
  },
  solarModalSub: {
    fontSize: 11,
    color: '#78350f',
    lineHeight: 16,
  },
});
