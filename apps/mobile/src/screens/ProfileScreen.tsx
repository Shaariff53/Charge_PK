import React from 'react';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { formatPkPhone } from '@/features/driver/bookingUtils';
import { GroupLabel } from '@/features/driver/parts';
import { useRoleSwitch } from '@/hooks/useRoleSwitch';
import { useSignOut } from '@/hooks/useSignOut';
import { useTranslation } from '@/locales/i18n';
import { useAppStore } from '@/store/appStore';
import { Avatar, Card, Divider, Icon, ListItem, Row, Screen, Stack, Text, useConfirm, type BadgeTone, type IconName } from '@/ui';

interface SettingRow {
  title: string;
  subtitle?: string;
  icon: IconName;
  tone?: BadgeTone;
  onPress: () => void;
}

function Group({ label, rows }: { label: string; rows: SettingRow[] }) {
  return (
    <Stack gap="sm">
      <GroupLabel>{label}</GroupLabel>
      <Card variant="outlined" padding="none">
        {rows.map((r, i) => (
          <React.Fragment key={r.title}>
            {i > 0 ? <Divider inset={68} /> : null}
            <ListItem title={r.title} subtitle={r.subtitle} icon={r.icon} iconTone={r.tone} onPress={r.onPress} />
          </React.Fragment>
        ))}
      </Card>
    </Stack>
  );
}

/** Driver account: who you are, settings, help, legal, switch to hosting and log out. */
export const ProfileScreen: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const confirm = useConfirm();
  const signOut = useSignOut();
  const user = useAppStore((state) => state.user);
  const { switchTo, switching } = useRoleSwitch();

  const isHost = user?.roles.includes('host') ?? false;
  const name = user?.name || 'Charge.pk driver';
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const handleLogout = async () => {
    const ok = await confirm({
      title: `${t('auth.logout')}?`,
      message: t('auth.logoutConfirm'),
      confirmLabel: t('auth.logout'),
      cancelLabel: t('auth.cancel'),
      destructive: true,
      icon: 'log-out-outline',
    });
    if (!ok) return;
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <Screen header={<AppHeader title="Account" />}>
      <Stack gap="xl">
        {/* Account summary */}
        <Card variant="elevated" padding="xl">
          <Row gap="lg">
            <Avatar name={name} size={64} />
            <Stack flex={1} gap="xxs">
              <Text variant="title2" numberOfLines={2}>
                {name}
              </Text>
              {user?.phone ? (
                <Text variant="callout" tone="secondary" tabular>
                  {formatPkPhone(user.phone)}
                </Text>
              ) : null}
              {user?.city ? (
                <Row gap="xs">
                  <Icon name="location-outline" size="sm" tone="tertiary" />
                  <Text variant="footnote" tone="secondary">
                    {user.city}
                  </Text>
                </Row>
              ) : null}
            </Stack>
          </Row>
        </Card>

        {/* Hosting */}
        <Card variant="outlined" padding="none">
          <ListItem
            title={isHost ? 'Switch to hosting' : 'Become a host'}
            subtitle={isHost ? 'Manage your chargers, bookings and earnings' : 'Share your charger and earn when EV drivers charge'}
            icon="home-outline"
            iconTone="solar"
            disabled={switching}
            onPress={() => switchTo('host')}
          />
        </Card>

        <Group
          label="Preferences"
          rows={[
            { title: 'Settings', subtitle: 'Language, theme and notifications', icon: 'settings-outline', tone: 'primary', onPress: () => router.push('/settings') },
            { title: 'Help and support', subtitle: 'WhatsApp, helpline and answers to common questions', icon: 'help-buoy-outline', tone: 'primary', onPress: () => router.push('/support') },
          ]}
        />

        <Group
          label="Legal"
          rows={[
            { title: 'Terms of service', icon: 'document-text-outline', onPress: () => router.push('/legal/terms') },
            { title: 'Privacy policy', icon: 'lock-closed-outline', onPress: () => router.push('/legal/privacy') },
            { title: 'Driver guidelines', subtitle: 'Arrival, overstay and parking etiquette', icon: 'car-outline', onPress: () => router.push('/legal/driver-guidelines') },
            ...(isHost
              ? [{ title: 'Host agreement', icon: 'flash-outline' as IconName, onPress: () => router.push('/legal/host-agreement') }]
              : []),
          ]}
        />

        <Card variant="outlined" padding="none">
          <ListItem title={t('auth.logout')} icon="log-out-outline" destructive onPress={handleLogout} chevron={false} />
        </Card>

        <Text variant="footnote" tone="tertiary" align="center">
          Charge.pk version {version}
        </Text>
      </Stack>
    </Screen>
  );
};
