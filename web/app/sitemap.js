import { getAllProducts, getCategories, getSessionTypes } from '@/lib/api-server';
import { absoluteUrl } from '@/lib/site';
import { policies } from '@/lib/content';

export const dynamic = 'force-dynamic'; // built when requested (API data is cached for an hour), never frozen at build time

// Lists every public page so Google and Bing find them all. Submit /sitemap.xml in Search Console.
export default async function sitemap() {
  const [products, cats, sessions] = await Promise.all([getAllProducts(), getCategories(), getSessionTypes()]);
  const now = new Date();
  const fixed = ['/', '/shop', '/sessions', '/about', '/faq', '/contact', ...Object.keys(policies).map((k) => `/${k}`)];
  return [
    ...fixed.map((p) => ({ url: absoluteUrl(p), lastModified: now, changeFrequency: p === '/' || p === '/shop' ? 'daily' : 'monthly', priority: p === '/' ? 1 : p === '/shop' || p === '/sessions' ? 0.9 : 0.5 })),
    ...cats.data.map((c) => ({ url: absoluteUrl(`/category/${c.slug}`), lastModified: c.updatedAt ? new Date(c.updatedAt) : now, changeFrequency: 'weekly', priority: 0.8 })),
    ...sessions.data.map((t) => ({ url: absoluteUrl(`/sessions/${t.slug}`), lastModified: now, changeFrequency: 'weekly', priority: 0.9 })),
    ...products.map((p) => ({ url: absoluteUrl(`/product/${p.slug}`), lastModified: new Date(p.updatedAt || p.createdAt || now), changeFrequency: 'weekly', priority: 0.7, images: p.images?.slice(0, 3).map((i) => i.url) })),
  ];
}
