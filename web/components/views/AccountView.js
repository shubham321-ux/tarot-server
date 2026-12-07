'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import AccountNav from '@/components/AccountNav';
import RequireLogin from '@/components/RequireLogin';
import { api } from '@/lib/api-client';
import { useMe } from '@/lib/hooks';
import { dateTime, idOf, money } from '@/lib/format';

function Overview() {
  const me = useMe().data.user;
  const orders = useQuery({ queryKey: ['orders', 1], queryFn: () => api.get('/orders/mine', { limit: 3 }) });
  const bookings = useQuery({ queryKey: ['bookings', 'upcoming'], queryFn: () => api.get('/bookings/mine', { upcoming: 'true', limit: 3 }) });
  return (
    <div className="container section"><AccountNav />
      <div className="grid cols-2">
        <section className="card stack"><h2 style={{ fontSize: '1.4rem' }}>Upcoming sessions</h2>
          {bookings.isPending ? <div className="skeleton" style={{ height: 60 }} /> : bookings.data.data.length === 0 ? <p className="muted">No upcoming sessions. <Link className="link" href="/sessions">Book one</Link></p> : bookings.data.data.map((b) => (
            <Link key={idOf(b)} href={`/account/bookings/${idOf(b)}`} className="card-flat" style={{ textDecoration: 'none' }}><b>{b.session.name}</b><div className="muted small">{dateTime(b.startAt)} · {b.status.replace('_', ' ')}</div></Link>))}
          <Link className="link" href="/account/bookings">All sessions</Link></section>
        <section className="card stack"><h2 style={{ fontSize: '1.4rem' }}>Recent orders</h2>
          {orders.isPending ? <div className="skeleton" style={{ height: 60 }} /> : orders.data.data.length === 0 ? <p className="muted">No orders yet. <Link className="link" href="/shop">Shop crystals</Link></p> : orders.data.data.map((o) => (
            <Link key={idOf(o)} href={`/account/orders/${idOf(o)}`} className="card-flat" style={{ textDecoration: 'none' }}><b>{o.orderNumber}</b><div className="muted small">{money(o.pricing.total)} · {o.status.replace('_', ' ')}</div></Link>))}
          <Link className="link" href="/account/orders">All orders</Link></section>
      </div>
      <p className="muted small" style={{ marginTop: 24 }}>Signed in as {me.email}</p>
    </div>
  );
}
export default function AccountView() { return <RequireLogin><Overview /></RequireLogin>; }
