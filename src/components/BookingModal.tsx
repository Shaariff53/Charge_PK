import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HostCharger, EVVehicle, Booking, formatPaisa } from '../types';
import { THEME } from '../theme';

interface BookingModalProps {
  charger: HostCharger | null;
  vehicles: EVVehicle[];
  visible: boolean;
  onClose: () => void;
  onConfirmBooking: (booking: Booking) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  charger,
  vehicles,
  visible,
  onClose,
  onConfirmBooking,
}) => {
  if (!charger) return null;

  const [selectedVehicle, setSelectedVehicle] = useState<EVVehicle>(
    vehicles.find((v) => v.isDefault) || vehicles[0]
  );
  const [selectedDate, setSelectedDate] = useState<'Today' | 'Tomorrow' | 'In 2 Days'>('Today');
  const [selectedTime, setSelectedTime] = useState('18:00');
  const [durationHours, setDurationHours] = useState(2);
  const [isRecurring, setIsRecurring] = useState(false);

  // Energy Calculation: duration * powerKw (capped at vehicle battery capacity)
  const theoreticalEnergy = durationHours * charger.powerKw * 0.85; // 85% charging curve efficiency
  const estimatedKwh = Math.min(
    selectedVehicle?.batteryKwh || 60,
    +theoreticalEnergy.toFixed(1)
  );
  const totalCostPaisa = Math.round(estimatedKwh * charger.ratePerKwhPaisa);

  const handleConfirm = () => {
    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      chargerId: charger.id,
      chargerName: charger.name,
      hostId: charger.hostId,
      hostName: charger.hostName,
      address: charger.address,
      driverId: selectedVehicle?.userId || 'usr-901',
      vehicleId: selectedVehicle.id,
      vehicleName: `${selectedVehicle.make} ${selectedVehicle.model} (${selectedVehicle.plateNumber})`,
      date: selectedDate,
      startTime: selectedTime,
      endTime: `${parseInt(selectedTime.split(':')[0]) + durationHours}:00`,
      durationHours,
      estimatedKwh,
      ratePerKwhPaisa: charger.ratePerKwhPaisa,
      totalCostPaisa,
      status: 'pending',
      paymentMethod: 'raast',
      isRecurring,
      recurringDays: isRecurring ? ['Mon', 'Wed'] : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onConfirmBooking(newBooking);
    onClose();
    Alert.alert(
      'Booking Request Sent!',
      `Request sent to ${charger.hostName}. You will receive a notification once confirmed.`
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.sheetTitle}>Schedule EV Charging</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.scrollContent}>
            {/* Charger Info Pill */}
            <View style={styles.chargerPill}>
              <Ionicons name="flash" size={18} color="#059669" />
              <View style={styles.chargerTextGroup}>
                <Text style={styles.pillTitle}>{charger.name}</Text>
                <Text style={styles.pillSub}>{charger.powerKw}kW · {formatPaisa(charger.ratePerKwhPaisa)}/kWh</Text>
              </View>
            </View>

            {/* Select Vehicle */}
            <Text style={styles.sectionHeading}>SELECT YOUR EV</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vehicleRow}>
              {vehicles.map((v) => (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.vehicleChip, selectedVehicle?.id === v.id && styles.activeVehicleChip]}
                  onPress={() => setSelectedVehicle(v)}
                >
                  <Ionicons
                    name="car-sport"
                    size={16}
                    color={selectedVehicle?.id === v.id ? '#059669' : '#6b7280'}
                  />
                  <Text style={[styles.vehicleText, selectedVehicle?.id === v.id && styles.activeVehicleText]}>
                    {v.make} {v.model}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Select Date */}
            <Text style={styles.sectionHeading}>DATE</Text>
            <View style={styles.dateRow}>
              {(['Today', 'Tomorrow', 'In 2 Days'] as const).map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.dateChip, selectedDate === d && styles.activeDateChip]}
                  onPress={() => setSelectedDate(d)}
                >
                  <Text style={[styles.dateText, selectedDate === d && styles.activeDateText]}>
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Select Start Time */}
            <Text style={styles.sectionHeading}>START TIME</Text>
            <View style={styles.timeRow}>
              {['10:00', '14:00', '18:00', '21:00'].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.timeChip, selectedTime === t && styles.activeTimeChip]}
                  onPress={() => setSelectedTime(t)}
                >
                  <Text style={[styles.timeText, selectedTime === t && styles.activeTimeText]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Duration Slider / Buttons */}
            <Text style={styles.sectionHeading}>CHARGING DURATION</Text>
            <View style={styles.durationRow}>
              {[1, 2, 3, 4].map((hrs) => (
                <TouchableOpacity
                  key={hrs}
                  style={[styles.durationChip, durationHours === hrs && styles.activeDurationChip]}
                  onPress={() => setDurationHours(hrs)}
                >
                  <Text style={[styles.durationText, durationHours === hrs && styles.activeDurationText]}>
                    {hrs} {hrs === 1 ? 'hour' : 'hours'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Recurring Toggle */}
            <View style={styles.recurringToggle}>
              <View style={styles.recurringInfo}>
                <Text style={styles.recTitle}>Repeat Weekly (Regular Booking)</Text>
                <Text style={styles.recSub}>Automatically reserve this slot every week</Text>
              </View>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: '#d1d5db', true: '#a7f3d0' }}
                thumbColor={isRecurring ? '#059669' : '#9ca3af'}
              />
            </View>

            {/* Select Payment Method */}
            <Text style={styles.sectionHeading}>PAYMENT METHOD</Text>
            <View style={styles.paymentMethodRow}>
              {['JazzCash', 'Easypaisa', 'Raast', 'Card'].map((pm) => (
                <View key={pm} style={styles.paymentMethodChip}>
                  <Ionicons name="wallet-outline" size={14} color={THEME.colors.primary} />
                  <Text style={styles.paymentMethodText}>{pm}</Text>
                </View>
              ))}
            </View>

            {/* Estimate Summary Box */}
            <View style={styles.summaryBox}>
              <View style={styles.summaryRow}>
                <Text style={styles.sumLabel}>Estimated Energy</Text>
                <Text style={styles.sumVal}>~{estimatedKwh} kWh</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.sumLabel}>Host Tariff</Text>
                <Text style={styles.sumVal}>{formatPaisa(charger.ratePerKwhPaisa)} / kWh</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Estimated Total</Text>
                <Text style={styles.totalVal}>{formatPaisa(totalCostPaisa)}</Text>
              </View>
            </View>

            {/* Confirm Button */}
            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
              <Text style={styles.confirmText}>Send Booking Request</Text>
            </TouchableOpacity>
          </ScrollView>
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
    maxHeight: '90%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingVertical: 16,
    gap: 12,
  },
  chargerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ecfdf5',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  chargerTextGroup: {
    flex: 1,
  },
  pillTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065f46',
  },
  pillSub: {
    fontSize: 12,
    color: '#047857',
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.5,
    marginTop: 8,
  },
  vehicleRow: {
    gap: 8,
  },
  vehicleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  activeVehicleChip: {
    backgroundColor: '#ecfdf5',
    borderColor: '#059669',
  },
  vehicleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
  },
  activeVehicleText: {
    color: '#059669',
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
  },
  activeDateChip: {
    backgroundColor: '#059669',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  activeDateText: {
    color: '#ffffff',
  },
  timeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  timeChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
  },
  activeTimeChip: {
    backgroundColor: '#059669',
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  activeTimeText: {
    color: '#ffffff',
  },
  durationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
  },
  activeDurationChip: {
    backgroundColor: '#059669',
  },
  durationText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4b5563',
  },
  activeDurationText: {
    color: '#ffffff',
  },
  recurringToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
  },
  recurringInfo: {
    flex: 1,
    paddingRight: 10,
  },
  recTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  recSub: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  summaryBox: {
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 14,
    gap: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sumLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  sumVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 8,
    marginTop: 2,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  totalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#059669',
  },
  confirmBtn: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  paymentMethodRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 4,
  },
  paymentMethodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  paymentMethodText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
  },
});
