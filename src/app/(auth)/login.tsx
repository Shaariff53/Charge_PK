import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/appStore';
import { authRepository } from '@/services';
import { THEME } from '@/theme';
import { useTranslation } from '@/locales/i18n';

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const setUser = useAppStore((state) => state.setUser);
  const setToken = useAppStore((state) => state.setToken);
  const activeRole = useAppStore((state) => state.activeRole);
  const setActiveRole = useAppStore((state) => state.setActiveRole);

  const [phone, setPhone] = useState('03001234567');
  const [otp, setOtp] = useState('1234');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!phone || phone.length < 10) {
      Alert.alert('Invalid Number', 'Please enter a valid Pakistani mobile number.');
      return;
    }
    setLoading(true);
    try {
      const res = await authRepository.login(phone, otp);
      setUser(res.user);
      setToken(res.token);

      if (activeRole === 'host') {
        router.replace('/(host)/(tabs)/dashboard');
      } else {
        router.replace('/(driver)/(tabs)/explore');
      }
    } catch (err: any) {
      Alert.alert('Login Failed', err.message || 'Check your OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Brand Header */}
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Ionicons name="flash" size={28} color="#ffffff" />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.brandTitle}>
              Charge<Text style={styles.brandDot}>.pk</Text>
            </Text>
            <View style={styles.countryBadge}>
              <Text style={styles.countryBadgeText}>🇵🇰</Text>
            </View>
          </View>
          <Text style={styles.tagline}>{t('common.tagline')}</Text>
        </View>

        {/* Role Toggle Selector */}
        <View style={styles.roleSelector}>
          <TouchableOpacity
            style={[styles.roleTab, activeRole === 'driver' && styles.activeRoleTab]}
            onPress={() => setActiveRole('driver')}
          >
            <Ionicons
              name="car-sport"
              size={18}
              color={activeRole === 'driver' ? '#ffffff' : THEME.colors.textSecondary}
            />
            <Text
              style={[
                styles.roleTabText,
                activeRole === 'driver' && styles.activeRoleTabText,
              ]}
            >
              {t('common.driver')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.roleTab, activeRole === 'host' && styles.activeRoleTab]}
            onPress={() => setActiveRole('host')}
          >
            <Ionicons
              name="home"
              size={18}
              color={activeRole === 'host' ? '#ffffff' : THEME.colors.textSecondary}
            />
            <Text
              style={[
                styles.roleTabText,
                activeRole === 'host' && styles.activeRoleTabText,
              ]}
            >
              {t('common.host')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <Text style={styles.inputLabel}>MOBILE PHONE NUMBER</Text>
          <View style={styles.phoneInputRow}>
            <View style={styles.pkPrefix}>
              <Text style={styles.pkFlag}>🇵🇰</Text>
              <Text style={styles.prefixText}>+92</Text>
            </View>
            <TextInput
              style={styles.phoneInput}
              placeholder="300 1234567"
              placeholderTextColor="#9ca3af"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Text style={[styles.inputLabel, { marginTop: 14 }]}>DEVELOPMENT OTP CODE</Text>
          <TextInput
            style={styles.otpInput}
            placeholder="1234"
            placeholderTextColor="#9ca3af"
            keyboardType="number-pad"
            value={otp}
            onChangeText={setOtp}
          />

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Ionicons name="arrow-forward" size={18} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.loginBtnText}>
              {loading ? t('common.loading') : 'Sign In to Charge.pk'}
            </Text>
          </TouchableOpacity>

          {/* SBP Raast Trust Footer */}
          <View style={styles.trustBadge}>
            <Ionicons name="shield-checkmark" size={16} color={THEME.colors.primary} />
            <Text style={styles.trustText}>
              Verified Payments via Raast, JazzCash & Easypaisa
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...THEME.shadows.card,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
  },
  brandDot: {
    color: THEME.colors.primary,
  },
  countryBadge: {
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  countryBadgeText: {
    fontSize: 14,
  },
  tagline: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 4,
  },
  roleSelector: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.lg,
    padding: 4,
    marginBottom: 20,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
  },
  activeRoleTab: {
    backgroundColor: THEME.colors.primary,
    ...THEME.shadows.card,
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  activeRoleTabText: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    overflow: 'hidden',
  },
  pkPrefix: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRightWidth: 1,
    borderRightColor: THEME.colors.border,
    gap: 6,
    backgroundColor: '#ffffff',
  },
  pkFlag: {
    fontSize: 16,
  },
  prefixText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: THEME.colors.textPrimary,
  },
  otpInput: {
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    letterSpacing: 4,
    color: THEME.colors.textPrimary,
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.radii.lg,
    paddingVertical: 14,
    marginTop: 20,
    ...THEME.shadows.card,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  loginBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  trustText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '600',
  },
});
