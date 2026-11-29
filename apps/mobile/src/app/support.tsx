import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { AppHaptics } from '@/utils/haptics';
import { CONTACT, isLiveContactEnabled } from '@/config/contact';

interface FaqItem {
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    q: 'How does automated payment settlement work with State Bank Raast?',
    a: 'When you book a session as a driver, your funds are securely held in Charge.pk escrow. Once the session is completed and verified, your host receives their net payout (88%) automatically routed via the State Bank Raast 10-minute settlement engine directly into their Pakistani bank account (Meezan, HBL, Bank Alfalah, etc.) or JazzCash/Easypaisa wallet.',
  },
  {
    q: 'What happens during load-shedding? Do solar stations stay online?',
    a: 'Stations badged as "Solar Net-Metered" or "Solar + Battery Backup" feature on-grid hybrid inverters that continue powering your EV during daytime sunshine hours or from battery storage during DISCO power cuts. Chargers without backup power will automatically pause, and any unused escrow is refunded immediately.',
  },
  {
    q: 'What should I do if a petrol/diesel (ICE) car blocks the charging bay?',
    a: 'Tap the "Report / Dispute" button directly from your booking screen. Attach a photo of the blocked bay. Our 24/7 Lahore operations desk will immediately call the host to clear the bay. If unresolvable within 15 minutes, 100% of your booking fee is refunded and we will dispatch directions to the nearest available rapid charger.',
  },
  {
    q: 'What is the 12% platform fee and what does it cover?',
    a: 'Charge.pk charges a transparent 12% service fee on completed sessions. This fee directly funds the ₨ 500,000 Host Property Damage Protection Guarantee, 24/7 roadside emergency towing dispatch across motorways and major cities, State Bank Raast interchange fees, and continuous app development.',
  },
  {
    q: 'Can my EV charge if it uses GB/T or 3-pin standard?',
    a: 'Yes! Charge.pk includes filters for Type 2, CCS 2, GB/T (Chinese standard EVs like BYD, Honri, Changan), and 3-pin UK/PK wall plugs. In your Garage tab, set your vehicle make and model; the Explore map will automatically highlight only compatible chargers.',
  },
  {
    q: 'How do digital gate passes work in DHA, Bahria, and gated societies?',
    a: 'Once your host approves your booking, a digital Gate Pass with a unique 6-digit PIN and the exact house address unlocks in your app. The host also registers your vehicle license plate with their society security gate, enabling zero-friction entry.',
  },
  {
    q: 'How does the Host Damage Protection Guarantee work?',
    a: 'Every host station listing is covered up to ₨ 500,000 against electrical surge damage or driveway accidents caused during verified bookings. All drivers must be verified with active CNIC and mobile registration.',
  },
];

