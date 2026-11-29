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

export default function DriverGuidelinesScreen() {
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
            <Text style={styles.headerTitle}>Driver Etiquette Guidelines</Text>
            <Text style={styles.headerSub}>Community Standards & Overstay Rules</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Draft Notice Banner */}
          <View style={styles.draftBanner}>
            <Ionicons name="alert-circle" size={16} color="#B45309" />
            <Text style={styles.draftBannerText}>
              DRAFT, pending legal review. These guidelines are community operating recommendations.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>1. Prompt Unplugging & Overstay Fees</Text>
          <Text style={styles.body}>
            Once your vehicle reaches its target battery percentage (or session duration expires), a 15-minute grace period applies. After 15 minutes, the host's unattended parking fee (₨ 100 - ₨ 300 / hr) will automatically accrue to prevent blocking the bay from incoming drivers.
          </Text>

          <Text style={styles.sectionTitle}>2. Driveway & Porch Courtesies</Text>
          <Text style={styles.body}>
            - Park strictly inside the host's designated carport bay.{'\n'}
            - Do not block residential pathways, gates, or neighbor driveways.{'\n'}
            - Respect community quiet hours and prayer times.{'\n'}
            - Keep auxiliary systems and music off while parked on residential premises.
          </Text>

          <Text style={styles.sectionTitle}>3. Cable & Connector Care</Text>
          <Text style={styles.body}>
            Handle tethered cables with care. When charging completes, loop the cable back onto its holster and do not leave plugs lying on wet ground.
          </Text>

          <Text style={styles.sectionTitle}>4. Community Reviews</Text>
          <Text style={styles.body}>
            Leave honest 1-5 star reviews after completed sessions. Constructive feedback ensures high charging reliability across Pakistan.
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
