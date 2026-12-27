import { api } from './api.js';
import { store } from './store.js';
import { icon, categoryIcon } from './icons.js';
import { productCard, skeletonCards, emptyState } from './ui.js';
import { esc, debounce, plural } from './utils.js';

const SORTS = [
  { id: 'recent', label: 'Más recientes' },
  { id: 'featured', label: 'Destacados primero' },
  { id: 'price_asc', label: 'Precio: menor a mayor' },
  { id: 'price_desc', label: 'Precio: mayor a menor' },
  { id: 'name_asc', label: 'Nombre: A a Z' }
];

const LIMIT = 12;

const state = {
  lockedSlug: null,
  lockedCategory: null,
  category: '',
  search: '',
  sort: 'recent',
  items: [],
  total: 0,
  requestId: 0,
  root: null,
  main: null,
  debouncedSearch: null
};

function syncUrl() {
  const params = new URLSearchParams();
  if (!state.lockedSlug && state.category) params.set('categoria', state.category);
  if (state.search.trim()) params.set('q', state.search.trim());
  if (state.sort !== 'recent') params.set('sort', state.sort);
  const base = state.lockedSlug ? `#/categoria/${state.lockedSlug}` : '#/catalogo';
  const query = params.toString();
  try { history.replaceState(null, '', query ? `${base}?${query}` : base); } catch (_) { /* navegador sin historial */ }
}

function updateClear(root) {
  const button = root.querySelector('#catalog-clear');
  if (!button) return;
  const active = Boolean(state.search.trim() || state.sort !== 'recent' || (!state.lockedSlug && state.category));
  button.hidden = !active;
}

function updateChips(root) {
  root.querySelectorAll('[data-category]').forEach((chip) => {
    const active = String(chip.dataset.category || '') === String(state.category || '');
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', String(active));
  });
}

function paint(root) {
  const grid = root.querySelector('#catalog-grid');
  const countEl = root.querySelector('#catalog-count');
  const more = root.querySelector('#catalog-more');
  if (!grid) return;

  if (!state.items.length) {
    grid.classList.remove('grid-products');
    grid.innerHTML = emptyState({
      iconName: 'search',
      title: 'No encontramos productos con esos filtros',
      text: 'Prueba con otras palabras, cambia la categoría o restablece los filtros para ver todo el catálogo.',
      actionHtml: `<button type="button" class="btn btn-primary" data-reset-filters>${icon('reset', 16)} Limpiar filtros</button>`
    });
  } else {
    grid.classList.add('grid-products');
    grid.innerHTML = state.items.map(productCard).join('');
  }

  if (countEl) {
    const shown = state.items.length;
    const totalText = plural(state.total, 'producto', 'productos');
    countEl.innerHTML = shown < state.total
      ? `Mostrando <strong>${shown}</strong> de <strong>${totalText}</strong>`
      : `<strong>${totalText}</strong> ${state.total === 1 ? 'disponible' : 'disponibles'} para personalizar`;
  }

  if (more) {
    more.innerHTML = state.items.length < state.total
      ? `<button type="button" class="btn btn-ghost" id="load-more">${icon('plus', 17)}<span>Cargar más productos</span></button>`
      : '';
  }
  updateClear(root);
}

async function load(root, { append = false } = {}) {
  const grid = root.querySelector('#catalog-grid');
  const countEl = root.querySelector('#catalog-count');
  const more = root.querySelector('#catalog-more');
  if (!grid || !root.isConnected) return;
  const request = ++state.requestId;

  const params = new URLSearchParams({
    limit: String(LIMIT),
    offset: String(append ? state.items.length : 0),
    sort: state.sort
  });
  const categoryKey = state.category || '';
  if (categoryKey) params.set('category', categoryKey);
  if (state.search.trim()) params.set('search', state.search.trim());

  if (append) {
    const button = root.querySelector('#load-more');
    if (button) {
      button.disabled = true;
      button.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Cargando…</span>';
    }
  } else {
    grid.classList.add('grid-products');
    grid.innerHTML = skeletonCards(6);
    if (countEl) countEl.textContent = 'Buscando productos…';
    if (more) more.innerHTML = '';
  }

  try {
    const res = await api.get(`/products?${params.toString()}`);
    if (request !== state.requestId || !root.isConnected) return;
    const items = res.items || [];
    state.total = Number(res.total) || 0;
    state.items = append ? state.items.concat(items) : items;
    paint(root);
  } catch (error) {
    if (request !== state.requestId || !root.isConnected) return;
    if (append) {
      if (more) more.innerHTML = `<button type="button" class="btn btn-ghost" id="load-more">${icon('reset', 17)}<span>Reintentar carga</span></button>`;
      const { SwitchAlert } = await import('./alerts.js');
      SwitchAlert.toast('error', error.message || 'No se pudieron cargar más productos');
    } else {
      grid.classList.remove('grid-products');
      grid.innerHTML = `
        <div class="catalog-error">
          ${emptyState({
            iconName: 'alertTriangle',
            title: 'No pudimos cargar el catálogo',
            text: error.message || 'Ocurrió un problema al consultar los productos.',
            actionHtml: `<button type="button" class="btn btn-primary" data-retry-catalog>${icon('reset', 16)} Reintentar</button>`
          })}
        </div>`;
      if (countEl) countEl.textContent = 'Sin conexión con el catálogo';
      if (more) more.innerHTML = '';
    }
  }
}

