'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import AccountNav from '@/components/AccountNav';
import RequireLogin from '@/components/RequireLogin';
import { api } from '@/lib/api-client';
import { dateTime, idOf, label, money } from '@/lib/format';

function Bookings() {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ['bookings', page], queryFn: () => api.get('/bookings/mine', { page, limit: 10 }) });
  return (
    <div className="container section"><AccountNav />
      <div className="stack-lg">
        <div className="row wrap"><h2 style={{ fontSize: '1.4rem' }} className="spacer">My tarot sessions</h2><Link href="/sessions" className="btn btn-primary">Book a session</Link></div>
        {q.isPending ? <div className="skeleton" style={{ height: 120 }} /> : q.data.data.length === 0 ? <div className="card center"><p className="muted">You have no sessions yet.</p></div> : (
          <div className="grid cols-2">{q.data.data.map((b) => (
            <Link key={idOf(b)} href={`/account/bookings/${idOf(b)}`} className="card stack" style={{ textDecoration: 'none' }}>
              <div className="row"><b className="spacer">{b.session.name}</b><span className={`chip${b.status === 'confirmed' ? ' aqua' : ''}`}>{label(b.status)}</span></div>
              <div>{dateTime(b.startAt)}</div><div className="muted small">{b.session.durationMinutes} min · {b.pricing.amount ? money(b.pricing.amount) : 'Free'} · {b.bookingNumber}</div>
            </Link>))}</div>)}
        {q.data?.meta.totalPages > 1 && <div className="pager"><button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="btn btn-secondary" disabled={page >= q.data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </div>
    </div>
  );
}
export default function BookingsView() { return <RequireLogin><Bookings /></RequireLogin>; }
