import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { UserRole } from '@/types';
import { Button, Icon, Row, Screen, Stack, StepIndicator, Text, TopBar, type BadgeTone, type IconName } from '@/ui';
import { InlineMessage } from '@/features/auth/InlineMessage';
import { SelectableCard } from '@/features/auth/SelectableCard';

type RoleOption = 'driver' | 'host' | 'both';

const OPTIONS: { value: RoleOption; icon: IconName; selectedIcon: IconName; tone: BadgeTone; titleKey: string; descKey: string }[] = [
  { value: 'driver', icon: 'car-sport-outline', selectedIcon: 'car-sport', tone: 'primary', titleKey: 'auth.roleDriverTitle', descKey: 'auth.roleDriverDesc' },
  { value: 'host', icon: 'home-outline', selectedIcon: 'home', tone: 'success', titleKey: 'auth.roleHostTitle', descKey: 'auth.roleHostDesc' },
  { value: 'both', icon: 'swap-horizontal-outline', selectedIcon: 'swap-horizontal', tone: 'info', titleKey: 'auth.roleBothTitle', descKey: 'auth.roleBothDesc' },
];

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const tempAuth = useAppStore((state) => state.tempAuth);
  const setUser = useAppStore((state) => state.setUser);
  const setSignedIn = useAppStore((state) => state.setSignedIn);
  const setHasCompletedOnboarding = useAppStore((state) => state.setHasCompletedOnboarding);

  const [selectedRole, setSelectedRole] = useState<RoleOption>('driver');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFinish = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const userId = tempAuth?.userId || 'usr-temp';

      let roles: UserRole[];
      let activeRole: UserRole;

      if (selectedRole === 'driver') {
        roles = ['driver'];
        activeRole = 'driver';
      } else if (selectedRole === 'host') {
        roles = ['host'];
        activeRole = 'host';
      } else {
        roles = ['driver', 'host'];
        activeRole = 'driver';
      }

      const updatedUser = await authRepository.setUserRoles(userId, roles, activeRole);

      // Persist to store
      setUser(updatedUser);
      setSignedIn(true);
      setHasCompletedOnboarding(true);

      // Route to destination
      if (activeRole === 'host') {
        router.replace('/(host)/(tabs)/dashboard');
      } else {
        router.replace('/(driver)/(tabs)/explore');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'We could not finish setting up your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<TopBar back={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/profile-setup'))} />}
      footer={<Button title={t('auth.completeSetup')} size="lg" fullWidth loading={loading} disabled={loading} onPress={handleFinish} />}
    >
      <Stack gap="xxxl">
        <Stack gap="xl">
          <StepIndicator current={2} total={2} title="How you'll use it" />
          <Stack gap="sm">
            <Text variant="title1" accessibilityRole="header">
              {t('auth.roleTitle')}
            </Text>
            <Text variant="body" tone="secondary">
              {t('auth.roleSubtitle')}
            </Text>
          </Stack>
        </Stack>

        <Stack gap="md" accessibilityRole="radiogroup" accessibilityLabel="How you will use Charge.pk">
          {OPTIONS.map((o) => (
            <SelectableCard
              key={o.value}
              title={t(o.titleKey)}
              description={t(o.descKey)}
              icon={o.icon}
              selectedIcon={o.selectedIcon}
              iconTone={o.tone}
              selected={selectedRole === o.value}
              onPress={() => setSelectedRole(o.value)}
            />
          ))}
        </Stack>

        <Row gap="sm" align="flex-start">
          <Icon name="information-circle-outline" size="md" tone="tertiary" />
          <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
            You can add or switch roles any time from your profile.
          </Text>
        </Row>

        {errorMessage ? <InlineMessage tone="danger" message={errorMessage} /> : null}
      </Stack>
    </Screen>
  );
}
