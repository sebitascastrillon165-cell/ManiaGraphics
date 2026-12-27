import { api, getToken, clearSession } from './api.js';
import { store, setUser, isStaff, notifyAuthChanged } from './store.js';
import { icon } from './icons.js';
import { emptyState } from './ui.js';
import { esc, initials, parseHash, safeNext } from './utils.js';
import { closeAllModals } from './modal.js';
import { openProductModal } from './product-modal.js';
import { initA11y, hydrateFromUser, handleLogout, openPanel } from './a11y.js';
import { SwitchAlert } from './alerts.js';
import { navigate } from './navigate.js';
import { renderHome } from './home.js';
import { renderCategorias, renderProceso, renderNotFound } from './pages.js';
import { renderCatalog } from './catalog.js';
import { renderLogin, renderPerfil, confirmLogout } from './auth.js';
import { renderAdmin } from './admin.js';

const NAV_ITEMS = [
  { href: '#/', label: 'Inicio', match: (path) => path === '/' },
  { href: '#/catalogo', label: 'Catálogo', match: (path) => path === '/catalogo' || path.startsWith('/categoria/') },
  { href: '#/categorias', label: 'Categorías', match: (path) => path === '/categorias' },
  { href: '#/proceso', label: 'Proceso', match: (path) => path === '/proceso' }
];

const TITLES = {
  '/': 'Manía Graphics · Diseño y personalización en 3D',
  '/catalogo': 'Catálogo · Manía Graphics',
  '/categorias': 'Categorías · Manía Graphics',
  '/proceso': 'Nuestro proceso · Manía Graphics',
  '/login': 'Iniciar sesión · Manía Graphics',
  '/perfil': 'Mi perfil · Manía Graphics',
  '/panel': 'Panel de gestión · Manía Graphics'
};

let routeController = null;
let sessionAlertOpen = false;

function isImmersive(path) {
  return path === '/login' || path === '/panel' || path.startsWith('/panel/');
}

function isProtected(path) {
  return path === '/perfil' || path === '/panel' || path.startsWith('/panel/');
}

function desktopActionsHtml() {
  const user = store.user;
  if (!user) {
    return `
      <a class="btn btn-ghost btn-sm" href="#/login">${icon('logIn', 16)}<span>Iniciar sesión</span></a>
      <a class="btn btn-primary btn-sm" href="#/catalogo">${icon('sparkles', 16)}<span>Cotizar</span></a>`;
  }
  return `
    <a class="user-chip" href="#/perfil" title="Mi perfil" aria-label="Mi perfil, ${esc(user.name)}">
      <span class="avatar">${esc(initials(user.name))}</span><span>${esc(user.name)}</span>
    </a>
    ${isStaff(user) ? `<a class="btn btn-primary btn-sm" href="#/panel">${icon('dashboard', 16)}<span>Panel</span></a>` : ''}
    <button type="button" class="icon-btn" data-action="logout" aria-label="Cerrar sesión" title="Cerrar sesión">
      ${icon('logOut', 18)}
    </button>`;
}

function mobileActionsHtml() {
  const user = store.user;
  if (!user) {
    return `
      <a class="btn btn-primary btn-sm" href="#/login">${icon('logIn', 16)}<span>Iniciar sesión</span></a>
      <a class="btn btn-ghost btn-sm" href="#/catalogo">${icon('bag', 16)}<span>Explorar catálogo</span></a>`;
  }
  return `
    <a class="user-chip" href="#/perfil" title="Mi perfil">
      <span class="avatar">${esc(initials(user.name))}</span><span>${esc(user.name)}</span>
    </a>
    ${isStaff(user) ? `<a class="btn btn-primary btn-sm" href="#/panel">${icon('dashboard', 16)}<span>Panel</span></a>` : ''}
    <button type="button" class="btn btn-ghost btn-sm" data-action="logout">${icon('logOut', 16)}<span>Cerrar sesión</span></button>`;
}

