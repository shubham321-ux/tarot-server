import { site } from '@/lib/site';

// Tells crawlers what they may read. Public pages are open to search engines AND to AI assistants,
// so your products and sessions can be found and quoted. Private pages stay closed.
const PRIVATE = ['/account', '/cart', '/checkout', '/login', '/register', '/wishlist', '/api/'];

// AI bots that fetch pages to ANSWER a user's question (always allowed: they send you visitors)
const AI_SEARCH_BOTS = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'DuckAssistBot'];
// AI bots that collect pages to TRAIN models (allowed unless you set ALLOW_AI_TRAINING=false in .env)
const AI_TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'meta-externalagent', 'CCBot'];

export default function robots() {
  const training = process.env.ALLOW_AI_TRAINING !== 'false';
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_SEARCH_BOTS, allow: '/', disallow: PRIVATE },
      { userAgent: AI_TRAINING_BOTS, ...(training ? { allow: '/', disallow: PRIVATE } : { disallow: '/' }) },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
