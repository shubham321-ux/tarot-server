// Next.js settings. Read this file top to bottom, it is short.
const API_URL = process.env.API_URL || 'http://localhost:5000';

// Where product images live (Cloudinary / S3 / CloudFront). Add your own host in .env: NEXT_PUBLIC_IMAGE_HOSTS=img.mysite.com
const extraHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS || '').split(',').map((h) => h.trim()).filter(Boolean);
const imageHosts = ['res.cloudinary.com', '**.amazonaws.com', '**.cloudfront.net', ...extraHosts];

export default {
  poweredByHeader: false,
  images: {
    remotePatterns: imageHosts.map((hostname) => ({ protocol: 'https', hostname })),
    formats: ['image/avif', 'image/webp'],
  },
  // The browser only talks to THIS site. Requests to /api/... are forwarded to your Node API,
  // so the login cookie stays on one domain (safer and simpler: no CORS problems).
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
  async headers() {
    return [
      // Private pages must never appear in search results (robots.txt blocks them too)
      { source: '/:section(account|cart|checkout|login|register|wishlist)/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/:section(account|cart|checkout|login|register|wishlist)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};
