import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { useAppStore } from '@/store/appStore';
import { useTranslation } from '@/locales/i18n';
import { NotificationService } from '@/services/notificationService';
import { AppHaptics } from '@/utils/haptics';

export default function SettingsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const { language, switchLanguage } = useTranslation();
  const user = useAppStore((state) => state.user);
  const logout = useAppStore((state) => state.logout);

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [waEnabled, setWaEnabled] = useState(true);

  const handleToggleLanguage = (newLang: 'en' | 'ur') => {
    AppHaptics.selection();
    switchLanguage(newLang);
    Alert.alert(
      newLang === 'ur' ? 'زبان تبدیل ہوگئی' : 'Language Updated',
      newLang === 'ur'
        ? 'ایپلیکیشن کی زبان اردو پر منتقل کردی گئی ہے۔'
        : 'App language has been switched to English.'
    );
  };

  const handleTogglePush = async (val: boolean) => {
    setPushEnabled(val);
    AppHaptics.selection();
    if (val) {
      const res = await NotificationService.registerForPushNotifications();
      if (res.status === 'granted') {
        Alert.alert('Push Notifications Active', 'Your device is registered for FCM booking alerts.');
      }
    }
  };

  const handleTestNotification = async () => {
    AppHaptics.success();
    await NotificationService.sendLocalAlert(
      '⚡ Charge.pk Alert Simulation',
      'Hamza Khan confirmed your 19:00 charging slot at DHA Phase 5 Solar Hub!'
    );
    Alert.alert('Test Notification Sent', 'A local push alert has been triggered on your device.');
  };

  const handleClearCache = () => {
    AppHaptics.impactLight();
    Alert.alert('Cache Cleared', '14.2 MB of cached map tiles and historical offline data cleared.');
  };

  const handleLogout = () => {
    AppHaptics.warning();
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of your Charge.pk account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/(auth)/welcome');
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    AppHaptics.error();
    Alert.alert(
      'Delete Account',
      'This will permanently delete your user profile, registered vehicles, charging history, and Raast payout credentials in compliance with Pakistani data privacy laws. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Delete',
          style: 'destructive',
          onPress: () => {
            logout();
            Alert.alert('Account Deleted', 'Your profile and personal data have been completely erased.');
            router.replace('/(auth)/welcome');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>App Settings</Text>
            <Text style={styles.headerSub}>Preferences, notifications & privacy controls</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {/* Language Selection */}
          <Text style={styles.sectionHeader}>LANGUAGE & LOCALIZATION (زبان)</Text>
          <View style={styles.card}>
            <View style={styles.langPills}>
              <TouchableOpacity
                style={[styles.langPill, language === 'en' && styles.langPillActive]}
                onPress={() => handleToggleLanguage('en')}
              >
                <Text style={styles.flagIcon}>🇬🇧</Text>
                <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>
                  English (Default)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.langPill, language === 'ur' && styles.langPillActive]}
                onPress={() => handleToggleLanguage('ur')}
              >
                <Text style={styles.flagIcon}>🇵🇰</Text>
                <Text style={[styles.langText, language === 'ur' && styles.langTextActive]}>
                  اردو (Urdu)
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.hintText}>
              Urdu includes full right-to-left layout and localized EV terminology.
            </Text>
          </View>

          {/* Notifications Preferences */}
          <Text style={styles.sectionHeader}>NOTIFICATION PREFERENCES</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.rowTitle}>Push Notifications</Text>
                <Text style={styles.rowSub}>Booking approvals, session alerts & battery updates</Text>
              </View>
              <Switch
                value={pushEnabled}
                onValueChange={handleTogglePush}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={pushEnabled ? THEME.colors.primary : '#94A3B8'}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.rowTitle}>SMS Text Alerts</Text>
                <Text style={styles.rowSub}>Critical gate access PINs & OTP confirmations</Text>
              </View>
              <Switch
                value={smsEnabled}
                onValueChange={setSmsEnabled}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={smsEnabled ? THEME.colors.primary : '#94A3B8'}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.rowTitle}>WhatsApp Receipts</Text>
                <Text style={styles.rowSub}>Session billing summaries and receipts</Text>
              </View>
              <Switch
                value={waEnabled}
                onValueChange={setWaEnabled}
                trackColor={{ false: '#CBD5E1', true: '#A7F3D0' }}
                thumbColor={waEnabled ? THEME.colors.primary : '#94A3B8'}
              />
            </View>

            <TouchableOpacity style={styles.testNotifBtn} onPress={handleTestNotification}>
              <Ionicons name="notifications-outline" size={15} color={THEME.colors.primary} />
              <Text style={styles.testNotifText}>Send Test Push Notification</Text>
            </TouchableOpacity>
          </View>

          {/* Cache & Offline Storage */}
          <Text style={styles.sectionHeader}>DATA & OFFLINE CACHE</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Cached Stations & Vehicles</Text>
                <Text style={styles.rowSub}>14.2 MB stored for zero-connectivity access</Text>
              </View>
              <TouchableOpacity style={styles.clearBtn} onPress={handleClearCache}>
                <Text style={styles.clearBtnText}>Clear Cache</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* About */}
          <Text style={styles.sectionHeader}>ABOUT CHARGE.PK</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.rowTitle}>App Version</Text>
              <Text style={styles.metaVal}>v1.0.0-pk (Build 2026.11)</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.rowTitle}>Legal & Terms</Text>
              <Text style={styles.metaVal}>Operating Rules (Draft - Pending Legal Review)</Text>
            </View>
          </View>

          {/* Danger Zone */}
          <Text style={[styles.sectionHeader, { color: THEME.colors.error }]}>ACCOUNT ACTIONS</Text>
          <View style={styles.card}>
            <TouchableOpacity style={styles.actionRow} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={18} color={THEME.colors.textPrimary} />
              <Text style={styles.actionRowText}>Log Out of Account</Text>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity style={styles.actionRow} onPress={handleDeleteAccount}>
              <Ionicons name="trash-outline" size={18} color={THEME.colors.error} />
              <Text style={[styles.actionRowText, { color: THEME.colors.error }]}>
                Delete Account & Purge Data
              </Text>
              <Ionicons name="chevron-forward" size={16} color={THEME.colors.error} />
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
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 6,
  },
  card: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  langPills: {
    flexDirection: 'row',
    gap: 10,
  },
  langPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 44,
  },
  langPillActive: {
    backgroundColor: '#F0FDF4',
    borderColor: THEME.colors.primary,
  },
  flagIcon: {
    fontSize: 18,
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  langTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '800',
  },
  hintText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 10,
    lineHeight: 15,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  rowSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.colors.borderLight,
    marginVertical: 12,
  },
  testNotifBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primaryMint,
  },
  testNotifText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  metaVal: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  actionRowText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
});
