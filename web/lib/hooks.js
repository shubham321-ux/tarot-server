'use client';
// Small React Query hooks used all over the site: who is logged in, the cart, the wishlist.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, setCsrf } from '@/lib/api-client';
import { clearGuestCart, getGuestCart, setGuestCart, useGuestCart } from '@/lib/guestCart';

// ---------- who is logged in ----------
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try { return (await api.get('/auth/me')).data; } catch (e) { if (e.status === 401) return null; throw e; }
    },
    staleTime: 60_000,
  });
}

async function mergeGuestCart() {
  const items = getGuestCart();
  if (!items.length) return;
  try { await api.post('/cart/merge', { items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })) }); } catch { /* keep going */ }
  clearGuestCart();
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password }) => {
      const r = await api.post('/auth/login', { email, password });
      setCsrf(r.data.csrfToken); // login creates a new session, so the CSRF token changes
      return r.data;
    },
    onSuccess: async ({ csrfToken, ...me }) => {
      qc.setQueryData(['me'], me);
      await mergeGuestCart();
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => { setCsrf(null); qc.clear(); qc.setQueryData(['me'], null); },
  });
}

// ---------- cart (works for visitors AND logged-in customers) ----------
export function useCart() {
  const qc = useQueryClient();
  const me = useMe();
  const loggedIn = Boolean(me.data);
  const guest = useGuestCart();
  const server = useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/cart')).data, enabled: loggedIn });

  const items = loggedIn
    ? (server.data?.lines ?? []).map((l) => ({ productId: l.productId, slug: l.slug, name: l.name, image: l.image, price: l.unitPrice, quantity: l.quantity, available: l.available, issue: l.issue, stockLeft: l.stockLeft }))
    : guest;
  const refresh = () => qc.invalidateQueries({ queryKey: ['cart'] });

  const add = useMutation({
    mutationFn: async ({ product, quantity = 1 }) => {
      if (loggedIn) return api.post('/cart/items', { productId: product.id, quantity });
      const cur = getGuestCart();
      const found = cur.find((i) => i.productId === product.id);
      const qty = Math.min((found?.quantity ?? 0) + quantity, 10);
      setGuestCart(found ? cur.map((i) => (i.productId === product.id ? { ...i, quantity: qty } : i))
        : [...cur, { productId: product.id, slug: product.slug, name: product.name, image: product.images?.[0]?.url ?? null, price: product.price, quantity: qty, available: true }]);
    },
    onSuccess: refresh,
  });
  const setQty = useMutation({
    mutationFn: async ({ productId, quantity }) => {
      if (loggedIn) return api.patch(`/cart/items/${productId}`, { quantity });
      setGuestCart(getGuestCart().map((i) => (i.productId === productId ? { ...i, quantity } : i)).filter((i) => i.quantity > 0));
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (productId) => {
      if (loggedIn) return api.del(`/cart/items/${productId}`);
      setGuestCart(getGuestCart().filter((i) => i.productId !== productId));
    },
    onSuccess: refresh,
  });

  return {
    items, loggedIn, add, setQty, remove, totals: server.data?.totals ?? null, hasIssues: Boolean(server.data?.hasIssues),
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.filter((i) => i.available !== false).reduce((n, i) => n + i.price * i.quantity, 0),
    loading: me.isPending || (loggedIn && server.isPending),
  };
}

// ---------- wishlist ----------
export function useWishlist() {
  const me = useMe();
  return useQuery({ queryKey: ['wishlist'], queryFn: async () => (await api.get('/wishlist')).data, enabled: Boolean(me.data) });
}
