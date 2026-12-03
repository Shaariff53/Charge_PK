import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { PayoutDto } from '@charge-pk/shared';
import { useHostCharger, useHostChargers } from '@/hooks/useChargers';
import { useEarnings, useRequestPayout } from '@/hooks/usePayouts';
import { useRoleSwitch } from '@/hooks/useRoleSwitch';
import { useSignOut } from '@/hooks/useSignOut';
import { useAppStore } from '@/store/appStore';
import { formatPaisa, type HostCharger } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  ErrorState,
  ListItem,
  makeStyles,
  Rating,
  Row,
  Screen,
  SectionHeader,
  Skeleton,
  Stack,
  Text,
  useConfirm,
  useToast,
  type BadgeTone,
} from '@/ui';
import { HostHeader } from '@/features/host/HostHeader';
import { PayoutAccountSheet, ReplySheet } from '@/features/host/profileSheets';
import { commissionPercent, PAYOUT_METHOD_LABEL } from '@/features/host/format';

type Review = NonNullable<HostCharger['reviewsList']>[number];

function formatPhone(phone?: string): string {
  if (!phone) return '';
  const m = /^\+92(\d{3})(\d{7})$/.exec(phone.replace(/\s+/g, ''));
  return m ? `+92 ${m[1]} ${m[2]}` : phone;
}

function verificationSummary(chargers: HostCharger[]): { label: string; tone: BadgeTone; subtitle: string } {
  if (chargers.length === 0) return { label: 'Not started', tone: 'neutral', subtitle: 'Verify your identity before listing a charger' };
  if (chargers.some((c) => c.status === 'changes_requested' || c.status === 'rejected'))
    return { label: 'Action needed', tone: 'warning', subtitle: 'Some documents need another look' };
  if (chargers.some((c) => c.status === 'in_review' || c.status === 'submitted'))
    return { label: 'In review', tone: 'info', subtitle: 'We usually finish within 2 working days' };
  if (chargers.every((c) => c.isVerified)) return { label: 'Verified', tone: 'success', subtitle: 'CNIC, utility bill and charger checks' };
  return { label: 'Incomplete', tone: 'warning', subtitle: 'Finish your verification documents' };
}

const dateLabel = (iso: string, withYear = true) =>
  new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });

