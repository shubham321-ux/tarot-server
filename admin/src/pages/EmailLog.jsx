import { useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useAction, useList } from '#lib/hooks';
import { dateTime } from '#lib/format';
import { BOOKING_TONE } from '#lib/bookingFormat';
import { Badge, Button, Card, Field, Input, PageHeader, Pagination, QueryState, Select } from '#components/ui';

export default function EmailLog() {
  const { can, user } = useAuth();
  const [f, setF] = useState({ page: 1, limit: 25, status: '' });
  const [to, setTo] = useState(user?.email ?? '');
  const q = useList('emails', '/notifications/emails', { ...f, status: f.status || undefined });
  const retry = useAction((id) => api.post(`/notifications/emails/${id}/retry`), { success: 'Queued again. It is sent within a minute.', invalidate: ['emails'] });
  const test = useAction(() => api.post('/notifications/test', { to: to.trim() }), { success: 'Test email sent. Check the inbox.' });

  return (
    <>
      <PageHeader title="Email log" subtitle="Booking confirmations and reminders sent through Resend." actions={<Button icon={RefreshCw} onClick={() => q.refetch()}>Refresh</Button>} />
      <div className="stack">
        {can('booking:update') && (
          <Card title="Check your email setup">
            <div className="row wrap" style={{ alignItems: 'flex-end' }}>
              <Field label="Send a test email to" className="spacer"><Input type="email" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
              <Button icon={Send} variant="primary" loading={test.isPending} disabled={!to.includes('@')} onClick={() => test.mutate()}>Send test</Button>
            </div>
            <div className="muted small" style={{ marginTop: 8 }}>If this fails, check <code>RESEND_API_KEY</code> and <code>MAIL_FROM</code> in the server .env. The sender domain must be verified in Resend.</div>
          </Card>
        )}
        <Card flush>
          <div className="filters">
            <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })} aria-label="Status"><option value="">All emails</option>{['pending', 'sent', 'failed', 'skipped', 'cancelled'].map((s) => <option key={s}>{s}</option>)}</Select>
          </div>
          <QueryState q={q} empty="No emails yet. They appear when a booking is confirmed.">
            {(rows) => (
              <div className="table-wrap"><table>
                <thead><tr><th>Created</th><th>To</th><th>Type</th><th>Booking</th><th>Status</th><th /></tr></thead>
                <tbody>{rows.map((e) => (
                  <tr key={idOf(e)}>
                    <td className="small nowrap">{dateTime(e.createdAt)}{e.sentAt && <div className="muted">sent {dateTime(e.sentAt)}</div>}</td>
                    <td>{e.to}<div className="muted small">{e.role}</div></td>
                    <td><Badge tone="primary">{e.kind.replace('_', ' ')}</Badge>{e.subject && <div className="muted small" style={{ maxWidth: 280 }}>{e.subject}</div>}</td>
                    <td>{e.booking?.bookingNumber ?? '—'}</td>
                    <td><Badge tone={BOOKING_TONE[e.status] ?? 'neutral'}>{e.status}</Badge>{e.attempts > 1 && <span className="muted small"> · {e.attempts} tries</span>}{e.lastError && <div className="small" style={{ color: 'var(--danger)', maxWidth: 300 }}>{e.lastError}</div>}</td>
                    <td className="right">{can('booking:update') && ['failed', 'skipped'].includes(e.status) && <Button size="sm" onClick={() => retry.mutate(idOf(e))}>Retry</Button>}</td>
                  </tr>))}
                </tbody>
              </table></div>
            )}
          </QueryState>
          <Pagination meta={q.data?.meta} onPage={(p) => setF({ ...f, page: p })} />
        </Card>
      </div>
    </>
  );
}
