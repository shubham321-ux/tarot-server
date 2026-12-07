// Talking to your Node API from the SERVER (pages are built here, so Google and AI bots receive finished HTML).
const API = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');

/**
 * GET from the API. Results are cached for `revalidate` seconds, so pages stay fast.
 * Returns { data, meta } or null when the item does not exist (404).
 */
export async function getApi(path, { revalidate = 300 } = {}) {
  const res = await fetch(`${API}/api/v1${path}`, { next: { revalidate } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} failed with status ${res.status}`);
  return res.json();
}

const query = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const getProducts = (params) => getApi(`/products${query(params)}`);
export const getProduct = (slug) => getApi(`/products/${slug}`);
export const getRelated = (slug) => getApi(`/products/${slug}/related`);
export const getCategories = () => getApi('/categories');
export const getReviews = (productId) => getApi(`/reviews/product/${productId}?limit=10`, { revalidate: 120 });
export const getSessionTypes = () => getApi('/session-types', { revalidate: 120 });

/** Every product, page by page (used by the sitemap). */
export async function getAllProducts() {
  const all = [];
  for (let page = 1; page <= 50; page++) {
    const res = await getApi(`/products${query({ page, limit: 100 })}`, { revalidate: 3600 });
    all.push(...res.data);
    if (page >= res.meta.totalPages) break;
  }
  return all;
}
