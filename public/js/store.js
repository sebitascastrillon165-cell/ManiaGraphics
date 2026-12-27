import { getStoredUser, saveUser } from './api.js';

export const store = {
  user: getStoredUser(),
  categories: [],
  meta: null
};

export function setUser(user, { persist = true } = {}) {
  store.user = user || null;
  if (user && persist) saveUser(user);
}

export function isStaff(user = store.user) {
  return Boolean(user && ['admin', 'gestor'].includes(user.role));
}

export function isAdmin(user = store.user) {
  return Boolean(user && user.role === 'admin');
}

export function getCategory(key) {
  return store.categories.find((c) => c.slug === key || String(c.id) === String(key)) || null;
}

export function notifyAuthChanged() {
  window.dispatchEvent(new CustomEvent('mania:auth-changed'));
}
