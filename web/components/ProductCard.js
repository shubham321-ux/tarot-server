import Image from 'next/image';
import Link from 'next/link';
import Stars from '@/components/Stars';
import { money } from '@/lib/format';

/** One product in a grid. `priority` = true for the first row (loads faster = better Core Web Vitals). */
export default function ProductCard({ product: p, priority = false }) {
  const img = p.images?.[0];
  return (
    <Link href={`/product/${p.slug}`} className="pcard">
      <div className="pimg">
        {!p.inStock ? <span className="badge tag">Sold out</span> : p.discountPercent > 0 ? <span className="badge tag" style={{ background: 'var(--primary)', color: 'var(--ink)' }}>-{p.discountPercent}%</span> : null}
        {img && <Image src={img.url} alt={img.alt || p.name} fill sizes="(max-width: 640px) 90vw, (max-width: 1200px) 33vw, 280px" priority={priority} />}
      </div>
      <div className="body">
        <h3>{p.name}</h3>
        {p.shortDescription && <p className="muted small" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.shortDescription}</p>}
        <div className="row wrap" style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <span className="price">{money(p.price)}{p.compareAtPrice > p.price && <s>{money(p.compareAtPrice)}</s>}</span>
          {p.ratingCount > 0 && <Stars value={p.ratingAverage} count={p.ratingCount} />}
        </div>
        {p.lowStock && <span className="tiny" style={{ color: 'var(--error)' }}>Only {p.stockLeft} left</span>}
      </div>
    </Link>
  );
}
