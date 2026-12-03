import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { VerificationDocuments } from '@charge-pk/shared';
import { useHostChargers, useResubmitCharger, useUpdateCharger } from '@/hooks/useChargers';
import { DraftService } from '@/services/draftService';
import type { ChargerListingDraft, ChargerStatus, HostCharger } from '@/types';
import { DOCUMENTS, TOTAL_STEPS } from '@/features/host-wizard/meta';
import { useUploader } from '@/features/host-wizard/upload';
import { EditChargerSheet } from '@/features/host/chargerSheets';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  Row,
  Screen,
  SectionHeader,
  Skeleton,
  Stack,
  Text,
  TopBar,
  badgeColors,
  makeStyles,
  useTheme,
  useToast,
  type BadgeTone,
  type IconName,
} from '@/ui';

const STATUS_INFO: Partial<Record<ChargerStatus, { label: string; tone: BadgeTone; icon: IconName; title: string; message: string }>> = {
  submitted: {
    label: 'In review',
    tone: 'info',
    icon: 'time-outline',
    title: 'We are reviewing your listing',
    message: 'Our team checks your details and documents. You get a notification as soon as it is decided. Drivers cannot see it yet.',
  },
  changes_requested: {
    label: 'Changes needed',
    tone: 'warning',
    icon: 'alert-circle-outline',
    title: 'A few changes are needed',
    message: 'Fix what our team asked for below, then resubmit. Your listing stays hidden from drivers until it is approved.',
  },
  approved: {
    label: 'Live',
    tone: 'success',
    icon: 'checkmark-circle-outline',
    title: 'Your listing is live',
    message: 'Drivers can find and book it. Manage prices, hours and closed dates from your chargers.',
  },
  rejected: {
    label: 'Not approved',
    tone: 'danger',
    icon: 'close-circle-outline',
    title: 'We could not approve this listing',
    message: 'The reason is below. Contact support if you think this is a mistake.',
  },
  suspended: {
    label: 'Paused by Charge.pk',
    tone: 'danger',
    icon: 'ban-outline',
    title: 'This listing is paused',
    message: 'It is hidden from drivers while our team looks into a report. Contact support to resolve it.',
  },
};

const FIELD_LABEL: Record<string, string> = {
  name: 'Name',
  description: 'Description',
  photos: 'Photos',
  city: 'City',
  area: 'Area',
  street: 'Street',
  houseNo: 'House number',
  location: 'Map location',
  accessInstructions: 'Access instructions',
  brand: 'Brand',
  model: 'Model',
  powerKw: 'Power',
  connectors: 'Connectors',
  ...Object.fromEntries(DOCUMENTS.map((d) => [d.key, d.title])),
};

