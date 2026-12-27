import { api } from './api.js';
import { store } from './store.js';
import { icon } from './icons.js';
import { esc, MODEL_LABELS, ORDER_STATUSES } from './utils.js';

export const CATEGORY_ICON_OPTIONS = [
  { id: 'mug', label: 'Taza / Mug' },
  { id: 'hoodie', label: 'Buzo / Hoodie' },
  { id: 'photo', label: 'Fotografía' },
  { id: 'sticker', label: 'Calcomanía / Sticker' },
  { id: 'moto', label: 'Diseño para moto' },
  { id: 'frame', label: 'Cuadro / Marco' },
  { id: 'cube', label: 'Pieza 3D' },
  { id: 'sparkles', label: 'Destellos / Especial' }
];

export const MODEL_TYPE_OPTIONS = Object.entries(MODEL_LABELS).map(([id, label]) => ({ id, label }));

export const ACTIVITY_GROUPS = [
  { id: 'all', label: 'Todas las acciones' },
  { id: 'access', label: 'Accesos y sesiones' },
  { id: 'product', label: 'Productos' },
  { id: 'category', label: 'Categorías' },
  { id: 'order', label: 'Pedidos' },
  { id: 'user', label: 'Usuarios' },
  { id: 'security', label: 'Seguridad y preferencias' }
];

const ACTIVITY_META = {
  login: { iconName: 'logIn', tone: 'var(--success)', label: 'Inicio de sesión' },
  login_failed: { iconName: 'alertTriangle', tone: 'var(--danger)', label: 'Intento de inicio fallido' },
  login_locked: { iconName: 'lock', tone: 'var(--warning)', label: 'Cuenta bloqueada temporalmente' },
  logout: { iconName: 'logOut', tone: 'var(--info)', label: 'Cierre de sesión' },
  'product.create': { iconName: 'plus', tone: 'var(--success)', label: 'Producto creado' },
  'product.update': { iconName: 'edit', tone: 'var(--accent)', label: 'Producto actualizado' },
  'product.archive': { iconName: 'archive', tone: 'var(--warning)', label: 'Producto archivado' },
  'product.restore': { iconName: 'restore', tone: 'var(--success)', label: 'Producto restaurado' },
  'category.create': { iconName: 'plus', tone: 'var(--success)', label: 'Categoría creada' },
  'category.update': { iconName: 'edit', tone: 'var(--accent)', label: 'Categoría actualizada' },
  'category.delete': { iconName: 'trash', tone: 'var(--danger)', label: 'Categoría eliminada' },
  'order.create': { iconName: 'receipt', tone: 'var(--accent)', label: 'Cotización registrada' },
  'order.status': { iconName: 'truck', tone: 'var(--info)', label: 'Estado de pedido actualizado' },
  'user.create': { iconName: 'plus', tone: 'var(--success)', label: 'Usuario creado' },
  'user.update': { iconName: 'edit', tone: 'var(--accent)', label: 'Usuario actualizado' },
  'user.delete': { iconName: 'trash', tone: 'var(--danger)', label: 'Usuario eliminado' },
  'password.change': { iconName: 'lock', tone: 'var(--warning)', label: 'Contraseña actualizada' },
  'preferences.update': { iconName: 'palette', tone: 'var(--info)', label: 'Preferencias actualizadas' }
};

export function activityMeta(action, entity = '') {
  if (ACTIVITY_META[action]) return ACTIVITY_META[action];
  const prefix = String(action || '').split('.')[0];
  const icons = { product: 'box', category: 'layers', order: 'clipboard', user: 'users' };
  return {
    iconName: icons[prefix] || 'activity',
    tone: 'var(--accent)',
    label: action ? String(action).replace(/[._]/g, ' ') : 'Actividad'
  };
}

export function activityGroup(action) {
  const value = String(action || '');
  if (['login', 'login_failed', 'login_locked', 'logout'].includes(value)) return 'access';
  if (value === 'password.change' || value === 'preferences.update') return 'security';
  if (value.startsWith('product.')) return 'product';
  if (value.startsWith('category.')) return 'category';
  if (value.startsWith('order.')) return 'order';
  if (value.startsWith('user.')) return 'user';
  return 'other';
}

export function entityLabel(entity) {
  return ({ product: 'Producto', category: 'Categoría', order: 'Pedido', user: 'Usuario' })[entity] || entity || '—';
}

export function statusOptions(selected = '') {
  return ORDER_STATUSES.map((status) => (
    `<option value="${esc(status.id)}" ${status.id === selected ? 'selected' : ''}>${esc(status.label)}</option>`
  )).join('');
}

export async function refreshCategories({ notify = true } = {}) {
  const res = await api.get('/categories');
  store.categories = Array.isArray(res.items) ? res.items : [];
  if (notify) {
    window.dispatchEvent(new CustomEvent('mania:categories-changed', { detail: { categories: store.categories } }));
  }
  return store.categories;
}

export function tableLoadingRow(colspan, text = 'Cargando información…') {
  return `<tr><td colspan="${colspan}" class="table-empty"><span class="spinner" aria-hidden="true"></span> ${esc(text)}</td></tr>`;
}

export function tableEmptyRow(colspan, text = 'No hay registros para mostrar.') {
  return `<tr><td colspan="${colspan}" class="table-empty">${esc(text)}</td></tr>`;
}

export function renderPageError(container, error, onRetry, { title = 'No pudimos cargar la información' } = {}) {
  container.innerHTML = `
    <div class="admin-error" role="alert">
      <span class="empty-icon">${icon('alertTriangle', 26)}</span>
      <h2>${esc(title)}</h2>
      <p>${esc((error && error.message) || 'Ocurrió un problema de conexión con el servidor local.')}</p>
      <button type="button" class="btn btn-primary" data-retry>${icon('reset', 16)}<span>Reintentar</span></button>
    </div>`;
  const retry = container.querySelector('[data-retry]');
  if (retry) retry.addEventListener('click', () => { onRetry(); });
}
