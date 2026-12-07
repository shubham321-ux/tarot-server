'use client';
// Visitors who are not logged in keep their cart in this browser (localStorage).
// When they log in it is merged into their account cart, so nobody has to log in just to add something.
import { useSyncExternalStore } from 'react';

const KEY = 'guest_cart';
const EMPTY = [];
let cache = null;
const listeners = new Set();

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
};
const notify = () => listeners.forEach((l) => l());

export const getGuestCart = () => (cache ??= read());
export function setGuestCart(items) {
  cache = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage full or blocked */ }
  notify();
}
export const clearGuestCart = () => setGuestCart([]);

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) { cache = read(); notify(); } }); // other tabs
}

export function useGuestCart() {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, getGuestCart, () => EMPTY);
}
