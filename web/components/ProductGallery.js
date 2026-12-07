'use client';
import { useState } from 'react';
import Image from 'next/image';

/** Big image + clickable thumbnails. The first image is loaded with priority (it is the page's main image = LCP). */
export default function ProductGallery({ images = [], name }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="gallery"><div className="main" aria-label="No image yet" /></div>;
  const cur = images[i];
  return (
    <div className="gallery">
      <div className="main"><Image src={cur.url} alt={cur.alt || `${name}, photo ${i + 1}`} fill sizes="(max-width: 900px) 100vw, 600px" priority={i === 0} /></div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((img, n) => (
            <button key={img.url} type="button" className="t" aria-label={`Show photo ${n + 1}`} aria-current={n === i} onClick={() => setI(n)}>
              <Image src={img.url} alt="" fill sizes="80px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
