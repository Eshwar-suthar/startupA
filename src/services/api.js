const BASE = import.meta.env.VITE_API_URL || '';

function getToken() {
  try {
    return localStorage.getItem('rozwork_token');
  } catch {
    return null;
  }
}

function redirectToLogin() {
  try {
    localStorage.removeItem('rozwork_token');
    localStorage.removeItem('rozwork_user');
  } catch {
    /* ignore */
  }
  if (!window.location.pathname.startsWith('/login')) {
    window.location.href = '/login';
  }
}

function friendlyMessage(status, retryAfter) {
  if (status === 429) {
    const wait = retryAfter && retryAfter > 0
      ? retryAfter >= 60 ? `${Math.ceil(retryAfter / 60)} minute(s)` : `${retryAfter} second(s)`
      : 'a moment';
    return `Too many requests. Please try again in ${wait}.`;
  }
  if (status === 401) return 'Session expired. Please log in again.';
  if (status === 403) return 'You do not have permission to do this.';
  if (status === 404) return 'Requested resource was not found.';
  if (status === 409) return 'This value already exists.';
  if (status === 422) return 'Please check the entered details.';
  if (status >= 500) return 'Server error. Please try again shortly.';
  return 'Something went wrong. Please try again.';
}

export async function apiRequest(path, { method = 'GET', body, params } = {}) {
  let url = `${BASE}/api${path}`;
  if (params) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const s = qs.toString();
    if (s) url += `?${s}`;
  }

  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Network error. Please check your connection and try again.');
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const retryAfter = Number(data?.retryAfter) || Number(res.headers.get('Retry-After')) || 0;
    const msg = (data && (data.message || data.error)) || friendlyMessage(res.status, retryAfter);
    if (res.status === 401 && token) redirectToLogin();
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export { redirectToLogin };
