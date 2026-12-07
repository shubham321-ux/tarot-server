import Link from 'next/link';
export const metadata = { title: 'Page not found', robots: { index: false } };
export default function NotFound() {
  return (
    <div className="container section-xl center stack-lg"><h1>We can’t find that page</h1><p className="lead center-x">The link may be old, or the item is no longer available.</p>
      <div className="row center-x wrap" style={{ justifyContent: 'center' }}><Link className="btn btn-primary" href="/shop">Shop crystals</Link><Link className="btn btn-secondary" href="/sessions">Book a session</Link></div></div>
  );
}
