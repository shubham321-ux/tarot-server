'use client';
import Link from 'next/link';
import AccountNav from '@/components/AccountNav';
import ProductCard from '@/components/ProductCard';
import RequireLogin from '@/components/RequireLogin';
import { useWishlist } from '@/lib/hooks';

function Wishlist() {
  const list = useWishlist();
  return (
    <div className="container section"><AccountNav />
      {list.isPending ? <div className="skeleton" style={{ height: 240 }} /> : list.data.length === 0
        ? <div className="card center stack"><p className="muted">You have not saved any crystals yet.</p><div><Link className="btn btn-primary" href="/shop">Browse crystals</Link></div></div>
        : <div className="grid products">{list.data.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  );
}
export default function WishlistView() { return <RequireLogin><Wishlist /></RequireLogin>; }
