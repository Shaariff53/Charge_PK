import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Image,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HostCharger, formatPaisa } from '@/types';
import { THEME } from '@/theme';
import { Card, Button } from '@/components/ui';

interface InteractiveMapProps {
  chargers: HostCharger[];
  selectedChargerId?: string;
  onSelectCharger: (charger: HostCharger) => void;
  onBookCharger: (charger: HostCharger) => void;
  userCity?: string | null;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  chargers,
  selectedChargerId,
  onSelectCharger,
  onBookCharger,
  userCity,
}) => {
  const { width } = useWindowDimensions();
  const [activePin, setActivePin] = useState<HostCharger | null>(
    chargers.find((c) => c.id === selectedChargerId) || chargers[0] || null
  );

  const getPinColor = (c: HostCharger) => {
    if (!c.available) return '#D97706'; // Amber for busy
    if (c.isSolarNetMetered) return THEME.colors.primary; // Emerald for solar
    return '#059669'; // Green for grid available
  };

  return (
    <View style={styles.container}>
      {/* Map Header Status Bar */}
      <View style={styles.mapStatusBar}>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.legendText}>Available</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: THEME.colors.primary }]} />
            <Text style={styles.legendText}>Solar Net-Metered</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#D97706' }]} />
            <Text style={styles.legendText}>Busy</Text>
          </View>
        </View>
        <Text style={styles.mapCityTag}>
          {userCity ? `GPS: ${userCity}` : 'Pakistan EV Grid'}
        </Text>
      </View>

      {/* Interactive Map Visual Stage */}
      <View style={styles.mapCanvas}>
        {/* Background Road & Highway Grid Network */}
        <View style={styles.gridOverlay}>
          {/* M-2 Motorway Line */}
          <View style={styles.m2HighwayLine} />
          <Text style={styles.m2HighwayLabel}>M-2 Green Corridor (Lahore ⇄ Islamabad)</Text>

          <View style={styles.gcrRoadLine} />
        </View>

        {/* Charger Pins placed across regions */}
        {chargers.map((c, index) => {
          const isSelected = activePin?.id === c.id;
          const pinColor = getPinColor(c);

          // Position pins relative to city regions
          let topOffset = 40 + (index % 4) * 55;
          let leftOffset = 25 + ((index * 27) % 65);

          if (c.isM2MotorwayCorridor) {
            topOffset = 135;
            leftOffset = 48;
          } else if (c.city === 'Islamabad') {
            topOffset = 45;
            leftOffset = 52;
          } else if (c.city === 'Karachi') {
            topOffset = 230;
            leftOffset = 28;
          }

          return (
            <TouchableOpacity
              key={c.id}
              style={[
                styles.pinMarker,
                { top: `${topOffset}%`, left: `${leftOffset}%` },
                isSelected && styles.pinMarkerActive,
              ]}
              onPress={() => {
                setActivePin(c);
                onSelectCharger(c);
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.pinBubble, { backgroundColor: pinColor }]}>
                <Ionicons
                  name={c.isSolarNetMetered ? 'sunny' : 'flash'}
                  size={12}
                  color="#ffffff"
                />
                <Text style={styles.pinKwText}>{c.powerKw}k</Text>
              </View>
              <View style={[styles.pinTail, { borderTopColor: pinColor }]} />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected Charger Bottom Card */}
      {activePin && (
        <Card variant="elevated" style={styles.bottomSheetCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.bayIconBox}>
              <Ionicons
                name={activePin.isSolarNetMetered ? 'sunny' : 'flash'}
                size={22}
                color={activePin.isSolarNetMetered ? THEME.colors.solarAmber : THEME.colors.primary}
              />
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.titleStatusRow}>
                <Text style={styles.chargerName} numberOfLines={1}>
                  {activePin.name}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: activePin.available
                        ? THEME.colors.primaryMint
                        : THEME.colors.solarAmberBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color: activePin.available
                          ? THEME.colors.primaryDark
                          : '#78350F',
                      },
                    ]}
                  >
                    {activePin.available ? 'AVAILABLE' : 'BUSY'}
                  </Text>
                </View>
              </View>

              <Text style={styles.chargerAddress} numberOfLines={1}>
                {activePin.address}, {activePin.city}
              </Text>
            </View>
          </View>

          <View style={styles.specsRow}>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>POWER</Text>
              <Text style={styles.specVal}>{activePin.powerKw} kW</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>CONNECTOR</Text>
              <Text style={styles.specVal}>{activePin.connectorType}</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>TARIFF</Text>
              <Text style={styles.specVal}>{formatPaisa(activePin.ratePerKwhPaisa)}/kWh</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>RATING</Text>
              <Text style={styles.specVal}>★ {activePin.rating.toFixed(1)}</Text>
            </View>
          </View>

          <View style={styles.cardActionsRow}>
            <TouchableOpacity
              style={styles.detailsBtn}
              onPress={() => onSelectCharger(activePin)}
            >
              <Text style={styles.detailsBtnText}>View Details</Text>
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Button
                title="Book Slot"
                variant="primary"
                size="md"
                fullWidth
                onPress={() => onBookCharger(activePin)}
              />
            </View>
          </View>
        </Card>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    position: 'relative',
    minHeight: 480,
  },
  mapStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    zIndex: 10,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 12,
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
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  mapCityTag: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  mapCanvas: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  gridOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  m2HighwayLine: {
    width: 6,
    height: '90%',
    backgroundColor: '#059669',
    borderRadius: 3,
    transform: [{ rotate: '25deg' }],
    opacity: 0.35,
  },
  m2HighwayLabel: {
    position: 'absolute',
    top: '48%',
    left: '20%',
    transform: [{ rotate: '25deg' }],
    fontSize: 11,
    fontWeight: '800',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  gcrRoadLine: {
    position: 'absolute',
    width: '90%',
    height: 3,
    backgroundColor: '#CBD5E1',
    transform: [{ rotate: '-15deg' }],
  },
  pinMarker: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ translateX: -18 }, { translateY: -32 }],
    zIndex: 5,
  },
  pinMarkerActive: {
    zIndex: 20,
    transform: [{ translateX: -20 }, { translateY: -36 }, { scale: 1.15 }],
  },
  pinBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  pinKwText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ffffff',
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  bottomSheetCard: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 30,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  bayIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chargerName: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    flex: 1,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  chargerAddress: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  specsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surfaceVariant,
    padding: 10,
    borderRadius: THEME.radii.md,
    marginBottom: 12,
  },
  specItem: {
    alignItems: 'center',
  },
  specLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 2,
  },
  specVal: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailsBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: THEME.radii.md,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  detailsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
});
