const TOKEN_KEY = 'mania.token';
const USER_KEY = 'mania.user';
let memoryToken = null;

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || memoryToken; } catch (_) { return memoryToken; }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) { return null; }
}

export function saveUser(user) {
  try {
    const local = localStorage.getItem(TOKEN_KEY);
    const session = sessionStorage.getItem(TOKEN_KEY);
    const store = local ? localStorage : session ? sessionStorage : localStorage;
    if (user) store.setItem(USER_KEY, JSON.stringify(user));
  } catch (_) { /* almacenamiento no disponible */ }
}

export function setSession({ token, user, remember = false }) {
  clearSession();
  const store = remember ? localStorage : sessionStorage;
  try {
    store.setItem(TOKEN_KEY, token);
    store.setItem(USER_KEY, JSON.stringify(user));
  } catch (_) { /* almacenamiento no disponible */ }
  memoryToken = token;
}

export function clearSession() {
  memoryToken = null;
  try {
    localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(USER_KEY);
  } catch (_) { /* almacenamiento no disponible */ }
}

async function request(path, { method = 'GET', body, auth = true, form = false, headers: extra = {} } = {}) {
  const headers = { Accept: 'application/json', ...extra };
  let payload;
  if (form) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload });
  } catch (_) {
    const err = new Error('No se pudo conectar con el servidor. Verifica que Manía Graphics esté en ejecución.');
    err.status = 0; err.code = 'NETWORK_ERROR';
    throw err;
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = { error: text || 'Respuesta no válida del servidor' }; }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Error ${res.status}`);
    err.status = res.status;
    err.code = data && data.code;
    err.details = data && data.details;
    if (res.status === 401 && token && ['TOKEN_EXPIRED', 'INVALID_TOKEN', 'ACCOUNT_DISABLED'].includes(err.code)) {
      err.sessionExpired = true;
      window.dispatchEvent(new CustomEvent('mania:session-expired', { detail: { code: err.code, message: err.message } }));
    }
    throw err;
  }
  return data;
}

export const api = {
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
  upload: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return request('/uploads', { method: 'POST', body: fd, form: true });
  }
};
