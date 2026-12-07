'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import RequireLogin from '@/components/RequireLogin';
import { api, errorText } from '@/lib/api-client';
import { useMe } from '@/lib/hooks';
import { payWithRazorpay } from '@/lib/razorpay';
import { idOf, money } from '@/lib/format';
import { site } from '@/lib/site';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '' };

function Checkout() {
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe().data;
  const [addressId, setAddressId] = useState('');
  const [method, setMethod] = useState('razorpay');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState('');
  const [newAddr, setNewAddr] = useState(null);
  const [error, setError] = useState('');
  const idem = useMemo(() => crypto.randomUUID(), []); // one key per checkout visit: a double click can never create two orders

  const addresses = useQuery({ queryKey: ['addresses'], queryFn: async () => (await api.get('/addresses')).data });
  const summary = useQuery({ queryKey: ['summary', coupon], queryFn: async () => (await api.get('/cart', { coupon: coupon || undefined })).data, retry: false });
  const chosen = addressId || idOf(addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0]) || '';

  const saveAddress = useMutation({
    mutationFn: () => api.post('/addresses', { ...newAddr, line2: newAddr.line2 || undefined }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['addresses'] }); setAddressId(idOf(r.data)); setNewAddr(null); },
  });

  const place = useMutation({
    mutationFn: async () => {
      const { order, payment } = (await api.post('/orders', { addressId: chosen, paymentMethod: method, ...(coupon && { couponCode: coupon }) }, { 'Idempotency-Key': idem })).data;
      const id = idOf(order);
      if (payment) {
        const proof = await payWithRazorpay({ payment, name: site.name, description: `Order ${order.orderNumber}`, prefill: { name: me.user.name, email: me.user.email } });
        await api.post('/payments/razorpay/verify', { orderId: id, ...proof });
      }
      return id;
    },
    onSuccess: (id) => { qc.invalidateQueries({ queryKey: ['cart'] }); router.push(`/account/orders/${id}?placed=1`); },
    onError: (e) => setError(errorText(e)),
  });

  if (summary.isPending || addresses.isPending) return <div className="container section"><div className="skeleton" style={{ height: 320 }} /></div>;
  const cart = summary.data;
  if (!cart || cart.lines.length === 0) return <div className="container section-xl center stack-lg"><h1>Your cart is empty</h1><Link href="/shop" className="btn btn-primary">Shop crystals</Link></div>;
  const t = cart.totals;
  const field = (k, label, props = {}) => <div className="field"><label htmlFor={`a-${k}`}>{label}</label><input id={`a-${k}`} className="input" value={newAddr[k]} onChange={(e) => setNewAddr({ ...newAddr, [k]: e.target.value })} {...props} /></div>;

  return (
    <div className="container section">
      <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)', marginBottom: 24 }}>Checkout</h1>
      <div className="split">
        <div className="stack-lg">
          <section className="card stack">
            <h2 style={{ fontSize: '1.4rem' }}>1. Delivery address</h2>
            {addresses.data.length > 0 && !newAddr && addresses.data.map((a) => (
              <label key={idOf(a)} className="card-flat row" style={{ cursor: 'pointer', alignItems: 'flex-start' }}>
                <input type="radio" name="address" checked={chosen === idOf(a)} onChange={() => setAddressId(idOf(a))} style={{ marginTop: 5 }} />
                <span><b>{a.fullName}</b> · {a.phone}<br /><span className="muted small">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.postalCode}</span></span>
              </label>
            ))}
            {newAddr ? (
              <form className="stack" onSubmit={(e) => { e.preventDefault(); saveAddress.mutate(); }}>
                <div className="grid cols-2">{field('fullName', 'Full name', { required: true, autoComplete: 'name' })}{field('phone', 'Phone', { required: true, type: 'tel', pattern: '\\+?[0-9]{7,15}', autoComplete: 'tel' })}</div>
                {field('line1', 'Address line 1', { required: true, autoComplete: 'address-line1' })}{field('line2', 'Address line 2 (optional)')}
                <div className="grid cols-3">{field('city', 'City', { required: true })}{field('state', 'State', { required: true })}{field('postalCode', 'PIN code', { required: true, pattern: '[1-9][0-9]{5}', title: '6-digit PIN code', inputMode: 'numeric' })}</div>
                {saveAddress.isError && <div className="alert" role="alert">{errorText(saveAddress.error)}</div>}
                <div className="row"><button className="btn btn-primary" disabled={saveAddress.isPending}>Save address</button>{addresses.data.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setNewAddr(null)}>Cancel</button>}</div>
              </form>
            ) : <div><button type="button" className="btn btn-secondary" onClick={() => setNewAddr({ ...EMPTY, fullName: me.user.name })}>+ Add a new address</button></div>}
          </section>

          <section className="card stack">
            <h2 style={{ fontSize: '1.4rem' }}>2. Payment</h2>
            <label className="card-flat row" style={{ cursor: 'pointer' }}><input type="radio" name="pay" checked={method === 'razorpay'} onChange={() => setMethod('razorpay')} /><span><b>Pay online</b><br /><span className="muted small">UPI, cards, net banking (Razorpay)</span></span></label>
            <label className="card-flat row" style={{ cursor: 'pointer' }}><input type="radio" name="pay" checked={method === 'cod'} onChange={() => setMethod('cod')} /><span><b>Cash on delivery</b><br /><span className="muted small">Pay when your order arrives (limits may apply)</span></span></label>
          </section>
        </div>

        <aside className="card stack" style={{ position: 'sticky', top: 92 }}>
          <h2 style={{ fontSize: '1.4rem' }}>Order summary</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="stack">{cart.lines.map((l) => <li key={l.productId} className="row small"><span className="spacer">{l.name} × {l.quantity}</span><span>{money(l.lineTotal ?? 0)}</span></li>)}</ul>
          <form className="row" onSubmit={(e) => { e.preventDefault(); setCoupon(couponInput.trim().toUpperCase()); }}>
            <input className="input" placeholder="Coupon code" aria-label="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} /><button className="btn btn-secondary">Apply</button>
          </form>
          {summary.isError && <div className="alert" role="alert">{errorText(summary.error)}</div>}
          <div className="stack small" style={{ gap: 8 }}>
            <div className="row"><span className="spacer">Subtotal</span>{money(t.subtotal)}</div>
            {t.discount > 0 && <div className="row" style={{ color: 'var(--ok)' }}><span className="spacer">Discount ({coupon})</span>−{money(t.discount)}</div>}
            <div className="row"><span className="spacer">Shipping</span>{t.shipping ? money(t.shipping) : 'Free'}</div>
            {t.tax > 0 && <div className="row"><span className="spacer">Tax</span>{money(t.tax)}</div>}
            <div className="row" style={{ fontSize: '1.2rem', fontWeight: 700 }}><span className="spacer">Total</span>{money(t.total)}</div>
          </div>
          {cart.hasIssues && <div className="alert" role="alert">Some items are unavailable. Please review your <Link className="link" href="/cart">cart</Link>.</div>}
          {error && <div className="alert" role="alert">{error}</div>}
          <button className="btn btn-primary btn-lg btn-block" disabled={!chosen || place.isPending || cart.hasIssues || summary.isError} onClick={() => { setError(''); place.mutate(); }}>{place.isPending ? 'Processing…' : method === 'cod' ? `Place order · ${money(t.total)}` : `Pay ${money(t.total)}`}</button>
          {!chosen && <p className="muted tiny center">Add a delivery address to continue.</p>}
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutView() { return <RequireLogin><Checkout /></RequireLogin>; }
