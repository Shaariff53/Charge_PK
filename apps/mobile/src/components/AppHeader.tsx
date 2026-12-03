import { useNotifications } from '@/hooks/useNotifications';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useRoleSwitch } from '@/hooks/useRoleSwitch';
import { Icon, IconButton, makeStyles, Text, useTheme } from '@/ui';

export interface AppHeaderProps {
  /** Page title under the brand row, e.g. "Bookings". Omit on screens that draw their own. */
  title?: string;
  subtitle?: string;
  unreadCount?: number;
  /** Extra icon buttons, placed before the notifications bell. */
  actions?: React.ReactNode;
}

/** Top of every driver and host tab: brand, driver/host mode switch, notifications. */
export function AppHeader({ title, subtitle, unreadCount: extra = 0, actions }: AppHeaderProps) {
  const { data: notifications } = useNotifications();
  const unreadCount = Math.max(notifications?.unread ?? 0, extra);
  const t = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { activeRole, toggle, switching } = useRoleSwitch();
  const isHost = activeRole === 'host';

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="Charge.pk">
          <View style={styles.logo}>
            <Icon name="flash" size="sm" color={t.isDark ? t.colors.background : t.colors.textOnDark} />
          </View>
          <Text variant="title3" weight="bold">
            Charge<Text variant="title3" weight="bold" tone="primary">.pk</Text>
          </Text>
        </View>

        <Pressable
          onPress={toggle}
          disabled={switching}
          accessibilityRole="button"
          accessibilityLabel={isHost ? 'Hosting mode. Switch to driving' : 'Driving mode. Switch to hosting'}
          hitSlop={6}
          style={({ pressed }) => [styles.mode, pressed && { backgroundColor: t.colors.pressed }]}
        >
          <Icon name={isHost ? 'home-outline' : 'car-sport-outline'} size="sm" tone={isHost ? 'solar' : 'primary'} />
          <Text variant="subhead" weight="semibold">
            {isHost ? 'Hosting' : 'Driving'}
          </Text>
          <Icon name="swap-horizontal" size="sm" tone="tertiary" />
        </Pressable>

        {actions}
        <IconButton
          icon="notifications-outline"
          accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          badge={unreadCount > 0}
          onPress={() => router.push('/notifications')}
        />
      </View>
      {title ? (
        <View style={styles.titleBlock}>
          <Text variant="title1" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="callout" tone="secondary">
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { paddingHorizontal: t.layout.screenPadding, paddingTop: t.space.xs, paddingBottom: t.space.sm, backgroundColor: t.colors.background },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm, minHeight: 52 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  logo: {
    width: 30,
    height: 30,
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.xs,
    minHeight: 36,
    paddingHorizontal: t.space.md,
    borderRadius: t.radius.full,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  titleBlock: { marginTop: t.space.sm, gap: t.space.xxs },
}));
