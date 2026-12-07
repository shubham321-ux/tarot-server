import JsonLd from '@/components/JsonLd';
import { faqJsonLd } from '@/lib/seo';

/** faqs = [{ q, a }]. Visible questions + FAQPage data (the answers on the page MUST match the data: they do, same source). */
export default function Faq({ faqs, title = 'Frequently asked questions' }) {
  return (
    <section className="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" style={{ marginBottom: 12 }}>{title}</h2>
      {faqs.map((f) => (
        <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
      ))}
      <JsonLd data={faqJsonLd(faqs)} />
    </section>
  );
}
