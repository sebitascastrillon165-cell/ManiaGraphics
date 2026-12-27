import { store, isAdmin, isStaff } from './store.js';
import { icon } from './icons.js';
import { emptyState } from './ui.js';
import { confirmLogout } from './auth.js';
import { openPanel } from './a11y.js';
import { esc, initials, ROLE_LABELS } from './utils.js';
import { renderPageError } from './admin-helpers.js';
import { renderOverview } from './admin-overview.js';
import { renderProducts } from './admin-products.js';
import { renderCategories } from './admin-categories.js';
import { renderOrders } from './admin-orders.js';
import { renderUsers } from './admin-users.js';
import { renderActivity } from './admin-activity.js';

const SECTIONS = {
  resumen: { label: 'Resumen', eyebrow: 'Panel', title: 'Resumen general', iconName: 'dashboard', render: renderOverview },
  productos: { label: 'Productos', eyebrow: 'Catálogo', title: 'Productos', iconName: 'box', render: renderProducts },
  categorias: { label: 'Categorías', eyebrow: 'Catálogo', title: 'Categorías', iconName: 'layers', render: renderCategories },
  pedidos: { label: 'Pedidos', eyebrow: 'Catálogo', title: 'Pedidos y cotizaciones', iconName: 'clipboard', render: renderOrders },
  usuarios: { label: 'Usuarios', eyebrow: 'Administración', title: 'Usuarios', iconName: 'users', render: renderUsers, adminOnly: true },
  actividad: { label: 'Actividad', eyebrow: 'Administración', title: 'Historial de actividad', iconName: 'activity', render: renderActivity }
};

const NAV_GROUPS = [
  { label: 'General', items: ['resumen'] },
  { label: 'Catálogo y pedidos', items: ['productos', 'categorias', 'pedidos'] },
  { label: 'Administración', items: ['usuarios', 'actividad'] }
];

