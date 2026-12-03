import React, { useState } from 'react';
import { useCreateDispute } from '@/hooks/useDisputes';
import { useAppStore } from '@/store/appStore';
import { DisputeReason } from '@/types';
import { Button, Card, Icon, Row, Select, Sheet, Text, TextField, useToast, type SelectOption } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

interface ReportDisputeModalProps {
  visible: boolean;
  onClose: () => void;
  bookingId: string;
  stationName?: string;
  /** Preselected reason, e.g. a wrong amount when the meter readings look wrong. */
  initialReason?: DisputeReason;
}

const REASONS: SelectOption<DisputeReason>[] = [
  { value: 'ice_blocking_bay', label: 'A petrol car is blocking the bay', icon: 'car-outline' },
  { value: 'charger_broken_power_cut', label: 'Charger not working or no power', icon: 'flash-off-outline' },
  { value: 'host_unavailable_access_denied', label: 'Host not available or no entry', icon: 'key-outline' },
  { value: 'overstay_bay_blocked', label: 'Another EV is overstaying', icon: 'time-outline' },
  { value: 'billing_paisa_discrepancy', label: 'Wrong amount charged', icon: 'receipt-outline' },
  { value: 'safety_hazard_cable_damage', label: 'Damaged cable or safety risk', icon: 'warning-outline' },
  { value: 'other', label: 'Something else', icon: 'help-circle-outline' },
];

/** "Report a problem" for a booking or station, in a bottom sheet. */
export const ReportDisputeModal: React.FC<ReportDisputeModalProps> = ({ visible, onClose, bookingId, stationName, initialReason }) => {
  const toast = useToast();
  const user = useAppStore((s) => s.user);
  const createDispute = useCreateDispute();

  const [reason, setReason] = useState<DisputeReason | null>(null);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<{ reason?: string; description?: string }>({});

  // Start fresh each time the sheet opens (and if the account's phone number changes while it is open).
  const accountPhone = user?.phone;
  const [openedWith, setOpenedWith] = useState({ visible: false, accountPhone });
  if (openedWith.visible !== visible || openedWith.accountPhone !== accountPhone) {
    setOpenedWith({ visible, accountPhone });
    if (visible) {
      setReason(initialReason ?? null);
      setDescription('');
      setErrors({});
    }
  }

  const handleSubmit = async () => {
    const next: typeof errors = {};
    if (!reason) next.reason = 'Choose what went wrong.';
    if (description.trim().length < 10) next.description = 'Tell us a little more (at least 10 characters).';
    setErrors(next);
    if (Object.keys(next).length > 0 || !reason) return;

    try {
      await createDispute.mutateAsync({ bookingId, reason, description: description.trim() });
      AppHaptics.success();
      toast({ message: 'Report sent. Our support team will reply within 24 hours.', tone: 'success', duration: 4500 });
      onClose();
    } catch (err: unknown) {
      AppHaptics.error();
      toast({ message: err instanceof Error ? err.message : 'Could not send your report. Check your connection and try again.', tone: 'danger' });
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Report a problem"
      subtitle={stationName ?? (bookingId ? `Booking ${bookingId}` : undefined)}
      footer={<Button title="Send report" icon="send-outline" onPress={handleSubmit} loading={createDispute.isPending} fullWidth />}
    >
      <Select
        label="What went wrong?"
        placeholder="Choose a reason"
        value={reason}
        options={REASONS}
        onChange={(v) => {
          setReason(v);
          setErrors((e) => ({ ...e, reason: undefined }));
        }}
        error={errors.reason}
      />
      <TextField
        label="What happened?"
        placeholder="For example: the socket has no power and the host is not answering the bell."
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          if (errors.description) setErrors((e) => ({ ...e, description: undefined }));
        }}
        multiline
        maxLength={1000}
        error={errors.description}
      />
      <Card variant="filled" padding="md">
        <Row gap="sm" align="flex-start">
          <Icon name="shield-checkmark-outline" size="md" tone="success" />
          <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
            Our team reviews every report and replies within 24 hours. We may ask the host for their side.
          </Text>
        </Row>
      </Card>
    </Sheet>
  );
};
