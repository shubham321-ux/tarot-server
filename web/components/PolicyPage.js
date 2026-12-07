import Breadcrumbs from '@/components/Breadcrumbs';
import { policies } from '@/lib/content';
import { site } from '@/lib/site';

export const policyMetadata = (key) => ({ title: policies[key].title, description: policies[key].description });

export default function PolicyPage({ policyKey }) {
  const p = policies[policyKey];
  return (
    <div className="container narrow">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: p.title, path: `/${policyKey}` }]} />
      <div className="stack-lg" style={{ paddingTop: 12 }}>
        <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.25rem)' }}>{p.title}</h1>
        {p.sections.map(([h, t]) => <section key={h} className="stack"><h2 style={{ fontSize: '1.4rem', letterSpacing: '-0.02em' }}>{h}</h2><p>{t}</p></section>)}
        <p className="muted small">Questions? Email <a className="link" href={`mailto:${site.contact.email}`}>{site.contact.email}</a>.</p>
      </div>
    </div>
  );
}
