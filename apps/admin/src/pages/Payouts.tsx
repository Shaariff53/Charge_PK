import { useState, type ReactNode } from 'react';
import type { AdminPayoutDto, PayoutDecisionBody, PayoutDestinationDto } from '@charge-pk/shared';
import { fetchPayoutDestination, useDecidePayout, usePayouts, type PayoutFilter } from '../api/staff';
import { PAYOUT_METHOD, label, phone, rs, when } from '../lib/format';
import { href } from '../lib/router';
import { Button, Dialog, Empty, ErrorNote, Facts, Field, Filters, Loading, PageHeader, StatusBadge, fieldError, useToast } from '../ui';

const FILTERS: [PayoutFilter, string][] = [
  ['open', 'To do'],
  ['requested', 'To send'],
  ['processing', 'Sending'],
  ['paid', 'Paid'],
  ['rejected', 'Rejected'],
];

/** Hosts' payout requests. Admins send the money by hand, then record the bank or wallet reference here. */
export function PayoutsPage() {
  const [status, setStatus] = useState<PayoutFilter>('open');
  const q = usePayouts(status);
  return (
    <>
      <PageHeader title="Payouts" subtitle="Send the money from the company account, then mark it paid with the transaction reference. Oldest request first." />
      <Filters label="Payout status" value={status} options={FILTERS} onChange={setStatus} />
      {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Empty>No payouts here.</Empty> : null}
      {q.data && q.data.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Requested</th>
                <th scope="col">Host</th>
                <th scope="col" className="num">
                  Amount
                </th>
                <th scope="col">To</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {q.data.map((p) => (
                <PayoutRow key={p.id} p={p} />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

function PayoutRow({ p }: { p: AdminPayoutDto }) {
  const [open, setOpen] = useState(false);
  return (
    <tr>
      <td>{when(p.createdAt)}</td>
      <td>
        <a href={href('users', p.host.id)}>{p.host.name}</a>
        <div className="muted small">{phone(p.host.phone)}</div>
      </td>
      <td className="num">
        <strong>{rs(p.amountPaisa)}</strong>
      </td>
      <td>
        {label(PAYOUT_METHOD, p.method)}
        <div className="muted small">{p.accountNumberMasked}</div>
      </td>
      <td>
        <StatusBadge status={p.status} />
        {p.reference ? <div className="muted small">Ref {p.reference}</div> : null}
      </td>
      <td className="actions">
        {p.status === 'requested' || p.status === 'processing' ? (
          <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
            Send…
          </Button>
        ) : null}
        {open ? <SendDialog p={p} onClose={() => setOpen(false)} /> : null}
      </td>
    </tr>
  );
}

function SendDialog({ p, onClose }: { p: AdminPayoutDto; onClose: () => void }) {
  const decide = useDecidePayout();
  const toast = useToast();
  const [dest, setDest] = useState<PayoutDestinationDto | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [revealError, setRevealError] = useState<unknown>(null);
  const [reference, setReference] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');

  const reveal = async () => {
    setRevealing(true);
    setRevealError(null);
    try {
      setDest(await fetchPayoutDestination(p.id));
    } catch (err) {
      setRevealError(err);
    } finally {
      setRevealing(false);
    }
  };

  const decideWith = async (body: PayoutDecisionBody, done: string) => {
    try {
      await decide.mutateAsync({ id: p.id, body });
      toast(done);
      setDest(null);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'That did not work.', 'danger');
    }
  };

  return (
    <Dialog
      open
      wide
      title={`Pay ${rs(p.amountPaisa)} to ${p.host.name}`}
      onClose={() => {
        setDest(null);
        onClose();
      }}
    >
      <div className="stack">
        <Section2 title="1. Where to send it">
          {dest ? (
            <Facts
              items={[
                ['Method', label(PAYOUT_METHOD, dest.method)],
                ['Account title', dest.accountTitle],
                ['Account number', <code className="secret">{dest.accountNumber}</code>],
                ['Bank', dest.bankName ?? '—'],
              ]}
            />
          ) : (
            <div className="stack">
              <p className="muted">
                {label(PAYOUT_METHOD, p.method)} {p.accountNumberMasked}. The full number is shown on request, and each view is recorded with your name.
              </p>
              {revealError ? <ErrorNote error={revealError} /> : null}
              <div>
                <Button busy={revealing} onClick={() => void reveal()}>
                  Show full account number
                </Button>
              </div>
            </div>
          )}
          <p className="muted small">Check the account title matches the host's name ({p.host.name}). If it does not, reject the payout and tell the host why.</p>
        </Section2>

        {p.status === 'requested' ? (
          <Section2 title="2. Starting the transfer? (optional)">
            <Button size="sm" busy={decide.isPending && decide.variables?.body.status === 'processing'} onClick={() => void decideWith({ status: 'processing' }, 'Marked as sending. The host has been told.')}>
              Mark as sending
            </Button>
          </Section2>
        ) : null}

        <Section2 title={p.status === 'requested' ? '3. After the money is sent' : '2. After the money is sent'}>
          <div className="row gap-sm end">
            <Field label="Transaction reference" hint="From the bank or wallet receipt. The host sees it." error={fieldError(decide.error, 'reference')}>
              {(id, d) => <input id={id} aria-describedby={d} maxLength={64} value={reference} onChange={(e) => setReference(e.target.value)} />}
            </Field>
            <Button
              variant="primary"
              busy={decide.isPending && decide.variables?.body.status === 'paid'}
              disabled={reference.trim().length < 3}
              onClick={() => void decideWith({ status: 'paid', reference: reference.trim() }, 'Marked as paid. The host has been told.')}
            >
              Mark as paid
            </Button>
          </div>
        </Section2>

        <Section2 title="Cannot pay?">
          {rejecting ? (
            <div className="stack">
              <Field label="Reason for the host" hint="The amount goes back into their available balance.">
                {(id, d) => <textarea id={id} aria-describedby={d} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
              </Field>
              <div className="row gap-sm">
                <Button onClick={() => setRejecting(false)}>Back</Button>
                <Button
                  variant="danger"
                  busy={decide.isPending && decide.variables?.body.status === 'rejected'}
                  disabled={note.trim().length < 3}
                  onClick={() => void decideWith({ status: 'rejected', note: note.trim() }, 'Payout rejected. The host has been told.')}
                >
                  Reject payout
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setRejecting(true)}>
              Reject this payout…
            </Button>
          )}
        </Section2>
      </div>
    </Dialog>
  );
}

const Section2 = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="sub-section">
    <h3>{title}</h3>
    {children}
  </section>
);
