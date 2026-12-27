import { api } from './api.js';
import { icon } from './icons.js';
import { esc, fmtDate, relativeTime, plural, debounce, setBusy } from './utils.js';
import {
  ACTIVITY_GROUPS, activityGroup, activityMeta, entityLabel,
  tableLoadingRow, tableEmptyRow, renderPageError
} from './admin-helpers.js';

export async function renderActivity(container) {
  const state = {
    items: [],
    query: '',
    group: 'all',
    loaded: false
  };

  container.innerHTML = `
    <div class="admin-toolbar">
      <div class="admin-toolbar-group" style="flex:1 1 260px;">
        <div class="search-box">
          ${icon('search', 16)}
          <input type="search" id="activity-search" placeholder="Buscar por acción, detalle o usuario…"
            aria-label="Buscar en la actividad" autocomplete="off">
        </div>
      </div>
      <div class="admin-toolbar-group">
        <select id="activity-group" aria-label="Filtrar por tipo de actividad">
          ${ACTIVITY_GROUPS.map((group) => `<option value="${esc(group.id)}">${esc(group.label)}</option>`).join('')}
        </select>
        <button type="button" class="btn btn-ghost" id="activity-refresh">
          ${icon('reset', 16)}<span>Actualizar</span>
        </button>
      </div>
    </div>
    <section class="panel-card table-card" aria-labelledby="activity-list-title">
      <div class="panel-card-head">
        <div>
          <h2 class="panel-card-title" id="activity-list-title">${icon('activity', 20)} Historial de actividad</h2>
          <p class="panel-card-sub" id="activity-count">Cargando actividad…</p>
        </div>
      </div>
      <div class="table-wrap" id="activity-table" aria-live="polite">
        <table class="data-table"><tbody>${tableLoadingRow(5, 'Cargando actividad…')}</tbody></table>
      </div>
    </section>`;

  const searchInput = container.querySelector('#activity-search');
  const groupSelect = container.querySelector('#activity-group');
  const refreshButton = container.querySelector('#activity-refresh');
  const tableWrap = container.querySelector('#activity-table');
  const countEl = container.querySelector('#activity-count');

  function haystack(item) {
    const meta = activityMeta(item.action, item.entity);
    return [
      item.action, meta.label, item.detail, item.user_name, item.user_email,
      entityLabel(item.entity), item.entity
    ].filter(Boolean).join(' ').toLowerCase();
  }

  function rowHtml(item) {
    const meta = activityMeta(item.action, item.entity);
    const who = item.user_name || 'Sistema / Invitado';
    return `
      <tr>
        <td class="cell-nowrap">
          <span class="table-title">${esc(relativeTime(item.created_at))}</span>
          <span class="table-sub">${esc(fmtDate(item.created_at, { time: true }))}</span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:.6rem;">
            <span class="activity-icon" style="--tone:${meta.tone};width:2rem;height:2rem;">${icon(meta.iconName, 16)}</span>
            <div>
              <span class="table-title">${esc(meta.label)}</span>
              <span class="table-sub">${esc(item.action)}</span>
            </div>
          </div>
        </td>
        <td class="cell-wrap">${esc(item.detail || '—')}</td>
        <td>
          <span class="table-title">${esc(who)}</span>
          <span class="table-sub">${esc(item.user_email || (item.user_id ? `Usuario #${item.user_id}` : 'Sin sesión'))}</span>
        </td>
        <td class="cell-nowrap">
          ${item.entity
            ? `<span class="badge">${esc(entityLabel(item.entity))}</span>${item.entity_id !== '' && item.entity_id !== null && item.entity_id !== undefined ? ` <span class="code-chip">#${esc(item.entity_id)}</span>` : ''}`
            : '—'}
        </td>
      </tr>`;
  }

  function renderTable() {
    const term = state.query.trim().toLowerCase();
    const filtered = state.items.filter((item) => {
      if (state.group !== 'all' && activityGroup(item.action) !== state.group) return false;
      if (term && !haystack(item).includes(term)) return false;
      return true;
    });
    tableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Acción</th>
            <th>Detalle</th>
            <th>Usuario</th>
            <th>Entidad</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.length
            ? filtered.map(rowHtml).join('')
            : tableEmptyRow(5, 'No hay registros de actividad que coincidan con los filtros.')}
        </tbody>
      </table>`;
    const hasFilters = Boolean(term || state.group !== 'all');
    countEl.textContent = hasFilters
      ? `${filtered.length} de ${plural(state.items.length, 'registro', 'registros')} coinciden con los filtros`
      : `${plural(state.items.length, 'registro de actividad', 'registros de actividad')}`;
  }

  async function load() {
    countEl.textContent = 'Cargando actividad…';
    tableWrap.innerHTML = `<table class="data-table"><tbody>${tableLoadingRow(5, 'Cargando actividad…')}</tbody></table>`;
    try {
      const res = await api.get('/audit?limit=200');
      if (!tableWrap.isConnected) return;
      state.items = Array.isArray(res.items) ? res.items : [];
      state.loaded = true;
      renderTable();
    } catch (error) {
      if (!tableWrap.isConnected || error.sessionExpired) return;
      countEl.textContent = 'No se pudo cargar la información';
      renderPageError(tableWrap, error, load, { title: 'No pudimos cargar la actividad' });
    }
  }

  const debouncedRender = debounce(renderTable, 140);
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    if (state.loaded) debouncedRender();
  }, { passive: true });
  groupSelect.addEventListener('change', () => {
    state.group = groupSelect.value;
    if (state.loaded) renderTable();
  });
  refreshButton.addEventListener('click', async () => {
    setBusy(refreshButton, true, 'Actualizando…');
    await load();
    setBusy(refreshButton, false);
  });

  await load();
}