function renderHeader(path = parseHash().path) {
  const header = document.getElementById('site-header');
  if (!header) return;
  const links = NAV_ITEMS.map((item) => {
    const active = item.match(path);
    return `<a class="nav-link ${active ? 'is-active' : ''}" href="${item.href}" ${active ? 'aria-current="page"' : ''}>${esc(item.label)}</a>`;
  }).join('');
  header.innerHTML = `
    <div class="container header-inner">
      <a class="brand" href="#/" aria-label="Manía Graphics, ir al inicio">
        <img class="brand-logo" src="/assets/brand/logo-192.png" alt="">
        <span class="brand-text"><strong>Manía Graphics</strong><small>Diseño y personalización 3D</small></span>
      </a>
      <nav class="main-nav" aria-label="Navegación principal">${links}</nav>
      <div class="header-actions">${desktopActionsHtml()}</div>
      <button type="button" class="icon-btn nav-toggle" id="nav-toggle" aria-label="Abrir menú"
        aria-expanded="false" aria-controls="mobile-menu">${icon('menu', 22)}</button>
    </div>
    <div class="mobile-menu" id="mobile-menu" hidden>
      <nav aria-label="Navegación móvil" style="display:grid;gap:0.2rem;">${links}</nav>
      <div class="mobile-menu-actions">${mobileActionsHtml()}</div>
    </div>`;
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;
  const categories = store.categories.slice(0, 7);
  const categoryLinks = categories.length
    ? categories.map((category) => `<li><a href="#/categoria/${esc(category.slug)}">${esc(category.name)}</a></li>`).join('')
    : '<li><a href="#/categorias">Explorar categorías</a></li>';
  const year = new Date().getFullYear();
  footer.innerHTML = `
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand" href="#/">
          <img class="brand-logo" src="/assets/brand/logo-192.png" alt="">
          <span class="brand-text"><strong>Manía Graphics</strong><small>Estudio de personalización</small></span>
        </a>
        <p>Convertimos tus ideas en mugs, buzos, fotografías, calcomanías, cuadros, diseños para moto y piezas 3D hechas a tu medida.</p>
      </div>
      <div class="footer-col">
        <h3>Explorar</h3>
        <ul>
          <li><a href="#/">Inicio</a></li>
          <li><a href="#/catalogo">Catálogo</a></li>
          <li><a href="#/categorias">Categorías</a></li>
          <li><a href="#/proceso">Nuestro proceso</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>Categorías</h3>
        <ul>${categoryLinks}</ul>
      </div>
      <div class="footer-col">
        <h3>Contacto</h3>
        <ul class="footer-contact">
          <li>${icon('mail', 17)}<a href="mailto:hola@maniagraphics.com">hola@maniagraphics.com</a></li>
          <li>${icon('message', 17)}<span>Atención personalizada por WhatsApp y correo</span></li>
          <li>${icon('mapPin', 17)}<span>Entregas y envíos coordinados en Colombia</span></li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${year} Manía Graphics. Hecho con dedicación para ideas únicas.</span>
      <button type="button" class="footer-a11y-link" data-action="open-a11y">
        ${icon('accessibility', 16)}<span>Apariencia y accesibilidad</span>
      </button>
    </div>`;
}

function closeMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  const button = document.getElementById('nav-toggle');
  if (!menu || !button) return;
  menu.hidden = true;
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', 'Abrir menú');
}

function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  const button = document.getElementById('nav-toggle');
  if (!menu || !button) return;
  const open = menu.hidden;
  menu.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  button.innerHTML = icon(open ? 'close' : 'menu', 22);
}

async function loadCategories() {
  try {
    const res = await api.get('/categories', { auth: false });
    store.categories = Array.isArray(res.items) ? res.items : [];
  } catch (_) {
    if (!Array.isArray(store.categories)) store.categories = [];
  }
}

async function restoreSession() {
  if (!getToken()) {
    if (store.user) {
      clearSession();
      setUser(null, { persist: false });
    }
    return;
  }
  try {
    const res = await api.get('/auth/me');
    const user = res && res.user;
    if (!user) {
      clearSession();
      setUser(null, { persist: false });
      return;
    }
    setUser(user);
    try { await hydrateFromUser(user); } catch (_) { /* preferencias locales siguen vigentes */ }
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      setUser(null, { persist: false });
    }
  }
}

async function handleSessionExpired(event) {
  clearSession();
  setUser(null, { persist: false });
  handleLogout();
  notifyAuthChanged();
  closeAllModals();
  if (sessionAlertOpen) return;
  sessionAlertOpen = true;
  try {
    await SwitchAlert.warning(
      'Tu sesión terminó',
      (event && event.detail && event.detail.message) || 'Por seguridad, vuelve a iniciar sesión para continuar.'
    );
  } finally {
    sessionAlertOpen = false;
  }
  const current = parseHash();
  if (current.path === '/login') {
    renderHeader(current.path);
    return;
  }
  if (isProtected(current.path)) {
    navigate(`/login?next=${encodeURIComponent(current.raw)}`, { replace: true });
    return;
  }
  renderHeader(current.path);
}

function setTitle(path) {
  if (path.startsWith('/categoria/')) {
    const slug = path.slice('/categoria/'.length);
    const category = store.categories.find((item) => item.slug === slug);
    document.title = category
      ? `${category.name} · Catálogo · Manía Graphics`
      : TITLES['/catalogo'];
    return;
  }
  if (path === '/panel' || path.startsWith('/panel/')) {
    document.title = TITLES['/panel'];
    return;
  }
  document.title = TITLES[path] || 'Página no encontrada · Manía Graphics';
}

