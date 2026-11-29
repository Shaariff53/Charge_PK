import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Privacy & Data Protection</Text>
            <Text style={styles.headerSub}>Data Handling Notice • Pakistan Jurisdiction</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Draft Notice Banner */}
          <View style={styles.draftBanner}>
            <Ionicons name="alert-circle" size={16} color="#B45309" />
            <Text style={styles.draftBannerText}>
              DRAFT, pending legal review. This privacy policy is subject to final counsel review prior to launch.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>1. Data We Collect</Text>
          <Text style={styles.body}>
            We collect your mobile number, full name, vehicle license plate, and GPS location only when the app is active to calculate nearby EV charger distances. For hosts, CNIC photos and electricity bills are collected exclusively to verify property ownership and prevent fraudulent listings.
          </Text>

          <Text style={styles.sectionTitle}>2. CNIC & Document Encryption</Text>
          <Text style={styles.body}>
            All host identity verification documents (CNIC front/back, utility bill, NOC) are stored in encrypted vaults and are never publicly visible to drivers or third parties.
          </Text>

          <Text style={styles.sectionTitle}>3. Exact Address Privacy</Text>
          <Text style={styles.body}>
            A host's exact house and street address remains hidden from the general map. The exact street address and gate PIN are revealed only to confirmed drivers who have an approved and confirmed reservation.
          </Text>

          <Text style={styles.sectionTitle}>4. Right to Erasure (Delete Account)</Text>
          <Text style={styles.body}>
            Users have the full right to delete their account at any time via App Settings, which purges all identity records, vehicle details, and payment histories from our active databases.
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.colors.background },
  responsiveShell: { flex: 1, width: '100%' },
  responsiveShellTablet: { maxWidth: 640, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  backBtn: { padding: 6, marginRight: 8 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: THEME.colors.textPrimary },
  headerSub: { fontSize: 11, color: THEME.colors.textSecondary, marginTop: 1 },
  scroll: { flex: 1 },
  content: { padding: 18, paddingBottom: 60 },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: THEME.radii.md,
    padding: 12,
    marginBottom: 16,
  },
  draftBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
    marginTop: 14,
    marginBottom: 6,
  },
  body: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
});
