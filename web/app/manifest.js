import { site } from '@/lib/site';
export default function manifest() {
  return { name: site.name, short_name: site.name, description: site.description, start_url: '/', display: 'standalone', background_color: '#f7f6f4', theme_color: '#01d4e5', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] };
}
