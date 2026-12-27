export const ORDER_STATUSES = [
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'en_proceso', label: 'En proceso' },
  { id: 'listo', label: 'Listo para entrega' },
  { id: 'entregado', label: 'Entregado' },
  { id: 'cancelado', label: 'Cancelado' }
];

export const ROLE_LABELS = { admin: 'Administrador', gestor: 'Gestor' };

export const MODEL_LABELS = {
  mug: 'Mug 3D',
  frame: 'Cuadro 3D',
  photo: 'Fotografía 3D',
  hoodie: 'Buzo 3D',
  sticker: 'Calcomanía 3D',
  moto: 'Diseño para moto 3D',
  relief: 'Diseño 3D'
};

export const CATEGORY_ICONS = ['mug', 'hoodie', 'photo', 'sticker', 'moto', 'frame', 'cube', 'sparkles'];

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0
});

export function fmtCOP(value) {
  const n = Number(value);
  return copFormatter.format(Number.isFinite(n) ? n : 0).replace(/\u00a0/g, ' ');
}

export function fmtDate(value, { time = false } = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit', month: 'short', year: 'numeric',
    ...(time ? { hour: '2-digit', minute: '2-digit' } : {})
  }).format(date).replace(/\./g, '');
}

export function relativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diff = Date.now() - date.getTime();
  if (diff < 0) return fmtDate(value, { time: true });
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Hace un momento';
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Hace ${days} d`;
  return fmtDate(value, { time: true });
}

export function orderStatusLabel(id) {
  return (ORDER_STATUSES.find((s) => s.id === id) || { label: id }).label;
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return 'MG';
  return parts.map((part) => part[0]).join('').toUpperCase();
}

export function plural(count, singular, pluralForm) {
  const n = Number(count) || 0;
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

export function stockInfo(stock) {
  const n = Math.max(0, Number(stock) || 0);
  if (n === 0) return { tone: 'danger', label: 'Agotado' };
  if (n <= 3) return { tone: 'warning', label: `Últimas ${n} unidades` };
  return { tone: 'ok', label: `${n} disponibles` };
}

export function debounce(fn, wait = 300) {
  let timer = null;
  const wrapped = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(timer);
  return wrapped;
}

export function parseHash() {
  const raw = decodeURI(location.hash.replace(/^#/, '')) || '/';
  const queryIndex = raw.indexOf('?');
  const pathPart = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
  const queryPart = queryIndex >= 0 ? raw.slice(queryIndex + 1) : '';
  const params = {};
  new URLSearchParams(queryPart).forEach((value, key) => { params[key] = value; });
  let path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return { path: path || '/', params, raw };
}

export function safeNext(next, fallback = '/panel') {
  if (typeof next !== 'string' || !next) return fallback;
  const value = next.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  if (!/^\/[A-Za-z0-9\-_/]*(\?[A-Za-z0-9\-_=&%.]*)?$/.test(value)) return fallback;
  return value;
}

export function trapFocus(event, container) {
  if (event.key !== 'Tab' || !container) return;
  const focusables = [...container.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!focusables.length) {
    event.preventDefault();
    container.focus?.();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
}

export function setFormAlert(form, message) {
  if (!form) return;
  const alert = form.querySelector('.form-alert');
  if (!alert) return;
  alert.textContent = message || '';
  alert.hidden = !message;
  if (message) alert.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

export function setBusy(button, busy, busyText = 'Procesando…') {
  if (!button) return;
  if (busy) {
    if (button.dataset.originalHtml === undefined) button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.classList.add('is-loading');
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${esc(busyText)}</span>`;
  } else {
    button.disabled = false;
    button.classList.remove('is-loading');
    if (button.dataset.originalHtml !== undefined) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }
}

export function formValues(form) {
  const data = {};
  const fd = new FormData(form);
  for (const [key, value] of fd.entries()) data[key] = typeof value === 'string' ? value.trim() : value;
  return data;
}
