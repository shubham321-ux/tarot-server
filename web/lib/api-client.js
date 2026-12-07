// Talking to your API from the BROWSER (login, cart, checkout, bookings...).
// It calls /api/v1/... on this same site (Next forwards it to your Node API), cookies are sent automatically,
// and the CSRF token your API requires is fetched and attached for you.
export class ApiError extends Error {
  constructor(status, payload) {
    super(payload?.message || 'Something went wrong. Please try again.');
    this.status = status;
    this.code = payload?.code;
    this.details = payload?.details;
  }
}

let csrf = null;
export const setCsrf = (t) => (csrf = t);

const qs = (q) => {
  const p = new URLSearchParams();
  Object.entries(q || {}).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && p.set(k, v));
  return p.toString() ? `?${p}` : '';
};

async function request(method, path, { body, query, headers: extra, retry = true } = {}) {
  const headers = { ...extra };
  if (method !== 'GET') {
    if (!csrf) csrf = (await request('GET', '/auth/csrf')).data.csrfToken;
    headers['X-CSRF-Token'] = csrf;
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`/api/v1${path}${qs(query)}`, { method, headers, credentials: 'include', body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, { message: 'Cannot reach the server. Check your internet connection.' });
  }
  const json = await res.json().catch(() => null);
  if (res.ok && json?.success) return json; // { data, meta }
  if (res.status === 403 && json?.error?.code?.startsWith('CSRF') && retry) {
    csrf = null; // token expired: get a new one and try once more
    return request(method, path, { body, query, headers: extra, retry: false });
  }
  throw new ApiError(res.status, json?.error);
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body, headers) => request('POST', path, { body: body ?? {}, headers }),
  patch: (path, body) => request('PATCH', path, { body }),
  put: (path) => request('PUT', path, { body: {} }),
  del: (path) => request('DELETE', path),
};

export const errorText = (e) => (e?.details?.length ? `${e.message}: ${e.details.map((d) => d.message).join(', ')}` : e?.message || 'Something went wrong');