export const HostProfileScreen: React.FC = () => {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const user = useAppStore((state) => state.user);
  const signOut = useSignOut();
  const { switchTo, switching } = useRoleSwitch();

  const { data: earnings, isLoading: isLoadingPayout, isError: payoutError, refetch: refetchPayout } = useEarnings();
  const { data: hostChargers = [] } = useHostChargers();
  const requestPayoutMutation = useRequestPayout();

  // Reviews come with a listing's full details.
  const primaryCharger = hostChargers[0];
  const { data: primaryDetail } = useHostCharger(primaryCharger?.id);
  const reviewsList = primaryDetail?.reviewsList ?? [];
  const account = earnings?.account ?? null;
  const verification = verificationSummary(hostChargers);

  const [isEditAccountOpen, setIsEditAccountOpen] = useState(false);
  const [replyingReview, setReplyingReview] = useState<Review | null>(null);

  const accountShort = account ? `${PAYOUT_METHOD_LABEL[account.method]} ${account.accountNumberMasked}` : 'your account';

  const handleWithdraw = async () => {
    if (!earnings || earnings.availablePaisa <= 0) {
      toast({
        message: earnings?.awaitingConfirmationPaisa
          ? 'Nothing to withdraw yet. Earnings from a session arrive here once its meter readings are confirmed.'
          : 'Nothing to withdraw yet. Earnings arrive here after each completed session.',
        tone: 'neutral',
      });
      return;
    }
    if (!account) {
      setIsEditAccountOpen(true);
      return;
    }
    if (earnings.availablePaisa < 50_000) {
      toast({ message: 'The smallest payout is Rs 500. Your balance will get there after a few more sessions.', tone: 'neutral' });
      return;
    }
    const amount = formatPaisa(earnings.availablePaisa);
    const ok = await confirm({
      title: `Request ${amount}?`,
      message: `The Charge.pk team sends it to ${accountShort} (${account.accountTitle}). You can follow it under Payout history.`,
      confirmLabel: 'Request payout',
      icon: 'wallet-outline',
    });
    if (!ok) return;
    try {
      await requestPayoutMutation.mutateAsync(earnings.availablePaisa);
      toast({ message: `Payout of ${amount} requested.`, tone: 'success', duration: 4500 });
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not request the payout. Please try again.', tone: 'danger' });
    }
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'You will need a code sent to your phone to sign in again.',
      confirmLabel: 'Log out',
      destructive: true,
      icon: 'log-out-outline',
    });
    if (!ok) return;
    await signOut();
    router.replace('/(auth)/welcome');
  };

  return (
    <Screen header={<HostHeader title="Account" />}>
      <Stack gap="xxxl">
        {/* Account */}
        <Card variant="elevated" padding="xl">
          <Row gap="lg">
            <Avatar name={user?.name || 'Host'} uri={user?.avatar} size={64} />
            <Stack flex={1} gap="xs">
              <Text variant="title2" numberOfLines={2}>
                {user?.name || 'Host'}
              </Text>
              <Text variant="footnote" tone="secondary" numberOfLines={1}>
                {[formatPhone(user?.phone), user?.city].filter(Boolean).join(' · ')}
              </Text>
              <Row gap="sm" wrap style={{ rowGap: 6 }}>
                {verification.label === 'Verified' ? <Badge label="Verified host" tone="primary" icon="shield-checkmark" /> : null}
                {primaryCharger && primaryCharger.reviewCount > 0 ? <Rating value={primaryCharger.rating} count={primaryCharger.reviewCount} /> : null}
              </Row>
            </Stack>
          </Row>
        </Card>

        {/* Balance */}
        <Stack gap="md">
          <SectionHeader title="Earnings" />
          {isLoadingPayout ? (
            <Skeleton height={220} radius={16} />
          ) : payoutError || !earnings ? (
            <Card>
              <ErrorState compact message="We could not load your earnings." onAction={() => refetchPayout()} />
            </Card>
          ) : (
            <BalanceCard
              available={earnings.availablePaisa}
              awaiting={earnings.awaitingConfirmationPaisa}
              pending={earnings.pendingPayoutPaisa}
              paid={earnings.paidOutPaisa}
              gross={earnings.grossPaisa}
              fee={earnings.commissionPaisa}
              destination={accountShort}
              withdrawing={requestPayoutMutation.isPending}
              onWithdraw={handleWithdraw}
            />
          )}
        </Stack>

        {/* Payout account */}
        <Stack gap="md">
          <SectionHeader title="Payout account" />
          <Card padding="none">
            {isLoadingPayout ? (
              <View style={{ padding: 16 }}>
                <Skeleton height={40} />
              </View>
            ) : (
              <ListItem
                icon={account?.method === 'raast' ? 'business-outline' : 'wallet-outline'}
                iconTone="primary"
                title={account ? account.bankName || PAYOUT_METHOD_LABEL[account.method] : 'Add a payout account'}
                subtitle={
                  account
                    ? `${PAYOUT_METHOD_LABEL[account.method]} · ${account.method === 'raast' ? 'Account' : 'Mobile'} ${account.accountNumberMasked}
${account.accountTitle}`
                    : 'Needed before you can withdraw'
                }
                value="Edit"
                onPress={() => setIsEditAccountOpen(true)}
                accessibilityHint="Opens a form to change your payout account"
              />
            )}
          </Card>
        </Stack>

        {/* History */}
        <Stack gap="md">
          <SectionHeader title="Payout history" />
          {isLoadingPayout ? (
            <Skeleton height={180} radius={16} />
          ) : (earnings?.payouts ?? []).length === 0 ? (
            <Card variant="filled">
              <Text variant="callout" tone="secondary">
                No payouts yet. Requests you make appear here with their status.
              </Text>
            </Card>
          ) : (
            <Card padding="none">
              {(earnings?.payouts ?? []).map((po, i) => (
                <React.Fragment key={po.id}>
                  {i > 0 ? <Divider /> : null}
                  <PayoutRow payout={po} />
                </React.Fragment>
              ))}
            </Card>
          )}
          <Text variant="footnote" tone="tertiary">
            Charge.pk keeps a {commissionPercent}% fee on each completed session; the rest is yours. Payouts are sent by the
            Charge.pk team until automatic transfers are switched on.
          </Text>
        </Stack>

        {/* Reviews */}
        <Stack gap="md">
          <SectionHeader title={reviewsList.length ? `Reviews (${reviewsList.length})` : 'Reviews'} />
          {reviewsList.length === 0 ? (
            <Card variant="filled">
              <Text variant="callout" tone="secondary">
                No reviews yet. Drivers can review you after a completed session.
              </Text>
            </Card>
          ) : (
            <Card padding="none">
              {reviewsList.map((rev, i) => (
                <React.Fragment key={rev.id}>
                  {i > 0 ? <Divider /> : null}
                  <ReviewRow review={rev} onReply={() => setReplyingReview(rev)} />
                </React.Fragment>
              ))}
            </Card>
          )}
        </Stack>

        {/* Hosting */}
        <Stack gap="md">
          <SectionHeader title="Hosting" />
          <Card padding="none">
            <ListItem
              icon="shield-checkmark-outline"
              iconTone={verification.tone === 'success' ? 'success' : 'warning'}
              title="Verification"
              subtitle={verification.subtitle}
              trailing={<Badge label={verification.label} tone={verification.tone} dot />}
              chevron
              onPress={() => router.push('/(host)/verification')}
            />
            <Divider inset={68} />
            <ListItem
              icon="car-sport-outline"
              iconTone="primary"
              title="Switch to driving"
              subtitle="Find and book chargers for your own EV"
              disabled={switching}
              onPress={() => switchTo('driver')}
            />
          </Card>
        </Stack>

        {/* Settings and help */}
        <Stack gap="md">
          <SectionHeader title="Settings and help" />
          <Card padding="none">
            <ListItem icon="settings-outline" title="App settings" subtitle="Language, theme and notifications" onPress={() => router.push('/settings')} />
            <Divider inset={68} />
            <ListItem icon="help-buoy-outline" title="Help and support" subtitle="WhatsApp support and FAQ, 24/7" onPress={() => router.push('/support')} />
            <Divider inset={68} />
            <ListItem icon="document-text-outline" title="Host agreement" onPress={() => router.push('/legal/host-agreement')} />
          </Card>
          <Card padding="none">
            <ListItem icon="log-out-outline" title="Log out" destructive chevron={false} onPress={handleLogout} />
          </Card>
        </Stack>
      </Stack>

      <PayoutAccountSheet visible={isEditAccountOpen} account={account} onClose={() => setIsEditAccountOpen(false)} />
      <ReplySheet review={replyingReview} onClose={() => setReplyingReview(null)} />
    </Screen>
  );
};

