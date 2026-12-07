'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CartIcon, MenuIcon, SearchIcon, UserIcon } from '@/components/Icons';
import { useCart, useMe } from '@/lib/hooks';
import { site } from '@/lib/site';

const links = [
  { href: '/shop', label: 'Shop crystals' },
  { href: '/sessions', label: 'Tarot sessions' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const { count } = useCart();

  const search = (e) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q')?.toString().trim();
    setOpen(false);
    if (q) router.push(`/shop?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="header">
      <div className="container header-in">
        <Link href="/" className="logo" aria-label={`${site.name} home`}><span className="logo-mark" aria-hidden>🔮</span>{site.name}</Link>
        <nav className={`nav${open ? ' open' : ''}`} aria-label="Main">
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? 'page' : undefined} onClick={() => setOpen(false)}>{l.label}</Link>)}
        </nav>
        <span className="spacer" />
        <form className={`search${open ? ' open' : ''}`} role="search" onSubmit={search}>
          <SearchIcon /><input className="input" name="q" type="search" placeholder="Search crystals" aria-label="Search crystals" />
        </form>
        <Link href={me.data ? '/account' : '/login'} className="btn btn-ghost" style={{ padding: '8px 12px' }} aria-label={me.data ? 'My account' : 'Log in'}><UserIcon /></Link>
        <Link href="/cart" className="btn btn-ghost" style={{ padding: '8px 12px', position: 'relative' }} aria-label={`Cart, ${count} items`}>
          <CartIcon />{count > 0 && <span className="cart-count">{count}</span>}
        </Link>
        <Link href="/sessions" className="btn btn-primary" style={{ display: pathname === '/sessions' ? 'none' : undefined }}>Book a session</Link>
        <button className="btn btn-ghost menu-btn" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><MenuIcon /></button>
      </div>
    </header>
  );
}
