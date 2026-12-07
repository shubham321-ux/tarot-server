import Link from 'next/link';
import { site } from '@/lib/site';

export default function Footer() {
  const wa = site.contact.whatsapp && `https://wa.me/${site.contact.whatsapp}`;
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid cols-4">
          <div className="stack">
            <h3>{site.name}</h3>
            <p style={{ maxWidth: '32ch' }}>{site.tagline}. {site.address.city}, {site.address.region}, India, with online sessions worldwide.</p>
          </div>
          <div><h3>Explore</h3><ul><li><Link href="/shop">Shop crystals</Link></li><li><Link href="/sessions">Tarot sessions</Link></li><li><Link href="/about">About</Link></li><li><Link href="/faq">FAQ</Link></li></ul></div>
          <div><h3>Help</h3><ul><li><Link href="/account">My account</Link></li><li><Link href="/shipping-policy">Shipping</Link></li><li><Link href="/refund-policy">Refunds &amp; cancellations</Link></li><li><Link href="/contact">Contact</Link></li></ul></div>
          <div><h3>Contact</h3><ul>{site.contact.email && <li><a href={`mailto:${site.contact.email}`}>{site.contact.email}</a></li>}{site.contact.phone && <li><a href={`tel:${site.contact.phone}`}>{site.contact.phone}</a></li>}{wa && <li><a href={wa} rel="noopener">WhatsApp</a></li>}{site.social.map((s) => <li key={s}><a href={s} rel="noopener me">{new URL(s).hostname.replace('www.', '')}</a></li>)}</ul></div>
        </div>
        <p className="tiny" style={{ marginTop: 40, opacity: 0.75, maxWidth: '90ch' }}>
          Tarot readings and crystals are offered for reflection, inspiration and enjoyment. They are not a substitute for medical, legal or financial advice.
        </p>
        <p className="tiny" style={{ marginTop: 10, opacity: 0.75 }}>
          © {new Date().getFullYear()} {site.name}. <Link href="/privacy-policy">Privacy</Link> · <Link href="/terms">Terms</Link>
        </p>
      </div>
    </footer>
  );
}