/* ---------- Pieces ---------- */

function BalanceCard({
  available,
  awaiting,
  pending,
  paid,
  gross,
  fee,
  destination,
  withdrawing,
  onWithdraw,
}: {
  available: number;
  /** Earnings from sessions whose meter readings are still being checked (or have an open report). */
  awaiting: number;
  /** Payouts requested and not yet paid. */
  pending: number;
  paid: number;
  gross: number;
  fee: number;
  destination: string;
  withdrawing: boolean;
  onWithdraw: () => void;
}) {
  const stats = [
    { label: 'Paid out so far', value: formatPaisa(paid) },
    { label: 'Bookings before fees', value: formatPaisa(gross) },
    { label: `Charge.pk fee (${commissionPercent}%)`, value: formatPaisa(fee) },
  ];
  return (
    <Card variant="elevated" padding="xl">
      <Stack gap="lg">
        <Stack gap="xs">
          <Text variant="overline" tone="secondary">
            Available to withdraw
          </Text>
          <Text variant="display" tabular>
            {formatPaisa(available)}
          </Text>
          {awaiting > 0 ? (
            <Text variant="footnote" tone="secondary" tabular>
              {formatPaisa(awaiting)} more once the meter readings of recent sessions are confirmed.
            </Text>
          ) : null}
          {pending > 0 ? (
            <Text variant="footnote" tone="secondary" tabular>
              {formatPaisa(pending)} requested and on its way to you.
            </Text>
          ) : null}
        </Stack>
        <Button
          title={`Withdraw to ${destination}`}
          icon="arrow-down-circle-outline"
          fullWidth
          loading={withdrawing}
          disabled={available <= 0}
          onPress={onWithdraw}
        />
        <Divider />
        <Stack gap="sm">
          {stats.map((s) => (
            <Row key={s.label} justify="space-between" gap="md">
              <Text variant="subhead" tone="secondary">
                {s.label}
              </Text>
              <Text variant="subhead" weight="semibold" tabular>
                {s.value}
              </Text>
            </Row>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

function PayoutRow({ payout: po }: { payout: PayoutDto }) {
  const styles = useStyles();
  const status: { label: string; tone: BadgeTone } =
    po.status === 'paid'
      ? { label: 'Paid', tone: 'success' }
      : po.status === 'processing'
        ? { label: 'Processing', tone: 'info' }
        : po.status === 'rejected'
          ? { label: 'Not sent', tone: 'danger' }
          : { label: 'Requested', tone: 'warning' };
  return (
    <View style={styles.row}>
      <Row gap="md" align="flex-start">
        <Stack flex={1} gap="xxs">
          <Text variant="bodyStrong" tabular>
            {formatPaisa(po.amountPaisa)}
          </Text>
          <Text variant="footnote" tone="secondary">
            {dateLabel(po.createdAt)} · {PAYOUT_METHOD_LABEL[po.method]} {po.accountNumberMasked}
          </Text>
        </Stack>
        <Badge label={status.label} tone={status.tone} dot />
      </Row>
      {po.reference ? (
        <Text variant="footnote" tone="tertiary" selectable>
          Ref {po.reference}
        </Text>
      ) : null}
    </View>
  );
}

function ReviewRow({ review: rev, onReply }: { review: Review; onReply: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Row gap="md">
        <Avatar name={rev.author} size={36} />
        <Stack flex={1} gap="xxs">
          <Text variant="body" weight="medium" numberOfLines={1}>
            {rev.author}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {rev.vehicle} · {dateLabel(rev.date, false)}
          </Text>
        </Stack>
        <Rating value={rev.rating} />
      </Row>
      <Text variant="callout">{rev.comment}</Text>
      {rev.hostReply ? (
        <View style={styles.reply}>
          <Text variant="caption" tone="primary">
            Your reply
          </Text>
          <Text variant="footnote" tone="secondary">
            {rev.hostReply.replyText}
          </Text>
        </View>
      ) : (
        <Button title="Reply" icon="return-down-forward-outline" variant="ghost" size="sm" onPress={onReply} style={{ alignSelf: 'flex-start', marginLeft: -12 }} accessibilityLabel={`Reply to ${rev.author}`} />
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { gap: t.space.sm, paddingHorizontal: t.space.lg, paddingVertical: t.space.md },
  reply: {
    gap: t.space.xxs,
    padding: t.space.md,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surfaceMuted,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.primary,
  },
}));