/** Where each of the host's listings stands in review, with what to do next. */
export default function VerificationStatusScreen() {
  const t = useTheme();
  const { data: listings = [], isLoading, isError, refetch, isRefetching } = useHostChargers();
  const [draft, setDraft] = useState<ChargerListingDraft | null>(null);
  const [editing, setEditing] = useState<HostCharger | null>(null);

  const loadDraft = useCallback(() => {
    DraftService.peekDraft().then(setDraft);
  }, []);
  useEffect(() => {
    loadDraft();
  }, [loadDraft]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(host)/(tabs)/chargers'));
  const header = (
    <TopBar title="Verification" back={goBack} actions={<IconButton icon="refresh" accessibilityLabel="Refresh status" onPress={() => refetch()} disabled={isRefetching} />} />
  );

  if (isLoading) {
    return (
      <Screen header={header}>
        <Stack gap="lg" accessibilityLabel="Loading verification status">
          <Skeleton height={200} radius={t.radius.lg} />
          <Skeleton height={120} radius={t.radius.lg} />
        </Stack>
      </Screen>
    );
  }
  if (isError) {
    return (
      <Screen header={header}>
        <ErrorState message="We could not load your listings. Check your connection and try again." onAction={() => refetch()} />
      </Screen>
    );
  }

  const ordered = [...listings].sort((a, b) => (a.status === 'approved' ? 1 : 0) - (b.status === 'approved' ? 1 : 0));

  return (
    <Screen header={header} refreshing={isRefetching} onRefresh={() => refetch()}>
      <Stack gap="xxl">
        {draft ? (
          <Card variant="filled">
            <Row gap="md">
              <Icon name="create-outline" size="md" tone="primary" />
              <Stack flex={1} gap="xxs">
                <Text variant="bodyStrong">{draft.name || 'Your new listing'}</Text>
                <Text variant="footnote" tone="secondary">
                  Not submitted yet · step {Math.min(draft.currentStep || 1, TOTAL_STEPS)} of {TOTAL_STEPS}
                </Text>
              </Stack>
              <Button title="Continue" size="sm" onPress={() => router.push('/(host)/wizard')} />
            </Row>
          </Card>
        ) : null}

        {ordered.length === 0 && !draft ? (
          <EmptyState icon="flash-outline" title="No listings yet" message="List your charger: our team checks it, then drivers can book it." actionLabel="List a charger" onAction={() => router.push('/(host)/wizard')} />
        ) : null}

        {ordered.map((c) => (
          <ListingStatusCard key={c.id} charger={c} onEdit={() => setEditing(c)} />
        ))}

        {ordered.length > 0 ? <Button title="List another charger" icon="add" variant="outline" onPress={() => router.push('/(host)/wizard')} /> : null}
      </Stack>
      <EditChargerSheet charger={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}

function ListingStatusCard({ charger: c, onEdit }: { charger: HostCharger; onEdit: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const update = useUpdateCharger();
  const resubmit = useResubmitCharger();
  const { busy, upload } = useUploader('kyc_document');
  const info = STATUS_INFO[c.status] ?? STATUS_INFO.submitted!;
  const tone = badgeColors(t, info.tone);
  const notes = Object.entries(c.reviewNotes ?? {});
  const fixing = c.status === 'changes_requested';
  const docsToFix = fixing ? DOCUMENTS.filter((d) => notes.some(([k]) => k === d.key)) : [];

  const replaceDoc = async (key: string) => {
    const uploaded = await upload(key);
    if (!uploaded) return;
    try {
      const documents = { ...(c.documents ?? {}), [key]: uploaded.fileId } as VerificationDocuments;
      await update.mutateAsync({ id: c.id, updates: { documents } });
      toast({ message: 'Document replaced. Resubmit when everything is fixed.', tone: 'success' });
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not save the document. Try again.', tone: 'danger' });
    }
  };

  const send = async () => {
    try {
      await resubmit.mutateAsync(c.id);
      toast({ message: 'Sent back for review. We will let you know.', tone: 'success' });
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not resubmit. Try again.', tone: 'danger' });
    }
  };

  return (
    <Card variant="elevated" padding="xl">
      <Stack gap="lg">
        <Row justify="space-between" align="flex-start">
          <View style={[styles.statusIcon, { backgroundColor: tone.bg }]}>
            <Icon name={info.icon} size="xl" color={tone.fg} />
          </View>
          <Badge label={info.label} tone={info.tone} dot size="md" />
        </Row>
        <Stack gap="xs">
          <Text variant="title3" accessibilityRole="header">
            {info.title}
          </Text>
          <Text variant="callout" tone="secondary">
            {info.message}
          </Text>
        </Stack>
        <View style={styles.station}>
          <Icon name="flash-outline" size="sm" tone="primary" />
          <Text variant="subhead" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {c.name}
          </Text>
          <Text variant="subhead" tone="secondary" numberOfLines={1}>
            {c.address}
          </Text>
        </View>

        {c.reviewMessage ? (
          <Stack gap="xs">
            <SectionHeader title="From our team" />
            <Text variant="callout">{c.reviewMessage}</Text>
          </Stack>
        ) : null}
        {notes.length > 0 ? (
          <Card variant="filled" padding="none">
            {notes.map(([field, note], i) => (
              <React.Fragment key={field}>
                {i > 0 ? <Divider inset={t.space.lg} /> : null}
                <Stack gap="xxs" padding="lg">
                  <Text variant="label">{FIELD_LABEL[field] ?? field}</Text>
                  <Text variant="footnote" tone="secondary">
                    {note}
                  </Text>
                </Stack>
              </React.Fragment>
            ))}
          </Card>
        ) : null}

        {docsToFix.length > 0 ? (
          <Stack gap="sm">
            {docsToFix.map((d) => (
              <Button key={d.key} title={`Upload a new ${d.title}`} icon="camera-outline" variant="secondary" loading={busy === d.key} disabled={!!busy} onPress={() => replaceDoc(d.key)} />
            ))}
          </Stack>
        ) : null}

        {fixing ? (
          <Row gap="sm">
            <Button title="Edit details" icon="create-outline" variant="outline" onPress={onEdit} style={{ flex: 1 }} />
            <Button title="Resubmit" icon="paper-plane-outline" loading={resubmit.isPending} onPress={send} style={{ flex: 1 }} />
          </Row>
        ) : c.status === 'approved' ? (
          <Button title="Manage this charger" icon="settings-outline" variant="outline" onPress={() => router.push('/(host)/(tabs)/chargers')} />
        ) : c.status === 'rejected' || c.status === 'suspended' ? (
          <Button title="Contact support" icon="chatbubbles-outline" variant="outline" onPress={() => router.push('/support')} />
        ) : null}
      </Stack>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  statusIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  station: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs, padding: t.space.md, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceMuted },
}));
