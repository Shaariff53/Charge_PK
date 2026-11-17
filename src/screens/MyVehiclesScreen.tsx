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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EVVehicle, ChargerConnectorType } from '../types';

interface MyVehiclesScreenProps {
  vehicles: EVVehicle[];
  onAddVehicle: (newVehicle: EVVehicle) => void;
  onSetDefault: (vehicleId: string) => void;
}

export const MyVehiclesScreen: React.FC<MyVehiclesScreenProps> = ({
  vehicles,
  onAddVehicle,
  onSetDefault,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [batteryKwh, setBatteryKwh] = useState('60');
  const [plateNumber, setPlateNumber] = useState('');
  const [connectorType, setConnectorType] = useState<ChargerConnectorType>('CCS 2');

  const handleSaveVehicle = () => {
    if (!make.trim() || !model.trim() || !plateNumber.trim()) {
      Alert.alert('Required Fields', 'Please fill in make, model, and registration plate.');
      return;
    }

    const newVeh: EVVehicle = {
      id: `veh-${Date.now()}`,
      userId: 'usr-901',
      make: make.trim(),
      model: model.trim(),
      batteryKwh: parseFloat(batteryKwh) || 50,
      connectorType,
      plateNumber: plateNumber.trim().toUpperCase(),
      isDefault: vehicles.length === 0,
      estimatedRangeKm: Math.round((parseFloat(batteryKwh) || 50) * 6.5),
      createdAt: new Date().toISOString(),
    };

    onAddVehicle(newVeh);
    setMake('');
    setModel('');
    setPlateNumber('');
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.heading}>My EV Garage</Text>
          <Text style={styles.subheading}>Manage your vehicles and charging profiles</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={18} color="#ffffff" />
          <Text style={styles.addBtnText}>Add EV</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {vehicles.map((v) => (
          <View key={v.id} style={styles.vehicleCard}>
            <View style={styles.cardTop}>
              <View style={styles.vehicleTitleArea}>
                <Text style={styles.vehicleName}>{v.make} {v.model}</Text>
                <View style={styles.plateTag}>
                  <Text style={styles.plateText}>{v.plateNumber}</Text>
                </View>
              </View>

              {v.isDefault ? (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultText}>PRIMARY</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.setDefaultBtn}
                  onPress={() => onSetDefault(v.id)}
                >
                  <Text style={styles.setDefaultText}>Set Primary</Text>
                </TouchableOpacity>
              )}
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
        ))}
      </ScrollView>

      {/* Add Vehicle Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Electric Vehicle</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              <Text style={styles.inputLabel}>MAKE / BRAND</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. BYD, Deepal, MG, Tesla, Audi"
                placeholderTextColor="#9ca3af"
                value={make}
                onChangeText={setMake}
              />

              <Text style={styles.inputLabel}>MODEL</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Atto 3, S07, ZS EV, Model Y"
                placeholderTextColor="#9ca3af"
                value={model}
                onChangeText={setModel}
              />

              <Text style={styles.inputLabel}>BATTERY SIZE (kWh)</Text>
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

              <Text style={styles.inputLabel}>CHARGING CONNECTOR</Text>
              <View style={styles.connectorOptions}>
                {(['CCS 2', 'Type 2', 'CHAdeMO'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typeButton, connectorType === type && styles.activeTypeBtn]}
                    onPress={() => setConnectorType(type)}
                  >
                    <Text style={[styles.typeText, connectorType === type && styles.activeTypeText]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveVehicle}>
                <Text style={styles.saveBtnText}>Save Vehicle</Text>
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
  },
  setDefaultText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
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
    maxHeight: '85%',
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
  formScroll: {
    gap: 12,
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
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
