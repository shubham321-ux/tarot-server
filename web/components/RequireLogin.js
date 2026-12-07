'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMe } from '@/lib/hooks';

/** Wrap a page: logged-in customers see it, everyone else is asked to log in (and returns here afterwards). */
export default function RequireLogin({ children }) {
  const me = useMe();
  const pathname = usePathname();
  if (me.isPending) return <div className="container section"><div className="skeleton" style={{ height: 240 }} /></div>;
  if (!me.data) {
    return (
      <div className="container section"><div className="card center stack auth-card"><h1 style={{ fontSize: '2rem' }}>Please log in</h1><p className="muted">You need an account to see this page.</p>
        <div className="row" style={{ justifyContent: 'center' }}><Link className="btn btn-primary" href={`/login?next=${encodeURIComponent(pathname)}`}>Log in</Link><Link className="btn btn-secondary" href="/register">Create account</Link></div></div></div>
    );
  }
  return children;
}
