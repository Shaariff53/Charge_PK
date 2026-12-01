import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { validatePakistaniPhone } from '@/utils/phoneValidator';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { Button, Icon, PhoneField, Screen, Stack, Text, TopBar } from '@/ui';
import { AuthHeader } from '@/features/auth/AuthHeader';
import { cleanOperatorName } from '@/features/auth/validation';

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const setTempAuth = useAppStore((state) => state.setTempAuth);

  // The 10 national digits after +92.
  const [digits, setDigits] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const phoneValidation = validatePakistaniPhone(digits);
  const operator = phoneValidation.isValid ? cleanOperatorName(phoneValidation.operator) : null;

  const handleChange = (next: string) => {
    setDigits(next);
    // Once an error is showing, re-check as the user types so it clears as soon as the number is right.
    if (errorMessage) {
      const v = validatePakistaniPhone(next);
      setErrorMessage(v.isValid ? null : v.error ?? null);
    }
  };

  const handleSendCode = async () => {
    if (loading) return;
    setErrorMessage(null);

    if (!phoneValidation.isValid) {
      setErrorMessage(phoneValidation.error || 'Enter your mobile number, for example 300 1234567.');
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
      setErrorMessage(err?.message || 'We could not send the code. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<TopBar back={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/splash'))} />}
      footer={
        <>
          <Text variant="footnote" tone="secondary" align="center">
            By continuing, you agree to our{' '}
            <Text
              variant="footnote"
              weight="semibold"
              tone="primary"
              accessibilityRole="link"
              onPress={() => router.push('/(auth)/terms')}
              style={{ textDecorationLine: 'underline' }}
            >
              {t('auth.termsOfService')}
            </Text>{' '}
            and{' '}
            <Text
              variant="footnote"
              weight="semibold"
              tone="primary"
              accessibilityRole="link"
              onPress={() => router.push('/(auth)/privacy')}
              style={{ textDecorationLine: 'underline' }}
            >
              {t('auth.privacyPolicy')}
            </Text>
            .
          </Text>
          <Button title={t('auth.sendOtp')} size="lg" fullWidth loading={loading} disabled={loading} onPress={handleSendCode} />
        </>
      }
    >
      <Stack gap="xxxl">
        <AuthHeader icon="phone-portrait-outline" title={t('auth.phoneTitle')} subtitle={t('auth.phoneSubtitle')} />

        <PhoneField
          label="Mobile number"
          value={digits}
          onChangeDigits={handleChange}
          autoFocus
          returnKeyType="send"
          onSubmitEditing={handleSendCode}
          error={errorMessage}
          helper={operator ? `${operator} number. We'll text you a 6-digit code.` : "We'll text you a 6-digit code. No password needed."}
          trailing={phoneValidation.isValid ? <Icon name="checkmark-circle" size="md" tone="success" label="Valid number" /> : null}
        />
      </Stack>
    </Screen>
  );
}
