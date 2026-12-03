import { useState } from 'react';
import { useReports, type CaseFilter } from '../api/staff';
import { REASONS, label, phone, when } from '../lib/format';
import { href } from '../lib/router';
import { Empty, ErrorNote, Filters, Loading, PageHeader, StatusBadge } from '../ui';
import { CASE_FILTERS, CaseActions } from './Cases';

export function ReportsPage() {
  const [status, setStatus] = useState<CaseFilter>('open');
  const q = useReports(status);
  return (
    <>
      <PageHeader title="Listing reports" subtitle="Someone says a listing is wrong, unsafe or fake. To take a listing down, open it and suspend it." />
      <Filters label="Report status" value={status} options={CASE_FILTERS} onChange={setStatus} />
      {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Empty>No reports here.</Empty> : null}
      <div className="case-list">
        {q.data?.map((r) => (
          <article key={r.id} className="card">
            <div className="row between wrap">
              <div className="row gap-sm">
                <strong>{label(REASONS, r.reason)}</strong>
                <StatusBadge status={r.status} />
              </div>
              <span className="muted small">{when(r.createdAt)}</span>
            </div>
            <p className="prose">{r.details}</p>
            <p className="muted small">
              Listing: <a href={href('listings', r.charger.id)}>{r.charger.name}</a> (<StatusBadge status={r.charger.status} />) · Reported by{' '}
              <a href={href('users', r.reportedBy.id)}>{r.reportedBy.name}</a>, {phone(r.reportedBy.phone)}
            </p>
            <CaseActions kind="reports" id={r.id} status={r.status} who="The reporter" resolveLabel="Resolve (action taken)" />
          </article>
        ))}
      </div>
    </>
  );
}
