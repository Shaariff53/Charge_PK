import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { Button, Screen, Stack, Text, TopBar, fontFamilies } from '@/ui';
import { AuthHeader } from '@/features/auth/AuthHeader';
import { SelectableCard } from '@/features/auth/SelectableCard';

export default function LanguageScreen() {
  const router = useRouter();
  const { t, language, switchLanguage } = useTranslation();

  return (
    <Screen
      header={<TopBar back={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/splash'))} />}
      footer={
        <Button
          title={language === 'ur' ? 'جاری رکھیں' : 'Continue'}
          size="lg"
          fullWidth
          iconRight="arrow-forward"
          onPress={() => router.push('/(auth)/welcome')}
        />
      }
    >
      <Stack gap="xxxl">
        <AuthHeader icon="language-outline" title={t('auth.chooseLanguage')} subtitle={t('auth.chooseLanguageSub')} />

        <Stack gap="md" accessibilityRole="radiogroup" accessibilityLabel="App language">
          <SelectableCard
            title={t('auth.english')}
            description={t('auth.englishSub')}
            selected={language === 'en'}
            onPress={() => switchLanguage('en')}
            leading={
              <Text variant="title3" tone="primary" style={{ fontFamily: fontFamilies.latin.bold }}>
                Aa
              </Text>
            }
          />
          <SelectableCard
            title={t('auth.urdu')}
            description={t('auth.urduSub')}
            selected={language === 'ur'}
            onPress={() => switchLanguage('ur')}
            leading={
              <Text variant="title3" tone="primary" style={{ fontFamily: fontFamilies.urdu.bold, lineHeight: 40 }}>
                اب
              </Text>
            }
          />
        </Stack>
      </Stack>
    </Screen>
  );
}
