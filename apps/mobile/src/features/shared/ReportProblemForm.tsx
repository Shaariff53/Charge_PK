import React, { useState } from 'react';
import { View } from 'react-native';
import { useCreateDispute } from '@/hooks/useDisputes';
import { useAppStore } from '@/store/appStore';
import type { DisputeReason } from '@/types';
import { AppHaptics } from '@/utils/haptics';
import { formatPhone } from './format';
import { Badge, Button, Card, Icon, Select, Stack, Text, TextField, useTheme, useToast, type SelectOption } from '@/ui';

/** Topics shown in the form. Account deletion is filed as an "other" ticket until a deletion API exists. */
export type ReportTopic = DisputeReason | 'account_deletion';

const TOPICS: SelectOption<ReportTopic>[] = [
  { value: 'ice_blocking_bay', label: 'A petrol car is blocking the bay', icon: 'car-outline' },
  { value: 'charger_broken_power_cut', label: 'Charger not working or power cut', icon: 'flash-off-outline' },
  { value: 'host_unavailable_access_denied', label: 'Host unavailable or no gate access', icon: 'key-outline' },
  { value: 'overstay_bay_blocked', label: 'Another EV is overstaying', icon: 'time-outline' },
  { value: 'billing_paisa_discrepancy', label: 'Wrong charge or billing problem', icon: 'receipt-outline' },
  { value: 'safety_hazard_cable_damage', label: 'Damaged cable or safety hazard', icon: 'warning-outline' },
  { value: 'account_deletion', label: 'Delete my account', icon: 'person-remove-outline' },
  { value: 'other', label: 'Something else', icon: 'help-circle-outline' },
];

const MIN_DETAILS = 10;

export interface ReportProblemFormProps {
  initialTopic?: ReportTopic | null;
  initialDetails?: string;
  bookingId?: string;
}

/** The support issue form: topic, details, send. Errors show under each field. */
export function ReportProblemForm({ initialTopic = null, initialDetails = '', bookingId }: ReportProblemFormProps) {
  const t = useTheme();
  const toast = useToast();
  const user = useAppStore((s) => s.user);
  const createDispute = useCreateDispute();
  const phone = formatPhone(user?.phone);

  const [topic, setTopic] = useState<ReportTopic | null>(initialTopic);
  const [details, setDetails] = useState(initialDetails);
  const [errors, setErrors] = useState<{ topic?: string; details?: string }>({});
  const [ticketId, setTicketId] = useState<string | null>(null);

  const submit = async () => {
    const next: typeof errors = {};
    if (!topic) next.topic = 'Choose what the problem is about.';
    if (details.trim().length < MIN_DETAILS) next.details = `Tell us a little more (at least ${MIN_DETAILS} characters).`;
    setErrors(next);
    if (next.topic || next.details || !topic) {
      AppHaptics.error();
      return;
    }
    try {
      const isDeletion = topic === 'account_deletion';
      const res = await createDispute.mutateAsync({
        bookingId,
        reason: isDeletion ? 'other' : topic,
        description: isDeletion ? `[Account deletion request] ${details.trim()}` : details.trim(),
        photos: [],
        contactPhone: user?.phone ?? '',
      });
      AppHaptics.success();
      setTicketId(res.id);
      toast({ message: 'Report sent to our support team', tone: 'success' });
    } catch {
      AppHaptics.error();
      toast({ message: 'Could not send your report. Please try again.', tone: 'danger' });
    }
  };

  if (ticketId) {
    const deletion = topic === 'account_deletion';
    return (
      <Card>
        <Stack gap="md" align="center">
          <View
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.colors.successSoft, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="checkmark-circle-outline" size="lg" tone="success" />
          </View>
          <Text variant="title3" align="center" accessibilityRole="header">
            {deletion ? 'Deletion request sent' : 'Report sent'}
          </Text>
          <Text variant="callout" tone="secondary" align="center">
            {deletion
              ? `Ticket ${ticketId}. Your account is not deleted yet: our team will contact you${phone ? ` on ${phone}` : ''} to confirm first.`
              : `Ticket ${ticketId}. Our team will contact you${phone ? ` on ${phone}` : ''} about it.`}
          </Text>
          <Button
            title="Report something else"
            variant="ghost"
            onPress={() => {
              setTicketId(null);
              setTopic(null);
              setDetails('');
            }}
          />
        </Stack>
      </Card>
    );
  }

  return (
    <Card>
      <Stack gap="lg">
        {bookingId ? <Badge label={`About booking ${bookingId}`} icon="calendar-outline" tone="primary" /> : null}
        <Select
          label="What is it about?"
          placeholder="Choose a topic"
          value={topic}
          options={TOPICS}
          onChange={(v) => {
            setTopic(v);
            setErrors((e) => ({ ...e, topic: undefined }));
          }}
          error={errors.topic}
        />
        <TextField
          label="What happened?"
          placeholder="For example: the socket has no power and the host is not answering."
          value={details}
          onChangeText={(v) => {
            setDetails(v);
            if (errors.details && v.trim().length >= MIN_DETAILS) setErrors((e) => ({ ...e, details: undefined }));
          }}
          multiline
          maxLength={1000}
          error={errors.details}
          helper={phone ? `We will reply by call or SMS on ${phone}.` : undefined}
        />
        <Button title="Send report" icon="send-outline" onPress={submit} loading={createDispute.isPending} fullWidth />
      </Stack>
    </Card>
  );
}
