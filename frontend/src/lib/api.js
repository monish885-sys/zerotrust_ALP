const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function getContextHeaders() {
  const attackActive = localStorage.getItem('simulateAttackActive') === 'true';
  const deviceId = attackActive
    ? (localStorage.getItem('simulateAttackDeviceId') || 'fake-fingerprint-attack')
    : (localStorage.getItem('deviceId') || '');
  const screenResolution = localStorage.getItem('screenResolution') || '';
  return {
    'Content-Type': 'application/json',
    'X-Device-Id': deviceId,
    'X-Screen-Resolution': screenResolution,
  };
}

export async function apiRequest(method, path, body = null, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const headers = {
    ...getContextHeaders(),
    ...(options.headers || {}),
  };
  const token = options.token ?? getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const config = { method, headers };
  if (body && method !== 'GET') config.body = JSON.stringify(body);
  let res;
  try {
    res = await fetch(url, config);
  } catch (err) {
    const message = err.message || 'Network error';
    return { ok: false, status: 0, data: { error: message.includes('fetch') ? 'Cannot reach server. Is the backend running?' : message } };
  }
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export const api = {
  login: (email, password, contextHeaders) =>
    apiRequest('POST', '/auth/login', { email, password }, { headers: contextHeaders }),
  register: (email, password, fullName, contextHeaders) =>
    apiRequest('POST', '/auth/register', { email, password, fullName }, { headers: contextHeaders }),
  balance: () => apiRequest('GET', '/balance'),
  profile: () => apiRequest('GET', '/profile'),
  transfer: (amount, toEmail) => apiRequest('POST', '/transfer-funds', { amount, toEmail }),
};
