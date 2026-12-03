import { useState } from 'react';
import type { CaseDecisionBody } from '@charge-pk/shared';
import { useDecideCase, type CaseFilter } from '../api/staff';
import { Button, Dialog, Field, fieldError, useToast } from '../ui';

export const CASE_FILTERS: [CaseFilter, string][] = [
  ['open', 'Open'],
  ['submitted', 'New'],
  ['under_review', 'Looking into it'],
  ['resolved', 'Resolved'],
  ['rejected', 'Rejected'],
];

const isOpen = (status: string) => status === 'submitted' || status === 'under_review';

/**
 * The decision buttons for a dispute, listing report or support request. Resolving or rejecting
 * needs a note, which is sent to the person who raised it.
 */
export function CaseActions({ kind, id, status, who, resolveLabel = 'Resolve' }: { kind: 'disputes' | 'reports' | 'support'; id: string; status: string; who: string; resolveLabel?: string }) {
  const decide = useDecideCase(kind);
  const toast = useToast();
  const [mode, setMode] = useState<null | 'resolved' | 'rejected'>(null);
  const [note, setNote] = useState('');
  if (!isOpen(status)) return null;

  const send = async (body: CaseDecisionBody, done: string) => {
    try {
      await decide.mutateAsync({ id, body });
      toast(done);
      setMode(null);
      setNote('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'That did not work.', 'danger');
    }
  };

  return (
    <div className="row gap-sm wrap">
      {status === 'submitted' ? (
        <Button size="sm" busy={decide.isPending && !mode} onClick={() => void send({ status: 'under_review' }, kind === 'disputes' ? `Marked as being looked into. ${who} has been told.` : 'Marked as being looked into.')}>
          Start looking into it
        </Button>
      ) : null}
      <Button size="sm" variant="primary" onClick={() => setMode('resolved')}>
        {resolveLabel}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setMode('rejected')}>
        Close without action
      </Button>
      <Dialog
        open={mode !== null}
        title={mode === 'resolved' ? resolveLabel : 'Close without action'}
        onClose={() => setMode(null)}
        footer={
          <>
            <Button onClick={() => setMode(null)}>Cancel</Button>
            <Button
              variant="primary"
              busy={decide.isPending}
              disabled={note.trim().length < 3}
              onClick={() => mode && void send({ status: mode, note: note.trim() }, `Done. ${who} has been sent your note.`)}
            >
              Send and close the case
            </Button>
          </>
        }
      >
        <Field label={`Note to ${who}`} hint="Sent to them in the app. Write what was found and what happens next." error={fieldError(decide.error, 'note')}>
          {(fid, d) => <textarea id={fid} aria-describedby={d} rows={5} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      </Dialog>
    </div>
  );
}
