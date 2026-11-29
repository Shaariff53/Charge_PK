import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { ENV, isDevOtpAllowed } from '@/config/env';

export default function OtpScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const isTablet = width >= 768;

  const tempAuth = useAppStore((state) => state.tempAuth);
  const setTempAuth = useAppStore((state) => state.setTempAuth);
  const setUser = useAppStore((state) => state.setUser);
  const setToken = useAppStore((state) => state.setToken);
  const setHasCompletedOnboarding = useAppStore((state) => state.setHasCompletedOnboarding);

  const phone = tempAuth?.phone || '';
  const isDev = Boolean(__DEV__ && ENV.ENABLE_DEV_OTP);

  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [timerSeconds, setTimerSeconds] = useState(60);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inputRefs = useRef<Array<any>>([]);

  // Countdown timer for resending OTP
  useEffect(() => {
    if (timerSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerSeconds]);

  const handleDigitChange = (val: string, index: number) => {
    setErrorMessage(null);

    // Support multi-digit paste
    if (val.length > 1) {
      const cleanDigits = val.replace(/\D/g, '').slice(0, 6).split('');
      const newOtp = [...otp];
      cleanDigits.forEach((digit, i) => {
        if (i < 6) newOtp[i] = digit;
      });
      setOtp(newOtp);
      const nextIndex = Math.min(cleanDigits.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    const digit = val.replace(/\D/g, '');
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleAutoFillDev = () => {
    setErrorMessage(null);
    setOtp(['1', '2', '3', '4', '5', '6']);
  };

  const handleResend = async () => {
    if (timerSeconds > 0) return;
    setErrorMessage(null);
    try {
      await authRepository.requestOtp(phone);
      setTimerSeconds(60);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to resend code.');
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await authRepository.verifyOtp(phone, code);
      if (res.isNewUser || !res.user?.name || !res.user?.roles || res.user.roles.length === 0) {
        // Go to Profile Setup
        setTempAuth({
          phone,
          token: res.token,
          isNewUser: true,
          userId: res.user?.id,
        });
        router.push('/(auth)/profile-setup');
      } else {
        // User already has completed profile
        setUser(res.user);
        setToken(res.token);
        setHasCompletedOnboarding(true);

        if (res.user.activeRole === 'host') {
          router.replace('/(host)/(tabs)/dashboard');
        } else {
          router.replace('/(driver)/(tabs)/explore');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid 6-digit verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Back Nav */}
          <View style={styles.topNav}>
            <TouchableOpacity
              style={styles.navButton}
              onPress={() => router.back()}
              accessibilityLabel="Go back"
              accessibilityRole="button"
            >
              <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="lock-closed-outline" size={32} color={THEME.colors.primary} />
            </View>
            <Text style={styles.title}>{t('auth.otpTitle')}</Text>
            <Text style={styles.subtitle}>
              {t('auth.otpSubtitle')}{'\n'}
              <Text style={styles.phoneHighlight}>{phone}</Text>
            </Text>
          </View>

          {/* Dev Mode Banner - compiled out completely in production */}
          {__DEV__ && ENV.ENABLE_DEV_OTP ? (
            <View style={styles.devBanner}>
              <View style={styles.devBadge}>
                <Ionicons name="code-slash" size={14} color="#ffffff" />
                <Text style={styles.devBadgeText}>DEV MODE</Text>
              </View>
              <Text style={styles.devText}>Mock OTP code is 123456</Text>
              <TouchableOpacity
                style={styles.autoFillBtn}
                onPress={handleAutoFillDev}
                activeOpacity={0.8}
              >
                <Ionicons name="flash" size={12} color={THEME.colors.primary} />
                <Text style={styles.autoFillText}>Fill 123456</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* 6 Digit Input Boxes */}
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => {
              const hasVal = !!digit;
              const hasErr = !!errorMessage;
              return (
                <TextInput
                  key={index}
                  ref={(ref) => {
                    inputRefs.current[index] = ref;
                  }}
                  style={[
                    styles.otpBox,
                    hasVal && styles.otpBoxFilled,
                    hasErr && styles.otpBoxError,
                  ]}
                  value={digit}
                  onChangeText={(val) => handleDigitChange(val, index)}
                  onKeyPress={(e) => handleKeyPress(e, index)}
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                  textAlign="center"
                  autoFocus={index === 0}
                  editable={!loading}
                  accessibilityLabel={`Digit ${index + 1} of 6`}
                />
              );
            })}
          </View>

          {/* Error Message */}
          {errorMessage && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={THEME.colors.error} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Resend Timer & Button */}
          <View style={styles.resendSection}>
            {timerSeconds > 0 ? (
              <Text style={styles.timerText}>
                {t('auth.resendIn', { seconds: timerSeconds }) ||
                  `Resend code in ${timerSeconds}s`}
              </Text>
            ) : (
              <TouchableOpacity
                style={styles.resendButton}
                onPress={handleResend}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <Ionicons name="refresh" size={16} color={THEME.colors.primary} />
                <Text style={styles.resendButtonText}>{t('auth.resendNow')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Submit Action */}
          <View style={styles.submitSection}>
            <Button
              title={t('auth.verifyContinue')}
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading || otp.join('').length < 6}
              fullWidth
              onPress={handleVerify}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  scrollContentTablet: {
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  topNav: {
    height: 48,
    justifyContent: 'center',
    marginBottom: 8,
  },
  navButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  phoneHighlight: {
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  devBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: '#F59E0B',
    marginBottom: 24,
  },
  devBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#B45309',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  devBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
  },
  devText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  autoFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F59E0B',
    minHeight: 32,
  },
  autoFillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginVertical: 16,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: THEME.radii.md,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surfaceVariant,
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  otpBoxFilled: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  otpBoxError: {
    borderColor: THEME.colors.error,
    backgroundColor: THEME.colors.errorBg,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.errorBg,
    padding: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.error,
    fontWeight: '600',
  },
  resendSection: {
    alignItems: 'center',
    marginVertical: 16,
  },
  timerText: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
  resendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  resendButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  submitSection: {
    marginTop: 24,
  },
});
