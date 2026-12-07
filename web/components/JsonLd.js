// Prints structured data (JSON-LD) into the page. Search engines and AI assistants read this to understand the page.
export default function JsonLd({ data }) {
  const list = Array.isArray(data) ? data : [data];
  return list.filter(Boolean).map((d, i) => (
    // "<" is escaped so the data can never break out of the script tag
    <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, '\\u003c') }} />
  ));
}
