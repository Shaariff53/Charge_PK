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
  Modal,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCharger, useVehicles, useCreateBooking } from '@/hooks';
import { useActiveSession } from '@/hooks/useActiveSession';
import { BookingModal } from '@/components/BookingModal';
import { formatPaisa, Booking } from '@/types';
import { THEME } from '@/theme';
import { Badge, Button } from '@/components/ui';
import { useAppStore } from '@/store/appStore';

export default function ChargerDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const { data: charger, isLoading } = useCharger(id);
  const { data: vehicles = [] } = useVehicles();
  const { startSession } = useActiveSession();
  const createBookingMutation = useCreateBooking();

  const favorites = useAppStore((state) => state.favorites);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);

  const [bookingVisible, setBookingVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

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

  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];
  const isCompatible =
    !defaultVehicle ||
    charger.connectorType === defaultVehicle.connectorType ||
    (defaultVehicle.connectorType === 'CCS 2' && charger.connectorType === 'Type 2');

  const photos = charger.photos && charger.photos.length > 0
    ? charger.photos
    : [
        'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1558441719-8b489c63f771?w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=800&auto=format&fit=crop',
      ];

  const houseRules = charger.houseRules && charger.houseRules.length > 0
    ? charger.houseRules
    : [
        'Strictly reverse park into the designated EV bay',
        'No smoking or vaping on residential premises',
        'Please do not block the host driveway or entrance gate',
        'Contact host on Charge.pk chat if gate is locked upon arrival',
      ];

  const reviews = [
    {
      id: 'rev-1',
      authorName: 'Zubair Ahmed',
      vehicleModel: 'BYD Atto 3',
      rating: 5,
      comment: 'Flawless 22kW charging. Host Hamza served hot chai while I waited. Safe neighborhood!',
      date: '2026-11-15T10:30:00Z',
    },
    {
      id: 'rev-2',
      authorName: 'Fatima Noor',
      vehicleModel: 'Deepal S07',
      rating: 5,
      comment: 'Great solar net-metered rate. Clean driveway and long cable easily reached both sides.',
      date: '2026-11-12T16:45:00Z',
    },
    {
      id: 'rev-3',
      authorName: 'Ali Raza',
      vehicleModel: 'MG4 EV',
      rating: 4.8,
      comment: 'Reliable power, no voltage dips even during afternoon peak. Highly recommend.',
      date: '2026-11-08T09:15:00Z',
    },
  ];

  const formatReviewDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return new Intl.DateTimeFormat('en-PK', {
        timeZone: 'Asia/Karachi',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(d);
    } catch {
      return isoString;
    }
  };

  const handleInstantCharge = async () => {
    await startSession({
      chargerId: charger.id,
      chargerName: charger.name,
      hostName: charger.hostName,
      driverId: 'usr-901',
      vehicleName: defaultVehicle ? `${defaultVehicle.make} ${defaultVehicle.model}` : 'EV Vehicle',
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

  const handleReportSubmit = () => {
    if (!selectedReportReason) {
      Alert.alert('Select Reason', 'Please select a reason for reporting this charger.');
      return;
    }
    setReportModalVisible(false);
    setSelectedReportReason(null);
    Alert.alert(
      'Report Submitted',
      'Thank you for keeping Charge.pk safe. Our community operations team will review this station within 2 hours.'
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={THEME.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{charger.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            onPress={() => toggleFavorite(charger.id)}
            style={styles.reportHeaderBtn}
            accessibilityRole="button"
            accessibilityLabel={favorites.includes(charger.id) ? 'Remove Favorite' : 'Save Favorite'}
          >
            <Ionicons
              name={favorites.includes(charger.id) ? 'heart' : 'heart-outline'}
              size={20}
              color={favorites.includes(charger.id) ? '#EF4444' : THEME.colors.textMuted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setReportModalVisible(true)}
            style={styles.reportHeaderBtn}
            accessibilityRole="button"
            accessibilityLabel="Report Charger"
          >
            <Ionicons name="flag-outline" size={18} color={THEME.colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Photo Gallery Carousel */}
        <View style={styles.carouselContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => {
              const slide = Math.round(e.nativeEvent.contentOffset.x / (width > 640 ? 640 : width));
              setActivePhotoIndex(slide);
            }}
            scrollEventThrottle={16}
          >
            {photos.map((uri, idx) => (
              <Image
                key={idx}
                source={{ uri }}
                style={[styles.carouselImage, { width: width > 640 ? 640 : width }]}
                resizeMode="cover"
              />
            ))}
          </ScrollView>

          {/* Photo Count Pill */}
          <View style={styles.photoCountBadge}>
            <Ionicons name="camera" size={12} color="#FFFFFF" />
            <Text style={styles.photoCountText}>
              {activePhotoIndex + 1} / {photos.length}
            </Text>
          </View>
        </View>

        {/* Host Profile */}
        <View style={styles.hostRow}>
          <Image source={{ uri: charger.avatar }} style={styles.avatar} />
          <View style={styles.hostInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.chargerTitle}>{charger.name}</Text>
              {charger.isVerified && <Badge variant="verified" />}
            </View>
            <Text style={styles.hostSub}>Hosted by {charger.hostName}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color="#f59e0b" />
              <Text style={styles.ratingText}>
                {charger.rating} ({charger.reviewCount} community reviews)
              </Text>
            </View>
          </View>
          <Badge
            variant={charger.available ? 'status-available' : 'status-busy'}
            text={charger.available ? 'Available' : 'Busy'}
          />
        </View>

        {/* Vehicle Compatibility Banner */}
        <View style={[styles.compatBanner, isCompatible ? styles.compatBannerOk : styles.compatBannerWarn]}>
          <Ionicons
            name={isCompatible ? 'checkmark-circle' : 'alert-circle'}
            size={20}
            color={isCompatible ? '#059669' : '#D97706'}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.compatTitle, isCompatible ? styles.compatTitleOk : styles.compatTitleWarn]}>
              {isCompatible
                ? `Works with your ${defaultVehicle?.make || 'EV'} ${defaultVehicle?.model || ''}`
                : `Adapter Required for ${defaultVehicle?.make || 'your EV'}`}
            </Text>
            <Text style={styles.compatSub}>
              {isCompatible
                ? `Station provides ${charger.connectorType} which directly mates with your vehicle port.`
                : `Station provides ${charger.connectorType}, but your default EV uses ${defaultVehicle?.connectorType || 'another connector'}.`}
            </Text>
          </View>
        </View>

        {/* Location & Exact Address Privacy Notice */}
        <View style={styles.addressBox}>
          <Ionicons name="location" size={20} color={THEME.colors.primary} />
          <View style={styles.addressTextGroup}>
            <Text style={styles.addressVal}>{charger.address}</Text>
            <Text style={styles.cityVal}>
              {charger.city} · {charger.distanceKm} km away
            </Text>
          </View>
        </View>

        <View style={styles.privacyNotice}>
          <Ionicons name="lock-closed" size={15} color="#475569" />
          <Text style={styles.privacyText}>
            Exact house number and gate security passcode are kept confidential and revealed automatically once your booking is approved by {charger.hostName}.
          </Text>
        </View>

        {/* Solar Card */}
        {charger.isSolarNetMetered && (
          <View style={styles.solarModalBox}>
            <View style={styles.solarModalHeader}>
              <Text style={styles.solarModalTitle}>☀️ {charger.solarPercentage}% Solar Net-Metered</Text>
              <Badge variant="solar" solarPercentage={charger.solarPercentage || 85} />
            </View>
            <Text style={styles.solarModalSub}>
              Powered by an on-grid residential solar array ({charger.powerGrid || 'LESCO Net-Metered'}). Clean, low-carbon Pakistani energy.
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
            <Text style={styles.specHeading}>TARIFF RATE</Text>
            <Text style={styles.specData}>{formatPaisa(charger.ratePerKwhPaisa)}/kWh</Text>
          </View>
          <View style={styles.specCard}>
            <Ionicons name="time-outline" size={20} color="#8b5cf6" />
            <Text style={styles.specHeading}>OVERSTAY FEE</Text>
            <Text style={styles.specData}>{formatPaisa(charger.unattendedFeePaisa)}/hr</Text>
          </View>
        </View>

        {/* Availability Calendar / Schedule Preview */}
        <Text style={styles.sectionTitle}>AVAILABILITY & SCHEDULE</Text>
        <View style={styles.scheduleBox}>
          <View style={styles.scheduleRow}>
            <Ionicons name="calendar-outline" size={18} color={THEME.colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.scheduleDays}>Monday – Sunday (7 Days)</Text>
              <Text style={styles.scheduleHours}>07:00 AM – 11:00 PM PKT (Asia/Karachi)</Text>
            </View>
            <Badge variant="status-available" text="Open Today" />
          </View>
          <Text style={styles.bufferNote}>
            • 15-minute cleaning and parking buffer automatically reserved between bookings.
          </Text>
        </View>

        {/* Parking Info */}
        <Text style={styles.sectionTitle}>PARKING & ACCESS INSTRUCTIONS</Text>
        <View style={styles.instructionCard}>
          <Ionicons name="information-circle-outline" size={20} color="#1e40af" />
          <Text style={styles.instructionText}>{charger.parkingInfo}</Text>
        </View>

        {/* House Rules */}
        <Text style={styles.sectionTitle}>HOUSE RULES & ETIQUETTE</Text>
        <View style={styles.houseRulesCard}>
          {houseRules.map((rule, idx) => (
            <View key={idx} style={styles.ruleItem}>
              <Ionicons name="shield-outline" size={14} color="#059669" />
              <Text style={styles.ruleText}>{rule}</Text>
            </View>
          ))}
        </View>

        {/* About Charger */}
        <Text style={styles.sectionTitle}>ABOUT THIS HOST CHARGER</Text>
        <Text style={styles.descText}>{charger.description}</Text>

        {/* Community Reviews List */}
        <View style={styles.reviewsHeaderRow}>
          <Text style={styles.sectionTitle}>COMMUNITY REVIEWS ({reviews.length})</Text>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={12} color="#FFFFFF" />
            <Text style={styles.ratingBadgeText}>{charger.rating}</Text>
          </View>
        </View>

        <View style={styles.reviewsList}>
          {reviews.map((rev) => (
            <View key={rev.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View>
                  <Text style={styles.reviewAuthor}>{rev.authorName}</Text>
                  <Text style={styles.reviewVehicle}>
                    <Ionicons name="car-outline" size={11} color="#6b7280" /> {rev.vehicleModel}
                  </Text>
                </View>
                <View style={styles.reviewMeta}>
                  <View style={styles.reviewStars}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Ionicons
                        key={i}
                        name="star"
                        size={12}
                        color={i < Math.floor(rev.rating) ? '#f59e0b' : '#d1d5db'}
                      />
                    ))}
                  </View>
                  <Text style={styles.reviewDate}>{formatReviewDate(rev.date)}</Text>
                </View>
              </View>
              <Text style={styles.reviewComment}>{rev.comment}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() => setBookingVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Schedule Booking"
        >
          <Ionicons name="calendar-outline" size={18} color="#059669" />
          <Text style={styles.bookText}>Schedule Booking</Text>
        </TouchableOpacity>

        {charger.available && (
          <TouchableOpacity
            style={styles.instantBtn}
            onPress={handleInstantCharge}
            accessibilityRole="button"
            accessibilityLabel="Instant Charge Now"
          >
            <Ionicons name="flash" size={18} color="#ffffff" />
            <Text style={styles.instantText}>Charge Now</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Booking Scheduling Modal */}
      <BookingModal
        charger={charger}
        vehicles={vehicles}
        visible={bookingVisible}
        onClose={() => setBookingVisible(false)}
        onConfirmBooking={handleConfirmBooking}
      />

      {/* Report Charger Modal */}
      <Modal visible={reportModalVisible} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.reportModalCard}>
            <View style={styles.reportModalHeader}>
              <Text style={styles.reportModalTitle}>Report Station</Text>
              <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.reportModalSub}>
              Help us maintain Pakistan's most reliable community EV network.
            </Text>

            <View style={styles.reportOptionsList}>
              {[
                'Incorrect address or map pin',
                'Faulty connector / no power delivery',
                'Host unresponsive / blocked access',
                'Tariff mismatch or cash dispute',
                'Safety or electrical hazard',
              ].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={[
                    styles.reportOptionBtn,
                    selectedReportReason === reason && styles.reportOptionBtnActive,
                  ]}
                  onPress={() => setSelectedReportReason(reason)}
                >
                  <Ionicons
                    name={selectedReportReason === reason ? 'radio-button-on' : 'radio-button-off'}
                    size={16}
                    color={selectedReportReason === reason ? THEME.colors.primary : '#9ca3af'}
                  />
                  <Text
                    style={[
                      styles.reportOptionText,
                      selectedReportReason === reason && styles.reportOptionTextActive,
                    ]}
                  >
                    {reason}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.reportActionsRow}>
              <TouchableOpacity
                style={styles.cancelReportBtn}
                onPress={() => setReportModalVisible(false)}
              >
                <Text style={styles.cancelReportText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitReportBtn}
                onPress={handleReportSubmit}
              >
                <Text style={styles.submitReportText}>Submit Report</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  reportHeaderBtn: {
    padding: 6,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  carouselContainer: {
    position: 'relative',
    height: 220,
    backgroundColor: '#E2E8F0',
  },
  carouselImage: {
    height: 220,
  },
  photoCountBadge: {
    position: 'absolute',
    bottom: 12,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
  },
  photoCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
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
    color: THEME.colors.textPrimary,
  },
  hostSub: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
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
    color: THEME.colors.textSecondary,
  },
  compatBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 14,
    padding: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
  },
  compatBannerOk: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  compatBannerWarn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  compatTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  compatTitleOk: {
    color: '#065F46',
  },
  compatTitleWarn: {
    color: '#92400E',
  },
  compatSub: {
    fontSize: 11,
    color: '#4B5563',
    marginTop: 2,
    lineHeight: 16,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    padding: 12,
    gap: 10,
    marginHorizontal: 16,
    marginTop: 12,
  },
  addressTextGroup: {
    flex: 1,
  },
  addressVal: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  cityVal: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 6,
    backgroundColor: '#F1F5F9',
    padding: 10,
    borderRadius: THEME.radii.sm,
  },
  privacyText: {
    flex: 1,
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  solarModalBox: {
    backgroundColor: THEME.colors.solarAmberBg,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
    borderRadius: THEME.radii.md,
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    gap: 4,
  },
  solarModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  solarModalTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.solarAmber,
  },
  solarModalSub: {
    fontSize: 11,
    color: '#78350F',
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.8,
    marginHorizontal: 16,
    marginTop: 18,
    marginBottom: 8,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
  },
  specCard: {
    width: '48%',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'flex-start',
    gap: 4,
  },
  specHeading: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginTop: 4,
  },
  specData: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  scheduleBox: {
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    padding: 12,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    gap: 8,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scheduleDays: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  scheduleHours: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  bufferNote: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontStyle: 'italic',
  },
  instructionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: THEME.radii.md,
    padding: 12,
    gap: 10,
    marginHorizontal: 16,
  },
  instructionText: {
    flex: 1,
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 18,
  },
  houseRulesCard: {
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    padding: 12,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    gap: 8,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  ruleText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.textPrimary,
    lineHeight: 17,
  },
  descText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    lineHeight: 20,
    marginHorizontal: 16,
  },
  reviewsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginRight: 16,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: THEME.radii.sm,
    marginTop: 10,
  },
  ratingBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  reviewsList: {
    paddingHorizontal: 16,
    gap: 10,
    marginTop: 6,
  },
  reviewCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  reviewAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  reviewVehicle: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  reviewMeta: {
    alignItems: 'flex-end',
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewDate: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    marginTop: 3,
  },
  reviewComment: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },
  bookBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primaryMint,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.radii.lg,
    minHeight: 48,
  },
  bookText: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  instantBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.radii.lg,
    minHeight: 48,
    ...THEME.shadows.card,
  },
  instantText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  reportModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.radii.xl,
    padding: 20,
  },
  reportModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  reportModalSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  reportOptionsList: {
    gap: 10,
    marginBottom: 20,
  },
  reportOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  reportOptionBtnActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  reportOptionText: {
    fontSize: 13,
    color: THEME.colors.textPrimary,
  },
  reportOptionTextActive: {
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  reportActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelReportBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 44,
  },
  cancelReportText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  submitReportBtn: {
    flex: 1,
    backgroundColor: THEME.colors.error,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: THEME.radii.md,
    minHeight: 44,
  },
  submitReportText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
