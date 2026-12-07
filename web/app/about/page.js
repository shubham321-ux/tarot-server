import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import { buildMetadata } from '@/lib/seo';
import { site, absoluteUrl } from '@/lib/site';

export const metadata = buildMetadata({
  title: `About ${site.owner.name}: Tarot Reader & Crystal Healer`,
  description: `Meet ${site.owner.name}, ${site.owner.jobTitle.toLowerCase()} based in ${site.address.city}, ${site.address.region}. Learn about the sessions, the crystals and how everything works.`,
  path: '/about',
});

export default function About() {
  const o = site.owner;
  const person = { '@context': 'https://schema.org', '@type': 'Person', '@id': `${site.url}/#owner`, name: o.name, jobTitle: o.jobTitle, description: o.bio, url: absoluteUrl('/about'), worksFor: { '@id': `${site.url}/#organization` }, sameAs: site.social.length ? site.social : undefined };
  return (
    <div className="container narrow">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }]} />
      <div className="stack-lg" style={{ paddingTop: 12 }}>
        <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.5rem)' }}>About {o.name}</h1>
        <div className="answer"><p>{o.name} is a {o.jobTitle.toLowerCase()} in {site.address.city}, {site.address.region}, offering one-to-one tarot sessions online and in person, plus a small shop of hand-picked healing crystals.{o.experienceYears ? ` ${o.experienceYears} years of experience.` : ''}</p></div>
        <section className="stack"><h2 style={{ fontSize: '1.6rem' }}>My story</h2><p>{o.bio}</p></section>
        <section className="stack"><h2 style={{ fontSize: '1.6rem' }}>How I work</h2><p>Sessions are a calm space to reflect. I use tarot as a tool to explore questions, not to make guaranteed predictions. You always stay in charge of your decisions.</p><p>Crystals are chosen one by one. Each listing states what the stone is, where it is from when known, and how to care for it.</p></section>
        <section className="stack"><h2 style={{ fontSize: '1.6rem' }}>Work with me</h2><div className="row wrap"><Link className="btn btn-primary" href="/sessions">Book a session</Link><Link className="btn btn-secondary" href="/shop">Shop crystals</Link><Link className="btn btn-ghost" href="/contact">Get in touch</Link></div></section>
      </div>
      <JsonLd data={person} />
    </div>
  );
}
