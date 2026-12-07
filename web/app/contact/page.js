import Breadcrumbs from '@/components/Breadcrumbs';
import JsonLd from '@/components/JsonLd';
import { buildMetadata } from '@/lib/seo';
import { site, absoluteUrl } from '@/lib/site';

export const metadata = buildMetadata({ title: 'Contact', description: `Contact ${site.name} in ${site.address.city}: email, phone or WhatsApp.`, path: '/contact' });

export default function Contact() {
  const { email, phone, whatsapp } = site.contact;
  return (
    <div className="container narrow">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }]} />
      <div className="stack-lg" style={{ paddingTop: 12 }}>
        <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.25rem)' }}>Get in touch</h1>
        <p className="lead">Questions about a session, an order or a crystal? Write to us and we reply as soon as we can.</p>
        <div className="card stack">
          {email && <p><b>Email:</b> <a className="link" href={`mailto:${email}`}>{email}</a></p>}
          {phone && <p><b>Phone:</b> <a className="link" href={`tel:${phone}`}>{phone}</a></p>}
          {whatsapp && <p><b>WhatsApp:</b> <a className="link" rel="noopener" href={`https://wa.me/${whatsapp}`}>Chat on WhatsApp</a></p>}
          <p><b>Location:</b> {site.address.city}, {site.address.region}, India (online sessions worldwide)</p>
        </div>
      </div>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ContactPage', url: absoluteUrl('/contact'), name: 'Contact', about: { '@id': `${site.url}/#organization` } }} />
    </div>
  );
}
