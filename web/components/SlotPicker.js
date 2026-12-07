'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthLabel = (m) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shiftMonth = (m, n) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7); };

/**
 * Month calendar (days that have free times are highlighted) + the free times of the chosen day.
 * bookingId = set when RESCHEDULING (the booking's own slot then counts as free).
 * onChange(isoTime) is called when the visitor picks a time.
 */
export default function SlotPicker({ sessionTypeId, bookingId, value, onChange }) {
  const thisMonth = new Date().toISOString().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [date, setDate] = useState('');
  const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';

  const days = useQuery({ queryKey: ['days', sessionTypeId, month], queryFn: async () => (await api.get('/bookings/availability', { sessionTypeId, month })).data });
  const slots = useQuery({
    queryKey: ['slots', sessionTypeId, bookingId, date], enabled: Boolean(date),
    queryFn: async () => (await (bookingId ? api.get(`/bookings/mine/${bookingId}/slots`, { date }) : api.get('/bookings/slots', { sessionTypeId, date }))).data,
  });

  const free = new Set(days.data?.days ?? []);
  const first = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="stack-lg">
      <div className="stack">
        <div className="row"><b className="spacer" aria-live="polite">{monthLabel(month)}</b>
          <button type="button" className="btn btn-secondary" style={{ minHeight: 36, padding: '4px 14px' }} disabled={month <= thisMonth} onClick={() => { setMonth(shiftMonth(month, -1)); setDate(''); }} aria-label="Previous month">‹</button>
          <button type="button" className="btn btn-secondary" style={{ minHeight: 36, padding: '4px 14px' }} disabled={month >= shiftMonth(thisMonth, 6)} onClick={() => { setMonth(shiftMonth(month, 1)); setDate(''); }} aria-label="Next month">›</button></div>
        <div className="calendar" role="grid" aria-label="Choose a day" aria-busy={days.isPending}>
          {DOW.map((d) => <div key={d} className="dow">{d}</div>)}
          {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length: count }, (_, i) => {
            const d = `${month}-${String(i + 1).padStart(2, '0')}`;
            const ok = free.has(d) && d >= today;
            return <button key={d} type="button" disabled={!ok} className={`day${ok ? ' free' : ''}${date === d ? ' sel' : ''}`} onClick={() => { setDate(d); onChange(''); }} aria-label={`${d}${ok ? ', times available' : ', unavailable'}`}>{i + 1}</button>;
          })}
        </div>
        {days.isError && <p className="alert" role="alert">Could not load available days. Please refresh.</p>}
        {days.data && days.data.days.length === 0 && <p className="muted small">No free times this month. Try the next month.</p>}
      </div>
      {date && (
        <div className="stack">
          <b>Free times on {new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</b>
          {slots.isPending ? <div className="skeleton" style={{ height: 44 }} /> : slots.data.slots.length === 0 ? <p className="muted small">No times left on this day.</p> : (
            <div className="slots" role="radiogroup" aria-label="Available times">
              {slots.data.slots.map((s) => <button key={s} type="button" role="radio" aria-checked={value === s} className={`chip${value === s ? ' on' : ''}`} style={{ minHeight: 40, padding: '8px 16px', fontSize: 15 }} onClick={() => onChange(s)}>{new Date(s).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</button>)}
            </div>
          )}
          <p className="muted tiny">Times are shown in your time zone ({tz}).</p>
        </div>
      )}
    </div>
  );
}
