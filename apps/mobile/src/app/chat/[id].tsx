import React, { useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CONTACT, isLiveContactEnabled } from '@/config/contact';
import { useBooking } from '@/hooks/useBookings';
import { useChatMessages, useSendMessage } from '@/hooks/useChat';
import { useTranslation } from '@/locales/i18n';
import { useAppStore } from '@/store/appStore';
import type { Booking, BookingStatus, ChatMessage } from '@/types';
import { AppHaptics } from '@/utils/haptics';
import { ChatComposer } from '@/features/shared/ChatComposer';
import { groupByDay, timeLabel } from '@/features/shared/dates';
import { sentenceCase } from '@/features/shared/format';
import { MessageBubble } from '@/features/shared/MessageBubble';
import {
  Badge,
  Chip,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  makeStyles,
  Row,
  Screen,
  Skeleton,
  Stack,
  Text,
  TopBar,
  useTheme,
  useToast,
  type BadgeTone,
} from '@/ui';

const STATUS: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Waiting for host', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  active: { label: 'Charging now', tone: 'primary' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  rejected: { label: 'Declined', tone: 'danger' },
  disputed: { label: 'In dispute', tone: 'warning' },
  no_show: { label: 'No-show', tone: 'danger' },
};

const QUICK_REPLIES = {
  driver: ['Arriving in 10 minutes', 'I am at the main gate', 'What should I tell gate security?', 'Starting to charge now'],
  host: ['The gate code is ready', 'The driveway on the left is open', 'The 22 kW cable is on the porch', 'Solar output is at its peak'],
};

/** "Open": can send. "Locked": waiting for the host to approve. "Ended": history only. */
type ChatMode = 'open' | 'locked' | 'ended';

function chatMode(status: BookingStatus): ChatMode {
  if (status === 'approved' || status === 'active') return 'open';
  if (status === 'pending') return 'locked';
  return 'ended';
}

function slotLabel(b: Booking): string {
  const fmt = (v: string) => (v.includes('T') ? timeLabel(v) : v);
  return `${b.date} · ${fmt(b.startTime)} – ${fmt(b.endTime)}`;
}

