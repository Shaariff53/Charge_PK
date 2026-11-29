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
import { CONTACT } from '@/config/contact';

export default function PrivacyScreen() {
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
            accessibilityLabel="Close privacy policy"
            accessibilityRole="button"
          >
            <Ionicons name="close" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Privacy Policy</Text>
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
            Your privacy and security are paramount at <Text style={styles.bold}>Charge.pk</Text>. This
            Privacy Policy outlines how we collect, store, and safeguard your personal information,
            cellular numbers, telemetry, and transaction data across Pakistan.
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>1. Information We Collect</Text>
            <Text style={styles.sectionBody}>
              • Mobile phone numbers (+92 format) for two-factor authentication.{'\n'}
              • Profile details (Name, optional email for tax receipts, profile picture).{'\n'}
              • Vehicle identification (make, model, connector type, license plate for gate security).{'\n'}
              • Host hardware specifications (solar array capacity, DISCO net-metering provider).
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>2. Geolocation & Motorway Navigation</Text>
            <Text style={styles.sectionBody}>
              Precise location data is used exclusively to display nearby verified chargers in Lahore,
              Karachi, Islamabad and motorway rest stops (Bhera, Sukheke). Exact residential addresses
              are only shared with a confirmed driver upon host approval.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>3. Telemetry & Smart Meter Data</Text>
            <Text style={styles.sectionBody}>
              During an active charging session, real-time electrical data (kilowatt-hours delivered,
              voltage, amperage, state of charge, solar vs. grid ratio) is securely logged to verify
              fair paisa billing and compute carbon savings.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>4. Financial & Banking Security</Text>
            <Text style={styles.sectionBody}>
              Pakistani bank IBANs and Raast IDs are processed in accordance with State Bank of
              Pakistan data localization directives. Payment credentials are tokenized and encrypted
              with TLS 1.3 / AES-256.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionNumber}>5. Contact & Data Rights</Text>
            <Text style={styles.sectionBody}>
              You retain the right to request deletion of your account and personal history at any time
              by emailing {CONTACT.supportEmail} or contacting our 24/7 Lahore support desk.
            </Text>
          </View>

          <View style={styles.btnRow}>
            <Button
              title="Close Privacy Policy"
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
