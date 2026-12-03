import type { AdminSummaryDto } from '@charge-pk/shared';
import { href, type Page } from '../lib/router';
import { PageHeader } from '../ui';

const CARDS: { page: Page; key: keyof AdminSummaryDto['counts']; title: string; what: string; adminOnly?: boolean }[] = [
  { page: 'listings', key: 'listingsToReview', title: 'Listings to review', what: 'Check documents, photos and the address, then approve or ask for changes.' },
  { page: 'disputes', key: 'openDisputes', title: 'Open disputes', what: 'Problems with a booking, reported by a driver or a host.' },
  { page: 'reports', key: 'openReports', title: 'Listing reports', what: 'Someone says a listing is wrong, unsafe or fake.' },
  { page: 'support', key: 'openSupport', title: 'Support requests', what: 'Questions, and requests to delete an account.' },
  { page: 'payouts', key: 'payoutsToSend', title: 'Payouts to send', what: 'Hosts waiting for their earnings. Send, then record the reference.', adminOnly: true },
];

export function OverviewPage({ summary }: { summary: AdminSummaryDto }) {
  const cards = CARDS.filter((c) => !c.adminOnly || summary.staff.role === 'admin');
  const total = cards.reduce((n, c) => n + summary.counts[c.key], 0);
  return (
    <>
      <PageHeader
        title={`Hello${summary.staff.name ? `, ${summary.staff.name.split(' ')[0]}` : ''}`}
        subtitle={total === 0 ? 'Nothing is waiting. All queues are empty.' : `${total} item${total === 1 ? '' : 's'} waiting across the queues. Oldest first in each.`}
      />
      <div className="cards">
        {cards.map((c) => {
          const n = summary.counts[c.key];
          return (
            <a key={c.key} href={href(c.page)} className={n > 0 ? 'card card-link has-work' : 'card card-link'}>
              <span className="card-count">{n}</span>
              <strong>{c.title}</strong>
              <span className="muted">{c.what}</span>
            </a>
          );
        })}
      </div>
    </>
  );
}