export default function ChatScreen() {
  const t = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const toast = useToast();
  const { t: tr } = useTranslation();
  const { id: bookingId } = useLocalSearchParams<{ id: string }>();
  const activeRole = useAppStore((s) => s.activeRole);
  const wide = useWindowDimensions().width >= 768;

  const bookingQuery = useBooking(bookingId);
  const booking = bookingQuery.data;
  const messagesQuery = useChatMessages(bookingId);
  const messages = useMemo(() => messagesQuery.data ?? [], [messagesQuery.data]);
  const sendMessage = useSendMessage();

  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollViewInstance>(null);
  const firstLayout = useRef(true);

  const mode: ChatMode = booking ? chatMode(booking.status) : 'locked';
  const counterpartRole = activeRole === 'host' ? 'Driver' : 'Host';
  const counterpartName =
    activeRole === 'host' ? (booking?.driverId === 'usr-901' ? 'Hamza Khan' : 'Guest driver') : booking?.hostName || 'Host';

  const groups = useMemo(() => groupByDay(messages, (m) => m.createdAt), [messages]);

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || !bookingId || mode !== 'open') return;
    AppHaptics.impactLight();
    if (!preset) setInput('');
    try {
      await sendMessage.mutateAsync({ bookingId, text });
    } catch {
      AppHaptics.error();
      if (!preset) setInput(text);
      toast({ message: 'Message not sent. Please try again.', tone: 'danger' });
    }
  };

  const callCounterpart = () => {
    AppHaptics.impactMedium();
    if (!isLiveContactEnabled()) {
      toast({ message: 'Calling is not available in this test version yet.', tone: 'warning' });
      return;
    }
    Linking.openURL(`tel:${CONTACT.whatsappNumber}`).catch(() => toast({ message: 'Calling is not available on this device.', tone: 'danger' }));
  };

  const whatsappCounterpart = () => {
    AppHaptics.impactMedium();
    if (!isLiveContactEnabled()) {
      toast({ message: 'WhatsApp is not available in this test version yet.', tone: 'warning' });
      return;
    }
    const text = encodeURIComponent(`Assalam-o-Alaikum! About Charge.pk booking ${bookingId} at ${booking?.chargerName ?? 'your charger'}.`);
    Linking.openURL(`https://wa.me/${CONTACT.whatsappInternational}?text=${text}`).catch(() =>
      toast({ message: 'Could not open WhatsApp.', tone: 'danger' })
    );
  };

  const header = (
    <TopBar
      back
      title={booking ? counterpartName : sentenceCase(tr('chat.title'))}
      subtitle={booking ? counterpartRole : undefined}
      actions={
        booking && mode === 'open' ? (
          <>
            <IconButton icon="call-outline" accessibilityLabel={`Call ${counterpartName}`} onPress={callCounterpart} />
            <IconButton icon="logo-whatsapp" accessibilityLabel={`WhatsApp ${counterpartName}`} onPress={whatsappCounterpart} />
          </>
        ) : null
      }
    />
  );

  // Loading the booking.
  if (bookingQuery.isLoading) {
    return (
      <Screen header={header} scroll={false}>
        <Stack gap="lg" style={{ paddingTop: t.space.lg }}>
          <Skeleton height={72} radius={t.radius.lg} />
          <Skeleton height={44} width="64%" radius={t.radius.lg} />
          <Skeleton height={44} width="52%" radius={t.radius.lg} style={{ alignSelf: 'flex-end' }} />
          <Skeleton height={64} width="70%" radius={t.radius.lg} />
        </Stack>
      </Screen>
    );
  }

  if (bookingQuery.isError) {
    return (
      <Screen header={header}>
        <ErrorState onAction={() => bookingQuery.refetch()} />
      </Screen>
    );
  }

  if (!booking) {
    return (
      <Screen header={header}>
        <EmptyState
          icon="chatbubbles-outline"
          title="Conversation not found"
          message="This booking may have been removed. Your other bookings are still in the Bookings tab."
          actionLabel="Go to bookings"
          onAction={() => router.replace(activeRole === 'host' ? '/(host)/(tabs)/bookings' : '/(driver)/(tabs)/bookings')}
        />
      </Screen>
    );
  }

  const status = STATUS[booking.status];

  const context = (
    <View style={styles.contextWrap}>
      <Pressable
        onPress={() => router.push(`/booking/${booking.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${booking.chargerName}, ${slotLabel(booking)}, ${status.label}`}
        accessibilityHint="Opens the booking"
        style={({ pressed }) => [styles.context, pressed && { backgroundColor: t.colors.surfaceMuted }]}
      >
        <View style={styles.contextIcon}>
          <Icon name="flash-outline" size="md" tone="primary" />
        </View>
        <View style={{ flex: 1, gap: t.space.xs }}>
          <Text variant="subhead" weight="semibold" numberOfLines={1}>
            {booking.chargerName}
          </Text>
          <Row gap="sm" wrap>
            <Text variant="footnote" tone="secondary" numberOfLines={1} tabular>
              {slotLabel(booking)}
            </Text>
            <Badge label={status.label} tone={status.tone} dot />
          </Row>
        </View>
        <Icon name="chevron-forward" size="sm" tone="tertiary" />
      </Pressable>
      {mode === 'open' && booking.gateCode ? (
        <View style={styles.gate}>
          <Icon name="key-outline" size="sm" tone="secondary" />
          <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
            {sentenceCase(tr('chat.gateCodeNotice'))}
          </Text>
          <Text variant="subhead" weight="semibold" tabular selectable>
            {booking.gateCode}
          </Text>
        </View>
      ) : null}
    </View>
  );

  if (mode === 'locked') {
    return (
      <Screen header={header} padded={false} scroll={false}>
        {context}
        <View style={styles.center}>
          <EmptyState
            icon="lock-closed-outline"
            title={sentenceCase(tr('chat.lockedTitle'))}
            message={tr('chat.lockedSub')}
            actionLabel="View booking"
            onAction={() => router.replace(`/booking/${booking.id}`)}
          />
        </View>
      </Screen>
    );
  }

  const quickReplies = QUICK_REPLIES[activeRole === 'host' ? 'host' : 'driver'].map((qr) => (
    <Chip key={qr} label={qr} onPress={() => send(qr)} disabled={sendMessage.isPending} />
  ));

  const footer =
    mode === 'open' ? (
      <View style={{ gap: t.space.md }}>
        {wide ? (
          // Wide screens have no swipe hint, so the chips wrap instead of scrolling sideways.
          <Row gap="sm" wrap style={styles.pad} accessibilityLabel="Quick replies">
            {quickReplies}
          </Row>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.replies}
            accessibilityLabel="Quick replies"
          >
            {quickReplies}
          </ScrollView>
        )}
        <View style={styles.pad}>
          <ChatComposer
            value={input}
            onChange={setInput}
            onSend={() => send()}
            sending={sendMessage.isPending}
            placeholder={tr('chat.inputPlaceholder')}
          />
        </View>
      </View>
    ) : (
      <Row gap="sm" style={styles.pad}>
        <Icon name="lock-closed-outline" size="sm" tone="secondary" />
        <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
          This booking has ended, so the chat is read-only.
        </Text>
      </Row>
    );

  return (
    <Screen header={header} padded={false} scroll={false} footer={footer}>
      {context}
      {messagesQuery.isError ? (
        <View style={styles.center}>
          <ErrorState title="Messages did not load" onAction={() => messagesQuery.refetch()} compact />
        </View>
      ) : messagesQuery.isLoading ? (
        <Stack gap="md" style={[styles.pad, { paddingTop: t.space.xl }]}>
          <Skeleton height={44} width="64%" radius={t.radius.lg} />
          <Skeleton height={44} width="52%" radius={t.radius.lg} style={{ alignSelf: 'flex-end' }} />
          <Skeleton height={64} width="70%" radius={t.radius.lg} />
        </Stack>
      ) : messages.length === 0 ? (
        <View style={styles.center}>
          <EmptyState
            compact
            icon="chatbubbles-outline"
            title={mode === 'open' ? 'No messages yet' : 'No messages'}
            message={
              mode === 'open'
                ? activeRole === 'host'
                  ? 'Say hello or share access details with your driver.'
                  : 'Say hello, or let the host know when you will arrive.'
                : 'Nothing was sent in this booking.'
            }
          />
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          // Keep the newest message in view when the composer grows or the keyboard opens.
          onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
          onContentSizeChange={() => {
            scrollRef.current?.scrollToEnd({ animated: !firstLayout.current });
            firstLayout.current = false;
          }}
        >
          <Row gap="xs" justify="center" style={styles.privacy}>
            <Icon name="shield-checkmark-outline" size="xs" tone="tertiary" />
            <Text variant="caption" tone="tertiary" align="center">
              Only you and the {counterpartRole.toLowerCase()} of this booking can see these messages.
            </Text>
          </Row>
          {groups.map((g) => (
            <View key={g.key}>
              <Text variant="caption" tone="secondary" weight="semibold" align="center" style={styles.day} accessibilityRole="header">
                {g.label}
              </Text>
              {g.items.map((m, i) => (
                <MessageRow key={m.id} message={m} prev={g.items[i - 1]} next={g.items[i + 1]} activeRole={activeRole} />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

function MessageRow({ message, prev, next, activeRole }: { message: ChatMessage; prev?: ChatMessage; next?: ChatMessage; activeRole: string }) {
  const mine = message.senderRole === activeRole;
  const first = !prev || prev.senderRole !== message.senderRole;
  const last = !next || next.senderRole !== message.senderRole;
  return <MessageBubble text={message.text} mine={mine} first={first} last={last} time={timeLabel(message.createdAt)} read={message.isRead} />;
}

const useStyles = makeStyles((t) => ({
  pad: { paddingHorizontal: t.layout.screenPadding },
  contextWrap: {
    marginHorizontal: t.layout.screenPadding,
    marginTop: t.space.xs,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    overflow: 'hidden',
  },
  context: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 64,
    paddingVertical: t.space.md,
    paddingLeft: t.space.md,
    paddingRight: t.space.sm,
  },
  contextIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.space.lg,
    paddingVertical: t.space.sm + 2,
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    backgroundColor: t.colors.surfaceMuted,
  },
  center: { flex: 1, justifyContent: 'center' },
  list: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: t.layout.screenPadding, paddingTop: t.space.lg, paddingBottom: t.space.lg },
  privacy: { paddingHorizontal: t.space.lg, flexWrap: 'wrap' },
  day: { marginTop: t.space.xl, marginBottom: t.space.xs },
  replies: { paddingHorizontal: t.layout.screenPadding, gap: t.space.sm },
}));
