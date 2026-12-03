import { useEffect, useState } from 'react';
import type { AdminUserDto } from '@charge-pk/shared';
import { ApiRequestError } from '../api/client';
import { useDeleteUser, useSetUserStatus, useUser, useUserSearch } from '../api/staff';
import { ROLE, day, label, phone, when } from '../lib/format';
import { href, navigate } from '../lib/router';
import { Badge, Button, Dialog, Empty, ErrorNote, Facts, Field, Loading, PageHeader, Section, StatusBadge, useToast } from '../ui';

export function UsersPage({ id, isAdmin, staffId }: { id: string | null; isAdmin: boolean; staffId: string }) {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  // Search as you type, after a short pause.
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);
  const results = useUserSearch(q);

  return (
    <div className="split">
      <div className="split-list">
        <PageHeader title="Accounts" subtitle="Find someone by phone number or name." />
        <Field label="Search">
          {(fid) => <input id={fid} type="search" placeholder="0300 1234567 or a name" value={input} onChange={(e) => setInput(e.target.value)} autoFocus maxLength={40} />}
        </Field>
        {q.length >= 2 && results.isPending ? <Loading what="Searching" /> : null}
        {results.isError ? <ErrorNote error={results.error} /> : null}
        {results.data?.length === 0 ? <Empty>Nobody found.</Empty> : null}
        <ul className="rows">
          {results.data?.map((u) => (
            <li key={u.id}>
              <a href={href('users', u.id)} className="row-item" aria-current={u.id === id ? 'true' : undefined}>
                <div className="row between">
                  <strong>{u.name || '(no name)'}</strong>
                  {u.status !== 'active' ? <StatusBadge status={u.status} /> : null}
                </div>
                <span className="muted">
                  {phone(u.phone)} · {u.roles.map((r) => label(ROLE, r)).join(', ')}
                  {u.staffRole ? ` · staff (${u.staffRole})` : ''}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="split-detail">{id ? <UserDetail id={id} isAdmin={isAdmin} staffId={staffId} /> : <Empty>Search for an account.</Empty>}</div>
    </div>
  );
}

function UserDetail({ id, isAdmin, staffId }: { id: string; isAdmin: boolean; staffId: string }) {
  const q = useUser(id);
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} onRetry={() => void q.refetch()} />;
  const u = q.data;
  const canManage = isAdmin && u.id !== staffId && !u.staffRole && u.status !== 'deleted';
  return (
    <article className="detail">
      <PageHeader
        title={u.name || '(no name)'}
        subtitle={
          <>
            <StatusBadge status={u.status} /> {u.staffRole ? <Badge tone="info">Staff: {u.staffRole}</Badge> : null}
          </>
        }
        actions={
          canManage ? (
            <>
              <StatusButton user={u} />
              <DeleteAccountButton userId={u.id} name={u.name} />
            </>
          ) : null
        }
      />
      <Section title="Account">
        <Facts
          items={[
            ['Phone', u.status === 'deleted' ? phone(u.phone) : <a href={`tel:${u.phone}`}>{phone(u.phone)}</a>],
            ['City', u.city ?? '—'],
            ['Uses the app as', u.roles.map((r) => label(ROLE, r)).join(', ')],
            ['Joined', day(u.createdAt)],
            ['Last sign-in', when(u.lastLoginAt)],
          ]}
        />
      </Section>
      {u.counts ? (
        <Section title="Activity">
          <Facts
            items={[
              ['Listings', String(u.counts.listings)],
              ['Bookings as a driver', String(u.counts.bookingsAsDriver)],
              ['Bookings as a host', String(u.counts.bookingsAsHost)],
              ['Open disputes they raised', String(u.counts.openCases)],
            ]}
          />
        </Section>
      ) : null}
      {u.staffRole && isAdmin ? <p className="muted small">Staff accounts are changed with the grant-staff script on the server, not here.</p> : null}
    </article>
  );
}

function StatusButton({ user: u }: { user: AdminUserDto }) {
  const set = useSetUserStatus();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const suspending = u.status === 'active';
  const submit = async () => {
    try {
      await set.mutateAsync({ id: u.id, body: { status: suspending ? 'suspended' : 'active', reason: reason.trim() } });
      toast(suspending ? 'Account suspended and signed out everywhere.' : 'Account reactivated.');
      setOpen(false);
      setReason('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'That did not work.', 'danger');
    }
  };
  return (
    <>
      <Button variant={suspending ? 'danger' : 'primary'} onClick={() => setOpen(true)}>
        {suspending ? 'Suspend' : 'Reactivate'}
      </Button>
      <Dialog
        open={open}
        title={suspending ? `Suspend ${u.name || 'this account'}` : `Reactivate ${u.name || 'this account'}`}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant={suspending ? 'danger' : 'primary'} busy={set.isPending} disabled={reason.trim().length < 3} onClick={() => void submit()}>
              {suspending ? 'Suspend account' : 'Reactivate account'}
            </Button>
          </>
        }
      >
        <div className="stack">
          {suspending ? <p>They are signed out on every device and cannot sign in. Their listings disappear from search. Nothing is deleted.</p> : <p>They can sign in again and their listings come back.</p>}
          <Field label="Reason (recorded in the audit log)">{(fid) => <textarea id={fid} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
        </div>
      </Dialog>
    </>
  );
}

/** Permanent. The admin types the account's phone number to confirm. */
export function DeleteAccountButton({ userId, name, supportRequestId }: { userId: string; name: string; supportRequestId?: string }) {
  const del = useDeleteUser();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const submit = async () => {
    try {
      const r = await del.mutateAsync({ id: userId, confirmPhone: confirm, supportRequestId });
      toast(r.cancelledBookings > 0 ? `Account deleted. ${r.cancelledBookings} upcoming booking(s) cancelled and the other people told.` : 'Account deleted.');
      setOpen(false);
      navigate('users', userId);
    } catch (err) {
      if (!(err instanceof ApiRequestError && err.code === 'confirmation_mismatch')) toast(err instanceof Error ? err.message : 'That did not work.', 'danger');
    }
  };
  const mismatch = del.error instanceof ApiRequestError && del.error.code === 'confirmation_mismatch';
  return (
    <>
      <Button variant="danger" size={supportRequestId ? 'sm' : 'md'} onClick={() => setOpen(true)}>
        Delete account…
      </Button>
      <Dialog
        open={open}
        title={`Delete ${name || 'this account'}`}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" busy={del.isPending} disabled={confirm.trim().length < 10} onClick={() => void submit()}>
              Delete permanently
            </Button>
          </>
        }
      >
        <div className="stack">
          <p>This cannot be undone.</p>
          <ul className="prose">
            <li>Their name, email, city, photos, documents, cars, payout account and notifications are removed.</li>
            <li>Their listings are taken down, and upcoming bookings on either side are cancelled with a notice to the other person.</li>
            <li>Past bookings stay, without their name, for the other person's records and for accounting.</li>
            <li>They are signed out everywhere. The number can sign up again as a new account.</li>
          </ul>
          <p className="muted small">Not possible during a charging session or while a payout to them is waiting.</p>
          <Field label="Type their phone number to confirm" error={mismatch ? 'That is not the number on this account.' : undefined}>
            {(fid, d) => <input id={fid} aria-describedby={d} inputMode="tel" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
          </Field>
        </div>
      </Dialog>
    </>
  );
}
