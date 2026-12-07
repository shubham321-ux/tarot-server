'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AccountNav from '@/components/AccountNav';
import RequireLogin from '@/components/RequireLogin';
import { api, errorText } from '@/lib/api-client';
import { useMe } from '@/lib/hooks';
import { payWithRazorpay } from '@/lib/razorpay';
import { dateTime, label, money } from '@/lib/format';
import { site } from '@/lib/site';

function OrderDetail() {
  const { id } = useParams();
  const placed = useSearchParams().get('placed');
  const qc = useQueryClient();
  const me = useMe().data.user;
  const [error, setError] = useState('');
  const q = useQuery({ queryKey: ['order', id], queryFn: async () => (await api.get(`/orders/mine/${id}`)).data });
  const done = () => { qc.invalidateQueries({ queryKey: ['order', id] }); qc.invalidateQueries({ queryKey: ['orders'] }); };
  const cancel = useMutation({ mutationFn: () => api.post(`/orders/mine/${id}/cancel`, {}), onSuccess: done, onError: (e) => setError(errorText(e)) });
  const pay = useMutation({
    mutationFn: async () => {
      const params = (await api.get(`/orders/mine/${id}/payment`)).data;
      const proof = await payWithRazorpay({ payment: params, name: site.name, description: 'Order payment', prefill: { name: me.name, email: me.email } });
      await api.post('/payments/razorpay/verify', { orderId: id, ...proof });
    },
    onSuccess: done, onError: (e) => setError(e.message),
  });

  if (q.isPending) return <div className="container section"><div className="skeleton" style={{ height: 300 }} /></div>;
  if (q.isError) return <div className="container section"><div className="alert">{errorText(q.error)}</div></div>;
  const o = q.data;
  const a = o.shippingAddress;
  const canCancel = ['pending_payment', 'placed', 'confirmed'].includes(o.status);

  return (
    <div className="container section"><AccountNav />
      {placed && <div className="alert ok" role="status" style={{ marginBottom: 20 }}>Thank you! Your order {o.orderNumber} was received. We will email you updates.</div>}
      <div className="split">
        <div className="stack-lg">
          <section className="card stack"><div className="row wrap"><h2 style={{ fontSize: '1.5rem' }} className="spacer">Order {o.orderNumber}</h2><span className="chip aqua">{label(o.status)}</span></div>
            <p className="muted small">Placed {dateTime(o.createdAt)}</p>
            {o.items.map((i) => <div key={i.product} className="row" style={{ gap: 14 }}><div className="pimg" style={{ width: 64, height: 64, flex: 'none' }}>{i.image && <Image src={i.image} alt="" fill sizes="64px" />}</div><div className="spacer"><Link href={`/product/${i.slug}`}><b>{i.name}</b></Link><div className="muted small">{money(i.unitPrice)} × {i.quantity}</div></div><b>{money(i.lineTotal)}</b></div>)}
          </section>
          {o.shipment?.trackingNumber && <section className="card stack"><h2 style={{ fontSize: '1.3rem' }}>Tracking</h2><p>{o.shipment.carrier}: {o.shipment.trackingUrl ? <a className="link" href={o.shipment.trackingUrl} rel="noopener">{o.shipment.trackingNumber}</a> : o.shipment.trackingNumber}</p></section>}
          <section className="card stack"><h2 style={{ fontSize: '1.3rem' }}>History</h2>{[...o.statusHistory].reverse().map((h, n) => <div key={n} className="small"><b>{label(h.status)}</b> · <span className="muted">{dateTime(h.at)}</span>{h.note && <div className="muted">{h.note}</div>}</div>)}</section>
        </div>
        <aside className="stack-lg">
          <section className="card stack small"><h2 style={{ fontSize: '1.3rem' }}>Summary</h2>
            <div className="row"><span className="spacer">Subtotal</span>{money(o.pricing.subtotal)}</div>
            {o.pricing.discount > 0 && <div className="row"><span className="spacer">Discount</span>−{money(o.pricing.discount)}</div>}
            <div className="row"><span className="spacer">Shipping</span>{o.pricing.shipping ? money(o.pricing.shipping) : 'Free'}</div>
            <div className="row" style={{ fontSize: '1.15rem', fontWeight: 700 }}><span className="spacer">Total</span>{money(o.pricing.total)}</div>
            <div className="muted">Payment: {o.payment.method === 'cod' ? 'Cash on delivery' : 'Online'} · {label(o.payment.status)}</div></section>
          <section className="card stack small"><h2 style={{ fontSize: '1.3rem' }}>Delivery address</h2><p>{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</p></section>
          {error && <div className="alert" role="alert">{error}</div>}
          {o.status === 'pending_payment' && <button className="btn btn-primary btn-lg" disabled={pay.isPending} onClick={() => { setError(''); pay.mutate(); }}>{pay.isPending ? 'Opening payment…' : `Pay ${money(o.pricing.total)}`}</button>}
          {canCancel && <button className="btn btn-danger" disabled={cancel.isPending} onClick={() => { if (confirm('Cancel this order?')) cancel.mutate(); }}>Cancel order</button>}
        </aside>
      </div>
    </div>
  );
}
export default function OrderDetailView() { return <RequireLogin><OrderDetail /></RequireLogin>; }
