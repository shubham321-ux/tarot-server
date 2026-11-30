import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Package, FolderTree, Ticket, Star, Users, UserCog, ShieldCheck, Image as ImageIcon,
  KeyRound, Sun, Moon, Monitor, Menu, LogOut, CalendarCheck, Sparkles, Clock, Mail,
} from 'lucide-react';
import { useAuth } from '#context/AuthContext';
import { useTheme } from '#context/ThemeContext';
import { Button, cx } from '#components/ui';

export const NAV = [
  { title: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    title: 'Shop',
    items: [
      { to: '/orders', label: 'Orders', icon: ShoppingCart, perm: 'order:read' },
      { to: '/products', label: 'Products', icon: Package, perm: 'product:read' },
      { to: '/categories', label: 'Categories', icon: FolderTree, perm: 'category:read' },
      { to: '/coupons', label: 'Coupons', icon: Ticket, perm: 'coupon:read' },
      { to: '/reviews', label: 'Reviews', icon: Star, perm: 'review:read' },
      { to: '/media', label: 'Media library', icon: ImageIcon, perm: 'upload:read' },
    ],
  },
  {
    title: 'Sessions',
    items: [
      { to: '/bookings', label: 'Bookings', icon: CalendarCheck, perm: 'booking:read' },
      { to: '/session-types', label: 'Session types', icon: Sparkles, perm: 'sessiontype:read' },
      { to: '/availability', label: 'Availability', icon: Clock, perm: 'availability:read' },
      { to: '/email-log', label: 'Email log', icon: Mail, perm: 'booking:read' },
    ],
  },
  {
    title: 'People & access',
    items: [
      { to: '/customers', label: 'Customers', icon: Users, perm: 'user:read' },
      { to: '/sub-admins', label: 'Sub-admins', icon: UserCog, perm: 'subadmin:read' },
      { to: '/roles', label: 'Roles & permissions', icon: ShieldCheck, perm: 'role:read' },
    ],
  },
  { title: 'Account', items: [{ to: '/security', label: 'Security', icon: KeyRound }] },
];

const THEMES = [
  { id: 'light', icon: Sun, label: 'Light' },
  { id: 'dark', icon: Moon, label: 'Dark' },
  { id: 'system', icon: Monitor, label: 'System' },
];

export function ThemeSwitch() {
  const { mode, setMode } = useTheme();
  return (
    <div className="row" style={{ gap: 4, background: 'var(--surface-2)', padding: 3, borderRadius: 10 }} role="group" aria-label="Theme">
      {THEMES.map(({ id, icon: Icon, label }) => (
        <button key={id} title={label} aria-label={label} aria-pressed={mode === id} onClick={() => setMode(id)}
          className="btn btn-sm btn-icon btn-ghost" style={mode === id ? { background: 'var(--surface)', color: 'var(--primary)', boxShadow: 'var(--shadow)' } : { color: 'var(--muted)' }}>
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

export default function Layout() {
  const { user, can, logout } = useAuth();
  const [open, setOpen] = useState(false);
  useLocation(); // close drawer on navigation via NavLink onClick below

  return (
    <div className="app">
      <div className={cx('backdrop', open && 'open')} onClick={() => setOpen(false)} />
      <aside className={cx('sidebar', open && 'open')}>
        <div className="brand"><div className="brand-logo">🔮</div><div>Tarot &amp; Crystal<div className="muted small" style={{ fontWeight: 500 }}>Admin panel</div></div></div>
        <nav className="nav">
          {NAV.map((g) => {
            const items = g.items.filter((i) => !i.perm || can(i.perm));
            if (!items.length) return null;
            return (
              <div key={g.title}>
                <div className="nav-title">{g.title}</div>
                {items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
                    <Icon size={18} />{label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <Button className="menu-btn" icon={Menu} onClick={() => setOpen(true)} aria-label="Open menu" />
          <span className="spacer" />
          <ThemeSwitch />
          <div style={{ textAlign: 'right', lineHeight: 1.2 }} className="nowrap">
            <div style={{ fontWeight: 600 }}>{user?.name}</div>
            <div className="muted small">{user?.role?.name}</div>
          </div>
          <Button icon={LogOut} onClick={logout} title="Sign out" aria-label="Sign out" />
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
