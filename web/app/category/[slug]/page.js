import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import Pagination from '@/components/Pagination';
import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import { getApi, getProducts } from '@/lib/api-server';
import { buildMetadata, itemListJsonLd } from '@/lib/seo';
import { site } from '@/lib/site';

// This page reads ?page= from the address, so it is rendered per request. The API data itself is cached for 5 minutes.

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const res = await getApi(`/categories/slug/${slug}`);
  if (!res) return {};
  const c = res.data;
  return buildMetadata({
    title: `${c.name}${page > 1 ? `, page ${page}` : ''}`,
    description: c.description || `Shop ${c.name.toLowerCase()} at ${site.name}. Natural healing crystals with free shipping over ₹${site.policies.freeShippingOver}.`,
    path: `/category/${slug}${page > 1 ? `?page=${page}` : ''}`,
    image: c.image?.url,
  });
}

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const cat = await getApi(`/categories/slug/${slug}`);
  if (!cat) notFound();
  const { data: products, meta } = await getProducts({ category: slug, page, limit: 24 });
  const c = cat.data;

  return (
    <div className="container">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, { name: c.name, path: `/category/${slug}` }]} />
      <div className="stack" style={{ paddingBottom: 28 }}>
        <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.5rem)' }}>{c.name}</h1>
        {c.description && <p className="lead">{c.description}</p>}
        <p className="muted small">{meta.total} crystal{meta.total === 1 ? '' : 's'}</p>
      </div>
      {products.length === 0 ? <div className="card center"><p className="muted">New crystals arrive here soon.</p></div>
        : <div className="grid products">{products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}</div>}
      <Pagination basePath={`/category/${slug}`} page={meta.page} totalPages={meta.totalPages} />
      <JsonLd data={[itemListJsonLd(c.name, products), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, description: c.description }]} />
    </div>
  );
}
