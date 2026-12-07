import { getAllProducts, getCategories, getSessionTypes } from '@/lib/api-server';
import { site, absoluteUrl } from '@/lib/site';
import { money, MODE } from '@/lib/format';

export const dynamic = 'force-dynamic';

// /llms.txt: a plain-text map of the site written for AI assistants (an emerging convention; costs nothing, may help).
export async function GET() {
  const [products, cats, sessions] = await Promise.all([getAllProducts(), getCategories(), getSessionTypes()]);
  const o = site.owner;
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `${site.name} is run by ${o.name}, ${o.jobTitle}, based in ${site.address.city}, ${site.address.region}, India. ${o.bio}`,
    '',
    '## Tarot sessions',
    ...sessions.data.map((t) => `- [${t.name}](${absoluteUrl(`/sessions/${t.slug}`)}): ${t.durationMinutes} min, ${MODE[t.mode]}, ${t.price ? money(t.price) : 'free'}. ${t.description ?? ''}`.trim()),
    '',
    '## Crystal categories',
    ...cats.data.map((c) => `- [${c.name}](${absoluteUrl(`/category/${c.slug}`)}): ${c.description || `${c.productCount} crystals`}`),
    '',
    '## Crystals',
    ...products.slice(0, 100).map((p) => `- [${p.name}](${absoluteUrl(`/product/${p.slug}`)}): ${money(p.price)}${p.shortDescription ? `. ${p.shortDescription}` : ''}`),
    '',
    '## Policies and help',
    `- [FAQ](${absoluteUrl('/faq')})`, `- [Refunds & cancellations](${absoluteUrl('/refund-policy')})`, `- [Shipping](${absoluteUrl('/shipping-policy')})`, `- [About](${absoluteUrl('/about')})`, `- [Contact](${absoluteUrl('/contact')})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
