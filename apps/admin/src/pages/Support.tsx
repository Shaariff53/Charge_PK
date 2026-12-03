import { useState } from 'react';
import { useSupport, type CaseFilter } from '../api/staff';
import { REASONS, label, phone, when } from '../lib/format';
import { href } from '../lib/router';
import { Badge, Empty, ErrorNote, Filters, Loading, PageHeader, StatusBadge } from '../ui';
import { CASE_FILTERS, CaseActions } from './Cases';
import { DeleteAccountButton } from './Users';

export function SupportPage({ isAdmin }: { isAdmin: boolean }) {
  const [status, setStatus] = useState<CaseFilter>('open');
  const q = useSupport(status);
  return (
    <>
      <PageHeader title="Support" subtitle="Your reply reaches the person as a notification in the app." />
      <Filters label="Request status" value={status} options={CASE_FILTERS} onChange={setStatus} />
      {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Empty>No requests here.</Empty> : null}
      <div className="case-list">
        {q.data?.map((s) => {
          const deletion = s.topic === 'account_deletion';
          const open = s.status === 'submitted' || s.status === 'under_review';
          return (
            <article key={s.id} className="card">
              <div className="row between wrap">
                <div className="row gap-sm">
                  <strong>{label(REASONS, s.topic)}</strong>
                  <StatusBadge status={s.status} />
                  {deletion ? <Badge tone="danger">Account deletion</Badge> : null}
                </div>
                <span className="muted small">
                  Ref {s.reference} · {when(s.createdAt)}
                </span>
              </div>
              <p className="prose">{s.details}</p>
              <p className="muted small">
                From <a href={href('users', s.user.id)}>{s.user.name}</a>, {phone(s.user.phone)}
                {s.user.status !== 'active' ? (
                  <>
                    {' '}
                    · <StatusBadge status={s.user.status} />
                  </>
                ) : null}
                {s.bookingId ? ` · About booking ${s.bookingId.slice(0, 8).toUpperCase()}` : null}
              </p>
              <div className="row gap-sm wrap">
                {deletion && open && s.user.status !== 'deleted' ? (
                  isAdmin ? (
                    <DeleteAccountButton userId={s.user.id} name={s.user.name} supportRequestId={s.id} />
                  ) : (
                    <span className="muted small">An admin deletes accounts.</span>
                  )
                ) : null}
                <CaseActions kind="support" id={s.id} status={s.status} who={s.user.name || 'They'} resolveLabel="Reply and resolve" />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
