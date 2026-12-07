'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import AccountNav from '@/components/AccountNav';
import RequireLogin from '@/components/RequireLogin';
import { api } from '@/lib/api-client';
import { dateTime, idOf, label, money } from '@/lib/format';

function Orders() {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ['orders', page], queryFn: () => api.get('/orders/mine', { page, limit: 10 }) });
  return (
    <div className="container section"><AccountNav />
      <div className="card stack">
        <h2 style={{ fontSize: '1.4rem' }}>My orders</h2>
        {q.isPending ? <div className="skeleton" style={{ height: 120 }} /> : q.data.data.length === 0 ? <p className="muted">No orders yet. <Link className="link" href="/shop">Shop crystals</Link></p> : (
          <div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Order</th><th>Date</th><th>Status</th><th style={{ textAlign: 'right' }}>Total</th></tr></thead>
            <tbody>{q.data.data.map((o) => <tr key={idOf(o)}><td><Link className="link" href={`/account/orders/${idOf(o)}`}>{o.orderNumber}</Link></td><td>{dateTime(o.createdAt)}</td><td><span className="chip">{label(o.status)}</span></td><td style={{ textAlign: 'right' }}><b>{money(o.pricing.total)}</b></td></tr>)}</tbody></table></div>)}
        {q.data?.meta.totalPages > 1 && <div className="pager"><button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="muted small">Page {page} of {q.data.meta.totalPages}</span><button className="btn btn-secondary" disabled={page >= q.data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </div>
    </div>
  );
}
export default function OrdersView() { return <RequireLogin><Orders /></RequireLogin>; }
