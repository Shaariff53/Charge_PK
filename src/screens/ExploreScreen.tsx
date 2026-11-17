import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HostCharger, formatPaisa } from '../types';
import { THEME } from '../theme';

interface ExploreScreenProps {
  chargers: HostCharger[];
  onSelectCharger: (charger: HostCharger) => void;
  onInstantCharge: (charger: HostCharger) => void;
}

type CityTab = 'All Cities' | 'Lahore' | 'Karachi' | 'Islamabad' | 'M-2 Motorway';
type QuickFilter = 'All' | 'Solar Net-Metered' | 'Fast 50kW+' | 'Type 2' | 'CCS 2';

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  chargers,
  onSelectCharger,
  onInstantCharge,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<CityTab>('All Cities');
  const [selectedFilter, setSelectedFilter] = useState<QuickFilter>('All');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const filteredChargers = chargers.filter((c) => {
    // City match
    if (selectedCity !== 'All Cities') {
      if (selectedCity === 'M-2 Motorway') {
        if (!c.isM2MotorwayCorridor && c.city !== 'M-2 Motorway') return false;
      } else if (c.city !== selectedCity) {
        return false;
      }
    }

    // Search query
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(query) ||
      c.address.toLowerCase().includes(query) ||
      c.city.toLowerCase().includes(query) ||
      c.hostName.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    // Quick filters
    if (selectedFilter === 'Solar Net-Metered' && !c.isSolarNetMetered) return false;
    if (selectedFilter === 'Fast 50kW+' && c.powerKw < 50) return false;
    if (selectedFilter === 'Type 2' && c.connectorType !== 'Type 2') return false;
    if (selectedFilter === 'CCS 2' && c.connectorType !== 'CCS 2') return false;

    return true;
  });

  return (
    <View style={styles.container}>
      {/* Search & City Filter Bar */}
      <View style={styles.headerSection}>
        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={THEME.colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search chargers in Lahore, DHA, Karachi, M-2..."
            placeholderTextColor={THEME.colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* City Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cityScroll}
        >
          {(['All Cities', 'Lahore', 'Karachi', 'Islamabad', 'M-2 Motorway'] as CityTab[]).map(
            (city) => (
              <TouchableOpacity
                key={city}
                style={[
                  styles.cityChip,
                  selectedCity === city && styles.activeCityChip,
                ]}
                onPress={() => setSelectedCity(city)}
              >
                {city === 'M-2 Motorway' && (
                  <Ionicons
                    name="car-outline"
                    size={13}
                    color={selectedCity === city ? '#ffffff' : THEME.colors.primary}
                    style={{ marginRight: 4 }}
                  />
                )}
                <Text
                  style={[
                    styles.cityText,
                    selectedCity === city && styles.activeCityText,
                  ]}
                >
                  {city}
                </Text>
              </TouchableOpacity>
            )
          )}
        </ScrollView>

        {/* Quick Filter & Map View Toggle */}
        <View style={styles.quickFilterRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {(['All', 'Solar Net-Metered', 'Fast 50kW+', 'Type 2', 'CCS 2'] as QuickFilter[]).map(
              (filter) => (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.filterChip,
                    selectedFilter === filter && styles.activeFilterChip,
                  ]}
                  onPress={() => setSelectedFilter(filter)}
                >
                  {filter === 'Solar Net-Metered' && (
                    <Text style={{ marginRight: 3, fontSize: 11 }}>☀️</Text>
                  )}
                  <Text
                    style={[
                      styles.filterText,
                      selectedFilter === filter && styles.activeFilterText,
                    ]}
                  >
                    {filter}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </ScrollView>

          <TouchableOpacity
            style={styles.modeToggle}
            onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
          >
            <Ionicons
              name={viewMode === 'list' ? 'map-outline' : 'list-outline'}
              size={15}
              color={THEME.colors.primary}
            />
            <Text style={styles.modeToggleText}>
              {viewMode === 'list' ? 'Map' : 'List'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Corridor Banner */}
      <View style={styles.corridorBanner}>
        <View style={styles.corridorIcon}>
          <Ionicons name="flash" size={14} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.corridorTitle}>
            M-2 Motorway Green Corridor Active
          </Text>
          <Text style={styles.corridorSub}>
            Bhera & Sukheke 120kW ultra-fast stations online 24/7 with Motorway Police security
          </Text>
        </View>
      </View>

      {/* Main Content Area */}
      {viewMode === 'map' ? (
        <View style={styles.mapContainer}>
          <View style={styles.mapGrid}>
            <Ionicons
              name="navigate-circle"
              size={36}
              color={THEME.colors.primary}
              style={styles.userLocationMarker}
            />
            {filteredChargers.map((c, i) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.mapPin,
                  { top: 50 + (i * 75), left: 40 + ((i % 3) * 95) },
                ]}
                onPress={() => onSelectCharger(c)}
              >
                <View
                  style={[
                    styles.pinBubble,
                    c.available ? styles.pinBubbleAvail : styles.pinBubbleBusy,
                  ]}
                >
                  <Ionicons name="flash" size={11} color="#ffffff" />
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
              Showing {filteredChargers.length} community & highway chargers. Tap any pin to view rates & book.
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          style={styles.listContainer}
          contentContainerStyle={styles.listContent}
        >
          <Text style={styles.resultCount}>
            Found {filteredChargers.length} verified chargers in {selectedCity}
          </Text>

          {filteredChargers.map((charger) => (
            <TouchableOpacity
              key={charger.id}
              style={styles.card}
              onPress={() => onSelectCharger(charger)}
              activeOpacity={0.9}
            >
              {/* Card Header: Host Info & Status */}
              <View style={styles.cardHeader}>
                <View style={styles.hostRow}>
                  <Image source={{ uri: charger.avatar }} style={styles.avatar} />
                  <View>
                    <View style={styles.titleRow}>
                      <Text style={styles.cardTitle}>{charger.name}</Text>
                      {charger.isVerified && (
                        <View style={styles.verifiedBadge}>
                          <Ionicons name="checkmark-circle" size={15} color={THEME.colors.primary} />
                        </View>
                      )}
                    </View>
                    <Text style={styles.hostName}>
                      Hosted by {charger.hostName} • <Ionicons name="star" size={12} color="#f59e0b" /> {charger.rating} ({charger.reviewCount})
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    charger.available ? styles.statusAvail : styles.statusBusy,
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      charger.available ? styles.dotAvail : styles.dotBusy,
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusLabel,
                      charger.available ? styles.labelAvail : styles.labelBusy,
                    ]}
                  >
                    {charger.available ? 'Available' : 'Busy'}
                  </Text>
                </View>
              </View>

              {/* Address */}
              <Text style={styles.addressText} numberOfLines={1}>
                <Ionicons name="location-outline" size={13} color={THEME.colors.textSecondary} /> {charger.address}, {charger.city}
              </Text>

              {/* Solar Net-Metered Indicator */}
              {charger.isSolarNetMetered && (
                <View style={styles.solarPill}>
                  <Text style={styles.solarText}>
                    ☀️ {charger.solarPercentage}% Solar Net-Metered ({charger.powerGrid || 'Green Solar'})
                  </Text>
                </View>
              )}

              {/* Specs & Pricing Grid */}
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
                  <Text style={styles.rateValue}>{formatPaisa(charger.ratePerKwhPaisa)} <Text style={styles.kwhUnit}>/ kWh</Text></Text>
                </View>
              </View>

              {/* Local Payment Badges */}
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Pay with:</Text>
                {(charger.acceptedPayments || ['JazzCash', 'Easypaisa', 'Raast']).map((pay) => (
                  <View key={pay} style={styles.payBadge}>
                    <Text style={styles.payBadgeText}>{pay}</Text>
                  </View>
                ))}
                <Text style={styles.distanceText}>{charger.distanceKm} km away</Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.detailsBtn}
                  onPress={() => onSelectCharger(charger)}
                >
                  <Text style={styles.detailsBtnText}>View Details</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.chargeBtn}
                  onPress={() => onInstantCharge(charger)}
                >
                  <Ionicons name="flash" size={15} color="#ffffff" style={{ marginRight: 4 }} />
                  <Text style={styles.chargeBtnText}>Instant Charge</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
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
    paddingVertical: 9,
    marginHorizontal: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: THEME.colors.textPrimary,
  },
  cityScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  activeCityChip: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  cityText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  activeCityText: {
    color: '#ffffff',
  },
  quickFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  filterScroll: {
    gap: 6,
    paddingRight: 10,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.sm,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  activeFilterChip: {
    backgroundColor: THEME.colors.primaryLight,
    borderColor: THEME.colors.primary,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  activeFilterText: {
    color: THEME.colors.primary,
  },
  modeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.sm,
    backgroundColor: THEME.colors.primaryMint,
  },
  modeToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  corridorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primaryDark,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: THEME.radii.md,
    padding: 12,
    gap: 10,
  },
  corridorIcon: {
    width: 28,
    height: 28,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corridorTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  corridorSub: {
    color: THEME.colors.primaryLight,
    fontSize: 10,
    marginTop: 2,
    lineHeight: 14,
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
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginBottom: 12,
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
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  verifiedBadge: {},
  hostName: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
    gap: 5,
  },
  statusAvail: {
    backgroundColor: THEME.colors.successBg,
  },
  statusBusy: {
    backgroundColor: THEME.colors.errorBg,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotAvail: {
    backgroundColor: THEME.colors.success,
  },
  dotBusy: {
    backgroundColor: THEME.colors.error,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  labelAvail: {
    color: THEME.colors.success,
  },
  labelBusy: {
    color: THEME.colors.error,
  },
  addressText: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginBottom: 8,
  },
  solarPill: {
    alignSelf: 'flex-start',
    backgroundColor: THEME.colors.solarAmberBg,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
    borderRadius: THEME.radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 10,
  },
  solarText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.solarAmber,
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
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  specValue: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  rateValue: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.primary,
    marginTop: 2,
  },
  kwhUnit: {
    fontSize: 10,
    fontWeight: '400',
    color: THEME.colors.textSecondary,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 6,
  },
  paymentLabel: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginRight: 2,
  },
  payBadge: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  payBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  distanceText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginLeft: 'auto',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  detailsBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.surface,
  },
  detailsBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  chargeBtn: {
    flex: 1.2,
    flexDirection: 'row',
    paddingVertical: 11,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
  },
  chargeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  mapGrid: {
    flex: 1,
    backgroundColor: '#e5e7eb',
    position: 'relative',
  },
  userLocationMarker: {
    position: 'absolute',
    top: '40%',
    left: '45%',
  },
  mapPin: {
    position: 'absolute',
    alignItems: 'center',
  },
  pinBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  pinLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
    backgroundColor: '#ffffff',
    paddingHorizontal: 4,
    borderRadius: 3,
    marginTop: 2,
  },
  mapBottomCard: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: THEME.radii.md,
    padding: 12,
    ...THEME.shadows.elevated,
  },
  mapCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  mapCardSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});