export default function SupportScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    AppHaptics.selection();
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const handleOpenWhatsApp = () => {
    AppHaptics.impactMedium();
    if (!isLiveContactEnabled()) {
      Alert.alert(
        'Support Notice',
        `Official WhatsApp desk is launching shortly. Please email ${CONTACT.supportEmail} for assistance.`
      );
      return;
    }
    const phone = CONTACT.whatsappInternational;
    const text = encodeURIComponent(
      'Assalam-o-Alaikum Charge.pk Support Team! I need assistance with my EV charging account.'
    );
    Linking.openURL(`https://wa.me/${phone}?text=${text}`).catch(() => {
      Alert.alert('WhatsApp Error', 'Could not open WhatsApp.');
    });
  };

  const handleCallHotline = () => {
    AppHaptics.impactMedium();
    if (!isLiveContactEnabled()) {
      Alert.alert(
        'Support Notice',
        `Official phone hotline is launching shortly. Please email ${CONTACT.supportEmail} for assistance.`
      );
      return;
    }
    Linking.openURL(`tel:${CONTACT.helplinePhone}`).catch(() => {
      Alert.alert('Call Error', 'Phone dialer unavailable.');
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Help & Support Desk</Text>
            <Text style={styles.headerSub}>24/7 EV community assistance in Pakistan</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Direct Support Contact Hero */}
          <View style={styles.heroCard}>
            <View style={styles.heroBadge}>
              <View style={styles.pulseDot} />
              <Text style={styles.heroBadgeText}>LIVE DESK ONLINE</Text>
            </View>
            <Text style={styles.heroTitle}>Need Immediate EV Charging Help?</Text>
            <Text style={styles.heroSubtitle}>
              Connect with our dedicated Lahore & Islamabad support dispatch team via WhatsApp or toll-free hotline.
            </Text>

            <View style={styles.heroActions}>
              <TouchableOpacity
                style={styles.waBtn}
                onPress={handleOpenWhatsApp}
                activeOpacity={0.85}
              >
                <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
                <Text style={styles.waBtnText}>Chat on WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.callBtn}
                onPress={handleCallHotline}
                activeOpacity={0.85}
              >
                <Ionicons name="call" size={18} color={THEME.colors.primaryDark} />
                <Text style={styles.callBtnText}>{CONTACT.helplineDisplay}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Roadside Emergency Towing Note */}
          <View style={styles.emergencyCard}>
            <Ionicons name="car-sport" size={22} color={THEME.colors.solarAmber} />
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyTitle}>24/7 Motorway & City EV Towing</Text>
              <Text style={styles.emergencyText}>
                Ran out of battery on M-2 Motorway or Ring Road? Call our dispatch hotline for specialized flatbed tow truck recovery to the nearest fast charger.
              </Text>
            </View>
          </View>

          {/* FAQ Section */}
          <Text style={styles.sectionHeader}>FREQUENTLY ASKED QUESTIONS (FAQ)</Text>
          {FAQS.map((faq, idx) => {
            const isOpen = expandedFaq === idx;
            return (
              <View key={idx} style={[styles.faqCard, isOpen && styles.faqCardOpen]}>
                <TouchableOpacity
                  style={styles.faqHeader}
                  onPress={() => toggleFaq(idx)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.faqQuestion, isOpen && styles.faqQuestionOpen]}>
                    {faq.q}
                  </Text>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={isOpen ? THEME.colors.primary : THEME.colors.textMuted}
                  />
                </TouchableOpacity>

                {isOpen && (
                  <View style={styles.faqBody}>
                    <Text style={styles.faqAnswer}>{faq.a}</Text>
                  </View>
                )}
              </View>
            );
          })}

          {/* Legal and Policies Links */}
          <Text style={styles.sectionHeader}>COMMUNITY POLICIES & LEGAL TERMS</Text>
          <View style={styles.linksCard}>
            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => router.push('/legal/terms')}
            >
              <Ionicons name="document-text-outline" size={18} color={THEME.colors.primary} />
              <Text style={styles.linkItemText}>Terms of Service & Escrow Rules</Text>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.linkDivider} />

            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => router.push('/legal/privacy')}
            >
              <Ionicons name="shield-outline" size={18} color={THEME.colors.primary} />
              <Text style={styles.linkItemText}>Privacy Policy & CNIC Data Security</Text>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.linkDivider} />

            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => router.push('/legal/host-agreement')}
            >
              <Ionicons name="home-outline" size={18} color={THEME.colors.primary} />
              <Text style={styles.linkItemText}>Host Electricity Agreement (NEPRA / DISCO)</Text>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.linkDivider} />

            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => router.push('/legal/driver-guidelines')}
            >
              <Ionicons name="speedometer-outline" size={18} color={THEME.colors.primary} />
              <Text style={styles.linkItemText}>Driver Etiquette & Overstay Guidelines</Text>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  responsiveShell: {
    flex: 1,
    width: '100%',
  },
  responsiveShellTablet: {
    maxWidth: 640,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  headerSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 60,
  },
  heroCard: {
    backgroundColor: THEME.colors.primaryDark,
    borderRadius: THEME.radii.xl,
    padding: 18,
    marginBottom: 14,
    ...THEME.shadows.elevated,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  heroBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D1FAE5',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 12,
    color: THEME.colors.primaryLight,
    lineHeight: 17,
    marginBottom: 16,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#25D366',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    minHeight: 44,
  },
  waBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    minHeight: 44,
  },
  callBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  emergencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.colors.solarAmberBg,
    borderRadius: THEME.radii.lg,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
  emergencyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.solarAmber,
  },
  emergencyText: {
    fontSize: 11,
    color: '#78350F',
    marginTop: 2,
    lineHeight: 15,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginTop: 10,
    marginBottom: 8,
  },
  faqCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  faqCardOpen: {
    borderColor: THEME.colors.primaryLight,
    backgroundColor: '#F8FAFC',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    lineHeight: 18,
  },
  faqQuestionOpen: {
    color: THEME.colors.primaryDark,
  },
  faqBody: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  faqAnswer: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 17,
  },
  linksCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 20,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  linkItemText: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.textPrimary,
    fontWeight: '600',
  },
  linkDivider: {
    height: 1,
    backgroundColor: THEME.colors.borderLight,
  },
});
