const BASE = import.meta.env.VITE_API_URL || ''

function getToken() {
  try {
    return localStorage.getItem('rozwork_token')
  } catch {
    return null
  }
}

function redirectToLogin() {
  try {
    localStorage.removeItem('rozwork_token')
    localStorage.removeItem('rozwork_user')
  } catch {
    /* ignore */
  }
  if (!window.location.pathname.startsWith('/login')) {
    window.location.href = '/login'
  }
}

function friendlyMessage(status, retryAfter) {
  if (status === 429) {
    const wait =
      retryAfter && retryAfter > 0
        ? retryAfter >= 60
          ? `${Math.ceil(retryAfter / 60)} मिनट बाद`
          : `${retryAfter} सेकंड बाद`
        : 'कुछ समय बाद'
    return `बहुत अधिक अनुरोध। कृपया ${wait} दोबारा कोशिश करें।`
  }
  if (status === 401) return 'सत्र समाप्त हो गया। कृपया फिर से लॉगिन करें।'
  if (status === 403) return 'आपके पास यह कार्य करने की अनुमति नहीं है।'
  if (status === 404) return 'अनुरोधित डेटा नहीं मिला।'
  if (status === 409) return 'यह रिकॉर्ड पहले से मौजूद है।'
  return 'कुछ समस्या हुई। कृपया दोबारा कोशिश करें।'
}

export async function apiRequest(path, { method = 'GET', body, params } = {}) {
  let url = `${BASE}/api${path}`
  if (params) {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v)
    })
    const s = qs.toString()
    if (s) url += `?${s}`
  }

  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('नेटवर्क समस्या हुई। कृपया इंटरनेट कनेक्शन जाँचें।')
  }

  let data = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const retryAfter = Number(data?.retryAfter) || Number(res.headers.get('Retry-After')) || 0
    const msg = (data && (data.message || data.error)) || friendlyMessage(res.status, retryAfter)
    // Only treat 401 as an expired session when we actually sent a token.
    // A 401 from login/register (e.g. suspended account) must surface its
    // real message instead of wiping storage and bouncing the user.
    if (res.status === 401 && token) {
      redirectToLogin()
    }
    throw new Error(msg)
  }

  return data
}

export { redirectToLogin }