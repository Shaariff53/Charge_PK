import type { BadgeTone, IconName } from '@/ui';
import type { ChargerStatus, VerificationDocument } from '@/types';

export interface StatusInfo {
  label: string;
  tone: BadgeTone;
  icon: IconName;
  title: string;
  message: string;
}

export const STATUS_INFO: Record<ChargerStatus, StatusInfo> = {
  draft: {
    label: 'Draft',
    tone: 'neutral',
    icon: 'document-text-outline',
    title: 'Finish your listing',
    message: 'Your progress is saved. Complete all 9 steps to send your charger for review.',
  },
  submitted: {
    label: 'Submitted',
    tone: 'info',
    icon: 'paper-plane-outline',
    title: 'Submitted for review',
    message: 'We have your listing, safety declarations and documents. A reviewer will pick it up shortly.',
  },
  in_review: {
    label: 'In review',
    tone: 'warning',
    icon: 'time-outline',
    title: 'We are checking your listing',
    message: 'Our team is checking your earthing declaration, breaker rating and documents. This usually takes 4 to 6 business hours.',
  },
  changes_requested: {
    label: 'Changes requested',
    tone: 'danger',
    icon: 'alert-circle-outline',
    title: 'A few things need fixing',
    message: 'Replace the documents marked below. Your listing goes back into review once they are all fixed.',
  },
  approved: {
    label: 'Approved',
    tone: 'success',
    icon: 'checkmark-circle-outline',
    title: 'Your charger is live',
    message: 'Drivers can now find your charger on the map and book it.',
  },
  rejected: {
    label: 'Rejected',
    tone: 'danger',
    icon: 'close-circle-outline',
    title: 'We could not approve this charger',
    message: 'The installation does not meet our electrical safety standards, or we could not verify your CNIC. Contact us if you want to appeal.',
  },
  suspended: {
    label: 'Suspended',
    tone: 'warning',
    icon: 'pause-circle-outline',
    title: 'Temporarily hidden',
    message: 'Your charger is hidden from search while we look into a maintenance or account issue.',
  },
};

export type DocState = 'missing' | 'ready' | 'in_review' | 'approved' | 'rejected';

export function docState(doc: VerificationDocument | undefined, status: ChargerStatus): DocState {
  if (!doc?.uri) return 'missing';
  if (doc.status === 'rejected') return 'rejected';
  if (doc.status === 'approved' || status === 'approved') return 'approved';
  if (status === 'draft') return 'ready';
  return 'in_review';
}

export const DOC_STATE_INFO: Record<DocState, { label: string; tone: BadgeTone; next: string }> = {
  missing: { label: 'Missing', tone: 'neutral', next: 'Add this document in the listing wizard before you submit.' },
  ready: { label: 'Not submitted yet', tone: 'neutral', next: 'Sent for review when you submit your listing.' },
  in_review: { label: 'In review', tone: 'warning', next: 'Nothing to do. We will tell you if anything is wrong.' },
  approved: { label: 'Approved', tone: 'success', next: 'Checked and accepted.' },
  rejected: { label: 'Needs changes', tone: 'danger', next: 'Take a new photo and replace it.' },
};

export type TimelineState = 'done' | 'current' | 'upcoming' | 'blocked';

/** The three stages of verification and where this listing is in them. */
export function timeline(status: ChargerStatus): { title: string; detail: string; state: TimelineState; note: string }[] {
  const submitted = status !== 'draft';
  const checkState: TimelineState =
    status === 'approved' || status === 'suspended'
      ? 'done'
      : status === 'rejected' || status === 'changes_requested'
        ? 'blocked'
        : submitted
          ? 'current'
          : 'upcoming';
  const liveState: TimelineState = status === 'approved' ? 'done' : status === 'suspended' ? 'blocked' : 'upcoming';
  const noteFor = (s: TimelineState, blocked: string) =>
    s === 'done' ? 'Done' : s === 'current' ? 'In progress' : s === 'blocked' ? blocked : 'Next';
  return [
    { title: 'Listing submitted', detail: 'Charger details, address and documents sent.', state: submitted ? 'done' : 'current', note: submitted ? 'Done' : 'In progress' },
    {
      title: 'Safety and identity check',
      detail: 'Earthing, breaker, nameplate and CNIC are checked.',
      state: checkState,
      note: noteFor(checkState, status === 'rejected' ? 'Not approved' : 'Needs changes'),
    },
    { title: 'Live on the map', detail: 'Drivers can find and book your charger.', state: liveState, note: noteFor(liveState, 'Paused') },
  ];
}
