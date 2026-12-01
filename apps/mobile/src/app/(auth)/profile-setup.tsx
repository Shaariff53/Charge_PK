import React, { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { Avatar, Button, Card, Icon, Row, Screen, Select, Stack, StepIndicator, Text, TextField, TopBar, useTheme, type SelectOption } from '@/ui';
import { InlineMessage } from '@/features/auth/InlineMessage';
import { emailError, nameError } from '@/features/auth/validation';

const CITY_OPTIONS: SelectOption[] = [
  { label: 'Lahore', value: 'Lahore', description: 'DHA, Gulberg, Bahria Town' },
  { label: 'Islamabad / Rawalpindi', value: 'Islamabad', description: 'Blue Area, F-6 to F-11, Bahria Town' },
  { label: 'Karachi', value: 'Karachi', description: 'Clifton, DHA, KDA' },
  { label: 'Faisalabad', value: 'Faisalabad', description: 'Canal Road, Madina Town' },
  { label: 'Multan', value: 'Multan', description: 'Cantt, Bosan Road' },
  { label: 'Peshawar', value: 'Peshawar', description: 'University Town, Hayatabad' },
  { label: 'M-2 Motorway corridor', value: 'M-2 Corridor', description: 'Bhera, Sukheke' },
];

type Field = 'name' | 'email' | 'city';

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();

  const tempAuth = useAppStore((state) => state.tempAuth);
  const setTempAuth = useAppStore((state) => state.setTempAuth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string | null>>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const cityError = (value: string | null) => (value ? null : 'Choose the city where you charge most.');
  const setError = (field: Field, message: string | null) => setErrors((e) => ({ ...e, [field]: message }));

  const handleContinue = async () => {
    if (loading) return;
    setSubmitError(null);
    const next = { name: nameError(name), email: emailError(email), city: cityError(city) };
    setErrors(next);
    if (next.name || next.email || next.city) return;

    setLoading(true);
    try {
      const userId = tempAuth?.userId || 'usr-temp';
      // No photo yet: profile photos arrive with file upload. Until then people see initials.
      const updatedUser = await authRepository.completeProfile(userId, {
        name: name.trim(),
        email: email.trim() || undefined,
        city: city ?? undefined,
      });

      setTempAuth({
        ...tempAuth,
        phone: tempAuth?.phone || updatedUser.phone,
        userId: updatedUser.id,
      });

      router.push('/(auth)/role-selection');
    } catch (err: any) {
      setSubmitError(err?.message || 'We could not save your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const displayName = name.trim();

  return (
    <Screen
      header={<TopBar back={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} />}
      footer={<Button title="Continue" size="lg" fullWidth iconRight="arrow-forward" loading={loading} disabled={loading} onPress={handleContinue} />}
    >
      <Stack gap="xxxl">
        <Stack gap="xl">
          <StepIndicator current={1} total={2} title="Your profile" />
          <Stack gap="sm">
            <Text variant="title1" accessibilityRole="header">
              {t('auth.profileTitle')}
            </Text>
            <Text variant="body" tone="secondary">
              Hosts and drivers see your name when you book or share a charger.
            </Text>
          </Stack>
        </Stack>

        <Card variant="filled">
          <Row gap="lg">
            {displayName ? (
              <Avatar name={displayName} size={64} />
            ) : (
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: theme.colors.surface,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="person-outline" size="lg" tone="tertiary" />
              </View>
            )}
            <Stack flex={1} gap="xxs">
              <Text variant="bodyStrong" numberOfLines={1} tone={displayName ? 'default' : 'tertiary'}>
                {displayName || 'Your name'}
              </Text>
              <Text variant="footnote" tone="secondary">
                {city ? CITY_OPTIONS.find((c) => c.value === city)?.label : 'This is how others will see you.'}
              </Text>
              <Text variant="caption" tone="tertiary">
                Photo upload is coming soon.
              </Text>
            </Stack>
          </Row>
        </Card>

        <Stack gap="xl">
          <TextField
            label={t('auth.fullName')}
            placeholder={t('auth.namePlaceholder')}
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (errors.name) setError('name', nameError(text));
            }}
            onBlur={() => name.trim() && setError('name', nameError(name))}
            error={errors.name}
            icon="person-outline"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />

          <TextField
            ref={emailRef}
            label={t('auth.email')}
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email) setError('email', emailError(text));
            }}
            onBlur={() => setError('email', emailError(email))}
            error={errors.email}
            helper={t('auth.emailNote')}
            icon="mail-outline"
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="done"
          />

          <Select
            label={t('auth.city')}
            value={city}
            options={CITY_OPTIONS}
            onChange={(value) => {
              setCity(value);
              setError('city', null);
            }}
            placeholder="Choose your city"
            sheetTitle="Where do you charge most?"
            error={errors.city}
          />

          {submitError ? <InlineMessage tone="danger" message={submitError} /> : null}
        </Stack>
      </Stack>
    </Screen>
  );
}
