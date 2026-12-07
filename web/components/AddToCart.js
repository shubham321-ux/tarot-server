'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/hooks';
import { errorText } from '@/lib/api-client';

export default function AddToCart({ product }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const max = Math.min(10, product.stockLeft ?? 10);

  if (!product.inStock) return <button className="btn btn-secondary btn-lg btn-block" disabled>Sold out</button>;
  const submit = () => add.mutate({ product, quantity: qty }, { onSuccess: () => { setDone(true); setTimeout(() => setDone(false), 3000); } });

  return (
    <div className="stack" id="buy">
      <div className="row">
        <div className="qty" role="group" aria-label="Quantity">
          <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button>
          <span aria-live="polite">{qty}</span>
          <button type="button" aria-label="Increase quantity" disabled={qty >= max} onClick={() => setQty(qty + 1)}>+</button>
        </div>
        <button type="button" className="btn btn-primary btn-lg spacer" disabled={add.isPending} onClick={submit}>{add.isPending ? 'Adding…' : 'Add to cart'}</button>
      </div>
      {done && <div className="alert ok" role="status">Added to your cart. <Link href="/cart" className="link">View cart</Link></div>}
      {add.isError && <div className="alert" role="alert">{errorText(add.error)}</div>}
    </div>
  );
}
