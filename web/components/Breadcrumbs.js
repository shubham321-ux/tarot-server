import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';

/** items = [{ name, path }]  (the last one is the current page). Shows the trail AND adds BreadcrumbList data. */
export default function Breadcrumbs({ items }) {
  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="crumbs">
          {items.map((it, i) => (
            <li key={it.path}>{i === items.length - 1 ? <span aria-current="page">{it.name}</span> : <Link href={it.path}>{it.name}</Link>}</li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(items)} />
    </>
  );
}
