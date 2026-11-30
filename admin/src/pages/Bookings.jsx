import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, CalendarDays, Hourglass, IndianRupee, Video, MapPin, Phone, Search } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { money, dateTime } from '#lib/format';
import { BOOKING_TONE, MODE_LABEL, fmtWhen, fmtTime, fromNow, zonedToUtcIso, todayIn } from '#lib/bookingFormat';
import { Badge, Button, Card, ErrorBox, Field, Input, Loading, Modal, PageHeader, Pagination, QueryState, Select, Stat, Switch, Textarea } from '#components/ui';

const ModeIcon = ({ mode }) => (mode === 'online' ? <Video size={14} /> : mode === 'phone' ? <Phone size={14} /> : <MapPin size={14} />);

/** Pick a new time: free slots for a day (own slot treated as free), or any custom time with "force". */
function RescheduleModal({ booking, tz, onClose }) {
  const [date, setDate] = useState(todayIn(tz));
  const [picked, setPicked] = useState('');
  const [custom, setCustom] = useState(false);
  const [time, setTime] = useState('10:00');
  const slots = useQuery({
    queryKey: ['admin-slots', idOf(booking), date], enabled: !custom && !!date,
    queryFn: () => api.get('/bookings/admin/slots', { sessionTypeId: booking.sessionType, date, bookingId: idOf(booking) }),
  });
  const m = useAction((startAt) => api.post(`/bookings/${idOf(booking)}/reschedule`, { startAt, ...(custom && { force: true }) }), {
    success: 'Rescheduled. Both people were emailed.', invalidate: ['bookings', 'booking', 'booking-summary'], onDone: onClose,
  });
  const target = custom ? (date && time ? zonedToUtcIso(date, time, tz) : '') : picked;
  return (
    <Modal open onClose={onClose} title={`Reschedule ${booking.bookingNumber}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!target} loading={m.isPending} onClick={() => m.mutate(target)}>Move session</Button></>}>
      <div className="stack">
        <div className="muted">Now: <b>{fmtWhen(booking.startAt, tz)}</b> ({tz}). The customer is notified by email.</div>
        <div className="grid g2">
          <Field label={`Date (${tz})`}><Input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPicked(''); }} /></Field>
          {custom && <Field label="Time"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>}
        </div>
        {!custom && (slots.isPending ? <Loading /> : slots.isError ? <ErrorBox error={slots.error} /> : !slots.data.data.slots.length
          ? <div className="muted">No free slots that day. Pick another date or use a custom time.</div>
          : <div className="chips">{slots.data.data.slots.map((s) => <button type="button" key={s} className={`chip${picked === s ? ' on' : ''}`} onClick={() => setPicked(s)}>{fmtTime(s, tz)}</button>)}</div>)}
        <Switch checked={custom} onChange={setCustom} label="Custom time (ignore opening hours, still blocks double-booking)" />
      </div>
    </Modal>
  );
}

function BookingModal({ id, tz, onClose }) {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const q = useQuery({ queryKey: ['booking', id], queryFn: () => api.get(`/bookings/${id}`) });
  const [link, setLink] = useState(null);
  const [note, setNote] = useState(null);
  const [resched, setResched] = useState(false);
  const [cancel, setCancel] = useState(null);
  const inv = ['bookings', 'booking', 'booking-summary'];
  const save = useAction((body) => api.patch(`/bookings/${id}`, body), { success: 'Saved', invalidate: inv });
  const status = useAction((body) => api.post(`/bookings/${id}/status`, body), { success: 'Updated', invalidate: inv });
  const doCancel = useAction((body) => api.post(`/bookings/${id}/cancel`, body), { success: 'Booking cancelled', invalidate: inv, onDone: () => setCancel(null) });
  const refund = useAction(() => api.post(`/bookings/${id}/refund`, {}), { success: 'Refund requested', invalidate: inv });

  const b = q.data?.data;
  const started = b && new Date(b.startAt) <= new Date();
  const canRefund = b && can('booking:refund') && b.payment.provider === 'razorpay' && ['paid', 'refund_pending'].includes(b.payment.status) && !b.payment.refundId;
  const live = b && ['confirmed', 'pending_payment'].includes(b.status);

  return (
    <Modal open onClose={onClose} wide title={b ? `${b.bookingNumber} · ${b.session.name}` : 'Booking'}>
      {q.isPending ? <Loading /> : q.isError ? <ErrorBox error={q.error} onRetry={q.refetch} /> : (
        <div className="stack">
          <div className="row wrap">
            <Badge tone={BOOKING_TONE[b.status]}>{b.status}</Badge><Badge tone={BOOKING_TONE[b.payment.status]}>{b.payment.status === 'none' ? 'free' : `payment ${b.payment.status}`}</Badge>
            <span className="muted">{fmtWhen(b.startAt, tz)} · {fromNow(b.startAt)}</span>
          </div>
          <div className="grid g2">
            <Card title="Customer"><dl className="kv"><dt>Name</dt><dd>{b.user?.name}</dd><dt>Email</dt><dd>{b.user?.email}</dd><dt>Phone</dt><dd>{b.user?.phone || '—'}</dd><dt>Their time zone</dt><dd>{b.timezone || '—'}</dd>{b.customerNote && <><dt>Note</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{b.customerNote}</dd></>}</dl></Card>
            <Card title="Session"><dl className="kv"><dt>Type</dt><dd>{b.session.name}</dd><dt>Format</dt><dd>{MODE_LABEL[b.session.mode]}</dd><dt>Length</dt><dd>{b.session.durationMinutes} min</dd><dt>Fee</dt><dd>{b.pricing.amount ? money(b.pricing.amount) : 'Free'}</dd>{b.session.location && <><dt>Location</dt><dd>{b.session.location}</dd></>}<dt>Reschedules</dt><dd>{b.rescheduleCount}</dd>{b.payment.refundId && <><dt>Refund</dt><dd><code>{b.payment.refundId}</code></dd></>}{b.payment.lastError && <><dt>Issue</dt><dd style={{ color: 'var(--danger)' }}>{b.payment.lastError}</dd></>}</dl></Card>
          </div>
          {can('booking:update') && (
            <Card title="Details you can edit">
              <div className="grid g2">
                <Field label="Meeting link" hint="Customer gets an email when you change it"><Input placeholder="https://…" value={link ?? b.meetingLink ?? ''} onChange={(e) => setLink(e.target.value)} /></Field>
                <Field label="Private note (only you see this)"><Textarea rows={2} maxLength={1000} value={note ?? b.adminNote ?? ''} onChange={(e) => setNote(e.target.value)} /></Field>
              </div>
              <div style={{ marginTop: 10 }}><Button variant="primary" size="sm" loading={save.isPending} disabled={link === null && note === null}
                onClick={() => save.mutate({ ...(link !== null && { meetingLink: link.trim() || null }), ...(note !== null && { adminNote: note }) }, { onSuccess: () => { setLink(null); setNote(null); } })}>Save changes</Button></div>
            </Card>
          )}
          <div className="row wrap">
            {can('booking:update') && b.status === 'confirmed' && <>
              <Button disabled={!started} title={started ? '' : 'Available once the session has started'} loading={status.isPending} onClick={() => status.mutate({ status: 'completed' })}>Mark completed</Button>
              <Button disabled={!started} onClick={() => status.mutate({ status: 'no_show' })}>No-show</Button>
              <Button icon={CalendarClock} disabled={started} onClick={() => setResched(true)}>Reschedule</Button></>}
            {can('booking:update') && live && !(b.status === 'confirmed' && started) && <Button variant="danger" onClick={() => setCancel({ reason: '', refund: true })}>Cancel booking</Button>}
            {canRefund && <Button loading={refund.isPending} onClick={async () => { if (await confirm({ title: 'Refund payment?', message: `${money(b.pricing.amount)} goes back to the customer via Razorpay.`, danger: true, confirmText: 'Refund' })) refund.mutate(); }}>Refund {money(b.pricing.amount)}</Button>}
            {b.meetingLink && b.status === 'confirmed' && <a className="btn" href={b.meetingLink} target="_blank" rel="noreferrer noopener"><Video size={16} />Open meeting link</a>}
          </div>
          <Card title="History"><ul className="timeline">{[...b.history].reverse().map((h, i) => <li key={i}><div className="row"><Badge tone={BOOKING_TONE[h.status]}>{h.status}</Badge><span className="muted small">{dateTime(h.at)}</span></div>{h.note && <div className="small" style={{ marginTop: 4 }}>{h.note}</div>}</li>)}</ul></Card>
        </div>
      )}
      {resched && b && <RescheduleModal booking={b} tz={tz} onClose={() => setResched(false)} />}
      {cancel && (
        <Modal open onClose={() => setCancel(null)} title="Cancel this booking?"
          footer={<><Button onClick={() => setCancel(null)}>Keep booking</Button><Button variant="danger" loading={doCancel.isPending} onClick={() => doCancel.mutate({ ...(cancel.reason && { reason: cancel.reason }), refund: cancel.refund })}>Cancel booking</Button></>}>
          <div className="stack">
            <div className="muted">The customer receives a cancellation email and the time slot is released.</div>
            <Field label="Reason (shown to the customer)"><Input maxLength={300} value={cancel.reason} onChange={(e) => setCancel({ ...cancel, reason: e.target.value })} /></Field>
            {b.payment.status === 'paid' && <Switch checked={cancel.refund} onChange={(v) => setCancel({ ...cancel, refund: v })} label={`Refund ${money(b.pricing.amount)} to the customer`} />}
          </div>
        </Modal>
      )}
    </Modal>
  );
}

export default function Bookings() {
  const [f, setF] = useState({ page: 1, limit: 20, scope: 'upcoming', status: '', bookingNumber: '' });
  const [open, setOpen] = useState(null);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v, page: 1 }));
  const sum = useQuery({ queryKey: ['booking-summary'], queryFn: () => api.get('/bookings/summary') });
  const q = useList('bookings', '/bookings', { ...f, status: f.status || undefined, bookingNumber: f.bookingNumber.trim().toUpperCase() || undefined });
  const s = sum.data?.data;
  const tz = s?.timezone || 'Asia/Kolkata';

  return (
    <>
      <PageHeader title="Session bookings" subtitle={`All times shown in ${tz}.`} />
      <div className="stack">
        {s && (
          <div className="grid g4">
            <Stat icon={CalendarDays} label="Sessions today" value={s.today} />
            <Stat icon={CalendarClock} tone="info" label="Next 7 days" value={s.next7Days} />
            <Stat icon={Hourglass} tone={s.pendingPayment ? 'warning' : 'success'} label="Awaiting payment" value={s.pendingPayment} />
            <Stat icon={IndianRupee} tone="success" label="Revenue (30 days)" value={money(s.revenue30d)} />
          </div>
        )}
        {s?.nextSession && <Card><div className="row wrap"><Badge tone="primary">Next session</Badge><b>{fmtWhen(s.nextSession.startAt, tz)}</b><span className="muted">{fromNow(s.nextSession.startAt)} · {s.nextSession.session.name} with {s.nextSession.user?.name}</span><span className="spacer" /><Button size="sm" onClick={() => setOpen(idOf(s.nextSession))}>Open</Button></div></Card>}
        <Card flush>
          <div className="filters">
            <Select value={f.scope} onChange={(e) => set('scope', e.target.value)} aria-label="Period"><option value="upcoming">Upcoming</option><option value="past">Past</option><option value="all">All</option></Select>
            <Select value={f.status} onChange={(e) => set('status', e.target.value)} aria-label="Status"><option value="">Any status</option>{['pending_payment', 'confirmed', 'completed', 'cancelled', 'expired', 'no_show'].map((x) => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}</Select>
            <div className="search"><Search size={16} /><Input placeholder="Booking no. BK-…" value={f.bookingNumber} onChange={(e) => set('bookingNumber', e.target.value)} /></div>
          </div>
          <QueryState q={q} empty="No bookings here yet">
            {(rows) => (
              <div className="table-wrap"><table>
                <thead><tr><th>When</th><th>Customer</th><th>Session</th><th>Payment</th><th>Status</th></tr></thead>
                <tbody>{rows.map((b) => (
                  <tr key={idOf(b)} style={{ cursor: 'pointer' }} onClick={() => setOpen(idOf(b))}>
                    <td><b>{fmtWhen(b.startAt, tz)}</b><div className="muted small">{fromNow(b.startAt)} · {b.bookingNumber}</div></td>
                    <td>{b.user?.name}<div className="muted small">{b.user?.email}</div></td>
                    <td>{b.session.name}<div className="muted small row" style={{ gap: 4 }}><ModeIcon mode={b.session.mode} />{MODE_LABEL[b.session.mode]} · {b.session.durationMinutes} min</div></td>
                    <td>{b.pricing.amount ? <b>{money(b.pricing.amount)}</b> : 'Free'}<div><Badge tone={BOOKING_TONE[b.payment.status]}>{b.payment.status === 'none' ? 'free' : b.payment.status}</Badge></div></td>
                    <td><Badge tone={BOOKING_TONE[b.status]}>{b.status}</Badge></td>
                  </tr>))}
                </tbody>
              </table></div>
            )}
          </QueryState>
          <Pagination meta={q.data?.meta} onPage={(p) => setF((x) => ({ ...x, page: p }))} />
        </Card>
      </div>
      {open && <BookingModal id={open} tz={tz} onClose={() => setOpen(null)} />}
    </>
  );
}
