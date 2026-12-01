import React, { useState } from 'react';
import { useAddReviewReply } from '@/hooks/useChargers';
import { useUpdatePayoutAccount } from '@/hooks/usePayouts';
import type { PayoutAccount } from '@/types';
import { Button, Icon, Row, SegmentedControl, Sheet, Stack, Text, TextField, useToast } from '@/ui';
import {
  maskAccount,
  normaliseAccountNumber,
  PAYOUT_METHOD_LABEL,
  validateAccountNumber,
  validateAccountTitle,
} from './format';

type Method = PayoutAccount['method'];

/**
 * Edit where payouts go. The saved number is never shown in full: the field starts empty and
 * leaving it empty keeps the current account number.
 */
export function PayoutAccountSheet({ visible, account, onClose }: { visible: boolean; account?: PayoutAccount; onClose: () => void }) {
  const toast = useToast();
  const updateAccountMutation = useUpdatePayoutAccount();
  const [method, setMethod] = useState<Method>('raast');
  const [title, setTitle] = useState('');
  const [number, setNumber] = useState('');
  const [bank, setBank] = useState('');
  const [touched, setTouched] = useState<Record<'title' | 'number' | 'bank', boolean>>({ title: false, number: false, bank: false });
  const [tried, setTried] = useState(false);

  // Fill the form from the saved account each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(false);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) {
      setMethod(account?.method ?? 'raast');
      setTitle(account?.accountTitle ?? '');
      setNumber('');
      setBank(account?.bankName ?? '');
      setTouched({ title: false, number: false, bank: false });
      setTried(false);
    }
  }

  const keepsCurrentNumber = !number.trim() && !!account && account.method === method;
  const titleError = validateAccountTitle(title);
  const numberError = keepsCurrentNumber ? null : validateAccountNumber(method, number);
  const bankError = method === 'raast' && bank.trim().length < 3 ? 'Enter the name of your bank.' : null;
  const show = (field: keyof typeof touched) => tried || touched[field];

  const save = async () => {
    setTried(true);
    if (titleError || numberError || bankError) return;
    try {
      await updateAccountMutation.mutateAsync({
        method,
        accountTitle: title.trim(),
        accountNumber: keepsCurrentNumber ? account!.accountNumber : normaliseAccountNumber(number),
        bankName: method === 'raast' ? bank.trim() : undefined,
        isDefault: true,
      });
      onClose();
      toast({ message: 'Payout account saved.', tone: 'success' });
    } catch {
      toast({ message: 'Could not save your payout account. Try again.', tone: 'danger' });
    }
  };

  const isWallet = method !== 'raast';
  const currentHint =
    account && account.method === method ? `Current: ${PAYOUT_METHOD_LABEL[account.method]} ${maskAccount(account.accountNumber)}. Leave empty to keep it.` : undefined;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Payout account"
      subtitle="Where we send your earnings"
      footer={<Button title="Save payout account" fullWidth loading={updateAccountMutation.isPending} onPress={save} />}
    >
      <SegmentedControl<Method>
        accessibilityLabel="Payout method"
        value={method}
        onChange={(m) => {
          setMethod(m);
          setNumber('');
          setTouched((s) => ({ ...s, number: false }));
        }}
        options={[
          { label: 'Bank (Raast)', value: 'raast' },
          { label: 'JazzCash', value: 'jazzcash' },
          { label: 'Easypaisa', value: 'easypaisa' },
        ]}
      />
      <TextField
        label="Account title"
        icon="person-outline"
        value={title}
        onChangeText={setTitle}
        onBlur={() => setTouched((s) => ({ ...s, title: true }))}
        placeholder="e.g. Hamza Khan"
        autoCapitalize="words"
        autoComplete="name"
        helper="Exactly as your bank or wallet shows it."
        error={show('title') ? titleError : null}
      />
      <TextField
        label={isWallet ? `${PAYOUT_METHOD_LABEL[method]} mobile number` : 'IBAN or Raast ID'}
        icon={isWallet ? 'phone-portrait-outline' : 'card-outline'}
        value={number}
        onChangeText={setNumber}
        onBlur={() => setTouched((s) => ({ ...s, number: true }))}
        placeholder={isWallet ? '03001234567' : 'PK00ABCD0000000000000000'}
        autoCapitalize="characters"
        autoCorrect={false}
        keyboardType={isWallet ? 'phone-pad' : 'default'}
        maxLength={isWallet ? 13 : 34}
        helper={currentHint ?? (isWallet ? 'The number your wallet is registered to.' : '24-character IBAN starting with PK, or the mobile number linked to your Raast ID.')}
        error={show('number') ? numberError : null}
      />
      {!isWallet ? (
        <TextField
          label="Bank name"
          icon="business-outline"
          value={bank}
          onChangeText={setBank}
          onBlur={() => setTouched((s) => ({ ...s, bank: true }))}
          placeholder="e.g. Meezan Bank"
          error={show('bank') ? bankError : null}
        />
      ) : null}
      <Row gap="sm" align="flex-start">
        <Icon name="lock-closed-outline" size="sm" tone="tertiary" />
        <Text variant="footnote" tone="secondary" style={{ flex: 1 }}>
          Payouts arrive within about 10 minutes through Raast. We only ever show the last 4 digits.
        </Text>
      </Row>
    </Sheet>
  );
}

/** Public reply to a driver's review. */
export function ReplySheet({
  review,
  chargerId,
  onClose,
}: {
  review: { id: string; author: string; comment: string } | null;
  chargerId?: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const addReviewReplyMutation = useAddReviewReply();
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);

  // Start with an empty reply for each review.
  const [openedFor, setOpenedFor] = useState<typeof review>(null);
  if (openedFor !== review) {
    setOpenedFor(review);
    if (review) {
      setText('');
      setTried(false);
    }
  }

  const error = !text.trim() ? 'Write a short reply first.' : null;

  const submit = async () => {
    setTried(true);
    if (error || !review || !chargerId) return;
    try {
      await addReviewReplyMutation.mutateAsync({ chargerId, reviewId: review.id, replyText: text.trim() });
      onClose();
      toast({ message: 'Reply posted on your listing.', tone: 'success' });
    } catch {
      toast({ message: 'Could not post your reply. Try again.', tone: 'danger' });
    }
  };

  return (
    <Sheet
      visible={!!review}
      onClose={onClose}
      title={review ? `Reply to ${review.author}` : 'Reply'}
      subtitle="Your reply is public on your charger's page."
      footer={<Button title="Post reply" fullWidth loading={addReviewReplyMutation.isPending} onPress={submit} />}
    >
      {review ? (
        <Stack gap="xs">
          <Text variant="caption" tone="secondary">
            {review.author} wrote
          </Text>
          <Text variant="callout" tone="secondary">
            {review.comment}
          </Text>
        </Stack>
      ) : null}
      <TextField
        label="Your reply"
        value={text}
        onChangeText={setText}
        placeholder="Thank the driver or answer their point"
        multiline
        maxLength={500}
        error={tried ? error : null}
      />
    </Sheet>
  );
}
