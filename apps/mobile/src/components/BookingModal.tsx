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
import { HostCharger, EVVehicle, Booking, PaymentMethod, formatPaisa } from '@/types';
import { THEME } from '@/theme';
import { ENV } from '@/config/env';
import { Badge } from './ui';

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

  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];
  const [selectedVehicle, setSelectedVehicle] = useState<EVVehicle>(defaultVehicle);
  const [selectedDate, setSelectedDate] = useState<'Today' | 'Tomorrow' | 'Day After'>('Today');
  const [selectedTime, setSelectedTime] = useState<string>('18:00');
  const [durationHours, setDurationHours] = useState<number>(2);
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('raast');
  const [showRaastQrModal, setShowRaastQrModal] = useState<boolean>(false);

  // Time slot generator with Asia/Karachi time & buffer awareness
  const getAvailableSlots = () => {
    const slots = [
      { time: '08:00', label: '08:00 AM' },
      { time: '10:00', label: '10:00 AM' },
      { time: '12:00', label: '12:00 PM' },
      { time: '14:00', label: '02:00 PM' },
      { time: '16:00', label: '04:00 PM' },
      { time: '18:00', label: '06:00 PM' },
      { time: '20:00', label: '08:00 PM' },
      { time: '22:00', label: '10:00 PM' },
    ];

    // Current hour in Asia/Karachi
    let currentHourKpt = 0;
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Karachi',
        hour: 'numeric',
        hour12: false,
      });
      currentHourKpt = parseInt(formatter.format(new Date()), 10);
    } catch {
      currentHourKpt = (new Date().getUTCHours() + 5) % 24;
    }

    return slots.map((s) => {
      const slotHour = parseInt(s.time.split(':')[0], 10);
      const isPast = selectedDate === 'Today' && slotHour <= currentHourKpt;
      // Mock overlap: 14:00 is occupied by another booking
      const isBooked = s.time === '14:00';
      return {
        ...s,
        disabled: isPast || isBooked,
        reason: isPast ? 'Past slot' : isBooked ? 'Booked' : undefined,
      };
    });
  };

  const slots = getAvailableSlots();

  // Ensure selectedTime does not remain stuck on a disabled slot
  const effectiveTime = slots.find((s) => s.time === selectedTime && !s.disabled)
    ? selectedTime
    : slots.find((s) => !s.disabled)?.time || '08:00';

  // Energy Calculation: duration * powerKw * 0.85 efficiency, capped at vehicle battery
  const vehicleBattery = selectedVehicle?.batteryKwh || 60;
  const theoreticalEnergy = +(durationHours * charger.powerKw * 0.85).toFixed(1);
  const estimatedKwh = Math.min(vehicleBattery, theoreticalEnergy);

  // Integer Paisa Price Calculation with centralized commission
  const commissionPercent = Math.round(ENV.COMMISSION_RATE * 100);
  const chargerFeePaisa = Math.round(estimatedKwh * charger.ratePerKwhPaisa);
  const platformFeePaisa = Math.round(chargerFeePaisa * ENV.COMMISSION_RATE);
  const totalCostPaisa = chargerFeePaisa + platformFeePaisa;

  const handleConfirm = () => {
    const startH = parseInt(effectiveTime.split(':')[0], 10);
    const endH = (startH + durationHours) % 24;
    const endTime = `${endH.toString().padStart(2, '0')}:00`;

    const isInstant = !!charger.instantBook;
    const generatedGateCode = `PK-${Math.floor(1000 + Math.random() * 9000)}`;

    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      chargerId: charger.id,
      chargerName: charger.name,
      hostId: charger.hostId,
      hostName: charger.hostName,
      address: charger.address,
      exactAddress: isInstant ? `House 42-B, Street 14, ${charger.address}` : undefined,
      gateCode: isInstant ? generatedGateCode : undefined,
      accessInstructions: isInstant ? charger.parkingInfo : undefined,
      driverId: selectedVehicle?.userId || 'usr-901',
      vehicleId: selectedVehicle?.id || 'veh-default',
      vehicleName: selectedVehicle
        ? `${selectedVehicle.make} ${selectedVehicle.model} (${selectedVehicle.plateNumber})`
        : 'EV Vehicle',
      date: selectedDate,
      startTime: selectedTime,
      endTime,
      durationHours,
      estimatedKwh,
      ratePerKwhPaisa: charger.ratePerKwhPaisa,
      chargerFeePaisa,
      platformFeePaisa,
      totalCostPaisa,
      status: isInstant ? 'approved' : 'pending',
      paymentMethod: selectedPayment,
      isRecurring,
      recurringDays: isRecurring ? ['Mon', 'Wed'] : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onConfirmBooking(newBooking);
    onClose();

    if (isInstant) {
      Alert.alert(
        'Instant Booking Confirmed!',
        `Your charging slot at ${charger.name} is confirmed! Gate PIN #${generatedGateCode} and exact directions are now unlocked.`
      );
    } else {
      Alert.alert(
        'Booking Request Submitted!',
        `Your request has been routed to ${charger.hostName}. Once approved, the exact house number, gate passcode, and navigation route will be unlocked.`
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.sheetTitle}>Schedule EV Charging</Text>
              <Text style={styles.sheetSub}>Direct booking reservation via Raast</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityRole="button">
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.scrollContent}>
            {/* Charger Info Pill */}
            <View style={styles.chargerPill}>
              <Ionicons name="flash" size={18} color="#059669" />
              <View style={styles.chargerTextGroup}>
                <Text style={styles.pillTitle}>{charger.name}</Text>
                <Text style={styles.pillSub}>
                  {charger.powerKw}kW {charger.connectorType} · {formatPaisa(charger.ratePerKwhPaisa)}/kWh
                </Text>
              </View>
              {charger.isSolarNetMetered && (
                <Badge variant="solar" solarPercentage={charger.solarPercentage || 85} />
              )}
            </View>

            {/* Select Vehicle */}
            <Text style={styles.sectionHeading}>SELECT VEHICLE</Text>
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
                  <View>
                    <Text style={[styles.vehicleText, selectedVehicle?.id === v.id && styles.activeVehicleText]}>
                      {v.make} {v.model}
                    </Text>
                    <Text style={styles.vehiclePlate}>{v.plateNumber}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Select Date */}
            <Text style={styles.sectionHeading}>DATE</Text>
            <View style={styles.dateRow}>
              {(['Today', 'Tomorrow', 'Day After'] as const).map((d) => (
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

            {/* Select Slot with no-past and buffer rules */}
            <Text style={styles.sectionHeading}>SELECT TIME SLOT (PKT)</Text>
            <View style={styles.slotsGrid}>
              {slots.map((s) => (
                <TouchableOpacity
                  key={s.time}
                  disabled={s.disabled}
                  style={[
                    styles.slotChip,
                    selectedTime === s.time && styles.activeSlotChip,
                    s.disabled && styles.disabledSlotChip,
                  ]}
                  onPress={() => setSelectedTime(s.time)}
                >
                  <Text
                    style={[
                      styles.slotText,
                      selectedTime === s.time && styles.activeSlotText,
                      s.disabled && styles.disabledSlotText,
                    ]}
                  >
                    {s.label}
                  </Text>
                  {s.reason && <Text style={styles.slotReason}>{s.reason}</Text>}
                </TouchableOpacity>
              ))}
            </View>

            {/* Duration Selector */}
            <Text style={styles.sectionHeading}>CHARGING DURATION</Text>
            <View style={styles.durationRow}>
              {[1, 2, 3, 4].map((hrs) => (
                <TouchableOpacity
                  key={hrs}
                  style={[styles.durationChip, durationHours === hrs && styles.activeDurationChip]}
                  onPress={() => setDurationHours(hrs)}
                >
                  <Text
                    style={[styles.durationText, durationHours === hrs && styles.activeDurationText]}
                  >
                    {hrs} {hrs === 1 ? 'hr' : 'hrs'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Recurring Toggle */}
            <View style={styles.recurringToggle}>
              <View style={styles.recurringInfo}>
                <Text style={styles.recTitle}>Repeat Weekly (Regular Slot)</Text>
                <Text style={styles.recSub}>Automatically book this slot every week</Text>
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
              {[
                { id: 'raast' as PaymentMethod, label: 'Raast Pay', icon: 'qr-code' },
                { id: 'jazzcash' as PaymentMethod, label: 'JazzCash', icon: 'wallet-outline' },
                { id: 'easypaisa' as PaymentMethod, label: 'Easypaisa', icon: 'phone-portrait-outline' },
                { id: 'card' as PaymentMethod, label: 'Debit/Credit', icon: 'card-outline' },
              ].map((pm) => (
                <TouchableOpacity
                  key={pm.id}
                  style={[
                    styles.paymentMethodChip,
                    selectedPayment === pm.id && styles.activePaymentChip,
                  ]}
                  onPress={() => {
                    setSelectedPayment(pm.id);
                    if (pm.id === 'raast') {
                      setShowRaastQrModal(true);
                    }
                  }}
                >
                  <Ionicons
                    name={pm.icon as any}
                    size={16}
                    color={selectedPayment === pm.id ? '#059669' : '#6b7280'}
                  />
                  <Text
                    style={[
                      styles.paymentMethodText,
                      selectedPayment === pm.id && styles.activePaymentText,
                    ]}
                  >
                    {pm.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Transparent Paisa Price Breakdown */}
            <View style={styles.summaryBox}>
              <Text style={styles.summaryHeader}>TRANSPARENT PRICE BREAKDOWN</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.sumLabel}>
                  Estimated Energy ({estimatedKwh} kWh @ {formatPaisa(charger.ratePerKwhPaisa)})
                </Text>
                <Text style={styles.sumVal}>{formatPaisa(chargerFeePaisa)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.sumLabel}>Platform Service & Insurance ({commissionPercent}%)</Text>
                <Text style={styles.sumVal}>{formatPaisa(platformFeePaisa)}</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Payable</Text>
                <Text style={styles.totalVal}>{formatPaisa(totalCostPaisa)}</Text>
              </View>
            </View>

            {/* Cancellation Policy Text */}
            <View style={styles.policyCard}>
              <Ionicons name="information-circle-outline" size={16} color="#475569" />
              <Text style={styles.policyText}>
                <Text style={{ fontWeight: '700' }}>Cancellation Policy:</Text> 100% full refund if cancelled up to 2 hours before the start time. 50% refund if cancelled within 2 hours. Non-refundable after the slot begins.
              </Text>
            </View>

            {/* Confirm CTA */}
            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
              <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.confirmText}>Confirm & Reserve Slot</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>

      {/* Raast QR Modal Preview */}
      <Modal visible={showRaastQrModal} animationType="fade" transparent>
        <View style={styles.raastBackdrop}>
          <View style={styles.raastCard}>
            <View style={styles.raastHeader}>
              <Text style={styles.raastTitle}>State Bank Raast Instant Pay</Text>
              <TouchableOpacity onPress={() => setShowRaastQrModal(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.raastSub}>
              Scan with any Pakistani banking app (HBL, Meezan, Nayapay, SadaPay). Zero transaction fees.
            </Text>

            <View style={styles.qrCanvas}>
              <Ionicons name="qr-code-outline" size={130} color={THEME.colors.primaryDark} />
              <Text style={styles.qrIban}>Raast ID: chargepk.pay@raast</Text>
              <Text style={styles.qrAmount}>Amount: {formatPaisa(totalCostPaisa)}</Text>
            </View>

            <TouchableOpacity
              style={styles.raastDoneBtn}
              onPress={() => setShowRaastQrModal(false)}
            >
              <Text style={styles.raastDoneText}>Ready to Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    maxHeight: '92%',
    paddingBottom: 24,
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
  sheetSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingVertical: 14,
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
    fontSize: 11,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.8,
    marginTop: 8,
  },
  vehicleRow: {
    gap: 10,
  },
  vehicleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minHeight: 44,
  },
  activeVehicleChip: {
    backgroundColor: '#ecfdf5',
    borderColor: '#059669',
  },
  vehicleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  activeVehicleText: {
    color: '#059669',
  },
  vehiclePlate: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 1,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateChip: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  activeDateChip: {
    backgroundColor: '#059669',
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4b5563',
  },
  activeDateText: {
    color: '#ffffff',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    width: '23%',
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minHeight: 44,
    justifyContent: 'center',
  },
  activeSlotChip: {
    backgroundColor: '#059669',
    borderColor: '#047857',
  },
  disabledSlotChip: {
    backgroundColor: '#e2e8f0',
    opacity: 0.6,
  },
  slotText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  activeSlotText: {
    color: '#FFFFFF',
  },
  disabledSlotText: {
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  slotReason: {
    fontSize: 9,
    color: '#ef4444',
    marginTop: 2,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  activeDurationChip: {
    backgroundColor: '#059669',
  },
  durationText: {
    fontSize: 13,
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
    marginTop: 4,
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
  paymentMethodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  paymentMethodChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minHeight: 44,
  },
  activePaymentChip: {
    backgroundColor: '#ecfdf5',
    borderColor: '#059669',
  },
  paymentMethodText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4b5563',
  },
  activePaymentText: {
    color: '#065f46',
  },
  summaryBox: {
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 14,
    gap: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  summaryHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sumLabel: {
    fontSize: 12,
    color: '#6b7280',
    flex: 1,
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
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  totalVal: {
    fontSize: 17,
    fontWeight: '900',
    color: '#059669',
  },
  policyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 10,
  },
  policyText: {
    flex: 1,
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 6,
    marginBottom: 16,
    minHeight: 48,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  raastBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  raastCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  raastHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  raastTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  raastSub: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginVertical: 10,
    lineHeight: 16,
  },
  qrCanvas: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    width: '100%',
    marginVertical: 10,
  },
  qrIban: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
    marginTop: 8,
  },
  qrAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
    marginTop: 4,
  },
  raastDoneBtn: {
    backgroundColor: '#059669',
    width: '100%',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    minHeight: 44,
  },
  raastDoneText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
