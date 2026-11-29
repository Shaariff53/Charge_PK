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

export default function HostAgreementScreen() {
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
            <Text style={styles.headerTitle}>Host Electricity Agreement</Text>
            <Text style={styles.headerSub}>Host Operational Terms • Pakistan</Text>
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

          <Text style={styles.sectionTitle}>1. Electrical Safety & Certified Installation</Text>
          <Text style={styles.body}>
            Every host warrants that their listed EV charging equipment has been installed by a qualified electrician, equipped with a dedicated circuit breaker (MCB/RCBO) and verified earth grounding resistance.
          </Text>

          <Text style={styles.sectionTitle}>2. Solar Net-Metering & Tariff Declarations</Text>
          <Text style={styles.body}>
            Hosts operating on-grid solar arrays declare their capacity accurately. Hosts retain the freedom to set guest rates between ₨ 40 and ₨ 150 per kWh to cover capital equipment and operational costs.
          </Text>

          <Text style={styles.sectionTitle}>3. Landlord NOC for Rented Properties</Text>
          <Text style={styles.body}>
            If the host resides on a rented residential or commercial premise, they must upload a written No Objection Certificate (NOC) from the property owner prior to station verification approval.
          </Text>

          <Text style={styles.sectionTitle}>4. Host Support & Dispute Mediation</Text>
          <Text style={styles.body}>
            Charge.pk provides dedicated dispute resolution support for property or hardware incidents resulting from verified platform charging sessions, provided an official report is submitted within 24 hours.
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
