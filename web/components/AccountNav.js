'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLogout, useMe } from '@/lib/hooks';

const tabs = [['/account', 'Overview'], ['/account/orders', 'Orders'], ['/account/bookings', 'Sessions'], ['/account/addresses', 'Addresses'], ['/wishlist', 'Saved']];

export default function AccountNav() {
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const logout = useLogout();
  return (
    <div className="stack" style={{ marginBottom: 28 }}>
      <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)' }}>Hello, {me.data?.user?.name?.split(' ')[0]}</h1>
      <nav className="row wrap" aria-label="Account">
        {tabs.map(([href, name]) => <Link key={href} href={href} className={`chip${pathname === href ? ' on' : ''}`} style={{ padding: '8px 16px', fontSize: 14 }}>{name}</Link>)}
        <span className="spacer" />
        <button className="btn btn-secondary" disabled={logout.isPending} onClick={() => logout.mutate(undefined, { onSettled: () => router.push('/') })}>Log out</button>
      </nav>
    </div>
  );
}
