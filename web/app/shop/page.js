import ProductCard from '@/components/ProductCard';
import Pagination from '@/components/Pagination';
import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import Link from 'next/link';
import { getCategories, getProducts } from '@/lib/api-server';
import { buildMetadata, itemListJsonLd } from '@/lib/seo';
import { site } from '@/lib/site';

// This page reads ?q= / ?page= from the address, so it is rendered per request. API data is still cached for 5 minutes.
const SORTS = [['newest', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['popular', 'Most popular'], ['rating', 'Top rated']];
const CHAKRAS = ['root', 'sacral', 'solar_plexus', 'heart', 'throat', 'third_eye', 'crown'];

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const filtered = ['q', 'category', 'sort', 'chakra', 'inStock'].some((k) => sp[k]);
  const page = Number(sp.page) > 1 ? Number(sp.page) : 1;
  return buildMetadata({
    title: sp.q ? `Search: ${sp.q}` : page > 1 ? `Healing crystals, page ${page}` : 'Shop Healing Crystals',
    description: `Browse natural healing crystals at ${site.name}. Filter by chakra, type and price. Free shipping over ₹${site.policies.freeShippingOver}.`,
    path: page > 1 ? `/shop?page=${page}` : '/shop',
    noindex: filtered, // search / filter result pages are not useful in Google (duplicate content)
  });
}

export default async function Shop({ searchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [list, cats] = await Promise.all([
    getProducts({ page, limit: 24, q: sp.q, sort: sp.sort, chakra: sp.chakra, inStock: sp.inStock ? 'true' : undefined }),
    getCategories(),
  ]);
  const { data: products, meta } = list;

  return (
    <div className="container">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }]} />
      <div className="stack-lg" style={{ paddingBottom: 24 }}>
        <div><h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.5rem)' }}>{sp.q ? `Results for “${sp.q}”` : 'Healing crystals'}</h1>
          <p className="lead" style={{ marginTop: 10 }}>Natural crystals chosen one by one. Every listing shows the crystal type, size, weight and care notes.</p></div>
        <div className="row wrap" role="navigation" aria-label="Categories">
          {cats.data.filter((c) => !c.parent && c.productCount > 0).map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="chip">{c.name}</Link>)}
        </div>
        <form method="get" className="row wrap" role="search" aria-label="Filter crystals">
          <input className="input" style={{ maxWidth: 260 }} name="q" defaultValue={sp.q} placeholder="Search crystals" aria-label="Search" />
          <select className="select" style={{ maxWidth: 200 }} name="chakra" defaultValue={sp.chakra || ''} aria-label="Chakra"><option value="">Any chakra</option>{CHAKRAS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select>
          <select className="select" style={{ maxWidth: 220 }} name="sort" defaultValue={sp.sort || ''} aria-label="Sort by"><option value="">Sort: newest</option>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <label className="row small"><input type="checkbox" name="inStock" value="true" defaultChecked={!!sp.inStock} /> In stock only</label>
          <button className="btn btn-primary" type="submit">Apply</button>
          {(sp.q || sp.chakra || sp.sort || sp.inStock) && <Link href="/shop" className="link">Clear</Link>}
        </form>
      </div>
      {products.length === 0 ? (
        <div className="card center stack"><h2>No crystals found</h2><p className="muted">Try a different search or clear the filters.</p><div><Link href="/shop" className="btn btn-primary">See all crystals</Link></div></div>
      ) : <div className="grid products">{products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}</div>}
      <Pagination basePath="/shop" params={{ q: sp.q, sort: sp.sort, chakra: sp.chakra, inStock: sp.inStock }} page={meta.page} totalPages={meta.totalPages} />
      <JsonLd data={itemListJsonLd('Healing crystals', products)} />
    </div>
  );
}