function resetFilters(root) {
  state.search = '';
  state.sort = 'recent';
  state.category = state.lockedSlug || '';
  const searchInput = root.querySelector('#catalog-search');
  const sortSelect = root.querySelector('#catalog-sort');
  if (searchInput) searchInput.value = '';
  if (sortSelect) sortSelect.value = 'recent';
  updateChips(root);
  syncUrl();
  load(root);
}

function toolbarHtml(showChips) {
  const categories = store.categories || [];
  const chips = showChips ? `
    <div class="category-chips" role="group" aria-label="Filtrar por categoría">
      <button type="button" class="filter-chip ${!state.category ? 'is-active' : ''}" data-category="" aria-pressed="${String(!state.category)}">
        Todos <span class="chip-count">${categories.reduce((sum, c) => sum + Number(c.product_count || 0), 0)}</span>
      </button>
      ${categories.map((cat) => `
        <button type="button" class="filter-chip ${state.category === cat.slug ? 'is-active' : ''}" data-category="${esc(cat.slug)}" aria-pressed="${String(state.category === cat.slug)}">
          ${esc(cat.name)} <span class="chip-count">${Number(cat.product_count) || 0}</span>
        </button>`).join('')}
    </div>` : '';
  return `
    <div class="catalog-toolbar">
      <div class="catalog-toolbar-row">
        <div class="search-box">
          ${icon('search', 18)}
          <label class="sr-only" for="catalog-search">Buscar productos</label>
          <input type="search" id="catalog-search" placeholder="Buscar por nombre, etiqueta o SKU…" value="${esc(state.search)}" autocomplete="off" spellcheck="false">
        </div>
        <div class="sort-box">
          <label for="catalog-sort">Ordenar por</label>
          <select id="catalog-sort">
            ${SORTS.map((sort) => `<option value="${sort.id}" ${sort.id === state.sort ? 'selected' : ''}>${esc(sort.label)}</option>`).join('')}
          </select>
        </div>
      </div>
      ${chips}
    </div>`;
}

