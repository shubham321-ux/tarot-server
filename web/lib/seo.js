// All SEO in one place: page <meta> tags + structured data (JSON-LD) that search engines and AI assistants read.
import { site, absoluteUrl } from '@/lib/site';
import { rupees } from '@/lib/format';

/** Title, description, canonical link, social preview. Pass noindex for pages that should not appear in Google. */
export function buildMetadata({ title, description, path = '/', image, noindex = false, type = 'website' }) {
  const url = absoluteUrl(path);
  // no photo of its own? use the generated brand image (app/opengraph-image.js) so shared links never look blank
  const shareImage = image || absoluteUrl('/opengraph-image');
  const images = [{ url: shareImage, ...(image ? {} : { width: 1200, height: 630, alt: site.name }) }];
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    openGraph: { title, description, url, siteName: site.name, locale: site.locale, type, images },
    twitter: { card: 'summary_large_image', title, description, images: [shareImage] },
  };
}

/** Metadata for private pages (cart, account, login): never shown in Google. */
export const privateMeta = (title) => ({ title, robots: { index: false, follow: false } });

// ----- JSON-LD builders (plain objects; <JsonLd /> prints them into the page) -----
const orgId = `${site.url}/#organization`;

export const organizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': ['Organization', 'LocalBusiness'],
  '@id': orgId,
  name: site.name,
  url: site.url,
  description: site.description,
  logo: absoluteUrl('/icon.svg'),
  image: absoluteUrl('/opengraph-image'),
  email: site.contact.email || undefined,
  telephone: site.contact.phone || undefined,
  address: { '@type': 'PostalAddress', addressLocality: site.address.city, addressRegion: site.address.region, addressCountry: site.address.country },
  areaServed: [{ '@type': 'Country', name: 'India' }, 'Worldwide (online sessions)'],
  founder: { '@type': 'Person', name: site.owner.name, jobTitle: site.owner.jobTitle },
  sameAs: site.social.length ? site.social : undefined,
  priceRange: '₹₹',
});

export const websiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  url: site.url,
  name: site.name,
  publisher: { '@id': orgId },
  potentialAction: { '@type': 'SearchAction', target: `${site.url}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
});

export const breadcrumbJsonLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
});

export const faqJsonLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const itemListJsonLd = (name, products) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/product/${p.slug}`), name: p.name })),
});

export function productJsonLd(p, reviews = []) {
  const url = absoluteUrl(`/product/${p.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: p.name,
    description: p.shortDescription || p.description?.slice(0, 300),
    image: p.images?.map((i) => i.url),
    sku: p.id,
    category: p.category?.name,
    brand: { '@type': 'Brand', name: site.name },
    material: 'Natural crystal',
    countryOfOrigin: p.origin || undefined,
    weight: p.weightGrams ? { '@type': 'QuantitativeValue', value: p.weightGrams, unitCode: 'GRM' } : undefined,
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: site.currency,
      price: rupees(p.price),
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': orgId },
    },
    aggregateRating: p.ratingCount > 0 ? { '@type': 'AggregateRating', ratingValue: p.ratingAverage, reviewCount: p.ratingCount } : undefined,
    review: reviews.length
      ? reviews.slice(0, 5).map((r) => ({ '@type': 'Review', reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 }, author: { '@type': 'Person', name: r.author }, reviewBody: r.comment, name: r.title, datePublished: r.createdAt }))
      : undefined,
  };
}

export function serviceJsonLd(t) {
  const url = absoluteUrl(`/sessions/${t.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    name: t.name,
    serviceType: 'Tarot reading',
    description: t.description,
    url,
    provider: { '@id': orgId },
    areaServed: t.mode === 'in_person' ? { '@type': 'City', name: site.address.city } : 'Worldwide',
    offers: { '@type': 'Offer', url, priceCurrency: site.currency, price: rupees(t.price), availability: 'https://schema.org/InStock' },
  };
}
