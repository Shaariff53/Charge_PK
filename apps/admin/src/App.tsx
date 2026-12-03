import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { hasSession, onSessionEnded, signOut } from './api/client';
import { useSummary } from './api/staff';
import { Login } from './Login';
import { href, useRoute, type Page } from './lib/router';
import { DisputesPage } from './pages/Disputes';
import { ListingsPage } from './pages/Listings';
import { OverviewPage } from './pages/Overview';
import { PayoutsPage } from './pages/Payouts';
import { ReportsPage } from './pages/Reports';
import { SupportPage } from './pages/Support';
import { UsersPage } from './pages/Users';
import { ErrorNote, Loading } from './ui';

/** Signed out after this long without a click or key press. */
const IDLE_MS = 30 * 60_000;

export function App() {
  const qc = useQueryClient();
  const [signedIn, setSignedIn] = useState(hasSession);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(
    () =>
      onSessionEnded(() => {
        qc.clear();
        setSignedIn(false);
      }),
    [qc]
  );

  // Sign out after a period of inactivity: the console shows identity documents and bank details.
  useEffect(() => {
    if (!signedIn) return;
    let timer = setTimeout(expire, IDLE_MS);
    function expire() {
      setNotice('You were signed out after 30 minutes without activity.');
      void signOut();
    }
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(expire, IDLE_MS);
    };
    const events = ['pointerdown', 'keydown'] as const;
    for (const e of events) window.addEventListener(e, reset, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const e of events) window.removeEventListener(e, reset);
    };
  }, [signedIn]);

  if (!signedIn) {
    return (
      <Login
        notice={notice}
        onSignedIn={() => {
          setNotice(null);
          setSignedIn(true);
        }}
      />
    );
  }
  return <Console />;
}

const NAV: { page: Page; label: string; count?: keyof NonNullable<ReturnType<typeof useSummary>['data']>['counts']; adminOnly?: boolean }[] = [
  { page: 'overview', label: 'Overview' },
  { page: 'listings', label: 'Listings', count: 'listingsToReview' },
  { page: 'disputes', label: 'Disputes', count: 'openDisputes' },
  { page: 'reports', label: 'Listing reports', count: 'openReports' },
  { page: 'support', label: 'Support', count: 'openSupport' },
  { page: 'payouts', label: 'Payouts', count: 'payoutsToSend', adminOnly: true },
  { page: 'users', label: 'Accounts' },
];

function Console() {
  const route = useRoute();
  const summary = useSummary();
  const [signingOut, setSigningOut] = useState(false);

  if (summary.isPending) return <Loading what="Opening the console" />;
  if (summary.isError) return <ErrorNote error={summary.error} onRetry={() => void summary.refetch()} />;
  const { staff, counts } = summary.data;
  const isAdmin = staff.role === 'admin';
  const page = route.page === 'payouts' && !isAdmin ? 'overview' : route.page;

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Console">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            ⚡
          </span>
          <div>
            <strong>Charge.pk</strong>
            <span className="muted">Staff console</span>
          </div>
        </div>
        <ul>
          {NAV.filter((n) => !n.adminOnly || isAdmin).map((n) => {
            const c = n.count ? counts[n.count] : 0;
            return (
              <li key={n.page}>
                <a href={href(n.page)} aria-current={page === n.page ? 'page' : undefined}>
                  <span>{n.label}</span>
                  {c > 0 ? <span className="count">{c}</span> : null}
                </a>
              </li>
            );
          })}
        </ul>
        <div className="who">
          <div>
            <strong>{staff.name || 'Staff member'}</strong>
            <span className="muted">{isAdmin ? 'Admin' : 'Reviewer'}</span>
          </div>
          <button
            type="button"
            className="link"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true);
              void signOut();
            }}
          >
            Sign out
          </button>
        </div>
      </nav>
      <main className="content">
        {page === 'overview' ? <OverviewPage summary={summary.data} /> : null}
        {page === 'listings' ? <ListingsPage id={route.id} /> : null}
        {page === 'disputes' ? <DisputesPage id={route.id} isAdmin={isAdmin} staffId={staff.id} /> : null}
        {page === 'reports' ? <ReportsPage /> : null}
        {page === 'support' ? <SupportPage isAdmin={isAdmin} /> : null}
        {page === 'payouts' ? <PayoutsPage /> : null}
        {page === 'users' ? <UsersPage id={route.id} isAdmin={isAdmin} staffId={staff.id} /> : null}
      </main>
    </div>
  );
}
