import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useAction } from '#lib/hooks';
import { addDaysStr, fmtWhen, todayIn, zonedToUtcIso } from '#lib/bookingFormat';
import { Badge, Button, Card, Empty, ErrorBox, Field, Input, Loading, PageHeader, Switch } from '#components/ui';

const DAYS = [{ d: 1, n: 'Monday' }, { d: 2, n: 'Tuesday' }, { d: 3, n: 'Wednesday' }, { d: 4, n: 'Thursday' }, { d: 5, n: 'Friday' }, { d: 6, n: 'Saturday' }, { d: 0, n: 'Sunday' }];
const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['Asia/Kolkata', 'UTC'];

export default function Availability() {
  const { can } = useAuth();
  const editable = can('availability:update');
  const q = useQuery({ queryKey: ['booking-settings'], queryFn: () => api.get('/booking-settings') });
  const off = useQuery({ queryKey: ['time-off'], queryFn: () => api.get('/booking-settings/time-off') });
  const [tz, setTz] = useState('');
  const [weekly, setWeekly] = useState(null);

  useEffect(() => { if (q.data) { setTz(q.data.data.timezone); setWeekly(q.data.data.weekly); } }, [q.data]);
  const put = useAction(() => api.patch('/booking-settings', { timezone: tz, weekly }), { success: 'Availability saved', invalidate: ['booking-settings'] });

  const [blk, setBlk] = useState({ start: '', end: '', allDay: true, startTime: '09:00', endTime: '18:00', reason: '' });
  const today = todayIn(tz || 'Asia/Kolkata');
  const addOff = useAction(() => {
    const startAt = blk.allDay ? zonedToUtcIso(blk.start, '00:00', tz) : zonedToUtcIso(blk.start, blk.startTime, tz);
    const endAt = blk.allDay ? zonedToUtcIso(addDaysStr(blk.end || blk.start, 1), '00:00', tz) : zonedToUtcIso(blk.end || blk.start, blk.endTime, tz);
    return api.post('/booking-settings/time-off', { startAt, endAt, ...(blk.reason.trim() && { reason: blk.reason.trim() }) });
  }, { success: 'Time off added', invalidate: ['time-off'], onDone: () => setBlk({ ...blk, start: '', end: '', reason: '' }) });
  const delOff = useAction((id) => api.del(`/booking-settings/time-off/${id}`), { success: 'Removed', invalidate: ['time-off'] });

  if (q.isPending || !weekly) return <Card><Loading /></Card>;
  if (q.isError) return <Card><ErrorBox error={q.error} onRetry={q.refetch} /></Card>;
  const step = q.data.data.stepMinutes;
  const day = (d) => weekly.find((w) => w.day === d);
  const setDay = (d, windows) => setWeekly(weekly.map((w) => (w.day === d ? { ...w, windows } : w)));
  const copyMonday = () => setWeekly(weekly.map((w) => (w.day >= 2 && w.day <= 5 ? { ...w, windows: day(1).windows.map((x) => ({ ...x })) } : w)));

  return (
    <>
      <PageHeader title="Availability" subtitle="When customers can book you. Slots are created from these hours." actions={editable && <Button variant="primary" loading={put.isPending} onClick={() => put.mutate()}>Save availability</Button>} />
      <div className="split">
        <div className="stack">
          <Card title="Your time zone">
            <Field label="Business time zone" hint="All opening hours below are in this time zone. Customers see times in their own.">
              <Input list="zones" disabled={!editable} value={tz} onChange={(e) => setTz(e.target.value)} />
              <datalist id="zones">{zones.map((z) => <option key={z} value={z} />)}</datalist>
            </Field>
          </Card>
          <Card title="Weekly hours" actions={editable && <Button size="sm" onClick={copyMonday}>Copy Monday to Tue-Fri</Button>}>
            <div className="stack">
              {DAYS.map(({ d, n }) => {
                const windows = day(d)?.windows ?? [];
                return (
                  <div key={d} className="row wrap" style={{ alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ width: 110, paddingTop: 8 }}><b>{n}</b></div>
                    <div className="stack" style={{ gap: 8, flex: 1 }}>
                      {windows.length === 0 && <div className="muted" style={{ paddingTop: 8 }}>Closed</div>}
                      {windows.map((w, i) => (
                        <div className="row" key={i}>
                          <Input type="time" step={step * 60} disabled={!editable} value={w.start} onChange={(e) => setDay(d, windows.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} style={{ width: 130 }} />
                          <span className="muted">to</span>
                          <Input type="time" step={step * 60} disabled={!editable} value={w.end} onChange={(e) => setDay(d, windows.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} style={{ width: 130 }} />
                          {editable && <Button size="sm" variant="danger" icon={Trash2} aria-label="Remove hours" onClick={() => setDay(d, windows.filter((_, j) => j !== i))} />}
                        </div>
                      ))}
                    </div>
                    {editable && windows.length < 4 && <Button size="sm" icon={Plus} onClick={() => setDay(d, [...windows, { start: '10:00', end: '18:00' }])}>Add hours</Button>}
                  </div>
                );
              })}
              <div className="muted small">Times must be multiples of {step} minutes and hours on one day cannot overlap.</div>
            </div>
          </Card>
        </div>

        <Card title="Time off & holidays" flush>
          {editable && (
            <div className="card-body stack" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="grid g2">
                <Field label="From"><Input type="date" min={today} value={blk.start} onChange={(e) => setBlk({ ...blk, start: e.target.value })} /></Field>
                <Field label="To (inclusive)"><Input type="date" min={blk.start || today} value={blk.end} onChange={(e) => setBlk({ ...blk, end: e.target.value })} /></Field>
              </div>
              <Switch checked={blk.allDay} onChange={(v) => setBlk({ ...blk, allDay: v })} label="Whole day(s)" />
              {!blk.allDay && <div className="grid g2"><Field label="Start time"><Input type="time" value={blk.startTime} onChange={(e) => setBlk({ ...blk, startTime: e.target.value })} /></Field><Field label="End time"><Input type="time" value={blk.endTime} onChange={(e) => setBlk({ ...blk, endTime: e.target.value })} /></Field></div>}
              <Field label="Reason (private)"><Input maxLength={200} value={blk.reason} onChange={(e) => setBlk({ ...blk, reason: e.target.value })} placeholder="Diwali, travel…" /></Field>
              <div><Button variant="primary" icon={Plus} disabled={!blk.start} loading={addOff.isPending} onClick={() => addOff.mutate()}>Block this time</Button></div>
              <div className="muted small">Existing bookings are not cancelled. Move or cancel them from Bookings.</div>
            </div>
          )}
          {off.isPending ? <Loading /> : !off.data?.data.length ? <Empty text="No time off planned" /> : (
            <div className="table-wrap"><table><tbody>{off.data.data.map((t) => (
              <tr key={idOf(t)}><td><b>{fmtWhen(t.startAt, tz)}</b><div className="muted small">to {fmtWhen(t.endAt, tz)}</div>{t.reason && <Badge>{t.reason}</Badge>}</td>
                <td className="right">{editable && <Button size="sm" variant="danger" icon={Trash2} aria-label="Remove" onClick={() => delOff.mutate(idOf(t))} />}</td></tr>))}</tbody></table></div>
          )}
        </Card>
      </div>
    </>
  );
}

