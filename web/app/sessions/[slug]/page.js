import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/Breadcrumbs';
import BookingWidget from '@/components/BookingWidget';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import { getSessionTypes } from '@/lib/api-server';
import { buildMetadata, serviceJsonLd } from '@/lib/seo';
import { sessionFaqs } from '@/lib/content';
import { MODE, money } from '@/lib/format';
import { site } from '@/lib/site';

//export const revalidate = 300;
export const dynamic = 'force-dynamic';
export const generateStaticParams = () => [];

async function find(slug) {
  return (await getSessionTypes()).data.find((t) => t.slug === slug) ?? null;
}

export async function generateMetadata({ params }) {
  const t = await find((await params).slug);
  if (!t) return {};
  return buildMetadata({
    title: `${t.name}: Book Online`,
    description: `${t.description?.slice(0, 120) || `${t.durationMinutes}-minute tarot reading`} ${MODE[t.mode]} · ${t.price ? money(t.price) : 'Free'}. Pick a time and book instantly.`,
    path: `/sessions/${t.slug}`,
  });
}

export default async function SessionPage({ params }) {
  const { slug } = await params;
  const t = await find(slug);
  if (!t) notFound();
  const p = site.policies;

  return (
    <div className="container">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Tarot sessions', path: '/sessions' }, { name: t.name, path: `/sessions/${slug}` }]} />
      <div className="grid cols-2" style={{ gap: 48, alignItems: 'start', paddingTop: 12 }}>
        <div className="stack-lg">
          <span className="chip aqua" style={{ alignSelf: 'flex-start' }}>{MODE[t.mode]}</span>
          <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.5rem)' }}>{t.name}</h1>
          <div className="answer"><p>{t.name} is a {t.durationMinutes}-minute {MODE[t.mode].toLowerCase()} tarot reading with {site.owner.name}{t.price ? ` for ${money(t.price)}` : ', free of charge'}. You choose the time, and your booking is confirmed by email with reminders before it starts.</p></div>
          {t.description && <p style={{ whiteSpace: 'pre-line', maxWidth: '65ch' }}>{t.description}</p>}
          <dl className="card facts"><dt>Length</dt><dd>{t.durationMinutes} minutes</dd><dt>Format</dt><dd>{MODE[t.mode]}</dd>{t.location && <><dt>Where</dt><dd>{t.location}</dd></>}<dt>Fee</dt><dd>{t.price ? money(t.price) : 'Free'}</dd><dt>Reschedule</dt><dd>Free, up to {p.rescheduleHours} hours before</dd><dt>Cancel</dt><dd>Full refund up to {p.cancelHours} hours before</dd></dl>
          <section className="stack"><h2 style={{ fontSize: '1.6rem' }}>About your reader</h2><p style={{ maxWidth: '65ch' }}>{site.owner.bio}</p><p className="muted small">{site.owner.name}, {site.owner.jobTitle}{site.owner.experienceYears ? ` · ${site.owner.experienceYears} years of experience` : ''}</p></section>
        </div>
        <div style={{ position: 'sticky', top: 92 }}><BookingWidget type={t} /></div>
      </div>
      <section className="section narrow" style={{ marginTop: 40 }}><Faq faqs={sessionFaqs} title={`Questions about ${t.name}`} /></section>
      <JsonLd data={serviceJsonLd(t)} />
    </div>
  );
}
