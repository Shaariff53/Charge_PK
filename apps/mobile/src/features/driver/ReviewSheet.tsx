import React, { useState } from 'react';
import { useAddBookingReview } from '@/hooks/useBookings';
import { Button, Sheet, Stack, StarInput, Text, TextField, useToast } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Rate the host and leave a short comment after a completed session. */
export function ReviewSheet({
  visible,
  onClose,
  bookingId,
  hostName,
  chargerName,
  initialRating = 0,
}: {
  visible: boolean;
  onClose: () => void;
  bookingId: string;
  hostName: string;
  chargerName: string;
  initialRating?: number;
}) {
  const toast = useToast();
  const addReview = useAddBookingReview();
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Start from the given rating each time the sheet opens.
  const [openedWith, setOpenedWith] = useState({ visible: false, initialRating });
  if (openedWith.visible !== visible || openedWith.initialRating !== initialRating) {
    setOpenedWith({ visible, initialRating });
    if (visible) {
      setRating(initialRating);
      setError(null);
    }
  }

  const submit = async () => {
    if (rating < 1) {
      setError('Tap a star to rate your session.');
      return;
    }
    try {
      await addReview.mutateAsync({ bookingId, rating, comment: comment.trim() });
      AppHaptics.success();
      toast({ message: 'Thanks for your review.', tone: 'success' });
      setComment('');
      onClose();
    } catch {
      toast({ message: 'Could not save your review. Try again.', tone: 'danger' });
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Rate your session"
      subtitle={`${hostName} · ${chargerName}`}
      footer={<Button title="Submit review" onPress={submit} loading={addReview.isPending} fullWidth />}
    >
      <Stack gap="sm" align="center">
        <StarInput
          value={rating}
          onChange={(v) => {
            setRating(v);
            setError(null);
          }}
          size={40}
        />
        <Text variant="subhead" tone={error ? 'danger' : 'secondary'} accessibilityLiveRegion="polite">
          {error ?? (rating > 0 ? RATING_WORDS[rating] : 'Tap a star')}
        </Text>
      </Stack>
      <TextField
        label="Your review"
        optional
        placeholder="For example: easy parking in the driveway and the host was very helpful."
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={500}
        helper="Other drivers will see this with your first name."
      />
    </Sheet>
  );
}
