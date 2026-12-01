import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { isApiService, isDevOtpAllowed } from '@/config/env';
import { Button, Card, Icon, OtpInput, Row, Screen, Stack, Text, TopBar } from '@/ui';
import { AuthHeader } from '@/features/auth/AuthHeader';
import { InlineMessage } from '@/features/auth/InlineMessage';
import { formatPhone } from '@/features/auth/validation';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

export default function OtpScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const tempAuth = useAppStore((state) => state.tempAuth);
  const setTempAuth = useAppStore((state) => state.setTempAuth);
  const setUser = useAppStore((state) => state.setUser);
  const setSignedIn = useAppStore((state) => state.setSignedIn);
  const setHasCompletedOnboarding = useAppStore((state) => state.setHasCompletedOnboarding);

  const phone = tempAuth?.phone || '';
  const showMockDevCode = isDevOtpAllowed();
  const showApiDevHint = __DEV__ && isApiService('auth');

  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Arriving here without a phone number (for example after a page reload): start over.
  useEffect(() => {
    if (!phone) router.replace('/(auth)/login');
  }, [phone, router]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const interval = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const handleChange = (value: string) => {
    setErrorMessage(null);
    setNotice(null);
    setCode(value);
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || resending) return;
    setErrorMessage(null);
    setNotice(null);
    setResending(true);
    try {
      await authRepository.requestOtp(phone);
      setSecondsLeft(RESEND_SECONDS);
      setCode('');
      setNotice('A new code is on its way.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not send a new code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const verify = async (value: string) => {
    if (loading) return;
    if (value.length < CODE_LENGTH) {
      setErrorMessage(`Enter all ${CODE_LENGTH} digits of the code.`);
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const res = await authRepository.verifyOtp(phone, value);
      if (res.isNewUser || !res.user?.name || !res.user?.roles || res.user.roles.length === 0) {
        setTempAuth({ phone, isNewUser: true, userId: res.user?.id });
        router.push('/(auth)/profile-setup');
      } else {
        setUser(res.user);
        setSignedIn(true);
        setHasCompletedOnboarding(true);
        router.replace(res.user.activeRole === 'host' ? '/(host)/(tabs)/dashboard' : '/(driver)/(tabs)/explore');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'That code did not work. Please try again.');
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<TopBar back={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} />}
      footer={
        <Button
          title={t('auth.verifyContinue')}
          size="lg"
          fullWidth
          loading={loading}
          disabled={loading}
          onPress={() => verify(code)}
        />
      }
    >
      <Stack gap="xxxl">
        <AuthHeader icon="chatbubble-ellipses-outline" title={t('auth.otpTitle')} subtitle={t('auth.otpSubtitle')}>
          <Row gap="xs" wrap>
            <Text variant="bodyStrong" tabular accessibilityLabel={`Phone number ${formatPhone(phone)}`}>
              {formatPhone(phone)}
            </Text>
            <Button
              title="Change"
              variant="ghost"
              size="sm"
              onPress={() => router.back()}
              accessibilityLabel="Change phone number"
            />
          </Row>
        </AuthHeader>

        <Stack gap="lg">
          {/* Six cells at their natural width, lined up with the text on wide screens. */}
          <View style={{ width: '100%', maxWidth: 364 }}>
            <OtpInput
              value={code}
              onChange={handleChange}
              onComplete={verify}
              length={CODE_LENGTH}
              hasError={!!errorMessage}
              disabled={loading}
            />
          </View>

          {/* Reserved height, so a message appearing does not push the page around. */}
          <View style={{ minHeight: 24, justifyContent: 'center' }}>
            {errorMessage ? (
              <InlineMessage tone="danger" message={errorMessage} />
            ) : notice ? (
              <InlineMessage tone="success" message={notice} />
            ) : loading ? (
              <InlineMessage tone="neutral" icon="time-outline" message="Checking your code…" />
            ) : null}
          </View>

          <Row gap="sm" wrap style={{ minHeight: 48 }}>
            <Text variant="callout" tone="secondary">
              Didn&apos;t get a code?
            </Text>
            {secondsLeft > 0 ? (
              <Text variant="callout" tone="tertiary" tabular>
                {t('auth.resendIn', { seconds: secondsLeft })}
              </Text>
            ) : (
              <Button
                title={resending ? 'Sending…' : t('auth.resendNow')}
                variant="ghost"
                size="sm"
                loading={resending}
                onPress={handleResend}
                style={{ marginLeft: -12 }}
              />
            )}
          </Row>
          {showMockDevCode ? (
            <Card variant="filled" padding="md">
              <Row gap="md">
                <Icon name="flask-outline" size="md" tone="secondary" />
                <Stack flex={1} gap="xxs">
                  <Text variant="subhead" weight="semibold">
                    Demo mode
                  </Text>
                  <Text variant="footnote" tone="secondary">
                    The code is 123456.
                  </Text>
                </Stack>
                <Button title="Fill it in" variant="secondary" size="sm" onPress={() => handleChange('123456')} />
              </Row>
            </Card>
          ) : null}
          {showApiDevHint ? (
            <Card variant="filled" padding="md">
              <Row gap="md" align="flex-start">
                <Icon name="terminal-outline" size="md" tone="secondary" />
                <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
                  Development: no SMS is sent. The code is in the API server log.
                </Text>
              </Row>
            </Card>
          ) : null}
        </Stack>

      </Stack>
    </Screen>
  );
}
