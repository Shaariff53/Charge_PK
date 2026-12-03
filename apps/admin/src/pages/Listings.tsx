import { useState } from 'react';
import { CHARGER_STATUSES, DOCUMENT_KEYS, WEEKDAYS, type ChargerStatus, type ReviewChargerBody, type WeeklySchedule } from '@charge-pk/shared';
import { fileUrl } from '../api/client';
import { useListing, useListingAction, useListings, type StaffListing } from '../api/staff';
import { ACCESS, CONNECTOR, DOCUMENT_LABEL, HARDWARE, NOTE_FIELDS, PARKING, STATUS_LABEL, ago, day, label, phone, rs, when } from '../lib/format';
import { href } from '../lib/router';
import { Badge, Button, Dialog, Empty, ErrorNote, Facts, Field, Filters, Loading, PageHeader, PrivateImage, PublicImage, Section, StatusBadge, fieldError, useToast } from '../ui';

const FILTERS: [ChargerStatus, string][] = CHARGER_STATUSES.map((s) => [s, s === 'submitted' ? 'To review' : label(STATUS_LABEL, s)]);

export function ListingsPage({ id }: { id: string | null }) {
  const [status, setStatus] = useState<ChargerStatus>('submitted');
  const list = useListings(status);
  return (
    <div className="split">
      <div className="split-list">
        <PageHeader title="Listings" subtitle="Oldest submission first." />
        <Filters label="Listing status" value={status} options={FILTERS} onChange={setStatus} />
        {list.isPending ? <Loading /> : list.isError ? <ErrorNote error={list.error} onRetry={() => void list.refetch()} /> : null}
        {list.data && list.data.chargers.length === 0 ? <Empty>No listings here.</Empty> : null}
        <ul className="rows">
          {list.data?.chargers.map((c) => (
            <li key={c.id}>
              <a href={href('listings', c.id)} className="row-item" aria-current={c.id === id ? 'true' : undefined}>
                <div className="row between">
                  <strong>{c.name}</strong>
                  <StatusBadge status={c.status} />
                </div>
                <span className="muted">
                  {c.area}, {c.city} · {c.powerKw} kW {c.currentType}
                </span>
                <span className="muted small">
                  {c.hostContact.name || 'No name'} · {c.submittedAt ? `submitted ${ago(c.submittedAt)}` : `updated ${ago(c.updatedAt)}`}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="split-detail">{id ? <ListingDetail id={id} /> : <Empty>Choose a listing to review it.</Empty>}</div>
    </div>
  );
}

function ListingDetail({ id }: { id: string }) {
  const q = useListing(id);
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNote error={q.error} onRetry={() => void q.refetch()} />;
  const c = q.data;
  const osm = `https://www.openstreetmap.org/?mlat=${c.location.lat}&mlon=${c.location.lng}#map=18/${c.location.lat}/${c.location.lng}`;
  const safety = Object.entries(c.safety).filter(([, ok]) => !ok);

  return (
    <article className="detail">
      <PageHeader
        title={c.name}
        subtitle={
          <>
            <StatusBadge status={c.status} /> {c.paused ? <Badge tone="warning">Paused by host</Badge> : null}{' '}
            {c.submittedAt ? `Submitted ${when(c.submittedAt)}` : null}
          </>
        }
        actions={<ListingActions listing={c} />}
      />

      {c.reviewMessage ? (
        <div className="callout">
          <strong>Last message to the host</strong>
          <p>{c.reviewMessage}</p>
          {c.reviewNotes && Object.keys(c.reviewNotes).length > 0 ? (
            <ul>
              {Object.entries(c.reviewNotes).map(([k, v]) => (
                <li key={k}>
                  <strong>{label(NOTE_FIELDS, k)}:</strong> {v}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <Section title="Host">
        <Facts
          items={[
            ['Name', c.hostContact.name || '—'],
            ['Phone', <a href={`tel:${c.hostContact.phone}`}>{phone(c.hostContact.phone)}</a>],
            ['Member since', day(c.host.memberSince)],
            ['Account', <a href={href('users', c.host.id)}>Open account</a>],
          ]}
        />
      </Section>

      <Section title="Where">
        <Facts
          items={[
            ['Address', `${c.houseNo}, ${c.street}, ${c.area}, ${c.city}`],
            ['Exact point', <a href={osm} target="_blank" rel="noopener noreferrer">{`${c.location.lat.toFixed(5)}, ${c.location.lng.toFixed(5)} (open map)`}</a>],
            ['Parking', `${label(PARKING, c.parkingType)}${c.isGatedCommunity ? ', gated community' : ''}`],
            ['Access', label(ACCESS, c.accessType)],
            ['Access instructions', c.accessInstructions || '—'],
          ]}
        />
        <p className="muted small">Drivers see an approximate point until a booking is accepted. Check the exact point matches the address.</p>
      </Section>

      <Section title="Charger">
        <Facts
          items={[
            ['Hardware', `${c.brand} ${c.model} (${label(HARDWARE, c.hardwareType)})`],
            ['Power', `${c.powerKw} kW ${c.currentType}, ${c.phase} phase`],
            ['Connectors', c.connectors.map((k) => label(CONNECTOR, k)).join(', ')],
            ['Cable', c.cableTethered ? 'Tethered' : 'Bring your own'],
            ['Smart (OCPP)', c.ocppSmart ? 'Yes' : 'No'],
            ['Solar', c.isSolar ? `Yes${c.solarCapacityKw ? `, ${c.solarCapacityKw} kW` : ''}` : 'No'],
            ['Backup power', c.hasBackupPower ? 'Yes' : 'No'],
          ]}
        />
        {safety.length > 0 ? (
          <p className="field-error">Safety not confirmed: {safety.map(([k]) => label({}, k.replace(/([A-Z])/g, ' $1').toLowerCase())).join(', ')}</p>
        ) : (
          <p className="muted small">The host confirmed earthing, a dedicated breaker, installation by an electrician, and the safety terms.</p>
        )}
      </Section>

      <Section title="Prices and hours">
        <Facts
          items={[
            ['Energy', `${rs(c.pricing.energyPerKwhPaisa)} per kWh`],
            ['Bay', `${rs(c.pricing.parkingPerHourPaisa)} per hour`],
            ['Overstay', `${rs(c.pricing.overstayPerHourPaisa)} per hour`],
            ['Shortest booking', `${c.pricing.minBookingMinutes} min`],
            ['Booking', c.instantBook ? 'Instant' : 'Host approves each request'],
            ['Buffer', `${c.bufferMinutes} min between bookings`],
            ['Open', hours(c.schedule)],
          ]}
        />
      </Section>

      <Section title="Description">
        <p className="prose">{c.description}</p>
        {c.houseRules.length > 0 ? (
          <ul className="prose">
            {c.houseRules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section title={`Photos (${c.photos.length})`}>
        {c.photos.length === 0 ? (
          <Empty>No photos.</Empty>
        ) : (
          <div className="thumbs">
            {c.photos.map((p, i) => (
              <PublicImage key={p} src={fileUrl(p)} alt={`Listing photo ${i + 1}`} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Documents" aside={<span className="muted small">Private. Shown only to staff and the host.</span>}>
        <div className="thumbs">
          {DOCUMENT_KEYS.filter((k) => c.documents[k]).map((key) => [key, c.documents[key]!] as const).map(([key, fileId]) => (
            <figure key={key}>
              <PrivateImage path={`/v1/files/${fileId}`} alt={label(DOCUMENT_LABEL, key)} />
              <figcaption>{label(DOCUMENT_LABEL, key)}</figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </article>
  );
}

/** "Every day, 09:00–21:00", or each open day in week order. */
function hours(schedule: WeeklySchedule): string {
  const open = WEEKDAYS.filter((d) => schedule[d].enabled);
  if (open.length === 0) return 'Closed every day';
  const span = (d: (typeof WEEKDAYS)[number]) => `${schedule[d].start}–${schedule[d].end}`;
  const same = open.every((d) => span(d) === span(open[0]!));
  if (same) return `${open.length === 7 ? 'Every day' : open.map((d) => d.slice(0, 3)).join(', ')}, ${span(open[0]!)}`;
  return open.map((d) => `${d[0]!.toUpperCase()}${d.slice(1, 3)} ${span(d)}`).join(' · ');
}

type Mode = null | 'approve' | 'request_changes' | 'reject' | 'suspend';

function ListingActions({ listing: c }: { listing: StaffListing }) {
  const [mode, setMode] = useState<Mode>(null);
  const action = useListingAction();
  const toast = useToast();

  const run = async (a: Parameters<typeof action.mutateAsync>[0], done: string) => {
    try {
      await action.mutateAsync(a);
      toast(done);
      setMode(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'That did not work.', 'danger');
    }
  };

  return (
    <>
      {c.status === 'submitted' ? (
        <>
          <Button variant="primary" onClick={() => setMode('approve')}>
            Approve
          </Button>
          <Button onClick={() => setMode('request_changes')}>Ask for changes</Button>
          <Button variant="danger" onClick={() => setMode('reject')}>
            Reject
          </Button>
        </>
      ) : null}
      {c.status === 'approved' ? (
        <Button variant="danger" onClick={() => setMode('suspend')}>
          Suspend
        </Button>
      ) : null}
      {c.status === 'suspended' ? (
        <Button variant="primary" busy={action.isPending} onClick={() => void run({ id: c.id, kind: 'reinstate' }, 'Listing is live again.')}>
          Reinstate
        </Button>
      ) : null}

      {mode === 'approve' || mode === 'reject' || mode === 'request_changes' ? (
        <ReviewDialog
          mode={mode}
          busy={action.isPending}
          error={action.error}
          onClose={() => setMode(null)}
          onSubmit={(body) =>
            void run({ id: c.id, kind: 'review', body }, mode === 'approve' ? 'Approved. The host has been told.' : mode === 'reject' ? 'Rejected. The host has been told.' : 'Changes requested. The host has been told.')
          }
        />
      ) : null}
      {mode === 'suspend' ? <SuspendDialog busy={action.isPending} onClose={() => setMode(null)} onSubmit={(reason) => void run({ id: c.id, kind: 'suspend', reason }, 'Listing suspended. Drivers no longer see it.')} /> : null}
    </>
  );
}

function ReviewDialog({ mode, busy, error, onClose, onSubmit }: { mode: 'approve' | 'reject' | 'request_changes'; busy: boolean; error: unknown; onClose: () => void; onSubmit: (b: ReviewChargerBody) => void }) {
  const [message, setMessage] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState('');
  const title = mode === 'approve' ? 'Approve listing' : mode === 'reject' ? 'Reject listing' : 'Ask the host for changes';
  const messageRequired = mode !== 'approve';
  const cleanNotes = Object.fromEntries(Object.entries(notes).filter(([, v]) => v.trim()));

  const submit = () => {
    const m = message.trim();
    if (mode === 'approve') onSubmit({ decision: 'approve', ...(m ? { message: m } : {}) });
    else if (mode === 'reject') onSubmit({ decision: 'reject', message: m });
    else onSubmit({ decision: 'request_changes', message: m, ...(Object.keys(cleanNotes).length ? { notes: cleanNotes } : {}) });
  };

  return (
    <Dialog
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant={mode === 'reject' ? 'danger' : 'primary'} busy={busy} disabled={messageRequired && message.trim().length < 1} onClick={submit}>
            {mode === 'approve' ? 'Approve and publish' : mode === 'reject' ? 'Reject' : 'Send to host'}
          </Button>
        </>
      }
    >
      <div className="stack">
        {mode === 'approve' ? <p>The listing goes live at once and drivers can book it. Its address, location and charger details are then locked.</p> : null}
        {mode === 'reject' ? <p>The host cannot resubmit a rejected listing. Use this for fake or unsafe listings; ask for changes otherwise.</p> : null}
        <Field label={messageRequired ? 'Message to the host' : 'Message to the host (optional)'} error={fieldError(error, 'message')}>
          {(id, d) => <textarea id={id} aria-describedby={d} rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />}
        </Field>
        {mode === 'request_changes' ? (
          <>
            {Object.entries(notes).map(([k, v]) => (
              <Field key={k} label={`Note on: ${label(NOTE_FIELDS, k)}`}>
                {(id) => (
                  <div className="row gap-sm">
                    <input id={id} maxLength={500} value={v} onChange={(e) => setNotes((n) => ({ ...n, [k]: e.target.value }))} />
                    <Button size="sm" variant="ghost" aria-label={`Remove note on ${label(NOTE_FIELDS, k)}`} onClick={() => setNotes(({ [k]: _, ...rest }) => rest)}>
                      Remove
                    </Button>
                  </div>
                )}
              </Field>
            ))}
            <Field label="Add a note on a field" hint="The app shows each note next to that field, so the host knows exactly what to fix.">
              {(id, d) => (
                <div className="row gap-sm">
                  <select id={id} aria-describedby={d} value={adding} onChange={(e) => setAdding(e.target.value)}>
                    <option value="">Choose a field…</option>
                    {Object.entries(NOTE_FIELDS)
                      .filter(([k]) => !(k in notes))
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </select>
                  <Button
                    size="sm"
                    disabled={!adding}
                    onClick={() => {
                      setNotes((n) => ({ ...n, [adding]: '' }));
                      setAdding('');
                    }}
                  >
                    Add
                  </Button>
                </div>
              )}
            </Field>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}

function SuspendDialog({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Dialog
      open
      title="Suspend listing"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="danger" busy={busy} disabled={reason.trim().length < 3} onClick={() => onSubmit(reason.trim())}>
            Suspend
          </Button>
        </>
      }
    >
      <div className="stack">
        <p>Drivers stop seeing the listing at once. Existing bookings are not cancelled. The host is told it is paused while we look into it.</p>
        <Field label="Reason (recorded, and shown to the host)">{(id) => <textarea id={id} rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
      </div>
    </Dialog>
  );
}

