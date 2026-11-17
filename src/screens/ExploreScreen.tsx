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
import { HostCharger, ChargerConnectorType } from '../types';

interface ExploreScreenProps {
  chargers: HostCharger[];
  onSelectCharger: (charger: HostCharger) => void;
  onInstantCharge: (charger: HostCharger) => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  chargers,
  onSelectCharger,
  onInstantCharge,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Type 2' | 'CCS 2' | 'Fast'>('All');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const filteredChargers = chargers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.city.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedFilter === 'Type 2') return c.connectorType === 'Type 2';
    if (selectedFilter === 'CCS 2') return c.connectorType === 'CCS 2';
    if (selectedFilter === 'Fast') return c.powerKw >= 20;
    return true;
  });

  return (
    <View style={styles.container}>
      {/* Search Header */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#6b7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search chargers in Lahore, DHA, Gulberg..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>

        {/* View Toggle */}
        <View style={styles.toggleRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {(['All', 'Type 2', 'CCS 2', 'Fast'] as const).map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[styles.filterChip, selectedFilter === filter && styles.activeFilterChip]}
                onPress={() => setSelectedFilter(filter)}
              >
                <Text style={[styles.filterText, selectedFilter === filter && styles.activeFilterText]}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={styles.modeButton}
            onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
          >
            <Ionicons name={viewMode === 'list' ? 'map-outline' : 'list-outline'} size={18} color="#059669" />
            <Text style={styles.modeText}>{viewMode === 'list' ? 'Map' : 'List'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      {viewMode === 'map' ? (
        <View style={styles.mapMockContainer}>
          <View style={styles.mapGridBackground}>
            <Ionicons name="navigate-circle" size={32} color="#059669" style={styles.userLocationMarker} />
            {filteredChargers.map((c, i) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.mapPin, { top: 70 + (i * 90), left: 50 + ((i % 3) * 110) }]}
                onPress={() => onSelectCharger(c)}
              >
                <View style={[styles.pinBadge, c.available ? styles.pinAvailable : styles.pinBusy]}>
                  <Ionicons name="flash" size={12} color="#ffffff" />
                  <Text style={styles.pinText}>{c.powerKw}kW</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.mapBanner}>
            <Text style={styles.mapBannerTitle}>Interactive Map View</Text>
            <Text style={styles.mapBannerSub}>Tap any pin to view host details & schedule booking</Text>
          </View>
        </View>
      ) : (
        <ScrollView style={styles.listContainer} contentContainerStyle={styles.listContent}>
          <Text style={styles.resultCount}>
            Found {filteredChargers.length} community EV chargers nearby
          </Text>

          {filteredChargers.map((charger) => (
            <TouchableOpacity
              key={charger.id}
              style={styles.chargerCard}
              onPress={() => onSelectCharger(charger)}
              activeOpacity={0.9}
            >
              <View style={styles.cardHeader}>
                <View style={styles.hostInfo}>
                  <Image source={{ uri: charger.avatar }} style={styles.avatar} />
                  <View>
                    <View style={styles.titleRow}>
                      <Text style={styles.chargerTitle}>{charger.name}</Text>
                      {charger.isVerified && (
                        <Ionicons name="checkmark-circle" size={15} color="#059669" />
                      )}
                    </View>
                    <Text style={styles.hostName}>Hosted by {charger.hostName}</Text>
                  </View>
                </View>
                <View style={[styles.statusBadge, charger.available ? styles.badgeAvail : styles.badgeBusy]}>
                  <Text style={[styles.statusText, charger.available ? styles.textAvail : styles.textBusy]}>
                    {charger.available ? 'Available' : 'In Use'}
                  </Text>
                </View>
              </View>

              <Text style={styles.addressText} numberOfLines={1}>
                <Ionicons name="location-outline" size={13} color="#6b7280" /> {charger.address}, {charger.city}
              </Text>

              {/* Specs Grid */}
              <View style={styles.specsRow}>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>CONNECTOR</Text>
                  <Text style={styles.specValue}>{charger.connectorType}</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>MAX POWER</Text>
                  <Text style={styles.specValue}>{charger.powerKw} kW</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>DISTANCE</Text>
                  <Text style={styles.specValue}>{charger.distanceKm} km</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specLabel}>RATING</Text>
                  <Text style={styles.specValue}>★ {charger.rating}</Text>
                </View>
              </View>

              {/* Rate & Action */}
              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.rateTitle}>PKR {charger.ratePerKwh} <Text style={styles.ratePer}>/ kWh</Text></Text>
                  <Text style={styles.feeSub}>Idle fee: PKR {charger.unattendedFee}/hr</Text>
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.bookButton}
                    onPress={() => onSelectCharger(charger)}
                  >
                    <Text style={styles.bookButtonText}>Book Time</Text>
                  </TouchableOpacity>

                  {charger.available && (
                    <TouchableOpacity
                      style={styles.instantButton}
                      onPress={() => onInstantCharge(charger)}
                    >
                      <Ionicons name="flash" size={14} color="#ffffff" />
                      <Text style={styles.instantText}>Charge Now</Text>
                    </TouchableOpacity>
                  )}
                </View>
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
    backgroundColor: '#f9fafb',
  },
  searchSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  filterScroll: {
    gap: 8,
    paddingRight: 10,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
  },
  activeFilterChip: {
    backgroundColor: '#059669',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
  },
  activeFilterText: {
    color: '#ffffff',
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  resultCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 2,
  },
  chargerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hostInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e5e7eb',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chargerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  hostName: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeAvail: {
    backgroundColor: '#d1fae5',
  },
  badgeBusy: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  textAvail: {
    color: '#065f46',
  },
  textBusy: {
    color: '#991b1b',
  },
  addressText: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 10,
  },
  specsRow: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 10,
    marginTop: 12,
    justifyContent: 'space-between',
  },
  specBox: {
    alignItems: 'center',
  },
  specLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9ca3af',
  },
  specValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1f2937',
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  rateTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#059669',
  },
  ratePer: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6b7280',
  },
  feeSub: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  bookButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bookButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  instantButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  instantText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  mapMockContainer: {
    flex: 1,
    backgroundColor: '#e5e7eb',
    position: 'relative',
  },
  mapGridBackground: {
    flex: 1,
    backgroundColor: '#dcfce7',
    position: 'relative',
  },
  userLocationMarker: {
    position: 'absolute',
    top: 180,
    left: 170,
  },
  mapPin: {
    position: 'absolute',
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    elevation: 3,
  },
  pinAvailable: {
    backgroundColor: '#059669',
  },
  pinBusy: {
    backgroundColor: '#dc2626',
  },
  pinText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  mapBanner: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    elevation: 4,
  },
  mapBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  mapBannerSub: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
});
