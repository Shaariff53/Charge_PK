import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserRole } from '../types';

interface ProfileScreenProps {
  role: UserRole;
  onSwitchRole: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ role, onSwitchRole }) => {
  const profileOptions = [
    { icon: 'card-outline', title: 'Payment Methods', subtitle: 'Visa ending 4242 (Default)' },
    { icon: 'receipt-outline', title: 'Billing Invoices', subtitle: 'Download PDF tax receipts' },
    { icon: 'shield-checkmark-outline', title: 'Login & Security', subtitle: 'Password, Biometric face lock' },
    { icon: 'help-circle-outline', title: 'Help & Community Guide', subtitle: 'Charging etiquette, FAQs' },
    { icon: 'document-text-outline', title: 'Terms & Privacy', subtitle: 'Community charger agreement' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <View style={styles.profileCard}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop' }}
          style={styles.avatar}
        />
        <View style={styles.profileText}>
          <Text style={styles.userName}>Shaariff Khan</Text>
          <Text style={styles.userEmail}>shaariff@charge.pk</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {role === 'host' ? 'Verified Host & Driver' : 'Community EV Driver'}
            </Text>
          </View>
        </View>
      </View>

      {/* Switch Persona Banner */}
      <TouchableOpacity
        style={[styles.switchBanner, role === 'host' ? styles.driverBanner : styles.hostBanner]}
        onPress={onSwitchRole}
        activeOpacity={0.8}
      >
        <Ionicons
          name={role === 'host' ? 'car-sport' : 'home'}
          size={24}
          color={role === 'host' ? '#047857' : '#92400e'}
        />
        <View style={styles.switchBannerText}>
          <Text style={styles.switchTitle}>
            {role === 'host' ? 'Switch to Driver Mode' : 'Switch to Host Mode'}
          </Text>
          <Text style={styles.switchSub}>
            {role === 'host'
              ? 'Find and book community chargers for your EV'
              : 'Share your home/work charger and earn income'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
      </TouchableOpacity>

      {/* Settings list */}
      <View style={styles.menuSection}>
        {profileOptions.map((opt, i) => (
          <TouchableOpacity
            key={i}
            style={styles.menuItem}
            onPress={() => Alert.alert(opt.title, `${opt.title} settings page`)}
          >
            <View style={styles.menuIconContainer}>
              <Ionicons name={opt.icon as any} size={20} color="#374151" />
            </View>
            <View style={styles.menuTextGroup}>
              <Text style={styles.menuTitle}>{opt.title}</Text>
              <Text style={styles.menuSubtitle}>{opt.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
          </TouchableOpacity>
        ))}
      </View>

      {/* Close Account Option */}
      <TouchableOpacity
        style={styles.closeAccountBtn}
        onPress={() => {
          Alert.alert(
            'Close Account',
            'Are you sure you want to deactivate your Charge.pk account? All saved payment methods and vehicles will be removed.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Deactivate', style: 'destructive', onPress: () => Alert.alert('Account closed') },
            ]
          );
        }}
      >
        <Ionicons name="trash-outline" size={18} color="#ef4444" />
        <Text style={styles.closeAccountText}>Close My Account</Text>
      </TouchableOpacity>

      <Text style={styles.versionNote}>Charge.pk v1.0.0 (Clean-room reconstruction of Co Charger)</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 14,
    elevation: 2,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e5e7eb',
  },
  profileText: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  userEmail: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: '#ecfdf5',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 6,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  switchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  hostBanner: {
    backgroundColor: '#fef3c7',
    borderColor: '#fde68a',
  },
  driverBanner: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
  },
  switchBannerText: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  switchSub: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  menuSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    gap: 12,
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextGroup: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  menuSubtitle: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 1,
  },
  closeAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  closeAccountText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
  versionNote: {
    textAlign: 'center',
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 20,
  },
});
