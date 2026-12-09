
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CartIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from '@/components/Icons';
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

    const q = new FormData(e.currentTarget)
      .get('q')
      ?.toString()
      .trim();

    setOpen(false);

    if (q) {
      router.push(`/shop?q=${encodeURIComponent(q)}`);
    }
  };

  const closeMenu = () => setOpen(false);

  return (
    <header className="header">
      <div className="container header-in">

        {/* Logo */}
        <Link
          href="/"
          className="logo"
          aria-label={`${site.name} home`}
          onClick={closeMenu}
        >
          <span className="logo-mark" aria-hidden="true">
            🔮
          </span>
          {site.name}
        </Link>

        {/* Desktop Navigation */}
        <nav className="nav desktop-nav" aria-label="Main navigation">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={
                pathname.startsWith(l.href) ? 'page' : undefined
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <span className="spacer" />

        {/* Desktop Search */}
        <form
          className="search desktop-search"
          role="search"
          onSubmit={search}
        >
          <SearchIcon />
          <input
            className="input"
            name="q"
            type="search"
            placeholder="Search crystals"
            aria-label="Search crystals"
          />
        </form>

        {/* Account */}
        <Link
          href={me.data ? '/account' : '/login'}
          className="btn btn-ghost header-icon"
          aria-label={me.data ? 'My account' : 'Log in'}
        >
          <UserIcon />
        </Link>

        {/* Cart */}
        <Link
          href="/cart"
          className="btn btn-ghost header-icon cart-link"
          aria-label={`Cart, ${count} items`}
        >
          <CartIcon />
          {count > 0 && (
            <span className="cart-count">{count}</span>
          )}
        </Link>

        {/* CTA */}
        <Link
          href="/sessions"
          className="btn btn-primary desktop-cta"
          style={{
            display:
              pathname === '/sessions' ? 'none' : undefined,
          }}
        >
          Book a session
        </Link>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="btn btn-ghost menu-btn"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          <MenuIcon />
        </button>

      </div>

      {/* Mobile Drawer */}
      <div className={`mobile-drawer ${open ? 'open' : ''}`}>

        <nav className="mobile-nav" aria-label="Mobile navigation">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={
                pathname.startsWith(l.href) ? 'page' : undefined
              }
              onClick={closeMenu}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Mobile Search */}
        <form
          className="search mobile-search"
          role="search"
          onSubmit={search}
        >
          <SearchIcon />
          <input
            className="input"
            name="q"
            type="search"
            placeholder="Search crystals"
            aria-label="Search crystals"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>

        {/* Mobile Account */}
        <Link
          href={me.data ? '/account' : '/login'}
          className="mobile-account"
          onClick={closeMenu}
        >
          <UserIcon />
          {me.data ? 'My account' : 'Log in'}
        </Link>

        {pathname !== '/sessions' && (
          <Link
            href="/sessions"
            className="btn btn-primary mobile-cta"
            onClick={closeMenu}
          >
            Book a session
          </Link>
        )}

      </div>

      {/* Mobile Overlay */}
      {open && (
        <button
          type="button"
          className="mobile-overlay"
          aria-label="Close navigation menu"
          onClick={closeMenu}
        />
      )}
    </header>
  );
}
