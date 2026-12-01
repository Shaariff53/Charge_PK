import React, { useState } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useAppStore, type ThemePreference } from '@/store/appStore';
import { useSignOut } from '@/hooks/useSignOut';
import { useTranslation } from '@/locales/i18n';
import { NotificationService } from '@/services/notificationService';
import { queryClient } from '@/services/queryClient';
import { AppHaptics } from '@/utils/haptics';
import { formatPhone, sentenceCase } from '@/features/shared/format';
import { ListGroup } from '@/features/shared/ListGroup';
import {
  Avatar,
  ListItem,
  Screen,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TopBar,
  useConfirm,
  useToast,
} from '@/ui';

const THEME_OPTIONS: { label: string; value: ThemePreference }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

const LANGUAGE_OPTIONS: { label: string; value: 'en' | 'ur' }[] = [
  { label: 'English', value: 'en' },
  { label: 'اردو', value: 'ur' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const signOut = useSignOut();
  const { t, language, switchLanguage } = useTranslation();
  const user = useAppStore((s) => s.user);
  const themePreference = useAppStore((s) => s.themePreference);
  const setThemePreference = useAppStore((s) => s.setThemePreference);

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [waEnabled, setWaEnabled] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const version = Constants.expoConfig?.version ?? '1.0.0';

  const changeTheme = (pref: ThemePreference) => {
    AppHaptics.selection();
    setThemePreference(pref);
  };

  const changeLanguage = (lang: 'en' | 'ur') => {
    if (lang === language) return;
    AppHaptics.selection();
    switchLanguage(lang);
    toast({ message: lang === 'ur' ? 'ایپ کی زبان اردو کر دی گئی ہے' : 'App language set to English', tone: 'success' });
  };

  const togglePush = async (value: boolean) => {
    AppHaptics.selection();
    setPushEnabled(value);
    if (!value) return;
    const res = await NotificationService.registerForPushNotifications();
    if (res.status === 'granted') {
      toast({ message: 'Push notifications are on', tone: 'success' });
    } else {
      setPushEnabled(false);
      toast({ message: "Notifications are blocked. Allow them in your phone's settings.", tone: 'warning', duration: 4500 });
    }
  };

  const sendTestNotification = async () => {
    if (Platform.OS === 'web') {
      toast({ message: 'Test notifications work in the mobile app, not in the browser.', tone: 'neutral' });
      return;
    }
    AppHaptics.success();
    await NotificationService.sendLocalAlert('Charge.pk test alert', 'Your 19:00 slot at DHA Phase 5 Solar Hub is confirmed.');
    toast({ message: 'Test notification sent', tone: 'success' });
  };

  const clearCache = () => {
    AppHaptics.impactLight();
    queryClient.removeQueries({ type: 'inactive' });
    toast({ message: 'Cached data cleared', tone: 'success' });
  };

  const logOut = async () => {
    AppHaptics.warning();
    const ok = await confirm({
      title: 'Log out?',
      message: 'You will need a new code sent to your phone to sign in again.',
      confirmLabel: 'Log out',
      destructive: true,
      icon: 'log-out-outline',
    });
    if (!ok) return;
    setSigningOut(true);
    await signOut();
    router.replace('/(auth)/welcome');
  };

  const requestDeletion = async () => {
    AppHaptics.warning();
    const ok = await confirm({
      title: 'Delete your account?',
      message:
        'Account deletion is handled by our support team for now. Send them a request and they will confirm with you before anything is removed. Withdraw any payout balance first.',
      confirmLabel: 'Request deletion',
      cancelLabel: 'Keep my account',
      icon: 'trash-outline',
      destructive: true,
    });
    if (ok) router.push({ pathname: '/support', params: { topic: 'account-deletion' } });
  };

  return (
    <Screen header={<TopBar back title={t('settings.title')} />}>
      <Stack gap="xxl">
        <ListGroup title="Appearance" footnote="System follows your phone's light or dark setting." plain>
          <SegmentedControl accessibilityLabel="Theme" options={THEME_OPTIONS} value={themePreference} onChange={changeTheme} />
        </ListGroup>

        <ListGroup title={t('settings.languageTitle')} footnote="Urdu also switches the layout to right-to-left." plain>
          <SegmentedControl accessibilityLabel="Language" options={LANGUAGE_OPTIONS} value={language} onChange={changeLanguage} />
        </ListGroup>

        <ListGroup title={t('settings.notificationsTitle')}>
          <ListItem
            icon="notifications-outline"
            title={sentenceCase(t('settings.pushNotifications'))}
            subtitle="Booking approvals, session alerts and battery updates"
            trailing={<Switch value={pushEnabled} onValueChange={togglePush} accessibilityLabel={t('settings.pushNotifications')} />}
          />
          <ListItem
            icon="chatbox-outline"
            title={sentenceCase(t('settings.smsAlerts'))}
            subtitle="Gate access PINs and booking confirmations"
            trailing={
              <Switch
                value={smsEnabled}
                onValueChange={(v) => {
                  AppHaptics.selection();
                  setSmsEnabled(v);
                }}
                accessibilityLabel={t('settings.smsAlerts')}
              />
            }
          />
          <ListItem
            icon="logo-whatsapp"
            title={sentenceCase(t('settings.whatsappAlerts'))}
            subtitle="Session receipts and billing summaries"
            trailing={
              <Switch
                value={waEnabled}
                onValueChange={(v) => {
                  AppHaptics.selection();
                  setWaEnabled(v);
                }}
                accessibilityLabel={t('settings.whatsappAlerts')}
              />
            }
          />
          <ListItem icon="paper-plane-outline" iconTone="primary" title={sentenceCase(t('settings.testPush'))} onPress={sendTestNotification} chevron={false} />
        </ListGroup>

        <ListGroup title="Storage">
          <ListItem
            icon="trash-bin-outline"
            title="Clear cached data"
            subtitle="Frees space on this device. Your account and bookings stay safe."
            onPress={clearCache}
            chevron={false}
          />
        </ListGroup>

        <ListGroup title="Help and legal">
          <ListItem icon="help-buoy-outline" title="Help & support" onPress={() => router.push('/support')} />
          <ListItem icon="document-text-outline" title="Terms of service" onPress={() => router.push('/legal/terms')} />
          <ListItem icon="shield-checkmark-outline" title="Privacy policy" onPress={() => router.push('/legal/privacy')} />
          <ListItem icon="home-outline" title="Host agreement" onPress={() => router.push('/legal/host-agreement')} />
          <ListItem icon="car-outline" title="Driver guidelines" onPress={() => router.push('/legal/driver-guidelines')} />
        </ListGroup>

        <ListGroup title="Account">
          {user ? (
            <ListItem leading={<Avatar name={user.name} uri={user.avatar} size={40} />} title={user.name} subtitle={formatPhone(user.phone)} />
          ) : null}
          <ListItem icon="log-out-outline" title="Log out" onPress={logOut} disabled={signingOut} chevron={false} />
          <ListItem
            icon="trash-outline"
            title="Delete account"
            subtitle="Ask our support team to remove your account"
            destructive
            onPress={requestDeletion}
          />
        </ListGroup>

        <Text variant="caption" tone="tertiary" align="center">
          Charge.pk · Version {version}
        </Text>
      </Stack>
    </Screen>
  );
}
