import Link from 'next/link';

/** Page links that keep the current filters. Real <a> links so Google can follow them. */
export default function Pagination({ basePath, params = {}, page, totalPages }) {
  if (totalPages <= 1) return null;
  const href = (n) => {
    const p = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    if (n > 1) p.set('page', n);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2);
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 && <Link className="btn btn-secondary" href={href(page - 1)} rel="prev">Previous</Link>}
      {pages.map((n, i) => (
        <span key={n} className="row" style={{ gap: 8 }}>
          {i > 0 && n - pages[i - 1] > 1 && <span className="muted">…</span>}
          <Link className={`btn ${n === page ? 'btn-primary' : 'btn-ghost'}`} href={href(n)} aria-current={n === page ? 'page' : undefined}>{n}</Link>
        </span>
      ))}
      {page < totalPages && <Link className="btn btn-secondary" href={href(page + 1)} rel="next">Next</Link>}
    </nav>
  );
}
