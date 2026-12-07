import { ImageResponse } from 'next/og';
import { site } from '@/lib/site';

// The picture shown when your site is shared on WhatsApp, Instagram, X, LinkedIn...
export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: 'linear-gradient(135deg,#ffffff 0%,#dffafc 100%)', color: '#131619' }}>
        <div style={{ fontSize: 40, fontWeight: 700, display: 'flex', alignItems: 'center' }}>
          <div style={{ width: 52, height: 52, borderRadius: 26, background: 'linear-gradient(135deg,#01d4e5,#a78bfa)', marginRight: 16, display: 'flex' }} />
          {site.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, display: 'flex' }}>Tarot readings &amp; healing crystals</div>
          <div style={{ fontSize: 34, color: '#565c66', marginTop: 24, display: 'flex' }}>Book online or in {site.address.city} · Shop natural crystals</div>
        </div>
      </div>
    ),
    size,
  );
}
