import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const src = (p) => path.resolve(import.meta.dirname, 'src', p);

// In dev, /api is proxied to the backend so cookies work as "same origin" (no CORS headaches).
export default defineConfig({
  base: "/admin/",
  plugins: [react()],
  // same "#alias" style as the backend: import { api } from '#lib/api'
  resolve: { alias: { '#lib': src('lib'), '#context': src('context'), '#components': src('components'), '#pages': src('pages') } },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.VITE_PROXY_TARGET || 'http://localhost:5000', changeOrigin: true },
    },
  },
});
