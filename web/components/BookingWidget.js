'use client';
import { useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import SlotPicker from '@/components/SlotPicker';
import { api, errorText } from '@/lib/api-client';
import { useMe } from '@/lib/hooks';
import { payWithRazorpay } from '@/lib/razorpay';
import { dateTime, idOf, money } from '@/lib/format';
import { site } from '@/lib/site';

/** The whole booking flow: pick a time -> (log in) -> hold the slot -> pay -> done. */
export default function BookingWidget({ type }) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Same key for the same time: if the visitor clicks twice, they never get two bookings.
  const idemKey = useMemo(() => crypto.randomUUID(), [slot]); // eslint-disable-line react-hooks/exhaustive-deps

  async function book() {
    if (!me.data) return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    setBusy(true); setError('');
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const { booking, payment } = (await api.post('/bookings', { sessionTypeId: type.id, startAt: slot, ...(note.trim() && { note: note.trim() }), timezone }, { 'Idempotency-Key': idemKey })).data;
      const id = idOf(booking);
      if (payment) {
        const proof = await payWithRazorpay({ payment, name: site.name, description: type.name, prefill: { name: me.data.user.name, email: me.data.user.email } });
        await api.post(`/bookings/mine/${id}/payment/verify`, proof);
      }
      router.push(`/account/bookings/${id}?confirmed=1`);
    } catch (e) {
      setError(errorText(e));
      if (e.code === 'SLOT_TAKEN' || e.code === 'SLOT_UNAVAILABLE') setSlot('');
    } finally { setBusy(false); }
  }

  return (
    <div className="card stack-lg">
      <div className="row wrap"><h2 style={{ fontSize: '1.5rem' }} className="spacer">Pick a time</h2><span className="price" style={{ fontSize: '1.4rem' }}>{type.price ? money(type.price) : 'Free'}</span></div>
      <SlotPicker sessionTypeId={type.id} value={slot} onChange={setSlot} />
      {slot && (
        <div className="stack">
          <div className="answer"><b>{dateTime(slot)}</b><div className="muted small">{type.durationMinutes} minutes · {type.price ? `Pay ${money(type.price)} now. We hold this time for ${site.policies.paymentPending} minutes.` : 'Free. Confirmed instantly.'}</div></div>
          <div className="field"><label htmlFor="note">Anything you would like to focus on? (optional)</label><textarea id="note" className="textarea" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. career change, a relationship question…" /></div>
        </div>
      )}
      {error && <div className="alert" role="alert">{error}</div>}
      <button type="button" className="btn btn-primary btn-lg btn-block" disabled={!slot || busy} onClick={book}>{busy ? 'Please wait…' : !me.data && slot ? 'Log in to continue' : type.price ? 'Book and pay' : 'Confirm booking'}</button>
      <p className="muted tiny center">Secure payment by Razorpay · Free reschedule up to {site.policies.rescheduleHours}h before · Reminder emails included</p>
    </div>
  );
}
