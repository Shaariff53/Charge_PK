import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EVVehicle, ChargerConnectorType } from '@/types';
import { THEME } from '@/theme';
import { EmptyState, Skeleton } from '@/components/ui';
import { AppHaptics } from '@/utils/haptics';

interface MyVehiclesScreenProps {
  vehicles: EVVehicle[];
  onAddVehicle: (newVehicle: EVVehicle) => void;
  onEditVehicle?: (vehicle: EVVehicle) => void;
  onDeleteVehicle?: (vehicleId: string) => void;
  onSetDefault: (vehicleId: string) => void;
  isLoading?: boolean;
  onRefresh?: () => Promise<any> | void;
  isRefreshing?: boolean;
}

export const MyVehiclesScreen: React.FC<MyVehiclesScreenProps> = ({
  vehicles,
  onAddVehicle,
  onEditVehicle,
  onDeleteVehicle,
  onSetDefault,
  isLoading = false,
  onRefresh,
  isRefreshing = false,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [batteryKwh, setBatteryKwh] = useState('60');
  const [plateNumber, setPlateNumber] = useState('');
  const [connectorType, setConnectorType] = useState<ChargerConnectorType>('CCS 2');

  const popularModels = [
    { make: 'BYD', model: 'Atto 3', battery: '60.5', connector: 'CCS 2' as const },
    { make: 'Deepal', model: 'S07', battery: '66.8', connector: 'CCS 2' as const },
    { make: 'MG', model: 'MG4 EV', battery: '51.0', connector: 'CCS 2' as const },
    { make: 'Honri', model: 'VE 2.0', battery: '18.5', connector: 'Type 2' as const },
    { make: 'Audi', model: 'e-tron 55', battery: '95.0', connector: 'CCS 2' as const },
  ];

  const handleOpenAdd = () => {
    setEditingVehicleId(null);
    setMake('');
    setModel('');
    setBatteryKwh('60');
    setPlateNumber('');
    setConnectorType('CCS 2');
    setModalVisible(true);
  };

  const handleOpenEdit = (v: EVVehicle) => {
    setEditingVehicleId(v.id);
    setMake(v.make);
    setModel(v.model);
    setBatteryKwh(v.batteryKwh.toString());
    setPlateNumber(v.plateNumber);
    setConnectorType(v.connectorType);
    setModalVisible(true);
  };

  const handleApplyPreset = (p: typeof popularModels[0]) => {
    setMake(p.make);
    setModel(p.model);
    setBatteryKwh(p.battery);
    setConnectorType(p.connector);
  };

  const handleSaveVehicle = () => {
    if (!make.trim() || !model.trim() || !plateNumber.trim()) {
      Alert.alert('Required Fields', 'Please fill in make, model, and registration plate.');
      return;
    }

    const capacity = parseFloat(batteryKwh) || 50;

    if (editingVehicleId && onEditVehicle) {
      const existing = vehicles.find((v) => v.id === editingVehicleId);
      if (existing) {
        onEditVehicle({
          ...existing,
          make: make.trim(),
          model: model.trim(),
          batteryKwh: capacity,
          connectorType,
          plateNumber: plateNumber.trim().toUpperCase(),
          estimatedRangeKm: Math.round(capacity * 6.5),
          updatedAt: new Date().toISOString(),
        });
      }
    } else {
      const newVeh: EVVehicle = {
        id: `veh-${Date.now()}`,
        userId: 'usr-901',
        make: make.trim(),
        model: model.trim(),
        batteryKwh: capacity,
        connectorType,
        plateNumber: plateNumber.trim().toUpperCase(),
        isDefault: vehicles.length === 0,
        estimatedRangeKm: Math.round(capacity * 6.5),
        createdAt: new Date().toISOString(),
      };
      onAddVehicle(newVeh);
    }

    setModalVisible(false);
  };

  const handleDelete = (v: EVVehicle) => {
    Alert.alert(
      'Remove Vehicle',
      `Are you sure you want to remove ${v.make} ${v.model} (${v.plateNumber}) from your garage?`,
      [
        { text: 'Keep Vehicle', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => onDeleteVehicle && onDeleteVehicle(v.id),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.heading}>My EV Garage</Text>
          <Text style={styles.subheading}>Manage your vehicles & charging port profiles</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={handleOpenAdd}
          accessibilityRole="button"
          accessibilityLabel="Add New EV"
        >
          <Ionicons name="add" size={18} color="#ffffff" />
          <Text style={styles.addBtnText}>Add EV</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                AppHaptics.impactLight();
                onRefresh();
              }}
              colors={[THEME.colors.primary]}
              tintColor={THEME.colors.primary}
            />
          ) : undefined
        }
      >
        {isLoading && vehicles.length === 0 ? (
          <View style={{ gap: 14 }}>
            {[1, 2].map((k) => (
              <View key={k} style={styles.vehicleCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <Skeleton width="45%" height={20} />
                  <Skeleton width="25%" height={20} borderRadius={12} />
                </View>
                <Skeleton width="60%" height={14} style={{ marginBottom: 10 }} />
                <Skeleton width="100%" height={60} />
              </View>
            ))}
          </View>
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon="car-sport-outline"
            title="Your Garage is Empty"
            description="Add your electric vehicle to automatically filter compatible charging stations in Lahore, Karachi, and Islamabad."
            actionLabel="Add Your First EV"
            onAction={handleOpenAdd}
          />
        ) : (
          vehicles.map((v) => (
            <View key={v.id} style={styles.vehicleCard}>
              <View style={styles.cardTop}>
                <View style={styles.vehicleTitleArea}>
                  <Text style={styles.vehicleName}>
                    {v.make} {v.model}
                  </Text>
                  <View style={styles.plateTag}>
                    <Text style={styles.plateText}>{v.plateNumber}</Text>
                  </View>
                </View>

                <View style={styles.topActions}>
                  {v.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>PRIMARY</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.setDefaultBtn}
                      onPress={() => onSetDefault(v.id)}
                      accessibilityRole="button"
                    >
                      <Text style={styles.setDefaultText}>Set Primary</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => handleOpenEdit(v)}
                    accessibilityRole="button"
                    accessibilityLabel="Edit vehicle"
                  >
                    <Ionicons name="pencil" size={16} color={THEME.colors.textMuted} />
                  </TouchableOpacity>

                  {vehicles.length > 1 && (
                    <TouchableOpacity
                      style={styles.iconActionBtn}
                      onPress={() => handleDelete(v)}
                      accessibilityRole="button"
                      accessibilityLabel="Delete vehicle"
                    >
                      <Ionicons name="trash-outline" size={16} color={THEME.colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Spec Badges */}
              <View style={styles.specsRow}>
                <View style={styles.specBox}>
                  <Ionicons name="battery-full" size={16} color="#059669" />
                  <Text style={styles.specVal}>{v.batteryKwh} kWh</Text>
                  <Text style={styles.specLbl}>Capacity</Text>
                </View>
                <View style={styles.specBox}>
                  <Ionicons name="flash-outline" size={16} color="#0284c7" />
                  <Text style={styles.specVal}>{v.connectorType}</Text>
                  <Text style={styles.specLbl}>Port Type</Text>
                </View>
                <View style={styles.specBox}>
                  <Ionicons name="speedometer-outline" size={16} color="#d97706" />
                  <Text style={styles.specVal}>~{v.estimatedRangeKm} km</Text>
                  <Text style={styles.specLbl}>Est. Range</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add / Edit Vehicle Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingVehicleId ? 'Edit Vehicle Profile' : 'Add Electric Vehicle'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
              {/* Popular Presets */}
              {!editingVehicleId && (
                <>
                  <Text style={styles.inputLabel}>QUICK PRESETS (PAKISTAN EV CATALOG)</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.presetsRow}
                  >
                    {popularModels.map((p) => (
                      <TouchableOpacity
                        key={p.model}
                        style={styles.presetChip}
                        onPress={() => handleApplyPreset(p)}
                      >
                        <Text style={styles.presetText}>
                          {p.make} {p.model}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              <Text style={styles.inputLabel}>MANUFACTURER / MAKE</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. BYD, Deepal, MG, Tesla"
                placeholderTextColor="#9ca3af"
                value={make}
                onChangeText={setMake}
              />

              <Text style={styles.inputLabel}>VEHICLE MODEL</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Atto 3, S07, 4 EV, Model Y"
                placeholderTextColor="#9ca3af"
                value={model}
                onChangeText={setModel}
              />

              <Text style={styles.inputLabel}>BATTERY CAPACITY (KWH)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 60.5"
                keyboardType="numeric"
                placeholderTextColor="#9ca3af"
                value={batteryKwh}
                onChangeText={setBatteryKwh}
              />

              <Text style={styles.inputLabel}>REGISTRATION NUMBER</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. LEA-24-9102"
                placeholderTextColor="#9ca3af"
                value={plateNumber}
                onChangeText={setPlateNumber}
                autoCapitalize="characters"
              />

              <Text style={styles.inputLabel}>CHARGING CONNECTOR PORT</Text>
              <View style={styles.connectorOptions}>
                {(['CCS 2', 'Type 2', 'GB/T', 'CHAdeMO'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typeButton, connectorType === type && styles.activeTypeBtn]}
                    onPress={() => setConnectorType(type)}
                  >
                    <Text
                      style={[styles.typeText, connectorType === type && styles.activeTypeText]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveVehicle}>
                <Text style={styles.saveBtnText}>
                  {editingVehicleId ? 'Update Vehicle' : 'Save to Garage'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  subheading: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    minHeight: 44,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  vehicleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  vehicleTitleArea: {
    gap: 4,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  plateTag: {
    backgroundColor: '#f3f4f6',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  plateText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
    letterSpacing: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  defaultBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  defaultText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  setDefaultBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 36,
    justifyContent: 'center',
  },
  setDefaultText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
  },
  iconActionBtn: {
    padding: 6,
    minHeight: 36,
    minWidth: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specsRow: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    justifyContent: 'space-around',
  },
  specBox: {
    alignItems: 'center',
    gap: 2,
  },
  specVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    marginTop: 4,
  },
  specLbl: {
    fontSize: 10,
    color: '#9ca3af',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  modalCloseBtn: {
    padding: 6,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    gap: 12,
  },
  presetsRow: {
    gap: 8,
    marginVertical: 6,
  },
  presetChip: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6b7280',
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    minHeight: 44,
  },
  connectorOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minHeight: 44,
    justifyContent: 'center',
  },
  activeTypeBtn: {
    backgroundColor: '#ecfdf5',
    borderColor: '#059669',
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
  },
  activeTypeText: {
    color: '#059669',
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
    minHeight: 48,
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
