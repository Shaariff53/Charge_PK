import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button, PhoneInput } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';
import { validatePakistaniPhone } from '@/utils/phoneValidator';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

export default function LoginScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const setTempAuth = useAppStore((state) => state.setTempAuth);
  const isTablet = width >= 768;

  const [rawPhone, setRawPhone] = useState('300 1234567');
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Validate on the fly
  const phoneValidation = validatePakistaniPhone(rawPhone);

  const handleSendCode = async () => {
    setErrorMessage(null);

    if (!phoneValidation.isValid) {
      setErrorMessage(
        phoneValidation.error ||
          'Please enter a valid Pakistani mobile number (e.g. 0300-1234567).'
      );
      return;
    }

    if (!agreedToTerms) {
      setErrorMessage(
        'Please review and agree to the Terms of Service & Privacy Policy to proceed.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await authRepository.requestOtp(phoneValidation.normalized);
      setTempAuth({
        phone: phoneValidation.normalized,
        devCode: res.devCode,
      });
      router.push('/(auth)/otp');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send verification SMS. Please try again.');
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
          {/* Top Navigation */}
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

          {/* Header Graphic & Title */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="phone-portrait-outline" size={32} color={THEME.colors.primary} />
            </View>
            <Text style={styles.title}>{t('auth.phoneTitle')}</Text>
            <Text style={styles.subtitle}>{t('auth.phoneSubtitle')}</Text>
          </View>

          {/* Form Section */}
          <View style={styles.formCard}>
            {/* Phone Input */}
            <PhoneInput
              label="PAKISTANI MOBILE NUMBER"
              value={rawPhone}
              onChangeText={(text) => {
                setRawPhone(text);
                if (errorMessage) setErrorMessage(null);
              }}
              error={errorMessage && !phoneValidation.isValid ? errorMessage : undefined}
            />

            {/* Operator Detection Pill */}
            {phoneValidation.isValid && phoneValidation.operator && (
              <View style={styles.operatorRow}>
                <Ionicons name="cellular" size={14} color={THEME.colors.primary} />
                <Text style={styles.operatorText}>
                  Network: <Text style={styles.operatorBold}>{phoneValidation.operator}</Text>
                </Text>
                <Text style={styles.intlPreview}>{phoneValidation.formattedIntl}</Text>
              </View>
            )}

            {/* Terms & Privacy Checkbox */}
            <View style={styles.termsWrapper}>
              <TouchableOpacity
                style={styles.checkboxTouchable}
                onPress={() => {
                  setAgreedToTerms(!agreedToTerms);
                  if (errorMessage) setErrorMessage(null);
                }}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreedToTerms }}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    agreedToTerms && styles.checkboxBoxChecked,
                  ]}
                >
                  {agreedToTerms && <Ionicons name="checkmark" size={14} color="#ffffff" />}
                </View>
              </TouchableOpacity>

              <View style={styles.termsTextCol}>
                <Text style={styles.termsText}>
                  I agree to the{' '}
                  <Text
                    style={styles.termsLink}
                    onPress={() => router.push('/(auth)/terms')}
                  >
                    Terms of Service
                  </Text>{' '}
                  and{' '}
                  <Text
                    style={styles.termsLink}
                    onPress={() => router.push('/(auth)/privacy')}
                  >
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </View>
            </View>

            {/* General Error Banner */}
            {errorMessage && phoneValidation.isValid && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={THEME.colors.error} />
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            )}

            {/* Submit Action */}
            <View style={styles.buttonWrapper}>
              <Button
                title={t('auth.sendOtp')}
                variant="primary"
                size="lg"
                loading={loading}
                disabled={loading}
                fullWidth
                onPress={handleSendCode}
              />
            </View>
          </View>

          {/* Trust Footer */}
          <View style={styles.trustFooter}>
            <Ionicons name="shield-checkmark" size={16} color={THEME.colors.primaryDark} />
            <Text style={styles.trustText}>
              Protected by 256-bit encryption • Raast Verified Network
            </Text>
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
    marginBottom: 28,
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
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  formCard: {
    backgroundColor: THEME.colors.surface,
  },
  operatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    marginTop: -4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  operatorText: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
  },
  operatorBold: {
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  intlPreview: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textMuted,
  },
  termsWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginVertical: 16,
    paddingVertical: 4,
  },
  checkboxTouchable: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    margin: -10,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primary,
  },
  termsTextCol: {
    flex: 1,
    paddingTop: 2,
  },
  termsText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
  },
  termsLink: {
    color: THEME.colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  errorBanner: {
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
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.error,
    fontWeight: '600',
  },
  buttonWrapper: {
    marginTop: 8,
  },
  trustFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 32,
    paddingVertical: 12,
  },
  trustText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
});
