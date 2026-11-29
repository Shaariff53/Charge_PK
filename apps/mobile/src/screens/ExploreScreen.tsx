import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  Modal,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HostCharger, EVVehicle, formatPaisa } from '@/types';
import { THEME } from '@/theme';
import { Badge, Chip, Button, EmptyState } from '@/components/ui';
import { InteractiveMap } from '@/components/InteractiveMap';
import { useUserLocation } from '@/hooks/useUserLocation';
import { useAppStore } from '@/store/appStore';

export interface ExploreScreenProps {
  chargers: HostCharger[];
  defaultVehicle?: EVVehicle;
  onSelectCharger: (charger: HostCharger) => void;
  onInstantCharge: (charger: HostCharger) => void;
  onHostPromoPress?: () => void;
  initialViewMode?: 'list' | 'map';
  isLoading?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

type CityTab = 'All Cities' | 'Lahore' | 'Karachi' | 'Islamabad' | 'M-2 Motorway' | 'Rawalpindi' | 'Faisalabad';

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  chargers,
  defaultVehicle,
  onSelectCharger,
  onInstantCharge,
  onHostPromoPress,
  initialViewMode,
  isLoading,
  onRefresh,
  isRefreshing,
}) => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const favorites = useAppStore((state) => state.favorites);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);

  const myVehicleLabel = defaultVehicle
    ? `My Vehicle (${defaultVehicle.make} ${defaultVehicle.model})`
    : 'Compatible with My EV';

  const { city: gpsCity, loading: gpsLoading, requestPermission } = useUserLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<CityTab>('All Cities');
  const [selectedFilter, setSelectedFilter] = useState<string>(myVehicleLabel);
  const [viewMode, setViewMode] = useState<'list' | 'map'>(initialViewMode || 'list');

  // Detailed Filter Modal State
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterSolarOnly, setFilterSolarOnly] = useState(false);
  const [filterVerifiedOnly, setFilterVerifiedOnly] = useState(false);
  const [filterAvailableNow, setFilterAvailableNow] = useState(false);
  const [filter24_7, setFilter24_7] = useState(false);
  const [filterMinPower, setFilterMinPower] = useState<number | null>(null);

  const handleGpsLocate = async () => {
    const granted = await requestPermission();
    if (granted && gpsCity) {
      setSelectedCity(gpsCity as CityTab);
    }
  };

  const handleResetFilters = () => {
    setSelectedCity('All Cities');
    setSelectedFilter('All');
    setSearchQuery('');
    setFilterSolarOnly(false);
    setFilterVerifiedOnly(false);
    setFilterAvailableNow(false);
    setFilter24_7(false);
    setFilterMinPower(null);
  };

  const filteredChargers = chargers.filter((c) => {
    // City match
    if (selectedCity !== 'All Cities') {
      if (selectedCity === 'M-2 Motorway') {
        if (!c.isM2MotorwayCorridor && c.city !== 'M-2 Motorway') return false;
      } else if (c.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
    }

    // Search query
    if (searchQuery.trim().length > 0) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        c.name.toLowerCase().includes(query) ||
        c.address.toLowerCase().includes(query) ||
        c.city.toLowerCase().includes(query) ||
        c.hostName.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Quick filter
    if (selectedFilter === myVehicleLabel) {
      if (defaultVehicle) {
        if (defaultVehicle.connectorType === 'CCS 2') {
          if (c.connectorType !== 'CCS 2' && c.connectorType !== 'Type 2') return false;
        } else if (c.connectorType !== defaultVehicle.connectorType) {
          return false;
        }
      }
    } else if (selectedFilter === 'Favorites') {
      if (!favorites.includes(c.id)) return false;
    } else if (selectedFilter === 'Solar Net-Metered') {
      if (!c.isSolarNetMetered) return false;
    } else if (selectedFilter === 'Fast 50kW+') {
      if (c.powerKw < 50) return false;
    } else if (selectedFilter === 'Type 2') {
      if (c.connectorType !== 'Type 2') return false;
    } else if (selectedFilter === 'CCS 2') {
      if (c.connectorType !== 'CCS 2') return false;
    }

    // Detailed Modal Filters
    if (filterSolarOnly && !c.isSolarNetMetered) return false;
    if (filterVerifiedOnly && !c.isVerified) return false;
    if (filterAvailableNow && !c.available) return false;
    if (filterMinPower && c.powerKw < filterMinPower) return false;

    return true;
  });

  return (
    <View style={styles.container}>
      {/* Centered responsive container */}
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        {/* Search & City Filter Bar */}
        <View style={styles.headerSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={THEME.colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search chargers in Lahore, DHA, Karachi, M-2..."
              placeholderTextColor={THEME.colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              accessibilityLabel="Search chargers"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                style={styles.clearSearchBtn}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <Ionicons name="close-circle" size={18} color={THEME.colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* City Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cityScroll}
          >
            {(['All Cities', 'Lahore', 'Karachi', 'Islamabad', 'M-2 Motorway'] as CityTab[]).map(
              (city) => (
                <Chip
                  key={city}
                  label={city}
                  variant="city"
                  selected={selectedCity === city}
                  onPress={() => setSelectedCity(city)}
                />
              )
            )}
          </ScrollView>

          {/* Quick Filter Row with List/Map toggle */}
          <View style={styles.quickFilterRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
            >
              {([
                myVehicleLabel,
                'Favorites',
                'All',
                'Solar Net-Metered',
                'Fast 50kW+',
                'Type 2',
                'CCS 2',
              ]).map((filter) => (
                <Chip
                  key={filter}
                  label={filter}
                  variant="filter"
                  selected={selectedFilter === filter}
                  onPress={() => setSelectedFilter(filter)}
                />
              ))}
            </ScrollView>

            {/* List / Map Switcher */}
            <TouchableOpacity
              style={styles.modeToggle}
              onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${viewMode === 'list' ? 'Map' : 'List'} view`}
            >
              <Ionicons
                name={viewMode === 'list' ? 'map-outline' : 'list-outline'}
                size={16}
                color={THEME.colors.primary}
              />
              <Text style={styles.modeToggleText}>
                {viewMode === 'list' ? 'Map' : 'List'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* M-2 Highway Corridor Hero Banner (Stitch Screen 1) */}
        <View style={styles.corridorBanner}>
          <View style={styles.corridorLeft}>
            <View style={styles.corridorIcon}>
              <Ionicons name="flash" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.corridorTextWrap}>
              <View style={styles.corridorHeaderRow}>
                <Text style={styles.corridorTitle}>M-2 Motorway Green Corridor</Text>
                <Badge variant="corridor" freePorts="6/8 Free Ports · No Queue" />
              </View>
              <Text style={styles.corridorSub}>
                Bhera & Sukheke 120kW stations active 24/7 with Motorway Police security
              </Text>
            </View>
          </View>
        </View>

        {/* Content View: List or Map */}
        {viewMode === 'map' ? (
          <View style={styles.mapContainer}>
            <View style={styles.mapGrid}>
              {/* User location pulse */}
              <View style={styles.userLocationMarker}>
                <View style={styles.userRing} />
                <View style={styles.userDot} />
              </View>

              {/* Pins on map */}
              {filteredChargers.map((c, index) => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.mapPin,
                    {
                      top: `${25 + (index % 4) * 16}%` as any,
                      left: `${18 + (index * 22) % 65}%` as any,
                    },
                  ]}
                  onPress={() => onSelectCharger(c)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select charger ${c.name}`}
                >
                  <View
                    style={[
                      styles.pinBubble,
                      c.available ? styles.pinBubbleAvail : styles.pinBubbleBusy,
                    ]}
                  >
                    <Ionicons name="flash" size={12} color="#FFFFFF" />
                    <Text style={styles.pinText}>{c.powerKw}kW</Text>
                  </View>
                  <Text style={styles.pinLabel} numberOfLines={1}>
                    {c.name.split(' ')[0]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.mapBottomCard}>
              <Text style={styles.mapCardTitle}>Interactive Pakistan EV Map</Text>
              <Text style={styles.mapCardSub}>
                Showing community & highway chargers. Tap any pin to view rates & book.
              </Text>
            </View>
          </View>
        ) : (
          <ScrollView
            style={styles.listContainer}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.resultCount}>
              Found {filteredChargers.length} verified chargers in{' '}
              {selectedCity === 'All Cities' ? 'Pakistan' : selectedCity}
            </Text>

            {/* In-feed Host Monetization Promo Banner (Stitch Screen 1) */}
            <View style={styles.hostPromoCard}>
              <View style={styles.hostPromoLeft}>
                <View style={styles.hostPromoIconBadge}>
                  <Text style={{ fontSize: 20 }}>💰</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.hostPromoTitle}>
                    Earn PKR 25,000+/mo sharing your charger
                  </Text>
                  <Text style={styles.hostPromoSub}>
                    Turn your residential solar into passive income. Verified community drivers only.
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.hostPromoBtn}
                onPress={onHostPromoPress}
                accessibilityRole="button"
                accessibilityLabel="List My Charger"
              >
                <Text style={styles.hostPromoBtnText}>List My Charger</Text>
              </TouchableOpacity>
            </View>

            {/* High-Fidelity Charger Cards (Stitch Screen 1) */}
            {filteredChargers.map((charger) => (
              <View key={charger.id} style={styles.card}>
                {/* Host Row */}
                <View style={styles.cardHeader}>
                  <View style={styles.hostRow}>
                    <Image source={{ uri: charger.avatar }} style={styles.avatar} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.titleRow}>
                        <Text style={styles.cardTitle}>{charger.name}</Text>
                        {charger.isVerified && <Badge variant="verified" />}
                      </View>
                      <Text style={styles.hostName}>
                        Hosted by {charger.hostName} · ★ {charger.rating} ({charger.reviewCount})
                      </Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => toggleFavorite(charger.id)}
                      style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={
                        favorites.includes(charger.id) ? 'Remove Favorite' : 'Save Favorite'
                      }
                    >
                      <Ionicons
                        name={favorites.includes(charger.id) ? 'heart' : 'heart-outline'}
                        size={22}
                        color={favorites.includes(charger.id) ? '#EF4444' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                    <Badge
                      variant={charger.available ? 'status-available' : 'status-busy'}
                      text={charger.available ? 'Available' : 'Busy'}
                    />
                  </View>
                </View>

                {/* Location */}
                <Text style={styles.addressText} numberOfLines={1}>
                  <Ionicons name="location-outline" size={13} color={THEME.colors.textMuted} />{' '}
                  {charger.address}, {charger.city}
                </Text>

                {/* Solar Pill */}
                {charger.isSolarNetMetered && (
                  <Badge
                    variant="solar"
                    solarPercentage={charger.solarPercentage || 85}
                    style={{ marginBottom: 10 }}
                  />
                )}

                {/* Specs Row */}
                <View style={styles.specsRow}>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Power</Text>
                    <Text style={styles.specValue}>{charger.powerKw} kW</Text>
                  </View>
                  <View style={styles.specDivider} />
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Connector</Text>
                    <Text style={styles.specValue}>{charger.connectorType}</Text>
                  </View>
                  <View style={styles.specDivider} />
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Tariff</Text>
                    <Text style={styles.rateValue}>
                      {formatPaisa(charger.ratePerKwhPaisa)}{' '}
                      <Text style={styles.kwhUnit}>/ kWh</Text>
                    </Text>
                  </View>
                </View>

                {/* Amenities Row (Chai, WiFi, Mosque, Restroom - Stitch Screen 1) */}
                <View style={styles.amenitiesRow}>
                  <View style={styles.amenityItem}>
                    <Text style={styles.amenityIcon}>☕</Text>
                    <Text style={styles.amenityText}>Chai</Text>
                  </View>
                  <View style={styles.amenityItem}>
                    <Ionicons name="wifi" size={13} color={THEME.colors.primary} />
                    <Text style={styles.amenityText}>Wi-Fi</Text>
                  </View>
                  <View style={styles.amenityItem}>
                    <Text style={styles.amenityIcon}>🕌</Text>
                    <Text style={styles.amenityText}>Prayer Room</Text>
                  </View>
                  <View style={styles.amenityItem}>
                    <Ionicons name="man" size={13} color={THEME.colors.textSecondary} />
                    <Text style={styles.amenityText}>Restroom</Text>
                  </View>
                </View>

                {/* Local Payment Badges */}
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>Pay with:</Text>
                  {(charger.acceptedPayments || ['raast', 'jazzcash', 'easypaisa']).map((pay) => (
                    <Badge
                      key={pay}
                      variant={`payment-${pay}` as any}
                      text={pay.toUpperCase()}
                    />
                  ))}
                  <Text style={styles.distanceText}>{charger.distanceKm} km away</Text>
                </View>

                {/* Action Buttons: 44px min touch target */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    onPress={() => onSelectCharger(charger)}
                    accessibilityRole="button"
                    accessibilityLabel="View Charger Details"
                  >
                    <Text style={styles.detailsBtnText}>View Details</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.chargeBtn, !charger.available && styles.chargeBtnDisabled]}
                    onPress={() => onInstantCharge(charger)}
                    accessibilityRole="button"
                    accessibilityLabel="Instant Charge"
                  >
                    <Ionicons name="flash" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.chargeBtnText}>Instant Charge</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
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
    maxWidth: 480, // Mobile container guideline
  },
  responsiveShellTablet: {
    maxWidth: 640,
  },
  headerSection: {
    backgroundColor: THEME.colors.surface,
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.lg,
    paddingHorizontal: 14,
    minHeight: 46,
    marginHorizontal: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.textPrimary,
    minHeight: 44,
  },
  clearSearchBtn: {
    padding: 6,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  quickFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 4,
    gap: 8,
  },
  filterScroll: {
    gap: 6,
    paddingRight: 6,
  },
  modeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primaryMint,
    minHeight: 44,
  },
  modeToggleText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primary,
  },
  corridorBanner: {
    backgroundColor: THEME.colors.primaryDark,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: THEME.radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    ...THEME.shadows.card,
  },
  corridorLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  corridorIcon: {
    width: 32,
    height: 32,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  corridorTextWrap: {
    flex: 1,
  },
  corridorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  corridorTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  corridorSub: {
    color: THEME.colors.primaryLight,
    fontSize: 11,
    lineHeight: 16,
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  resultCount: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 12,
  },
  hostPromoCard: {
    backgroundColor: '#FEF9C3',
    borderRadius: THEME.radii.lg,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FDE047',
    gap: 12,
  },
  hostPromoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hostPromoIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostPromoTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#713F12',
  },
  hostPromoSub: {
    fontSize: 11,
    color: '#854D0E',
    marginTop: 2,
    lineHeight: 16,
  },
  hostPromoBtn: {
    backgroundColor: '#CA8A04',
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  hostPromoBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceVariant,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  hostName: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  addressText: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginBottom: 8,
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  specItem: {
    flex: 1,
    alignItems: 'center',
  },
  specDivider: {
    width: 1,
    height: 24,
    backgroundColor: THEME.colors.border,
  },
  specLabel: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  specValue: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  rateValue: {
    fontSize: 14,
    fontWeight: '900',
    color: THEME.colors.primary,
    marginTop: 2,
  },
  kwhUnit: {
    fontSize: 10,
    fontWeight: '500',
    color: THEME.colors.textSecondary,
  },
  amenitiesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amenityIcon: {
    fontSize: 13,
  },
  amenityText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 6,
    flexWrap: 'wrap',
  },
  paymentLabel: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginRight: 2,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textMuted,
    marginLeft: 'auto',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  detailsBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.surface,
    minHeight: 44,
  },
  detailsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  chargeBtn: {
    flex: 1.2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    minHeight: 44,
    ...THEME.shadows.card,
  },
  chargeBtnDisabled: {
    backgroundColor: THEME.colors.surfaceDim,
  },
  chargeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  mapGrid: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  userLocationMarker: {
    position: 'absolute',
    top: '40%',
    left: '45%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(13, 92, 58, 0.25)',
    position: 'absolute',
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: THEME.colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  mapPin: {
    position: 'absolute',
    alignItems: 'center',
  },
  pinBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
    ...THEME.shadows.card,
  },
  pinBubbleAvail: {
    backgroundColor: THEME.colors.primary,
  },
  pinBubbleBusy: {
    backgroundColor: THEME.colors.error,
  },
  pinText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  pinLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
    borderWidth: 0.5,
    borderColor: THEME.colors.border,
  },
  mapBottomCard: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.elevated,
  },
  mapCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  mapCardSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});
