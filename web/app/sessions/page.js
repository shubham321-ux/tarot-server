import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import { getSessionTypes } from '@/lib/api-server';
import { buildMetadata, serviceJsonLd } from '@/lib/seo';
import { howItWorks, sessionFaqs } from '@/lib/content';
import { MODE, money } from '@/lib/format';
import { site } from '@/lib/site';

//export const revalidate = 300;
export const dynamic = 'force-dynamic';
export const metadata = buildMetadata({
  title: 'Book a Tarot Reading Online',
  description: `Book a one-to-one tarot reading with ${site.owner.name}: online video, phone or in ${site.address.city}. See real available times, pay securely and get reminders.`,
  path: '/sessions',
});

export default async function Sessions() {
  const { data: types } = await getSessionTypes();
  return (
    <div className="container">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Tarot sessions', path: '/sessions' }]} />
      <div className="stack-lg" style={{ paddingBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.75rem)' }}>Tarot readings with {site.owner.name}</h1>
        <p className="lead">One-to-one sessions for clarity and reflection. Choose a format, see real free times in your own time zone, and book in under a minute.</p>
        {types.length === 0 ? <div className="card"><p className="muted">New session times are coming soon. Please check back shortly.</p></div> : (
          <div className="grid cols-3">
            {types.map((t) => (
              <Link key={t.id} href={`/sessions/${t.slug}`} className="card stack" style={{ textDecoration: 'none' }}>
                <span className="chip aqua" style={{ alignSelf: 'flex-start' }}>{MODE[t.mode]}</span>
                <h2 style={{ fontSize: '1.5rem', letterSpacing: '-0.02em' }}>{t.name}</h2>
                <p className="muted">{t.description || `A ${t.durationMinutes}-minute one-to-one tarot reading.`}</p>
                <div className="row" style={{ marginTop: 'auto' }}><b style={{ fontSize: '1.25rem' }}>{t.price ? money(t.price) : 'Free'}</b><span className="muted small">· {t.durationMinutes} min</span><span className="spacer" /><span className="btn btn-primary">Choose time</span></div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <section className="section stack-lg"><h2>How booking works</h2>
        <ol className="grid cols-3 steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{howItWorks.map((s) => <li key={s.title} className="step stack"><h3 style={{ fontSize: '1.2rem' }}>{s.title}</h3><p className="muted">{s.text}</p></li>)}</ol></section>
      <section className="section narrow"><Faq faqs={sessionFaqs} title="Tarot session questions" /></section>
      <JsonLd data={types.map(serviceJsonLd)} />
    </div>
  );
}
