import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button } from '@/components/ui';

export default function TermsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, isTablet && styles.containerTablet]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => router.back()}
            accessibilityLabel="Close terms"
            accessibilityRole="button"
          >
            <Ionicons name="close" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Terms of Service</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Content */}
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
          <View style={styles.badgeRow}>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>Version 2.4 • Effective November 2026</Text>
            </View>
          </View>

          <Text style={styles.intro}>
            Welcome to <Text style={styles.bold}>Charge.pk</Text>, Pakistan's premier decentralized
            peer-to-peer EV charging and solar micro-grid network. By creating an account, accessing
            our mobile application, or using community chargers, you agree to comply with and be bound
            by the following terms.
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>1. Community Charging & Driveway Access</Text>
            <Text style={styles.sectionBody}>
              Hosts agree to provide safe, unimpeded access to designated charging bays during booked
              slots. Drivers must respect private property, avoid blocking non-charging parking bays,
              and depart promptly once the allocated charging session concludes.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>2. Electrical Safety & Grid Standards</Text>
            <Text style={styles.sectionBody}>
              All host chargers listed on Charge.pk must comply with National Electric Power Regulatory
              Authority (NEPRA) safety standards, including proper grounding/earthing and Type 2 / CCS 2
              certified hardware. Charge.pk is not liable for electrical surges or vehicle battery
              abnormalities resulting from substandard domestic wiring.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>3. Net-Metered Tariffs & Integer Paisa Billing</Text>
            <Text style={styles.sectionBody}>
              Charging tariffs are denominated in Pakistani Rupee (PKR) and computed down to the integer
              paisa (1 PKR = 100 paisa) based on smart meter telemetry. Hosts establish their own kWh
              tariffs. An unattended overstay parking surcharge of up to ₨ 150/hr applies 15 minutes
              after charging reaches 100% SoC.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>4. Raast & Digital Wallet Settlement</Text>
            <Text style={styles.sectionBody}>
              Automated settlements are facilitated via State Bank of Pakistan's Raast Instant Payment
              System and licensed digital payment providers (Easypaisa, JazzCash). Payouts to verified
              Pakistani IBANs are disbursed upon session completion.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>5. Dispute Resolution & Community Etiquette</Text>
            <Text style={styles.sectionBody}>
              In the event of a disputed session or equipment malfunction, users may initiate an in-app
              review within 24 hours. Charge.pk arbitrates disputes using captured smart plug logs and
              kwh telemetry.
            </Text>
          </View>

          <View style={styles.btnRow}>
            <Button
              title="I Understand and Accept"
              variant="primary"
              size="lg"
              fullWidth
              onPress={() => router.back()}
            />
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
  },
  container: {
    flex: 1,
    width: '100%',
  },
  containerTablet: {
    maxWidth: 600,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  badgeRow: {
    marginBottom: 16,
  },
  versionBadge: {
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  versionBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  intro: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    lineHeight: 22,
    marginBottom: 24,
  },
  bold: {
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  section: {
    marginBottom: 20,
    backgroundColor: THEME.colors.surfaceVariant,
    padding: 16,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  sectionNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 8,
  },
  sectionBody: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    lineHeight: 20,
  },
  btnRow: {
    marginTop: 20,
  },
});
