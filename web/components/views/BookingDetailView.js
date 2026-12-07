'use client';
import { useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AccountNav from '@/components/AccountNav';
import RequireLogin from '@/components/RequireLogin';
import SlotPicker from '@/components/SlotPicker';
import { api, errorText } from '@/lib/api-client';
import { useMe } from '@/lib/hooks';
import { payWithRazorpay } from '@/lib/razorpay';
import { MODE, dateTime, label, money } from '@/lib/format';
import { site } from '@/lib/site';

function BookingDetail() {
  const { id } = useParams();
  const confirmed = useSearchParams().get('confirmed');
  const qc = useQueryClient();
  const me = useMe().data.user;
  const [error, setError] = useState('');
  const [mode, setMode] = useState(null); // null | 'reschedule' | 'cancel'
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const q = useQuery({ queryKey: ['booking', id], queryFn: async () => (await api.get(`/bookings/mine/${id}`)).data });

  const done = () => { setMode(null); setSlot(''); setError(''); qc.invalidateQueries({ queryKey: ['booking', id] }); qc.invalidateQueries({ queryKey: ['bookings'] }); };
  const fail = (e) => setError(errorText(e));
  const cancel = useMutation({ mutationFn: () => api.post(`/bookings/mine/${id}/cancel`, reason.trim() ? { reason: reason.trim() } : {}), onSuccess: done, onError: fail });
  const move = useMutation({ mutationFn: () => api.post(`/bookings/mine/${id}/reschedule`, { startAt: slot }), onSuccess: done, onError: fail });
  const pay = useMutation({
    mutationFn: async () => {
      const params = (await api.get(`/bookings/mine/${id}/payment`)).data;
      const proof = await payWithRazorpay({ payment: params, name: site.name, description: q.data.session.name, prefill: { name: me.name, email: me.email } });
      await api.post(`/bookings/mine/${id}/payment/verify`, proof);
    },
    onSuccess: done, onError: (e) => setError(e.message),
  });

  if (q.isPending) return <div className="container section"><div className="skeleton" style={{ height: 300 }} /></div>;
  if (q.isError) return <div className="container section"><div className="alert">{errorText(q.error)}</div></div>;
  const b = q.data;
  const hoursLeft = (new Date(b.startAt) - Date.now()) / 3_600_000;
  const live = b.status === 'confirmed' && hoursLeft > 0;
  const refundable = hoursLeft >= site.policies.cancelHours;

  return (
    <div className="container section"><AccountNav />
      {confirmed && b.status === 'confirmed' && <div className="alert ok" role="status" style={{ marginBottom: 20 }}>Your session is confirmed! We emailed you the details and a calendar file.</div>}
      <div className="split">
        <section className="card stack-lg">
          <div className="row wrap"><h2 style={{ fontSize: '1.6rem' }} className="spacer">{b.session.name}</h2><span className="chip aqua">{label(b.status)}</span></div>
          <dl className="facts"><dt>When</dt><dd>{dateTime(b.startAt)}</dd><dt>Length</dt><dd>{b.session.durationMinutes} minutes</dd><dt>Format</dt><dd>{MODE[b.session.mode]}</dd>
            {b.session.location && <><dt>Where</dt><dd>{b.session.location}</dd></>}<dt>Fee</dt><dd>{b.pricing.amount ? money(b.pricing.amount) : 'Free'} {b.payment.status !== 'none' && <span className="muted small">({label(b.payment.status)})</span>}</dd><dt>Booking no.</dt><dd>{b.bookingNumber}</dd></dl>
          {b.meetingLink && b.status === 'confirmed' && <a className="btn btn-primary btn-lg" href={b.meetingLink} rel="noopener" target="_blank">Join video session</a>}
          {b.status === 'pending_payment' && <div className="stack"><div className="alert">Payment is needed to keep this time. We hold it for a short while only.</div><button className="btn btn-primary btn-lg" disabled={pay.isPending} onClick={() => { setError(''); pay.mutate(); }}>{pay.isPending ? 'Opening payment…' : `Pay ${money(b.pricing.amount)}`}</button></div>}
          {error && <div className="alert" role="alert">{error}</div>}
        </section>
        {live && (
          <aside className="card stack">
            <h2 style={{ fontSize: '1.3rem' }}>Manage booking</h2>
            <div className="row wrap"><button className="btn btn-secondary" onClick={() => setMode(mode === 'reschedule' ? null : 'reschedule')}>Reschedule</button><button className="btn btn-danger" onClick={() => setMode(mode === 'cancel' ? null : 'cancel')}>Cancel</button></div>
            {mode === 'reschedule' && <div className="stack"><p className="muted small">Free up to {site.policies.rescheduleHours} hours before the session.</p><SlotPicker sessionTypeId={b.sessionType} bookingId={id} value={slot} onChange={setSlot} /><button className="btn btn-primary" disabled={!slot || move.isPending} onClick={() => move.mutate()}>{move.isPending ? 'Moving…' : 'Confirm new time'}</button></div>}
            {mode === 'cancel' && <div className="stack"><p className="small" style={{ color: refundable ? 'var(--ok)' : 'var(--error)' }}>{refundable ? 'You will receive a full refund.' : `Cancelling within ${site.policies.cancelHours} hours of the session is not refunded.`}</p><div className="field"><label htmlFor="reason">Reason (optional)</label><input id="reason" className="input" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></div><button className="btn btn-danger" disabled={cancel.isPending} onClick={() => cancel.mutate()}>{cancel.isPending ? 'Cancelling…' : 'Yes, cancel booking'}</button></div>}
          </aside>
        )}
      </div>
    </div>
  );
}
export default function BookingDetailView() { return <RequireLogin><BookingDetail /></RequireLogin>; }