function navHtml(activeSection, admin) {
  return NAV_GROUPS.map((group) => {
    const items = group.items.filter((id) => !SECTIONS[id].adminOnly || admin);
    if (!items.length) return '';
    return `
      <span class="admin-nav-label">${esc(group.label)}</span>
      ${items.map((id) => {
        const meta = SECTIONS[id];
        const active = id === activeSection;
        const href = id === 'resumen' ? '#/panel' : `#/panel/${id}`;
        return `
          <a class="admin-nav-link ${active ? 'is-active' : ''}" href="${href}" ${active ? 'aria-current="page"' : ''}>
            ${icon(meta.iconName, 18)}<span>${esc(meta.label)}</span>
          </a>`;
      }).join('')}`;
  }).join('');
}

export async function renderAdmin(main, ctx = {}) {
  const user = ctx.user || store.user;
  if (!user || !isStaff(user)) {
    window.location.hash = '#/login';
    return;
  }
  const admin = isAdmin(user);
  const section = Object.prototype.hasOwnProperty.call(SECTIONS, ctx.section) ? ctx.section : (ctx.section ? null : 'resumen');
  const signal = ctx.signal;
  const eventOptions = signal ? { signal } : undefined;

  const shell = document.createElement('div');
  shell.className = 'admin-shell';
  const isKnown = Boolean(section);
  const isForbidden = isKnown && SECTIONS[section].adminOnly && !admin;
  const meta = isKnown ? SECTIONS[section] : null;
  const roleLabel = ROLE_LABELS[user.role] || user.role;

  shell.innerHTML = `
    <aside class="admin-sidebar" id="admin-sidebar" aria-label="Navegación del panel">
      <div class="admin-brand">
        <a href="#/panel" aria-label="Manía Graphics, resumen del panel" style="display:flex;align-items:center;gap:0.65rem;min-width:0;color:inherit;text-decoration:none;">
          <img src="/assets/brand/logo-192.png" alt="">
          <span class="admin-brand-text"><strong>Manía Graphics</strong><small>Panel de gestión</small></span>
        </a>
        <button type="button" class="icon-btn admin-sidebar-close" id="admin-sidebar-close" aria-label="Cerrar menú del panel">
          ${icon('close', 18)}
        </button>
      </div>
      <nav class="admin-nav" aria-label="Secciones del panel">
        ${navHtml(isKnown ? section : '', admin)}
      </nav>
      <div class="admin-sidebar-foot">
        <a class="admin-site-link" href="#/">${icon('external', 16)}<span>Ver sitio público</span></a>
        <div class="admin-user">
          <span class="avatar" id="admin-user-avatar">${esc(initials(user.name))}</span>
          <span class="admin-user-text">
            <strong id="admin-user-name">${esc(user.name)}</strong>
            <small id="admin-user-role">${esc(roleLabel)} · ${esc(user.email)}</small>
          </span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="admin-logout">
          ${icon('logOut', 16)}<span>Cerrar sesión</span>
        </button>
      </div>
    </aside>

    <div class="admin-overlay" id="admin-overlay" hidden></div>

    <div class="admin-main">
      <header class="admin-topbar">
        <button type="button" class="icon-btn admin-menu-btn" id="admin-menu-btn"
          aria-label="Abrir menú del panel" aria-controls="admin-sidebar" aria-expanded="false">
          ${icon('menu', 20)}
        </button>
        <div class="admin-topbar-title">
          <span class="admin-topbar-eyebrow">${esc(meta ? meta.eyebrow : 'Panel')}</span>
          <h1>${esc(meta ? meta.title : isForbidden ? 'Acceso restringido' : 'Sección no encontrada')}</h1>
        </div>
        <div class="admin-topbar-actions">
          <a class="icon-btn" href="#/" aria-label="Ver sitio público" title="Ver sitio público">${icon('external', 18)}</a>
          <a class="icon-btn" href="#/perfil" aria-label="Mi perfil" title="Mi perfil">${icon('user', 18)}</a>
          <button type="button" class="icon-btn" id="admin-topbar-a11y" aria-label="Abrir panel de accesibilidad y apariencia" title="Accesibilidad y apariencia">
            ${icon('accessibility', 18)}
          </button>
        </div>
      </header>
      <div class="admin-content" id="admin-content" aria-live="polite"></div>
    </div>`;

  main.replaceChildren(shell);

  const content = shell.querySelector('#admin-content');
  const sidebar = shell.querySelector('#admin-sidebar');
  const overlay = shell.querySelector('#admin-overlay');
  const menuButton = shell.querySelector('#admin-menu-btn');
  const closeButton = shell.querySelector('#admin-sidebar-close');
  const logoutButton = shell.querySelector('#admin-logout');

  if (meta) document.title = `${meta.title} · Panel · Manía Graphics`;

  function openSidebar() {
    sidebar.classList.add('is-open');
    overlay.hidden = false;
    requestAnimationFrame(() => {
      overlay.classList.add('is-visible');
      closeButton.focus({ preventScroll: true });
    });
    menuButton.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar({ restoreFocus = false } = {}) {
    const wasOpen = sidebar.classList.contains('is-open');
    sidebar.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    overlay.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    if (wasOpen && restoreFocus) menuButton.focus({ preventScroll: true });
  }

  menuButton.addEventListener('click', () => {
    if (sidebar.classList.contains('is-open')) closeSidebar({ restoreFocus: true });
    else openSidebar();
  });
  closeButton.addEventListener('click', () => closeSidebar({ restoreFocus: true }));
  overlay.addEventListener('click', () => closeSidebar({ restoreFocus: true }));
  sidebar.querySelectorAll('.admin-nav-link').forEach((link) => {
    link.addEventListener('click', () => closeSidebar());
  });
  logoutButton.addEventListener('click', () => { confirmLogout(); });
  shell.querySelector('#admin-topbar-a11y').addEventListener('click', () => { openPanel(); });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
      closeSidebar({ restoreFocus: true });
    }
  }, eventOptions);

  window.addEventListener('mania:auth-changed', () => {
    const current = store.user;
    if (!current || !isStaff(current)) return;
    const avatar = shell.querySelector('#admin-user-avatar');
    const name = shell.querySelector('#admin-user-name');
    const role = shell.querySelector('#admin-user-role');
    if (avatar) avatar.textContent = initials(current.name);
    if (name) name.textContent = current.name;
    if (role) role.textContent = `${ROLE_LABELS[current.role] || current.role} · ${current.email}`;
  }, eventOptions);

  async function mountSection() {
    if (!meta) {
      content.innerHTML = emptyState({
        iconName: isForbidden ? 'lock' : 'search',
        title: isForbidden ? 'No tienes permisos para esta sección' : 'No encontramos esa sección del panel',
        text: isForbidden
          ? 'Solo las cuentas con rol de administrador pueden gestionar usuarios. Si necesitas acceso, pide a un administrador que actualice tu rol.'
          : 'La dirección puede haber cambiado o estar incompleta. Regresa al resumen para continuar gestionando Manía Graphics.',
        actionHtml: `<a class="btn btn-primary" href="#/panel">${icon('dashboard', 16)} Volver al resumen</a>`
      });
      return;
    }

    content.setAttribute('aria-busy', 'true');
    content.innerHTML = `<div class="admin-loading"><span class="spinner" aria-hidden="true"></span> Cargando ${esc(meta.title.toLowerCase())}…</div>`;
    try {
      await meta.render(content, {
        user,
        isAdmin: admin,
        isStaff: true,
        params: ctx.params || {},
        navigate: ctx.navigate,
        signal
      });
    } catch (error) {
      if (!content.isConnected) return;
      if (error && error.sessionExpired) return;
      renderPageError(content, error, mountSection, {
        title: `No pudimos cargar ${meta.title.toLowerCase()}`
      });
    } finally {
      if (content.isConnected) content.removeAttribute('aria-busy');
    }
  }

  await mountSection();
}
