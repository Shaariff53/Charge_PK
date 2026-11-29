import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { DisputeReason } from '@/types';
import { useCreateDispute } from '@/hooks/useDisputes';
import { AppHaptics } from '@/utils/haptics';
import { CONTACT } from '@/config/contact';

interface ReportDisputeModalProps {
  visible: boolean;
  onClose: () => void;
  bookingId?: string;
  chargerId?: string;
  stationName?: string;
}

const REASONS: { key: DisputeReason; label: string; icon: any }[] = [
  { key: 'ice_blocking_bay', label: 'ICE (Petrol) Car Blocking Bay', icon: 'car' },
  { key: 'charger_broken_power_cut', label: 'Hardware Broken / Power Cut', icon: 'flash-off' },
  { key: 'host_unavailable_access_denied', label: 'Host Unavailable / Gate Denied', icon: 'key' },
  { key: 'overstay_bay_blocked', label: 'Previous EV Overstaying', icon: 'time' },
  { key: 'billing_paisa_discrepancy', label: 'Billing / Tariff Discrepancy', icon: 'receipt' },
  { key: 'safety_hazard_cable_damage', label: 'Damaged Cable / Safety Hazard', icon: 'warning' },
  { key: 'other', label: 'Other Operational Issue', icon: 'help-circle' },
];

export const ReportDisputeModal: React.FC<ReportDisputeModalProps> = ({
  visible,
  onClose,
  bookingId,
  chargerId,
  stationName,
}) => {
  const [selectedReason, setSelectedReason] = useState<DisputeReason>('ice_blocking_bay');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState(CONTACT.whatsappNumber);
  const [photos, setPhotos] = useState<string[]>([
    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=400',
  ]);

  const createDisputeMutation = useCreateDispute();

  const handleAddPhoto = () => {
    AppHaptics.impactLight();
    // Simulate attaching camera photo
    setPhotos([...photos, 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400']);
  };

  const handleRemovePhoto = (index: number) => {
    AppHaptics.impactLight();
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Details Required', 'Please provide a brief description of the issue.');
      return;
    }

    try {
      AppHaptics.success();
      const res = await createDisputeMutation.mutateAsync({
        bookingId,
        chargerId,
        reason: selectedReason,
        description: description.trim(),
        photos,
        contactPhone: phone,
      });

      Alert.alert(
        'Dispute Ticket Submitted',
        `Your dispute ticket #${res.id} has been opened. Our Lahore operations desk is investigating with the host. If eligible, your payment is protected.`
      );
      onClose();
      setDescription('');
    } catch {
      AppHaptics.error();
      Alert.alert('Error', 'Could not submit dispute report.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Report an Issue / Dispute</Text>
              <Text style={styles.subtitle}>
                {stationName || (bookingId ? `Booking #${bookingId}` : 'Station Dispute Desk')}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            {/* Reason selector */}
            <Text style={styles.fieldLabel}>SELECT DISPUTE REASON:</Text>
            {REASONS.map((r) => {
              const isSelected = selectedReason === r.key;
              return (
                <TouchableOpacity
                  key={r.key}
                  style={[styles.reasonCard, isSelected && styles.reasonCardActive]}
                  onPress={() => {
                    AppHaptics.selection();
                    setSelectedReason(r.key);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={r.icon}
                    size={18}
                    color={isSelected ? THEME.colors.primary : THEME.colors.textSecondary}
                  />
                  <Text style={[styles.reasonText, isSelected && styles.reasonTextActive]}>
                    {r.label}
                  </Text>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={isSelected ? THEME.colors.primary : THEME.colors.textMuted}
                  />
                </TouchableOpacity>
              );
            })}

            {/* Description textarea */}
            <Text style={styles.fieldLabel}>EXPLAIN WHAT HAPPENED:</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Describe the problem, e.g. petrol vehicle parked in bay, socket has no power, host not answering bell..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />

            {/* Photos upload */}
            <Text style={styles.fieldLabel}>EVIDENCE PHOTOS ({photos.length}/3):</Text>
            <View style={styles.photosRow}>
              {photos.map((uri, idx) => (
                <View key={idx} style={styles.photoWrap}>
                  <Image source={{ uri }} style={styles.photoImg} />
                  <TouchableOpacity
                    style={styles.photoDeleteBtn}
                    onPress={() => handleRemovePhoto(idx)}
                  >
                    <Ionicons name="close" size={12} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}

              {photos.length < 3 && (
                <TouchableOpacity style={styles.addPhotoBtn} onPress={handleAddPhoto}>
                  <Ionicons name="camera-outline" size={20} color={THEME.colors.primary} />
                  <Text style={styles.addPhotoText}>Attach Photo</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Contact Phone */}
            <Text style={styles.fieldLabel}>CONTACT NUMBER FOR INVESTIGATION:</Text>
            <TextInput
              style={styles.phoneInput}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />

            {/* Guarantee Note */}
            <View style={styles.guaranteeBox}>
              <Ionicons name="shield-checkmark" size={16} color={THEME.colors.primaryDark} />
              <Text style={styles.guaranteeText}>
                Charge.pk Payment Protection: Driver payments are held securely and released to host only after sessions complete without unresolved disputes.
              </Text>
            </View>
          </ScrollView>

          {/* Action buttons */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
              <Ionicons name="send" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.submitText}>Submit Report</Text>
            </TouchableOpacity>
          </View>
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
    backgroundColor: THEME.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  scroll: {
    maxHeight: 460,
  },
  content: {
    padding: 16,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginTop: 10,
    marginBottom: 6,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: THEME.radii.md,
    padding: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  reasonCardActive: {
    backgroundColor: '#F0FDF4',
    borderColor: THEME.colors.primary,
  },
  reasonText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  reasonTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '700',
  },
  textArea: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    padding: 10,
    fontSize: 12,
    backgroundColor: '#F8FAFC',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  photosRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 4,
  },
  photoWrap: {
    position: 'relative',
  },
  photoImg: {
    width: 60,
    height: 60,
    borderRadius: THEME.radii.md,
  },
  photoDeleteBtn: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: THEME.colors.error,
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoBtn: {
    width: 80,
    height: 60,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: THEME.colors.primary,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoText: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.primary,
    marginTop: 2,
  },
  phoneInput: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    backgroundColor: '#F8FAFC',
  },
  guaranteeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginTop: 14,
  },
  guaranteeText: {
    flex: 1,
    fontSize: 10,
    color: THEME.colors.primaryDark,
    lineHeight: 14,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  submitText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
