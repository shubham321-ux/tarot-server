import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction } from '#lib/hooks';
import { money, toPaise, toRupees } from '#lib/format';
import { MODE_LABEL } from '#lib/bookingFormat';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, QueryState, Select, Switch, Textarea } from '#components/ui';

const EMPTY = { name: '', description: '', durationMinutes: '60', bufferMinutes: '0', price: '', mode: 'online', location: '', meetingLink: '', minNoticeHours: '12', maxAdvanceDays: '60', isActive: true, sortOrder: '0' };

export default function SessionTypes() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const q = useQuery({ queryKey: ['sessiontypes'], queryFn: () => api.get('/session-types/admin/all') });
  const settings = useQuery({ queryKey: ['booking-settings'], queryFn: () => api.get('/booking-settings'), enabled: can('availability:read') });
  const step = settings.data?.data.stepMinutes ?? 30;

  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(EMPTY);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const isNew = editing === 'new';
  const close = () => setEditing(null);
  const open = (t) => { setEditing(t); setF(t === 'new' ? EMPTY : { name: t.name, description: t.description ?? '', durationMinutes: String(t.durationMinutes), bufferMinutes: String(t.bufferMinutes ?? 0), price: toRupees(t.price), mode: t.mode, location: t.location ?? '', meetingLink: t.meetingLink ?? '', minNoticeHours: String(t.minNoticeHours), maxAdvanceDays: String(t.maxAdvanceDays), isActive: t.isActive, sortOrder: String(t.sortOrder) }); };

  const save = useAction((b) => (isNew ? api.post('/session-types', b) : api.patch(`/session-types/${idOf(editing)}`, b)), { success: 'Session type saved', invalidate: ['sessiontypes'], onDone: close });
  const del = useAction((id) => api.del(`/session-types/${id}`), { success: 'Deleted', invalidate: ['sessiontypes'] });
  const toggle = useAction(({ id, isActive }) => api.patch(`/session-types/${id}`, { isActive }), { invalidate: ['sessiontypes'] });

  const submit = () => {
    const body = {
      name: f.name.trim(), durationMinutes: Number(f.durationMinutes), bufferMinutes: Number(f.bufferMinutes || 0), price: toPaise(f.price || '0'), mode: f.mode,
      minNoticeHours: Number(f.minNoticeHours || 0), maxAdvanceDays: Number(f.maxAdvanceDays || 60), isActive: f.isActive, sortOrder: Number(f.sortOrder || 0),
      description: f.description.trim(), location: f.location.trim(),
    };
    if (f.meetingLink.trim()) body.meetingLink = f.meetingLink.trim(); else if (!isNew) body.meetingLink = null;
    save.mutate(body);
  };
  const bad = f.name.trim().length < 2 || !f.durationMinutes || Number(f.durationMinutes) % step || Number(f.bufferMinutes || 0) % step || (f.mode === 'in_person' && !f.location.trim());

  return (
    <>
      <PageHeader title="Session types" subtitle="What customers can book: price, length and format." actions={can('sessiontype:create') && <Button variant="primary" icon={Plus} onClick={() => open('new')}>New session type</Button>} />
      <Card flush>
        <QueryState q={q} empty="No session types yet. Create your first one (e.g. Tarot Reading · 60 min).">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Session</th><th>Length</th><th>Format</th><th className="right">Fee</th><th>Bookable</th><th /></tr></thead>
              <tbody>{rows.map((t) => (
                <tr key={idOf(t)}>
                  <td><b>{t.name}</b><div className="muted small">{t.minNoticeHours}h notice · up to {t.maxAdvanceDays} days ahead</div></td>
                  <td>{t.durationMinutes} min{t.bufferMinutes ? <div className="muted small">+{t.bufferMinutes} min rest</div> : null}</td>
                  <td><Badge tone="primary">{MODE_LABEL[t.mode]}</Badge></td><td className="right"><b>{t.price ? money(t.price) : 'Free'}</b></td>
                  <td>{can('sessiontype:update') ? <Switch checked={t.isActive} onChange={(v) => toggle.mutate({ id: idOf(t), isActive: v })} /> : <Badge>{t.isActive ? 'yes' : 'no'}</Badge>}</td>
                  <td className="right nowrap">
                    {can('sessiontype:update') && <Button size="sm" icon={Pencil} aria-label="Edit" onClick={() => open(t)} />} {can('sessiontype:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete session type?', message: 'Types that already have bookings cannot be deleted. Hide them instead.', danger: true, confirmText: 'Delete' })) del.mutate(idOf(t)); }} />}
                  </td>
                </tr>))}
              </tbody>
            </table></div>
          )}
        </QueryState>
      </Card>

      <Modal open={!!editing} onClose={close} wide title={isNew ? 'New session type' : 'Edit session type'}
        footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" loading={save.isPending} disabled={bad} onClick={submit}>Save</Button></>}>
        <div className="grid g2">
          <Field label="Name" required className="span2"><Input value={f.name} maxLength={100} onChange={(e) => set('name', e.target.value)} placeholder="Tarot Reading · 60 min" autoFocus /></Field>
          <Field label="Description" className="span2"><Textarea rows={3} maxLength={2000} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
          <Field label="Length (minutes)" required hint={`Multiple of ${step}`}><Input type="number" min={step} step={step} value={f.durationMinutes} onChange={(e) => set('durationMinutes', e.target.value)} /></Field>
          <Field label="Rest time after (minutes)" hint={`Blocked after each session. Multiple of ${step}`}><Input type="number" min="0" step={step} value={f.bufferMinutes} onChange={(e) => set('bufferMinutes', e.target.value)} /></Field>
          <Field label="Fee (₹)" hint="0 = free (confirmed instantly, no payment)"><Input type="number" min="0" step="0.01" value={f.price} onChange={(e) => set('price', e.target.value)} /></Field>
          <Field label="Format"><Select value={f.mode} onChange={(e) => set('mode', e.target.value)}><option value="online">Online (video call)</option><option value="in_person">In person</option><option value="phone">Phone call</option></Select></Field>
          {f.mode === 'in_person' && <Field label="Location" required className="span2"><Input value={f.location} maxLength={300} onChange={(e) => set('location', e.target.value)} placeholder="Address shown to the customer" /></Field>}
          {f.mode === 'online' && <Field label="Fixed meeting link (optional)" className="span2" hint="Leave empty: a private Jitsi room is created for every booking"><Input value={f.meetingLink} placeholder="https://…" onChange={(e) => set('meetingLink', e.target.value)} /></Field>}
          <Field label="Minimum notice (hours)"><Input type="number" min="0" value={f.minNoticeHours} onChange={(e) => set('minNoticeHours', e.target.value)} /></Field>
          <Field label="Bookable up to (days ahead)"><Input type="number" min="1" max="365" value={f.maxAdvanceDays} onChange={(e) => set('maxAdvanceDays', e.target.value)} /></Field>
          <Field label="Sort order"><Input type="number" min="0" value={f.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></Field>
          <div className="row"><Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Customers can book this" /></div>
        </div>
      </Modal>
    </>
  );
}
