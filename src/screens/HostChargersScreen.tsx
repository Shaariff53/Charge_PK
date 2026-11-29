import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  useWindowDimensions,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Card, Badge, Button, Stepper, Input, Skeleton } from '@/components/ui';
import {
  useHostChargers,
  useToggleChargerAvailability,
  useToggleBlockDate,
  useUpdateCharger,
} from '@/hooks/useChargers';
import { HostCharger, formatPaisa } from '@/types';
import { AppHaptics } from '@/utils/haptics';

export const HostChargersScreen: React.FC = () => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const { data: chargers = [], isLoading, refetch, isRefetching } = useHostChargers();
  const toggleAvailabilityMutation = useToggleChargerAvailability();
  const toggleBlockDateMutation = useToggleBlockDate();
  const updateChargerMutation = useUpdateCharger();

  const params = useLocalSearchParams<{ tab?: string }>();

  // Active view: 'chargers' list or 'calendar'
  const [activeTab, setActiveTab] = useState<'chargers' | 'calendar'>(
    params.tab === 'calendar' ? 'calendar' : 'chargers'
  );

  // Selected charger for calendar & slot editing
  const [selectedChargerId, setSelectedChargerId] = useState<string>('charger-1');
  const activeCharger =
    chargers.find((c) => c.id === selectedChargerId) || chargers[0];

  // Edit Charger Modal state
  const [editingCharger, setEditingCharger] = useState<HostCharger | null>(null);
  const [editName, setEditName] = useState('');
  const [editRatePkr, setEditRatePkr] = useState(65);
  const [editIdleFeePkr, setEditIdleFeePkr] = useState(150);
  const [editParkingInfo, setEditParkingInfo] = useState('');
  const [editHouseRules, setEditHouseRules] = useState<string[]>([]);
  const [newRuleInput, setNewRuleInput] = useState('');

  // Calendar slot settings
  const [bufferMinutes, setBufferMinutes] = useState<number>(
    activeCharger?.bufferMinutes || 15
  );
  const [is24Hours, setIs24Hours] = useState<boolean>(true);

  // Generate 14 days starting today
  const calendarDays = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const isoDate = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();
    const monthName = d.toLocaleDateString('en-US', { month: 'short' });
    return { isoDate, dayName, dayNum, monthName, isToday: i === 0 };
  });

  const handleToggleOnline = async (chargerId: string) => {
    try {
      await toggleAvailabilityMutation.mutateAsync(chargerId);
    } catch {
      Alert.alert('Error', 'Could not update station availability.');
    }
  };

  const handleToggleBlock = async (date: string) => {
    if (!activeCharger) return;
    try {
      await toggleBlockDateMutation.mutateAsync({
        chargerId: activeCharger.id,
        date,
      });
    } catch {
      Alert.alert('Error', 'Could not update blocked dates.');
    }
  };

  const openEditModal = (charger: HostCharger) => {
    setEditingCharger(charger);
    setEditName(charger.name);
    setEditRatePkr(charger.ratePerKwhPaisa / 100);
    setEditIdleFeePkr(charger.unattendedFeePaisa / 100);
    setEditParkingInfo(charger.parkingInfo || '');
    setEditHouseRules(charger.houseRules || ['Strictly park inside designated bay']);
    setNewRuleInput('');
  };

  const handleSaveEdit = async () => {
    if (!editingCharger) return;
    try {
      await updateChargerMutation.mutateAsync({
        id: editingCharger.id,
        updates: {
          name: editName,
          ratePerKwhPaisa: editRatePkr * 100,
          unattendedFeePaisa: editIdleFeePkr * 100,
          parkingInfo: editParkingInfo,
          houseRules: editHouseRules,
        },
      });
      setEditingCharger(null);
      Alert.alert('Saved', 'Station details and tariffs updated successfully.');
    } catch {
      Alert.alert('Error', 'Failed to update charger.');
    }
  };

  const handleAddRule = () => {
    if (!newRuleInput.trim()) return;
    setEditHouseRules([...editHouseRules, newRuleInput.trim()]);
    setNewRuleInput('');
  };

  const handleRemoveRule = (index: number) => {
    setEditHouseRules(editHouseRules.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.container}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        {/* Header Title Row */}
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.pageTitle}>Stations & Calendar</Text>
            <Text style={styles.pageSub}>Manage hardware, block dates & configure slots</Text>
          </View>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push('/(host)/wizard')}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Ionicons name="add" size={18} color="#ffffff" />
            <Text style={styles.addBtnText}>+ Add Charger</Text>
          </TouchableOpacity>
        </View>

        {/* Tab switch: My Chargers vs Calendar */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'chargers' && styles.tabItemActive]}
            onPress={() => {
              AppHaptics.selection();
              setActiveTab('chargers');
            }}
            accessibilityRole="tab"
            accessibilityLabel="My Stations tab"
          >
            <Ionicons
              name="flash-outline"
              size={15}
              color={activeTab === 'chargers' ? THEME.colors.primary : THEME.colors.textMuted}
            />
            <Text style={[styles.tabText, activeTab === 'chargers' && styles.tabTextActive]}>
              My Stations ({chargers.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'calendar' && styles.tabItemActive]}
            onPress={() => {
              AppHaptics.selection();
              setActiveTab('calendar');
            }}
            accessibilityRole="tab"
            accessibilityLabel="Calendar and slots tab"
          >
            <Ionicons
              name="calendar-outline"
              size={15}
              color={activeTab === 'calendar' ? THEME.colors.primary : THEME.colors.textMuted}
            />
            <Text style={[styles.tabText, activeTab === 'calendar' && styles.tabTextActive]}>
              Calendar & Slots
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                AppHaptics.impactLight();
                refetch();
              }}
              colors={[THEME.colors.primary]}
              tintColor={THEME.colors.primary}
            />
          }
        >
          {/* TAB 1: MY CHARGERS */}
          {activeTab === 'chargers' && (
            <View>
              {/* Verification Desk Banner */}
              <TouchableOpacity
                style={styles.verificationBanner}
                onPress={() => router.push('/(host)/verification')}
                activeOpacity={0.85}
              >
                <View style={styles.verificationLeft}>
                  <View style={styles.verificationIcon}>
                    <Ionicons name="shield-checkmark" size={20} color={THEME.colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.verificationTitle}>Station Verification Desk</Text>
                    <Text style={styles.verificationSub}>
                      All 6 documents verified (CNIC, LESCO Bill, NOC & Breaker Photo)
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={THEME.colors.textMuted} />
              </TouchableOpacity>

              {chargers.map((ch) => {
                const isSmart = Boolean(ch.isSmartOcpp || ch.isSmartEnabled);
                return (
                  <Card key={ch.id} variant="elevated" style={styles.chargerCard}>
                    {/* Top Info */}
                    <View style={styles.cardHeader}>
                      <View
                        style={[
                          styles.chargerIconBox,
                          isSmart && { backgroundColor: THEME.colors.solarAmberBg },
                        ]}
                      >
                        <Ionicons
                          name={isSmart ? 'flash' : 'power'}
                          size={22}
                          color={isSmart ? THEME.colors.solarAmber : THEME.colors.primary}
                        />
                      </View>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.chargerTitle}>{ch.name}</Text>
                          {isSmart && (
                            <View style={styles.miniSmartBadge}>
                              <Text style={styles.miniSmartText}>OCPP</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.chargerAddress}>
                          {ch.address} • {ch.city}
                        </Text>
                      </View>

                      {/* Online / Paused Switch */}
                      <View style={styles.switchWrap}>
                        <Text
                          style={[
                            styles.switchLabel,
                            ch.available ? styles.switchOnline : styles.switchPaused,
                          ]}
                        >
                          {ch.available ? 'Online' : 'Paused'}
                        </Text>
                        <Switch
                          value={ch.available}
                          onValueChange={() => handleToggleOnline(ch.id)}
                          trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                          thumbColor={ch.available ? THEME.colors.primary : '#94A3B8'}
                        />
                      </View>
                    </View>

                    {/* Hardware & Tariff Specs */}
                    <View style={styles.specsGrid}>
                      <View style={styles.specBox}>
                        <Text style={styles.specLabel}>POWER</Text>
                        <Text style={styles.specVal}>{ch.powerKw} kW</Text>
                        <Text style={styles.specSub}>
                          {ch.powerKw > 15 ? '3-phase' : '1-phase'}
                        </Text>
                      </View>
                      <View style={styles.specBox}>
                        <Text style={styles.specLabel}>CONNECTOR</Text>
                        <Text style={styles.specVal}>{ch.connectorType}</Text>
                        <Text style={styles.specSub}>Tethered</Text>
                      </View>
                      <View style={styles.specBox}>
                        <Text style={styles.specLabel}>TARIFF</Text>
                        <Text style={styles.specVal}>₨ {ch.ratePerKwhPaisa / 100}</Text>
                        <Text style={styles.specSub}>/ kWh</Text>
                      </View>
                      <View style={styles.specBox}>
                        <Text style={styles.specLabel}>IDLE FEE</Text>
                        <Text style={styles.specVal}>₨ {ch.unattendedFeePaisa / 100}</Text>
                        <Text style={styles.specSub}>/ hr</Text>
                      </View>
                    </View>

                    {/* House Rules & Notes snippet */}
                    {ch.houseRules && ch.houseRules.length > 0 && (
                      <View style={styles.rulesSnippet}>
                        <Ionicons name="list" size={13} color={THEME.colors.textMuted} />
                        <Text style={styles.rulesSnippetText} numberOfLines={1}>
                          {ch.houseRules.length} house rules configured ({ch.houseRules[0]})
                        </Text>
                      </View>
                    )}

                    {/* Actions Row */}
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={styles.actionBtnOutline}
                        onPress={() => openEditModal(ch)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="create-outline" size={15} color={THEME.colors.primary} />
                        <Text style={styles.actionBtnOutlineText}>Edit Station</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.actionBtnCalendar}
                        onPress={() => {
                          setSelectedChargerId(ch.id);
                          setActiveTab('calendar');
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="calendar-outline" size={15} color="#FFFFFF" />
                        <Text style={styles.actionBtnCalendarText}>Manage Slots</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })}

              {/* Guidance Box for new hosts */}
              <View style={styles.hostTipsCard}>
                <Ionicons name="bulb-outline" size={20} color={THEME.colors.solarAmber} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.hostTipsTitle}>Want to earn more?</Text>
                  <Text style={styles.hostTipsText}>
                    Adding a second charging socket or listing your office wallbox allows you to handle multiple EV drivers simultaneously.
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* TAB 2: CALENDAR & SLOTS */}
          {activeTab === 'calendar' && (
            <View>
              {/* Selected Station Pill */}
              <View style={styles.stationSelectRow}>
                <Text style={styles.stationSelectLabel}>SELECT STATION TO MANAGE:</Text>
                <View style={styles.stationPills}>
                  {chargers.map((ch) => (
                    <TouchableOpacity
                      key={ch.id}
                      style={[
                        styles.stationPill,
                        ch.id === activeCharger?.id && styles.stationPillActive,
                      ]}
                      onPress={() => setSelectedChargerId(ch.id)}
                    >
                      <Text
                        style={[
                          styles.stationPillText,
                          ch.id === activeCharger?.id && styles.stationPillTextActive,
                        ]}
                      >
                        {ch.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Calendar Grid Header */}
              <View style={styles.calendarHeader}>
                <View>
                  <Text style={styles.calendarTitle}>14-Day Availability Matrix</Text>
                  <Text style={styles.calendarSub}>
                    Tap any date to toggle block/unblock for scheduled maintenance or private events.
                  </Text>
                </View>
              </View>

              {/* 14-Day Date Grid */}
              <View style={styles.daysGrid}>
                {calendarDays.map((d) => {
                  const isBlocked = (activeCharger?.blockedDates || []).includes(d.isoDate);
                  return (
                    <TouchableOpacity
                      key={d.isoDate}
                      style={[
                        styles.dayBox,
                        isBlocked ? styles.dayBoxBlocked : styles.dayBoxAvailable,
                      ]}
                      onPress={() => handleToggleBlock(d.isoDate)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.dayBoxWeekday,
                          isBlocked ? styles.dayTextBlocked : styles.dayTextAvailable,
                        ]}
                      >
                        {d.dayName}
                      </Text>
                      <Text
                        style={[
                          styles.dayBoxNum,
                          isBlocked ? styles.dayTextBlocked : styles.dayTextAvailable,
                        ]}
                      >
                        {d.dayNum}
                      </Text>
                      <Text
                        style={[
                          styles.dayBoxMonth,
                          isBlocked ? styles.dayTextBlocked : styles.dayTextAvailable,
                        ]}
                      >
                        {d.monthName}
                      </Text>

                      <View
                        style={[
                          styles.statusTag,
                          isBlocked ? styles.statusTagBlocked : styles.statusTagAvailable,
                        ]}
                      >
                        <Ionicons
                          name={isBlocked ? 'lock-closed' : 'checkmark'}
                          size={10}
                          color="#FFFFFF"
                        />
                        <Text style={styles.statusTagText}>
                          {isBlocked ? 'BLOCKED' : 'OPEN'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Slots and Operating Hours Configuration */}
              <Text style={styles.sectionHeader}>OPERATING SLOTS & BUFFER CONFIGURATION</Text>
              <Card variant="elevated" style={styles.slotsCard}>
                {/* 24/7 Switch */}
                <View style={styles.slotOptionRow}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.slotOptionTitle}>24/7 Round-the-Clock Charging</Text>
                    <Text style={styles.slotOptionSub}>
                      Allow drivers to reserve slots during night and daytime off-peak hours
                    </Text>
                  </View>
                  <Switch
                    value={is24Hours}
                    onValueChange={setIs24Hours}
                    trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                    thumbColor={is24Hours ? THEME.colors.primary : '#94A3B8'}
                  />
                </View>

                {/* Buffer Selector */}
                <Text style={styles.bufferLabel}>BUFFER TIME BETWEEN CONSECUTIVE SESSIONS:</Text>
                <View style={styles.bufferRow}>
                  {[15, 30, 45].map((mins) => (
                    <TouchableOpacity
                      key={mins}
                      style={[
                        styles.bufferBtn,
                        bufferMinutes === mins && styles.bufferBtnActive,
                      ]}
                      onPress={() => setBufferMinutes(mins)}
                    >
                      <Ionicons
                        name="timer-outline"
                        size={14}
                        color={bufferMinutes === mins ? '#FFFFFF' : THEME.colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.bufferBtnText,
                          bufferMinutes === mins && styles.bufferBtnTextActive,
                        ]}
                      >
                        {mins} Minutes
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.bufferHint}>
                  Buffer gives the previous driver enough time to disconnect and drive out of the driveway before the next booking arrives.
                </Text>

                <Button
                  title="Update Availability Policy"
                  onPress={() =>
                    Alert.alert(
                      'Updated',
                      `Buffer set to ${bufferMinutes} mins. Operating schedule refreshed.`
                    )
                  }
                  variant="primary"
                  style={{ marginTop: 14 }}
                />
              </Card>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Edit Charger Modal */}
      <Modal
        visible={Boolean(editingCharger)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingCharger(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Station Details</Text>
              <TouchableOpacity onPress={() => setEditingCharger(null)}>
                <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 480 }}>
              <Input
                label="STATION NAME"
                value={editName}
                onChangeText={setEditName}
                placeholder="e.g. DHA Phase 5 Solar EV Bay"
              />

              <Stepper
                label="TARIFF (PKR / kWh)"
                value={editRatePkr}
                onChange={setEditRatePkr}
                min={40}
                max={150}
                step={5}
                prefix="₨ "
                unit="/ kWh"
              />

              <Stepper
                label="IDLE PARKING FEE (PKR / HR)"
                value={editIdleFeePkr}
                onChange={setEditIdleFeePkr}
                min={50}
                max={500}
                step={25}
                prefix="₨ "
                unit="/ hr"
              />

              <Input
                label="PARKING & DRIVEWAY INSTRUCTIONS"
                value={editParkingInfo}
                onChangeText={setEditParkingInfo}
                placeholder="e.g. Park on left side of porch. Cable provided."
                multiline
                numberOfLines={2}
              />

              {/* House Rules Manager */}
              <Text style={styles.rulesHeader}>HOUSE RULES ({editHouseRules.length})</Text>
              {editHouseRules.map((rule, idx) => (
                <View key={idx} style={styles.ruleItem}>
                  <Text style={styles.ruleItemText}>• {rule}</Text>
                  <TouchableOpacity onPress={() => handleRemoveRule(idx)}>
                    <Ionicons name="trash-outline" size={16} color={THEME.colors.error} />
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.addRuleRow}>
                <TextInput
                  style={styles.addRuleInput}
                  placeholder="Add custom rule (e.g. Ring bell on arrival)"
                  value={newRuleInput}
                  onChangeText={setNewRuleInput}
                />
                <TouchableOpacity style={styles.addRuleBtn} onPress={handleAddRule}>
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingCharger(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveEdit}>
                <Text style={styles.modalSaveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    maxWidth: 480,
  },
  responsiveShellTablet: {
    maxWidth: 640,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  pageSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.full,
    ...THEME.shadows.card,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.lg,
    padding: 4,
    marginHorizontal: 16,
    marginVertical: 10,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    gap: 6,
  },
  tabItemActive: {
    backgroundColor: '#FFFFFF',
    ...THEME.shadows.card,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textMuted,
  },
  tabTextActive: {
    color: THEME.colors.primary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 90,
  },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 14,
  },
  verificationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  verificationIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verificationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  verificationSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  chargerCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  chargerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  chargerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  miniSmartBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  miniSmartText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#92400E',
  },
  chargerAddress: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  switchWrap: {
    alignItems: 'flex-end',
    gap: 2,
  },
  switchLabel: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  switchOnline: {
    color: THEME.colors.primary,
  },
  switchPaused: {
    color: THEME.colors.textMuted,
  },
  specsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: THEME.radii.md,
    padding: 10,
    marginBottom: 10,
  },
  specBox: {
    alignItems: 'center',
  },
  specLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.textMuted,
  },
  specVal: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  specSub: {
    fontSize: 9,
    color: THEME.colors.textSecondary,
  },
  rulesSnippet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  rulesSnippetText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  actionBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 44,
  },
  actionBtnOutlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  actionBtnCalendar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.primary,
    minHeight: 44,
    ...THEME.shadows.card,
  },
  actionBtnCalendarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hostTipsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF9C3',
    padding: 14,
    borderRadius: THEME.radii.lg,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#FDE047',
  },
  hostTipsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#854D0E',
  },
  hostTipsText: {
    fontSize: 11,
    color: '#713F12',
    marginTop: 2,
    lineHeight: 15,
  },
  stationSelectRow: {
    marginBottom: 12,
  },
  stationSelectLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  stationPills: {
    flexDirection: 'row',
    gap: 8,
  },
  stationPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: 'center',
  },
  stationPillActive: {
    backgroundColor: THEME.colors.primaryDark,
    borderColor: THEME.colors.primaryDark,
  },
  stationPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  stationPillTextActive: {
    color: '#FFFFFF',
  },
  calendarHeader: {
    marginBottom: 12,
  },
  calendarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  calendarSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  dayBox: {
    width: '23%',
    borderRadius: THEME.radii.md,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
  },
  dayBoxAvailable: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  dayBoxBlocked: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  dayBoxWeekday: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  dayBoxNum: {
    fontSize: 18,
    fontWeight: '900',
    marginVertical: 2,
  },
  dayBoxMonth: {
    fontSize: 10,
    fontWeight: '600',
  },
  dayTextAvailable: {
    color: THEME.colors.primaryDark,
  },
  dayTextBlocked: {
    color: THEME.colors.error,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
    marginTop: 6,
  },
  statusTagAvailable: {
    backgroundColor: THEME.colors.primary,
  },
  statusTagBlocked: {
    backgroundColor: THEME.colors.error,
  },
  statusTagText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  slotsCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  slotOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
    marginBottom: 12,
  },
  slotOptionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  slotOptionSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  bufferLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  bufferRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  bufferBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  bufferBtnActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  bufferBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  bufferBtnTextActive: {
    color: '#FFFFFF',
  },
  bufferHint: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    lineHeight: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.radii.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  rulesHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    marginTop: 10,
    marginBottom: 6,
    letterSpacing: 0.6,
  },
  ruleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  ruleItemText: {
    fontSize: 12,
    color: THEME.colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  addRuleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 14,
  },
  addRuleInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
  },
  addRuleBtn: {
    backgroundColor: THEME.colors.primary,
    width: 38,
    height: 38,
    borderRadius: THEME.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
    paddingTop: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