function shellHtml() {
  if (state.lockedCategory) {
    const cat = state.lockedCategory;
    return `
      <div class="catalog-view">
        <section class="page-hero" style="padding-bottom: 0;">
          <div class="container">
            <nav class="breadcrumb" aria-label="Ruta de navegación">
              <a href="#/categorias">Categorías</a>${icon('chevronRight', 14)}<span>${esc(cat.name)}</span>
            </nav>
            <div class="category-hero" style="--cat:${esc(cat.color || '#7C3AED')}">
              <div class="category-hero-inner">
                <span class="category-icon">${categoryIcon(cat.icon || 'cube', 30)}</span>
                <div class="category-hero-text">
                  <span class="eyebrow">Categoría</span>
                  <h1>${esc(cat.name)}</h1>
                  <p>${esc(cat.description || 'Diseños personalizados hechos a tu medida.')}</p>
                  <span class="badge">${esc(plural(cat.product_count || 0, 'producto', 'productos'))}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section class="section-tight" aria-label="Productos de la categoría">
          <div class="container">
            ${toolbarHtml(false)}
            <div class="catalog-meta">
              <span id="catalog-count" role="status" aria-live="polite">Cargando productos…</span>
              <button type="button" class="btn btn-ghost btn-sm" id="catalog-clear" hidden>${icon('reset', 15)} Limpiar filtros</button>
            </div>
            <div class="grid-products" id="catalog-grid">${skeletonCards(6)}</div>
            <div class="load-more-wrap" id="catalog-more"></div>
          </div>
        </section>
      </div>`;
  }
  return `
    <div class="catalog-view">
      <section class="page-hero">
        <div class="container page-hero-inner">
          <span class="eyebrow">Catálogo Manía</span>
          <h1>Diseñados para emocionar, hechos para durar</h1>
          <p>Explora todos nuestros productos, ábrelos en 3D y cotiza tu versión personalizada. Cada pieza se produce bajo pedido y con acompañamiento cercano.</p>
        </div>
      </section>
      <section class="section-tight" aria-label="Listado de productos">
        <div class="container">
          ${toolbarHtml(true)}
          <div class="catalog-meta">
            <span id="catalog-count" role="status" aria-live="polite">Cargando productos…</span>
            <button type="button" class="btn btn-ghost btn-sm" id="catalog-clear" hidden>${icon('reset', 15)} Limpiar filtros</button>
          </div>
          <div class="grid-products" id="catalog-grid">${skeletonCards(6)}</div>
          <div class="load-more-wrap" id="catalog-more"></div>
        </div>
      </section>
    </div>`;
}

async function ensureCategories() {
  if (store.categories.length) return store.categories;
  try {
    const res = await api.get('/categories');
    store.categories = res.items || [];
  } catch (_) { /* se maneja con la lista vacía */ }
  return store.categories;
}

export async function renderCatalog(main, { slug = null, params = {} } = {}) {
  if (!store.categories.length) {
    main.innerHTML = `<div class="container section"><div class="grid-products">${skeletonCards(6)}</div></div>`;
    await ensureCategories();
  }
  if (slug && !store.categories.some((c) => c.slug === slug)) {
    main.innerHTML = `
      <section class="section">
        <div class="container">
          ${emptyState({
            iconName: 'folder',
            title: 'No encontramos esa categoría',
            text: 'Es posible que el enlace haya cambiado. Explora todas las categorías disponibles.',
            actionHtml: `<a class="btn btn-primary" href="#/categorias">${icon('grid', 16)} Ver categorías</a>`
          })}
        </div>
      </section>`;
    return;
  }

  const validSort = SORTS.some((s) => s.id === params.sort) ? params.sort : 'recent';
  const validCategory = !slug && store.categories.some((c) => c.slug === params.categoria) ? params.categoria : '';
  state.lockedSlug = slug || null;
  state.lockedCategory = slug ? store.categories.find((c) => c.slug === slug) : null;
  state.category = slug || validCategory;
  state.search = typeof params.q === 'string' ? params.q.slice(0, 80) : '';
  state.sort = validSort;
  state.items = [];
  state.total = 0;
  state.requestId += 1;
  state.main = main;

  main.innerHTML = shellHtml();
  const root = main.querySelector('.catalog-view');
  state.root = root;

  state.debouncedSearch = debounce((value) => {
    state.search = value;
    syncUrl();
    load(root);
  }, 320);

  root.addEventListener('input', (event) => {
    if (event.target && event.target.id === 'catalog-search') {
      state.debouncedSearch(event.target.value.slice(0, 80));
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'catalog-sort') {
      state.sort = SORTS.some((s) => s.id === event.target.value) ? event.target.value : 'recent';
      syncUrl();
      load(root);
    }
  });

  root.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category]');
    if (chip) {
      state.category = chip.dataset.category || '';
      updateChips(root);
      syncUrl();
      load(root);
      return;
    }
    if (event.target.closest('#catalog-clear') || event.target.closest('[data-reset-filters]')) {
      resetFilters(root);
      return;
    }
    if (event.target.closest('#load-more')) {
      load(root, { append: true });
      return;
    }
    if (event.target.closest('[data-retry-catalog]')) {
      load(root);
    }
  });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target && event.target.id === 'catalog-search') {
      event.preventDefault();
      state.debouncedSearch.cancel();
      state.search = event.target.value.slice(0, 80);
      syncUrl();
      load(root);
    }
  });

  if (state.search) {
    const searchInput = root.querySelector('#catalog-search');
    if (searchInput) searchInput.value = state.search;
  }
  load(root);
}
