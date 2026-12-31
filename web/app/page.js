import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import Faq from '@/components/Faq';
import { getCategories, getProducts, getSessionTypes } from '@/lib/api-server';
import { buildMetadata } from '@/lib/seo';
import { generalFaqs, howItWorks } from '@/lib/content';
import { MODE, money } from '@/lib/format';
import { site } from '@/lib/site';


//export const revalidate = 300; // rebuilt in the background at most every 5 minutes: fast for visitors, fresh for Google

export const dynamic = 'force-dynamic';

export const metadata = buildMetadata({
  title: `${site.name}: Online Tarot Readings & Healing Crystals`,
  description: `Book a tarot reading with ${site.owner.name} online or in ${site.address.city}, and shop hand-picked healing crystals. Secure payment, session reminders and easy rescheduling.`,
  path: '/',
});

export default async function Home() {
  const [cats, featured, sessions] = await Promise.all([getCategories(), getProducts({ featured: 'true', limit: 8 }), getSessionTypes()]);
  const categories = cats.data.filter((c) => !c.parent && c.productCount > 0).slice(0, 6);

  return (
    <>
      <section className="hero">
        <div className="container grid cols-2" style={{ alignItems: 'center', gap: 48 }}>
          <div className="stack-lg">
            <span className="eyebrow">Tarot readings · Healing crystals</span>
            <h1>Clarity for your next step, from one trusted reader.</h1>
            <p className="lead">{site.owner.name} offers one-to-one tarot sessions online or in {site.address.city}, and a small shop of hand-picked healing crystals. Pick a time, pay securely, and we remind you before it starts.</p>
            <div className="row wrap">
              <Link href="/sessions" className="btn btn-primary btn-lg">Book a tarot session</Link>
              <Link href="/shop" className="btn btn-secondary btn-lg">Shop crystals</Link>
            </div>
            <ul className="trust" style={{ padding: 0, margin: 0, listStyle: 'none' }}>
              <li className="chip aqua">Secure payment via Razorpay</li><li className="chip aqua">Reminders 24h &amp; 1h before</li><li className="chip aqua">Free shipping over ₹{site.policies.freeShippingOver}</li>
            </ul>
          </div>
          <div className="hero-art" aria-hidden>🔮</div>
        </div>
      </section>

      {sessions.data.length > 0 && (
        <section className="section">
          <div className="container stack-lg">
            <div><span className="eyebrow">Tarot sessions</span><h2>Choose a reading that fits you</h2></div>
            <div className="grid cols-3">
              {sessions.data.slice(0, 3).map((t) => (
                <Link key={t.id} href={`/sessions/${t.slug}`} className="card stack" style={{ textDecoration: 'none' }}>
                  <span className="chip aqua" style={{ alignSelf: 'flex-start' }}>{MODE[t.mode]}</span>
                  <h3 style={{ fontSize: '1.4rem' }}>{t.name}</h3>
                  <p className="muted">{t.description || `${t.durationMinutes}-minute one-to-one tarot reading.`}</p>
                  <div className="row" style={{ marginTop: 'auto' }}><b>{t.price ? money(t.price) : 'Free'}</b><span className="muted small">· {t.durationMinutes} min</span><span className="spacer" /><span className="link">Book</span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className="section">
          <div className="container stack-lg">
            <div><span className="eyebrow">Shop by type</span><h2>Healing crystals</h2></div>
            <div className="grid cols-3">
              {categories.map((c) => (
                <Link key={c.id} href={`/category/${c.slug}`} className="ccard"><h3 style={{ fontSize: '1.3rem' }}>{c.name}</h3><span className="muted small">{c.productCount} crystal{c.productCount === 1 ? '' : 's'}</span></Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {featured.data.length > 0 && (
        <section className="section">
          <div className="container stack-lg">
            <div className="row wrap"><div><span className="eyebrow">Hand-picked</span><h2>Featured crystals</h2></div><span className="spacer" /><Link href="/shop" className="btn btn-secondary">View all</Link></div>
            <div className="grid products">{featured.data.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}</div>
          </div>
        </section>
      )}

      <section className="section-xl" style={{ background: 'var(--surface)', borderBlock: '1px solid var(--border)' }}>
        <div className="container stack-lg">
          <div><span className="eyebrow">How it works</span><h2>Your reading in three simple steps</h2></div>
          <ol className="grid cols-3 steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {howItWorks.map((s) => <li key={s.title} className="step stack"><h3 style={{ fontSize: '1.25rem' }}>{s.title}</h3><p className="muted">{s.text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="section-xl"><div className="container narrow"><Faq faqs={generalFaqs} /></div></section>

      <section className="section"><div className="container"><div className="card center stack-lg" style={{ padding: '56px 24px', background: 'linear-gradient(180deg,#fff,#e8fbfd)' }}>
        <h2>Ready when you are</h2><p className="lead center-x">Choose a time that suits you. Your slot is held while you pay, and you can reschedule any time up to {site.policies.rescheduleHours} hours before.</p>
        <div className="center"><Link href="/sessions" className="btn btn-primary btn-lg">See available times</Link></div>
      </div></div></section>
    </>
  );
}
