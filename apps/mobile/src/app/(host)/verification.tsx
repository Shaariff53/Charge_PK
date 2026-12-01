import React, { useCallback, useEffect, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { router } from 'expo-router';
import {
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  IconButton,
  ListItem,
  Row,
  Screen,
  SectionHeader,
  Sheet,
  Skeleton,
  Stack,
  Text,
  TopBar,
  badgeColors,
  makeStyles,
  useTheme,
  useToast,
  type IconName,
} from '@/ui';
import type { ChargerListingDraft, ChargerStatus } from '@/types';
import { DraftService } from '@/services/draftService';
import { CONTACT, isLiveContactEnabled } from '@/config/contact';
import { ENV } from '@/config/env';
import { CITY_OPTIONS, SAMPLE_DOCUMENTS, TOTAL_STEPS, documentsFor, type DocumentMeta } from '@/features/host-wizard/meta';
import { DOC_STATE_INFO, STATUS_INFO, docState, timeline, type TimelineState } from '@/features/host-wizard/verificationStatus';

const SIMULATED: { id: ChargerStatus; label: string }[] = [
  { id: 'draft', label: 'Draft' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'in_review', label: 'In review' },
  { id: 'changes_requested', label: 'Changes requested' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'suspended', label: 'Suspended' },
];

export default function VerificationStatusScreen() {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const [draft, setDraft] = useState<ChargerListingDraft | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const loadStatus = useCallback(async () => {
    setDraft(await DraftService.loadDraft());
  }, []);

  useEffect(() => {
    let alive = true;
    DraftService.loadDraft().then((saved) => {
      if (alive) setDraft(saved);
    });
    return () => {
      alive = false;
    };
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await loadStatus();
    } finally {
      setRefreshing(false);
    }
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(host)/(tabs)/chargers'));

  const header = (
    <TopBar
      title="Verification"
      back={goBack}
      actions={<IconButton icon="refresh" accessibilityLabel="Refresh status" onPress={refresh} disabled={refreshing} />}
    />
  );

  if (!draft) {
    return (
      <Screen header={header}>
        <Stack gap="lg" accessibilityLabel="Loading verification status">
          <Skeleton height={220} radius={t.radius.lg} />
          <Skeleton height={160} radius={t.radius.lg} />
          <Skeleton height={72} radius={t.radius.lg} />
          <Skeleton height={72} radius={t.radius.lg} />
        </Stack>
      </Screen>
    );
  }

  const status = draft.status || 'draft';
  const info = STATUS_INFO[status] ?? STATUS_INFO.draft;
  const tone = badgeColors(t, info.tone);
  const docs = documentsFor(draft);
  const rejectedCount = docs.filter((d) => draft[d.key]?.status === 'rejected').length;
  const approvedCount = docs.filter((d) => docState(draft[d.key], status) === 'approved').length;
  const missingCount = docs.filter((d) => !draft[d.key]?.uri).length;
  const docsSummary = rejectedCount
    ? 'Replace each document marked Needs changes. Real uploads are coming soon, so this preview uses a sample image.'
    : missingCount
      ? 'Add the missing documents in the listing wizard before you submit.'
      : status === 'draft'
        ? 'Your documents are sent for review when you submit the listing.'
        : status === 'approved'
          ? 'All documents were checked and accepted.'
          : 'Nothing to do for now. We will tell you if anything needs changing.';
  const city = CITY_OPTIONS.find((c) => c.value === draft.city)?.label ?? draft.city;

  /* ---------- Actions (same outcomes as before, now with visible feedback) ---------- */

  const simulate = async (next: ChargerStatus) => {
    const reasons =
      next === 'changes_requested'
        ? {
            utilityBill: 'The reference number on the bill is blurred. Please retake it in clear daylight.',
            breakerPhoto: 'The breaker amperage rating is cut off. Make sure the 32 A or 63 A mark is visible.',
          }
        : undefined;
    setDraft(await DraftService.setStatus(next, reasons));
  };

  const replaceDoc = async (meta: DocumentMeta) => {
    const updated = await DraftService.resubmitRejectedDoc(meta.key, SAMPLE_DOCUMENTS[meta.key]);
    setDraft(updated);
    toast(
      updated.status === 'in_review'
        ? { message: 'All fixes sent. Your listing is back in review.', tone: 'success' }
        : { message: `Sample image added for ${meta.title}. Real uploads are coming soon.`, icon: 'image-outline' }
    );
  };

  const resubmitAll = async () => {
    if (rejectedCount > 0) {
      toast({
        message: `Replace the ${rejectedCount === 1 ? 'document' : `${rejectedCount} documents`} marked Needs changes first.`,
        tone: 'warning',
      });
      return;
    }
    setBusy(true);
    try {
      setDraft(await DraftService.setStatus('in_review'));
      toast({ message: 'Resubmitted. Our team will review your documents again.', tone: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const action: { title: string; icon: IconName; onPress: () => void; variant?: 'primary' | 'outline' } = (() => {
    switch (status) {
      case 'draft':
        return { title: `Continue listing, step ${draft.currentStep || 1} of ${TOTAL_STEPS}`, icon: 'arrow-forward', onPress: () => router.push('/(host)/wizard') };
      case 'submitted':
      case 'in_review':
        return { title: 'View submitted details', icon: 'document-text-outline', onPress: () => router.push('/(host)/wizard'), variant: 'outline' };
      case 'changes_requested':
        return { title: 'Resubmit for review', icon: 'paper-plane-outline', onPress: resubmitAll };
      case 'approved':
        return { title: 'Go to host dashboard', icon: 'speedometer-outline', onPress: () => router.replace('/(host)/(tabs)/dashboard') };
      case 'rejected':
        return { title: 'Contact support', icon: 'chatbubbles-outline', onPress: () => setSupportOpen(true) };
      case 'suspended':
        return {
          title: 'Request reactivation',
          icon: 'refresh-circle-outline',
          onPress: () =>
            toast({ message: 'Reactivation requested. Our operations team will check and re-enable it within 2 hours.', tone: 'success' }),
        };
      default:
        return { title: 'Refresh', icon: 'refresh', onPress: refresh };
    }
  })();

  const contactEnabled = isLiveContactEnabled();

  return (
    <Screen
      header={header}
      refreshing={refreshing}
      onRefresh={refresh}
      footer={<Button title={action.title} icon={action.icon} variant={action.variant ?? 'primary'} onPress={action.onPress} loading={busy} fullWidth />}
    >
      <Stack gap="xxl">
        {/* Overall status */}
        <Card variant="elevated" padding="xl">
          <Stack gap="lg">
            <Row justify="space-between" align="flex-start">
              <View style={[styles.statusIcon, { backgroundColor: tone.bg }]}>
                <Icon name={info.icon} size="xl" color={tone.fg} />
              </View>
              <Badge label={info.label} tone={info.tone} dot size="md" />
            </Row>
            <Stack gap="xs">
              <Text variant="title2" accessibilityRole="header">
                {info.title}
              </Text>
              <Text variant="callout" tone="secondary">
                {info.message}
              </Text>
            </Stack>
            <View style={styles.station}>
              <Icon name="flash-outline" size="sm" tone="primary" />
              <Text variant="subhead" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
                {draft.name || 'Your charger'}
              </Text>
              <Text variant="subhead" tone="secondary" numberOfLines={1}>
                {city}
              </Text>
            </View>
          </Stack>
        </Card>

        {/* Progress */}
        <Stack gap="md">
          <SectionHeader title="Progress" />
          <Card padding="lg">
            <Stack gap="none">
              {timeline(status).map((s, i, all) => (
                <TimelineRow key={s.title} {...s} last={i === all.length - 1} />
              ))}
            </Stack>
          </Card>
        </Stack>

        {/* Documents */}
        <Stack gap="md">
          <Stack gap="xxs">
            <Row justify="space-between">
              <SectionHeader title="Documents" />
              <Text variant="footnote" tone={rejectedCount ? 'danger' : 'secondary'} weight={rejectedCount ? 'semibold' : 'regular'} tabular>
                {rejectedCount
                  ? `${rejectedCount} ${rejectedCount === 1 ? 'needs' : 'need'} changes`
                  : `${approvedCount} of ${docs.length} approved`}
              </Text>
            </Row>
            <Text variant="footnote" tone="secondary">
              {docsSummary}
            </Text>
          </Stack>
          <Card padding="none" style={{ overflow: 'hidden' }}>
            {docs.map((meta, i) => (
              <React.Fragment key={meta.key}>
                {i > 0 ? <Divider inset={t.space.lg} /> : null}
                <DocumentStatusRow meta={meta} draft={draft} onReplace={() => replaceDoc(meta)} />
              </React.Fragment>
            ))}
          </Card>
        </Stack>

        {/* Demo controls: preview every status without a backend */}
        {ENV.APP_ENV !== 'production' ? (
          <Card variant="filled" padding="lg">
            <Stack gap="md">
              <Stack gap="xxs">
                <Text variant="overline" tone="secondary">
                  Demo controls
                </Text>
                <Text variant="footnote" tone="secondary">
                  Preview each verification status. Only shown in test builds.
                </Text>
              </Stack>
              <Row gap="sm" wrap>
                {SIMULATED.map((s) => (
                  <Chip key={s.id} label={s.label} selected={status === s.id} onPress={() => simulate(s.id)} />
                ))}
              </Row>
            </Stack>
          </Card>
        ) : null}
      </Stack>

      <Sheet visible={supportOpen} onClose={() => setSupportOpen(false)} title="Contact host support" subtitle="Our verification team can explain the decision and help you appeal.">
        <Card padding="none" style={{ overflow: 'hidden' }}>
          <ListItem
            title="Email"
            subtitle={CONTACT.hostVerificationEmail}
            icon="mail-outline"
            iconTone="primary"
            onPress={contactEnabled ? () => Linking.openURL(`mailto:${CONTACT.hostVerificationEmail}`).catch(() => undefined) : undefined}
          />
          <Divider inset={68} />
          <ListItem
            title="WhatsApp"
            subtitle={CONTACT.whatsappNumber}
            icon="logo-whatsapp"
            iconTone="success"
            onPress={contactEnabled ? () => Linking.openURL(`https://wa.me/${CONTACT.whatsappInternational}`).catch(() => undefined) : undefined}
          />
        </Card>
      </Sheet>
    </Screen>
  );
}

function TimelineRow({ title, detail, state, note, last }: { title: string; detail: string; state: TimelineState; note: string; last: boolean }) {
  const t = useTheme();
  const icon: IconName =
    state === 'done' ? 'checkmark-circle' : state === 'blocked' ? 'alert-circle' : state === 'current' ? 'radio-button-on' : 'ellipse-outline';
  const color =
    state === 'done' ? t.colors.success : state === 'blocked' ? t.colors.danger : state === 'current' ? t.colors.primary : t.colors.borderStrong;
  const noteTone = state === 'done' ? 'success' : state === 'blocked' ? 'danger' : state === 'current' ? 'primary' : 'tertiary';
  return (
    <View style={{ flexDirection: 'row', gap: t.space.md }}>
      <View style={{ alignItems: 'center', width: 24 }}>
        <Icon name={icon} size="lg" color={color} />
        {!last ? <View style={{ flex: 1, width: 2, minHeight: 16, marginVertical: t.space.xs, backgroundColor: state === 'done' ? t.colors.success : t.colors.border }} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : t.space.lg, gap: t.space.xxs }}>
        <Row justify="space-between" gap="sm" align="flex-start">
          <Text variant="body" weight="medium" style={{ flex: 1 }}>
            {title}
          </Text>
          <Text variant="footnote" weight="semibold" tone={noteTone}>
            {note}
          </Text>
        </Row>
        <Text variant="footnote" tone="secondary">
          {detail}
        </Text>
      </View>
    </View>
  );
}

function DocumentStatusRow({ meta, draft, onReplace }: { meta: DocumentMeta; draft: ChargerListingDraft; onReplace: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const doc = draft[meta.key];
  const state = docState(doc, draft.status || 'draft');
  const info = DOC_STATE_INFO[state];
  return (
    <View style={styles.docRow}>
      <Row gap="md" align="flex-start">
        {doc?.uri ? (
          <Image source={{ uri: doc.uri }} style={styles.thumb} accessibilityLabel={`${meta.title}, sample image`} />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Icon name={meta.icon} size="md" tone="tertiary" />
          </View>
        )}
        <Stack flex={1} gap="xs" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Row gap="sm" justify="space-between" align="flex-start">
            <Text variant="body" weight="medium" style={{ flex: 1 }}>
              {meta.title}
            </Text>
            <Badge label={info.label} tone={info.tone} dot />
          </Row>
          {state === 'missing' || state === 'rejected' ? (
            <Text variant="footnote" tone="secondary">
              {info.next}
            </Text>
          ) : null}
        </Stack>
      </Row>
      {state === 'rejected' ? (
        <Stack gap="md" style={{ marginTop: t.space.md, marginLeft: 44 + t.space.md }}>
          {doc?.reason ? (
            <View style={styles.reason}>
              <Text variant="caption" tone="danger">
                What to fix
              </Text>
              <Text variant="footnote">{doc.reason}</Text>
            </View>
          ) : null}
          <Button title="Replace with sample image" icon="camera-outline" variant="secondary" size="sm" onPress={onReplace} style={{ alignSelf: 'flex-start' }} accessibilityHint="Real uploads are coming soon" />
        </Stack>
      ) : state === 'missing' ? (
        <Button title="Add in listing wizard" variant="ghost" size="sm" iconRight="arrow-forward" onPress={() => router.push('/(host)/wizard')} style={{ alignSelf: 'flex-start', marginTop: t.space.sm, marginLeft: 44 }} />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  statusIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  station: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: t.space.md,
    minHeight: 40,
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.surfaceMuted,
  },
  docRow: { padding: t.space.lg },
  thumb: { width: 44, height: 44, borderRadius: t.radius.sm, backgroundColor: t.colors.surfaceMuted },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  reason: {
    gap: t.space.xxs,
    padding: t.space.md,
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.dangerSoft,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.danger,
  },
}));
