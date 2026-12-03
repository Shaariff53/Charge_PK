import { useState } from 'react';
import type { AdminDisputeDto } from '@charge-pk/shared';
import { useCorrectReadings, useDisputes, type CaseFilter } from '../api/staff';
import { BOOKING_STATUS, REASONS, ago, label, phone, rs, when } from '../lib/format';
import { href } from '../lib/router';
import { Badge, Button, Dialog, Empty, ErrorNote, Facts, Field, Filters, Loading, PageHeader, PrivateImage, Section, StatusBadge, fieldError, useToast } from '../ui';
import { CASE_FILTERS, CaseActions } from './Cases';

type Staff = { isAdmin: boolean; staffId: string };

export function DisputesPage({ id, isAdmin, staffId }: { id: string | null } & Staff) {
  const [status, setStatus] = useState<CaseFilter>('open');
  const q = useDisputes(status);
  const selected = q.data?.find((d) => d.id === id) ?? null;
  return (
    <div className="split">
      <div className="split-list">
        <PageHeader title="Disputes" subtitle="Problems with a booking. Oldest first." />
        <Filters label="Dispute status" value={status} options={CASE_FILTERS} onChange={setStatus} />
        {q.isPending ? <Loading /> : q.isError ? <ErrorNote error={q.error} onRetry={() => void q.refetch()} /> : null}
        {q.data?.length === 0 ? <Empty>No disputes here.</Empty> : null}
        <ul className="rows">
          {q.data?.map((d) => (
            <li key={d.id}>
              <a href={href('disputes', d.id)} className="row-item" aria-current={d.id === id ? 'true' : undefined}>
                <div className="row between">
                  <strong>{label(REASONS, d.reason)}</strong>
                  <StatusBadge status={d.status} />
                </div>
                <span className="muted">
                  {d.booking.chargerName} · by the {d.openedBy.side}
                </span>
                <span className="muted small">{ago(d.createdAt)}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="split-detail">{selected ? <DisputeDetail d={selected} isAdmin={isAdmin} staffId={staffId} /> : <Empty>{id ? 'This dispute is not in the list on the left. Change the filter.' : 'Choose a dispute.'}</Empty>}</div>
    </div>
  );
}

const SIDE = { driver: 'the driver', host: 'the host' } as const;

function DisputeDetail({ d, isAdmin, staffId }: { d: AdminDisputeDto } & Staff) {
  const b = d.booking;
  const opener = SIDE[d.openedBy.side];
  const hasReadings = b.meterStartKwh != null && b.meterEndKwh != null;
  const enteredBy = b.startedBy && b.endedBy ? (b.startedBy === b.endedBy ? `both by ${SIDE[b.endedBy]}` : `start by ${SIDE[b.startedBy]}, end by ${SIDE[b.endedBy]}`) : null;
  const ownBooking = b.driver.id === staffId || b.host.id === staffId;
  return (
    <article className="detail">
      <PageHeader
        title={label(REASONS, d.reason)}
        subtitle={
          <>
            <StatusBadge status={d.status} /> Reported by {opener}, {when(d.createdAt)}
          </>
        }
        actions={<CaseActions kind="disputes" id={d.id} status={d.status} who={`The ${d.openedBy.side}`} />}
      />
      <Section title="What they said">
        <p className="prose">{d.description}</p>
        {d.photos.length > 0 ? (
          <div className="thumbs">
            {d.photos.map((p, i) => (
              <PrivateImage key={p} path={p} alt={`Dispute photo ${i + 1}`} />
            ))}
          </div>
        ) : null}
      </Section>
      {d.resolutionNote ? (
        <Section title="Our note">
          <p className="prose">{d.resolutionNote}</p>
        </Section>
      ) : null}
      <Section title="Booking">
        <Facts
          items={[
            ['Charger', <a href={href('listings', b.chargerId)}>{b.chargerName}</a>],
            ['Booking status', <Badge>{label(BOOKING_STATUS, b.status)}</Badge>],
            ['Booked time', `${when(b.startAt)} to ${when(b.endAt)}`],
            ['Estimate', rs(b.estimateTotalPaisa)],
            ['Final bill', b.totalPaisa == null ? '—' : `${rs(b.totalPaisa)} (host gets ${rs(b.hostPaisa)})`],
          ]}
        />
      </Section>
      {hasReadings ? (
        <Section
          title="Meter readings"
          aside={b.status === 'completed' && isAdmin && !ownBooking ? <ReadingsButton d={d} /> : undefined}
        >
          <Facts
            items={[
              ['Readings', `${b.meterStartKwh} → ${b.meterEndKwh ?? '…'} kWh${enteredBy ? `, entered ${enteredBy}` : ''}`],
              ['Charging', b.startedAt ? `${when(b.startedAt)} to ${b.endedAt ? when(b.endedAt) : 'still charging'}` : '—'],
              [
                'Energy billed',
                b.energyKwh == null ? (
                  '—'
                ) : (
                  <>
                    {b.energyKwh} kWh {b.readingsUnusual ? <Badge tone="warning">More than the charger can deliver</Badge> : null}
                  </>
                ),
              ],
              ['Most the charger could deliver', b.plausibleKwh == null ? '—' : `About ${b.plausibleKwh} kWh (${b.powerKw} kW over that time)`],
              ['Car battery', `${b.batteryKwh} kWh`],
              ['Readings confirmed', b.readingsConfirmedAt ? when(b.readingsConfirmedAt) : b.status === 'completed' ? 'Not yet' : '—'],
            ]}
          />
          {b.status === 'completed' && !isAdmin ? <p className="muted small">An admin can confirm or correct the readings; the bill is then worked out again.</p> : null}
          {b.status === 'completed' && isAdmin && ownBooking ? <p className="muted small">You are part of this booking, so another admin must check the readings.</p> : null}
        </Section>
      ) : null}
      <Section title="People">
        <Facts
          items={[
            [
              'Driver',
              <>
                <a href={href('users', b.driver.id)}>{b.driver.name}</a> · <a href={`tel:${b.driver.phone}`}>{phone(b.driver.phone)}</a>
              </>,
            ],
            [
              'Host',
              <>
                <a href={href('users', b.host.id)}>{b.host.name}</a> · <a href={`tel:${b.host.phone}`}>{phone(b.host.phone)}</a>
              </>,
            ],
          ]}
        />
      </Section>
    </article>
  );
}

/** Admins: confirm the readings as they are, or enter the right ones. The note goes to both sides. */
function ReadingsButton({ d }: { d: AdminDisputeDto }) {
  const b = d.booking;
  const correct = useCorrectReadings();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(String(b.meterStartKwh ?? ''));
  const [end, setEnd] = useState(String(b.meterEndKwh ?? ''));
  const [note, setNote] = useState('');
  const startKwh = Number(start);
  const endKwh = Number(end);
  const valid = start.trim() !== '' && end.trim() !== '' && Number.isFinite(startKwh) && Number.isFinite(endKwh) && endKwh >= startKwh && note.trim().length >= 3;
  const changed = startKwh !== b.meterStartKwh || endKwh !== b.meterEndKwh;

  const submit = async () => {
    try {
      const r = await correct.mutateAsync({ bookingId: b.id, body: { startKwh, endKwh, note: note.trim() } });
      toast(`${changed ? 'Readings corrected' : 'Readings confirmed'}: ${r.energyKwh} kWh, total ${rs(r.totalPaisa)}, host gets ${rs(r.hostPaisa)}. Both have been told.`);
      setOpen(false);
      setNote('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'That did not work.', 'danger');
    }
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Confirm or correct…
      </Button>
      <Dialog
        open={open}
        title="Meter readings"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" busy={correct.isPending} disabled={!valid} onClick={() => void submit()}>
              {changed ? 'Correct the readings' : 'Confirm the readings'}
            </Button>
          </>
        }
      >
        <div className="stack">
          <p>
            Check them against the meter photos or what both people say. The bill and the host&apos;s share are worked out again from this booking&apos;s rates, and the readings then count as
            confirmed. Old and new values are recorded with your name.
          </p>
          <div className="row gap-sm">
            <Field label="Start reading (kWh)" error={fieldError(correct.error, 'startKwh')}>
              {(fid, desc) => <input id={fid} aria-describedby={desc} inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value)} />}
            </Field>
            <Field label="End reading (kWh)" error={fieldError(correct.error, 'endKwh') ?? (end.trim() !== '' && endKwh < startKwh ? 'At least the start reading' : undefined)}>
              {(fid, desc) => <input id={fid} aria-describedby={desc} inputMode="decimal" value={end} onChange={(e) => setEnd(e.target.value)} />}
            </Field>
          </div>
          {Number.isFinite(endKwh - startKwh) && endKwh >= startKwh ? (
            <p className="muted small">
              {(Math.round((endKwh - startKwh) * 1000) / 1000).toString()} kWh{b.plausibleKwh != null ? `; the charger could deliver about ${b.plausibleKwh} kWh in that time` : ''}.
            </p>
          ) : null}
          <Field label="Note to the driver and the host" hint="Sent to both, with the new total.">
            {(fid, desc) => <textarea id={fid} aria-describedby={desc} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
        </div>
      </Dialog>
    </>
  );
}
