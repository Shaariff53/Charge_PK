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

export default function TermsScreen() {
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
            <Text style={styles.headerTitle}>Terms of Service</Text>
            <Text style={styles.headerSub}>Effective November 2026 • Pakistan Legal Jurisdiction</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Draft Notice Banner */}
          <View style={styles.draftBanner}>
            <Ionicons name="alert-circle" size={16} color="#B45309" />
            <Text style={styles.draftBannerText}>
              DRAFT, pending legal review. These terms are sample operating provisions and subject to counsel revision prior to commercial launch.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>1. Welcome to Charge.pk</Text>
          <Text style={styles.body}>
            Charge.pk is Pakistan's community EV charging marketplace. By accessing our platform, you agree to these Terms and applicable local regulations.
          </Text>

          <Text style={styles.sectionTitle}>2. Payments & Booking Settlements</Text>
          <Text style={styles.body}>
            All charging reservations require advance booking payment via JazzCash, Easypaisa, Raast QR, or payment cards. Driver payments are held securely until the charging session completes, after which net host payments are disbursed.
          </Text>

          <Text style={styles.sectionTitle}>3. 12% Platform Fee</Text>
          <Text style={styles.body}>
            A 12% platform fee is deducted from gross charging transactions. This fee covers payment processing costs, customer support, and platform operations.
          </Text>

          <Text style={styles.sectionTitle}>4. Cancellation & Refund Policy</Text>
          <Text style={styles.body}>
            - Bookings cancelled more than 2 hours before the scheduled slot receive a 100% refund.{'\n'}
            - Bookings cancelled within 2 hours of slot commencement receive a 50% refund, with 50% paid to the host to compensate for reserved bay blockage.{'\n'}
            - If a host cancels or does not provide access, the driver receives an immediate 100% refund.
          </Text>

          <Text style={styles.sectionTitle}>5. Society Gate Access & Security</Text>
          <Text style={styles.body}>
            Drivers must obey security regulations in gated communities (e.g. DHA, Bahria Town, Askari). Misuse of digital gate passes will lead to immediate account suspension and referral to society administration.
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