async function route({ initial = false } = {}) {
  const { path, params, raw } = parseHash();
  const header = document.getElementById('site-header');
  const footer = document.getElementById('site-footer');
  const main = document.getElementById('main-content');
  if (!main || !header || !footer) return;

  closeMobileMenu();

  if (path === '/login' && store.user) {
    const defaultNext = isStaff() ? '/panel' : '/perfil';
    navigate(safeNext(params.next, defaultNext), { replace: true });
    return;
  }
  if (path === '/perfil' && !store.user) {
    navigate(`/login?next=${encodeURIComponent(raw)}`, { replace: true });
    return;
  }
  if ((path === '/panel' || path.startsWith('/panel/')) && !store.user) {
    navigate(`/login?next=${encodeURIComponent(raw)}`, { replace: true });
    return;
  }
  if ((path === '/panel' || path.startsWith('/panel/')) && !isStaff()) {
    SwitchAlert.warning('Acceso restringido', 'Tu cuenta no tiene permisos para acceder al panel de gestión.');
    navigate('/perfil', { replace: true });
    return;
  }

  if (routeController) routeController.abort();
  routeController = new AbortController();
  const { signal } = routeController;

  closeAllModals();
  const immersive = isImmersive(path);
  header.hidden = immersive;
  footer.hidden = immersive;
  renderHeader(path);
  if (!immersive) renderFooter();

  const view = document.createElement('div');
  view.className = 'route-view';
  main.replaceChildren(view);
  setTitle(path);

  try {
    if (path === '/') {
      renderHome(view);
    } else if (path === '/catalogo') {
      await renderCatalog(view, { params });
    } else if (path.startsWith('/categoria/')) {
      const slug = path.slice('/categoria/'.length);
      await renderCatalog(view, { slug, params });
    } else if (path === '/categorias') {
      renderCategorias(view);
    } else if (path === '/proceso') {
      renderProceso(view);
    } else if (path === '/login') {
      renderLogin(view, { next: typeof params.next === 'string' ? params.next : '' });
    } else if (path === '/perfil') {
      renderPerfil(view);
    } else if (path === '/panel' || path.startsWith('/panel/')) {
      const section = path === '/panel' ? 'resumen' : path.slice('/panel/'.length);
      await renderAdmin(view, {
        section,
        params,
        user: store.user,
        signal,
        navigate
      });
    } else {
      renderNotFound(view);
    }
  } catch (error) {
    if (!view.isConnected) return;
    if (error && error.sessionExpired) return;
    view.innerHTML = `
      <section class="section">
        <div class="container">
          ${emptyState({
            iconName: 'alertTriangle',
            title: 'No pudimos mostrar esta página',
            text: (error && error.message) || 'Ocurrió un problema inesperado. Intenta recargar la vista.',
            actionHtml: `<a class="btn btn-primary" href="#/">${icon('chevronLeft', 16)} Volver al inicio</a>`
          })}
        </div>
      </section>`;
  }

  if (!view.isConnected) return;
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  if (!initial) {
    try { main.focus({ preventScroll: true }); } catch (_) { main.focus(); }
  }
}

function bindGlobalEvents() {
  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('#nav-toggle');
    if (toggle) {
      toggleMobileMenu();
      return;
    }
    if (event.target.closest('#mobile-menu a')) {
      closeMobileMenu();
    }
    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    if (action === 'view-product') {
      event.preventDefault();
      const id = actionEl.dataset.id;
      if (id) openProductModal(id);
      return;
    }
    if (action === 'logout') {
      event.preventDefault();
      closeMobileMenu();
      confirmLogout();
      return;
    }
    if (action === 'open-a11y') {
      event.preventDefault();
      openPanel();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const menu = document.getElementById('mobile-menu');
    if (menu && !menu.hidden) {
      closeMobileMenu();
      const toggle = document.getElementById('nav-toggle');
      if (toggle) toggle.focus({ preventScroll: true });
    }
  });

  const skipLink = document.getElementById('skip-link');
  if (skipLink) {
    skipLink.addEventListener('click', () => {
      const main = document.getElementById('main-content');
      if (!main) return;
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: 'start' });
    });
  }
}

async function boot() {
  initA11y();
  bindGlobalEvents();
  await Promise.allSettled([loadCategories(), restoreSession()]);

  window.addEventListener('hashchange', () => { route(); });
  window.addEventListener('mania:auth-changed', () => { renderHeader(); });
  window.addEventListener('mania:categories-changed', () => { renderFooter(); });
  window.addEventListener('mania:session-expired', (event) => { handleSessionExpired(event); });

  await route({ initial: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { boot(); }, { once: true });
} else {
  boot();
}
