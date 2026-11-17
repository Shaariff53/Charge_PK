import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCharger, useVehicles, useCreateBooking } from '@/hooks';
import { useActiveSession } from '@/hooks/useActiveSession';
import { BookingModal } from '@/components/BookingModal';
import { formatPaisa, Booking } from '@/types';
import { THEME } from '@/theme';

export default function ChargerDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data: charger, isLoading } = useCharger(id);
  const { data: vehicles = [] } = useVehicles();
  const { startSession } = useActiveSession();
  const createBookingMutation = useCreateBooking();

  const [bookingVisible, setBookingVisible] = useState(false);

  if (isLoading || !charger) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.colors.primary} />
          <Text style={styles.loadingText}>Loading Charger {id}...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleInstantCharge = async () => {
    const defaultVeh = vehicles.find((v) => v.isDefault) || vehicles[0];
    await startSession({
      chargerId: charger.id,
      chargerName: charger.name,
      hostName: charger.hostName,
      driverId: 'usr-901',
      vehicleName: defaultVeh ? `${defaultVeh.make} ${defaultVeh.model}` : 'EV Vehicle',
      ratePerKwhPaisa: charger.ratePerKwhPaisa,
      solarPercentage: charger.solarPercentage,
      powerKw: charger.powerKw,
    });
    router.replace('/(driver)/(tabs)/charge');
  };

  const handleConfirmBooking = async (booking: Booking) => {
    await createBookingMutation.mutateAsync(booking);
    router.replace('/(driver)/(tabs)/bookings');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={THEME.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Charger Details</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Host Profile */}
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
              <Text style={styles.ratingText}>
                {charger.rating} ({charger.reviewCount} community reviews)
              </Text>
            </View>
          </View>
        </View>

        {/* Location & Deep Link Notice */}
        <View style={styles.addressBox}>
          <Ionicons name="location" size={18} color={THEME.colors.primary} />
          <View style={styles.addressTextGroup}>
            <Text style={styles.addressVal}>{charger.address}</Text>
            <Text style={styles.cityVal}>
              {charger.city} · {charger.distanceKm} km away
            </Text>
          </View>
        </View>

        {/* Solar Card */}
        {charger.isSolarNetMetered && (
          <View style={styles.solarModalBox}>
            <Text style={styles.solarModalTitle}>☀️ {charger.solarPercentage}% Solar Net-Metered</Text>
            <Text style={styles.solarModalSub}>
              On-grid solar array ({charger.powerGrid || 'LESCO Net-Metered'}). Clean Pakistani energy.
            </Text>
          </View>
        )}

        {/* Technical Specs */}
        <Text style={styles.sectionTitle}>SPECIFICATIONS</Text>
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
            <Text style={styles.specHeading}>RATE</Text>
            <Text style={styles.specData}>{formatPaisa(charger.ratePerKwhPaisa)}/kWh</Text>
          </View>
          <View style={styles.specCard}>
            <Ionicons name="time-outline" size={20} color="#8b5cf6" />
            <Text style={styles.specHeading}>IDLE FEE</Text>
            <Text style={styles.specData}>{formatPaisa(charger.unattendedFeePaisa)}/hr</Text>
          </View>
        </View>

        {/* Parking Info */}
        <Text style={styles.sectionTitle}>PARKING & ACCESS</Text>
        <View style={styles.instructionCard}>
          <Ionicons name="information-circle-outline" size={20} color="#3b82f6" />
          <Text style={styles.instructionText}>{charger.parkingInfo}</Text>
        </View>

        {/* Description */}
        <Text style={styles.sectionTitle}>ABOUT</Text>
        <Text style={styles.descText}>{charger.description}</Text>
      </ScrollView>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() => setBookingVisible(true)}
        >
          <Ionicons name="calendar-outline" size={18} color="#059669" />
          <Text style={styles.bookText}>Schedule</Text>
        </TouchableOpacity>

        {charger.available && (
          <TouchableOpacity
            style={styles.instantBtn}
            onPress={handleInstantCharge}
          >
            <Ionicons name="flash" size={18} color="#ffffff" />
            <Text style={styles.instantText}>Charge Now</Text>
          </TouchableOpacity>
        )}
      </View>

      <BookingModal
        charger={charger}
        vehicles={vehicles}
        visible={bookingVisible}
        onClose={() => setBookingVisible(false)}
        onConfirmBooking={handleConfirmBooking}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: THEME.colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    backgroundColor: '#ffffff',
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
});
