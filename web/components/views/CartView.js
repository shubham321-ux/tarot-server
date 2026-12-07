'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/lib/hooks';
import { money } from '@/lib/format';
import { site } from '@/lib/site';

export default function CartView() {
  const cart = useCart();
  if (cart.loading) return <div className="container section"><div className="skeleton" style={{ height: 300 }} /></div>;
  const left = Math.max(0, site.policies.freeShippingOver * 100 - cart.subtotal);

  if (cart.items.length === 0) {
    return <div className="container section-xl center stack-lg"><h1>Your cart is empty</h1><p className="lead center-x">Find a crystal you love, or book a tarot session.</p><div className="row" style={{ justifyContent: 'center' }}><Link href="/shop" className="btn btn-primary btn-lg">Shop crystals</Link><Link href="/sessions" className="btn btn-secondary btn-lg">Book a session</Link></div></div>;
  }
  return (
    <div className="container section">
      <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)', marginBottom: 24 }}>Your cart</h1>
      <div className="split">
        <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {cart.items.map((i) => (
            <li key={i.productId} className="card-flat row wrap" style={{ gap: 16 }}>
              <div className="pimg" style={{ width: 88, height: 88, flex: 'none' }}>{i.image && <Image src={i.image} alt="" fill sizes="88px" />}</div>
              <div className="spacer" style={{ minWidth: 160 }}>
                {i.slug ? <Link href={`/product/${i.slug}`}><b>{i.name}</b></Link> : <b>Item no longer available</b>}
                <div className="muted small">{money(i.price ?? 0)} each</div>
                {i.issue && <div className="small" style={{ color: 'var(--error)' }}>{i.issue === 'OUT_OF_STOCK' ? 'Sold out' : i.issue === 'INSUFFICIENT_STOCK' ? `Only ${i.stockLeft} left` : 'No longer available'}</div>}
              </div>
              <div className="qty" role="group" aria-label={`Quantity of ${i.name}`}>
                <button type="button" aria-label="Decrease" onClick={() => cart.setQty.mutate({ productId: i.productId, quantity: i.quantity - 1 })}>−</button><span>{i.quantity}</span>
                <button type="button" aria-label="Increase" disabled={i.quantity >= 10} onClick={() => cart.setQty.mutate({ productId: i.productId, quantity: i.quantity + 1 })}>+</button>
              </div>
              <b style={{ minWidth: 90, textAlign: 'right' }}>{money((i.price ?? 0) * i.quantity)}</b>
              <button type="button" className="btn btn-ghost" onClick={() => cart.remove.mutate(i.productId)} aria-label={`Remove ${i.name}`}>Remove</button>
            </li>
          ))}
        </ul>
        <aside className="card stack" style={{ position: 'sticky', top: 92 }}>
          <h2 style={{ fontSize: '1.4rem' }}>Summary</h2>
          <div className="row"><span className="spacer">Subtotal</span><b>{money(cart.subtotal)}</b></div>
          <p className="muted small">{left > 0 ? `Add ${money(left)} more for free shipping.` : 'You get free shipping. 🎉'} Taxes, shipping and coupons are calculated at checkout.</p>
          <Link href="/checkout" className="btn btn-primary btn-lg btn-block">Checkout</Link>
          {!cart.loggedIn && <p className="muted tiny center">You will be asked to log in or create an account. Your cart is saved.</p>}
        </aside>
      </div>
    </div>
  );
}
