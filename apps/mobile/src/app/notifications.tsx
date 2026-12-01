import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import type { NotificationItem } from '@/types';
import { AppHaptics } from '@/utils/haptics';
import { groupByDay, shortTimeLabel } from '@/features/shared/dates';
import { sentenceCase } from '@/features/shared/format';
import { useNotificationsStore } from '@/features/shared/notificationsStore';
import {
  badgeColors,
  Button,
  Card,
  Divider,
  EmptyState,
  Icon,
  makeStyles,
  Screen,
  Stack,
  Text,
  TopBar,
  useTheme,
  type BadgeTone,
  type IconName,
} from '@/ui';

const TYPE_META: Record<NotificationItem['type'], { icon: IconName; tone: BadgeTone; target: Href; hint: string }> = {
  booking: { icon: 'calendar-outline', tone: 'primary', target: '/booking/bk-101', hint: 'Opens the booking' },
  session: { icon: 'flash-outline', tone: 'success', target: '/(driver)/(tabs)/charge', hint: 'Opens your charging session' },
  payment: { icon: 'receipt-outline', tone: 'info', target: '/(driver)/(tabs)/bookings', hint: 'Opens your bookings and receipts' },
  system: { icon: 'megaphone-outline', tone: 'neutral', target: '/(driver)/(tabs)/explore', hint: 'Opens the charger map' },
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const items = useNotificationsStore((s) => s.items);
  const markRead = useNotificationsStore((s) => s.markRead);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);

  const unread = items.filter((n) => !n.read).length;
  const groups = useMemo(
    () => groupByDay([...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), (n) => n.createdAt),
    [items]
  );

  const open = (n: NotificationItem) => {
    AppHaptics.selection();
    markRead(n.id);
    router.push(TYPE_META[n.type].target);
  };

  return (
    <Screen
      header={
        <TopBar
          back
          title={t('notifications.title')}
          subtitle={items.length ? (unread ? `${unread} unread` : 'All caught up') : undefined}
          actions={
            unread > 0 ? (
              <Button
                title="Mark all read"
                variant="ghost"
                size="sm"
                onPress={() => {
                  AppHaptics.impactLight();
                  markAllRead();
                }}
                accessibilityLabel={t('notifications.markAllRead')}
              />
            ) : null
          }
        />
      }
    >
      {items.length === 0 ? (
        <EmptyState icon="notifications-off-outline" title={sentenceCase(t('notifications.emptyTitle'))} message={t('notifications.emptySub')} />
      ) : (
        <Stack gap="xxl">
          {groups.map((g) => (
            <Stack key={g.key} gap="sm">
              <Text variant="overline" tone="secondary" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>
                {g.label}
              </Text>
              <Card padding="none" style={{ overflow: 'hidden' }}>
                {g.items.map((n, i) => (
                  <View key={n.id}>
                    {i > 0 ? <Divider inset={68} /> : null}
                    <NotificationRow item={n} onPress={() => open(n)} />
                  </View>
                ))}
              </Card>
            </Stack>
          ))}
        </Stack>
      )}
    </Screen>
  );
}

function NotificationRow({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const meta = TYPE_META[item.type];
  const colors = badgeColors(t, meta.tone);
  const time = shortTimeLabel(item.createdAt) || item.time;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.read ? '' : 'Unread. '}${item.title}. ${item.message}. ${time}`}
      accessibilityHint={meta.hint}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.pressed }]}
    >
      <View style={[styles.icon, { backgroundColor: colors.bg }]}>
        <Icon name={meta.icon} size="md" color={colors.fg} />
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text variant="body" weight={item.read ? 'medium' : 'semibold'} style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text variant="caption" tone="tertiary" tabular>
            {time}
          </Text>
        </View>
        <Text variant="footnote" tone="secondary" numberOfLines={3}>
          {item.message}
        </Text>
        {!item.read ? (
          <View style={styles.unread}>
            <View style={[styles.dot, { backgroundColor: t.colors.primary }]} />
            <Text variant="caption" tone="primary" weight="semibold">
              New
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: t.space.md,
    minHeight: 72,
    paddingVertical: t.space.lg,
    paddingHorizontal: t.space.lg,
  },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: t.space.xs },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: t.space.sm },
  title: { flex: 1 },
  unread: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs, marginTop: t.space.xxs },
  dot: { width: 8, height: 8, borderRadius: 4 },
}));
