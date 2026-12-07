import Breadcrumbs from '@/components/Breadcrumbs';
import Faq from '@/components/Faq';
import { sessionFaqs, shopFaqs } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'FAQ: Tarot Sessions, Crystals, Shipping & Refunds',
  description: 'Answers about booking tarot sessions, rescheduling, payments, shipping, crystal care and refunds.',
  path: '/faq',
});

export default function FaqPage() {
  return (
    <div className="container narrow">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }]} />
      <div className="stack-lg" style={{ paddingTop: 12 }}>
        <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.5rem)' }}>Frequently asked questions</h1>
        <Faq faqs={[...sessionFaqs, ...shopFaqs]} title="Tarot sessions and the shop" />
      </div>
    </div>
  );
}
