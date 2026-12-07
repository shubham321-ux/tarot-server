import { notFound } from 'next/navigation';
import Link from 'next/link';
import AddToCart from '@/components/AddToCart';
import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import ProductCard from '@/components/ProductCard';
import ProductGallery from '@/components/ProductGallery';
import ReviewForm from '@/components/ReviewForm';
import Stars from '@/components/Stars';
import WishlistButton from '@/components/WishlistButton';
import { getProduct, getRelated, getReviews } from '@/lib/api-server';
import { buildMetadata, productJsonLd } from '@/lib/seo';
import { dateLong, label, money } from '@/lib/format';
import { site } from '@/lib/site';

export const revalidate = 300;
export const generateStaticParams = () => []; // each product page is built on its first visit, then cached and refreshed

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await getProduct(slug);
  if (!res) return {};
  const p = res.data;
  return buildMetadata({
    title: p.seoTitle || `${p.name}: Natural Healing Crystal`,
    description: p.seoDescription || p.shortDescription || `${p.name} for ${money(p.price)}. ${p.description?.slice(0, 120) || 'Natural healing crystal.'}`,
    path: `/product/${slug}`,
    image: p.images?.[0]?.url,
  });
}

/** AEO: one plain-language answer that explains the product in a sentence. Built ONLY from facts stored in your admin panel. */
function quickAnswer(p) {
  const chakras = p.chakras?.map(label);
  const kind = `${p.element ? `${p.element}-element ` : ''}natural crystal`;
  const a = /^[aeiou]/i.test(kind) ? 'an' : 'a'; // "an earth-element crystal", "a fire-element crystal"
  return [
    `${p.name} is ${a} ${kind}${p.origin ? ` from ${p.origin}` : ''}`,
    chakras?.length ? `, traditionally associated with the ${chakras.join(' and ')} chakra${chakras.length > 1 ? 's' : ''}` : '',
    p.benefits?.length ? ` and often chosen for ${p.benefits.join(', ').toLowerCase()}` : '',
    `. Price: ${money(p.price)}. ${p.inStock ? 'In stock' : 'Currently sold out'}.`,
  ].join('');
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const res = await getProduct(slug);
  if (!res) notFound();
  const p = res.data;
  const [related, reviews] = await Promise.all([getRelated(slug), getReviews(p.id)]);
  const facts = [['Type', p.category?.name], ['Origin', p.origin], ['Element', p.element], ['Chakra', p.chakras?.map(label).join(', ')], ['Zodiac', p.zodiacSigns?.join(', ')], ['Weight', p.weightGrams && `${p.weightGrams} g`], ['Size', p.dimensions]].filter(([, v]) => v);

  return (
    <div className="container has-mobile-bar">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, ...(p.category ? [{ name: p.category.name, path: `/category/${p.category.slug}` }] : []), { name: p.name, path: `/product/${slug}` }]} />
      <div className="grid cols-2" style={{ gap: 48, alignItems: 'start', paddingTop: 12 }}>
        <ProductGallery images={p.images} name={p.name} />
        <div className="stack-lg sticky-buy">
          <div className="stack">
            {p.category && <Link href={`/category/${p.category.slug}`} className="eyebrow">{p.category.name}</Link>}
            <h1 style={{ fontSize: 'clamp(2rem,4.5vw,3.25rem)' }}>{p.name}</h1>
            {p.ratingCount > 0 && <a href="#reviews" style={{ textDecoration: 'none' }}><Stars value={p.ratingAverage} count={p.ratingCount} /></a>}
            <div className="row wrap"><span className="price" style={{ fontSize: '1.9rem' }}>{money(p.price)}{p.compareAtPrice > p.price && <s>{money(p.compareAtPrice)}</s>}</span>{p.discountPercent > 0 && <span className="chip aqua">Save {p.discountPercent}%</span>}</div>
            {p.inStock ? (p.lowStock ? <p className="small" style={{ color: 'var(--error)' }}>Only {p.stockLeft} left. Order soon.</p> : <p className="small" style={{ color: 'var(--ok)' }}>In stock</p>) : <p className="small muted">Currently sold out</p>}
          </div>
          <AddToCart product={p} />
          <div className="row wrap"><WishlistButton productId={p.id} /><span className="muted small">Free shipping over ₹{site.policies.freeShippingOver} · Secure payment</span></div>
          <div className="answer"><h2 className="sr-only">Quick answer</h2><p>{quickAnswer(p)}</p></div>
        </div>
      </div>

      <div className="grid cols-2" style={{ gap: 48, marginTop: 64, alignItems: 'start' }}>
        <div className="stack-lg">
          {p.description && <section className="stack"><h2 style={{ fontSize: '1.75rem' }}>About this crystal</h2><p style={{ whiteSpace: 'pre-line', maxWidth: '65ch' }}>{p.description}</p></section>}
          {p.benefits?.length > 0 && <section className="stack"><h2 style={{ fontSize: '1.75rem' }}>Often chosen for</h2><ul className="row wrap" style={{ padding: 0, listStyle: 'none' }}>{p.benefits.map((b) => <li key={b} className="chip aqua">{b}</li>)}</ul></section>}
          {p.careInstructions && <section className="stack"><h2 style={{ fontSize: '1.75rem' }}>Care instructions</h2><p>{p.careInstructions}</p></section>}
        </div>
        {facts.length > 0 && <section className="card stack"><h2 style={{ fontSize: '1.5rem' }}>Details</h2><dl className="facts">{facts.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd style={{ textTransform: 'capitalize' }}>{v}</dd></div>)}</dl>
          {p.chakras?.length > 0 && <p className="small muted">More for the {p.chakras.map((c, i) => <span key={c}>{i > 0 && ', '}<Link className="link" href={`/shop?chakra=${c}`}>{label(c)}</Link></span>)} chakra.</p>}</section>}
      </div>

      <section id="reviews" className="stack-lg" style={{ marginTop: 64, maxWidth: 820 }}>
        <h2>Reviews</h2>
        {reviews.data.length === 0 ? <p className="muted">No reviews yet. Be the first after your order arrives.</p> : reviews.data.map((r) => (
          <article key={r.id} className="card-flat stack"><div className="row wrap"><Stars value={r.rating} /><b>{r.title}</b></div>{r.comment && <p>{r.comment}</p>}<p className="muted tiny">{r.author} · verified purchase · {dateLong(r.createdAt)}</p></article>
        ))}
        <div className="card stack"><h3>Write a review</h3><ReviewForm productId={p.id} /></div>
      </section>

      {related.data.length > 0 && <section className="stack-lg" style={{ marginTop: 64 }}><h2>You may also like</h2><div className="grid products">{related.data.slice(0, 4).map((r) => <ProductCard key={r.id} product={r} />)}</div></section>}

      <div className="mobile-bar"><div><b>{money(p.price)}</b><div className="tiny muted">{p.inStock ? 'In stock' : 'Sold out'}</div></div><a href="#buy" className="btn btn-primary spacer">Add to cart</a></div>
      <JsonLd data={productJsonLd(p, reviews.data)} />
      <p className="tiny muted" style={{ marginTop: 32 }}>Last updated {dateLong(p.updatedAt)}.</p>
    </div>
  );
}
