import { api } from './api.js';
import { icon } from './icons.js';
import { SwitchAlert } from './alerts.js';
import { openModal } from './modal.js';
import { statusBadge } from './ui.js';
import {
  esc, fmtCOP, fmtDate, debounce, plural, setBusy, setFormAlert,
  ORDER_STATUSES, orderStatusLabel
} from './utils.js';
import {
  statusOptions, tableLoadingRow, tableEmptyRow, renderPageError
} from './admin-helpers.js';

function orderDetailHtml(order) {
  return `
    <div class="order-detail-head">
      <div>
        ${statusBadge(order.status, orderStatusLabel(order.status))}
        <span class="badge">${icon('calendar', 13)} ${esc(fmtDate(order.created_at, { time: true }))}</span>
      </div>
      <strong class="cell-money" style="font-size:1.35rem;">${fmtCOP(order.total)}</strong>
    </div>

    <div class="order-detail-section" style="margin-top:0;padding-top:0;border-top:0;">
      <h3>Cliente</h3>
      <dl class="kv-list">
        <div><dt>Nombre</dt><dd>${esc(order.customer_name)}</dd></div>
        <div><dt>Correo</dt><dd><a href="mailto:${esc(order.customer_email)}">${esc(order.customer_email)}</a></dd></div>
        <div><dt>Teléfono</dt><dd>${esc(order.customer_phone || 'No indicado')}</dd></div>
      </dl>
    </div>

    <div class="order-detail-section">
      <h3>Producto solicitado</h3>
      <dl class="kv-list">
        <div><dt>Producto</dt><dd>${esc(order.product_name)}</dd></div>
        <div><dt>Cantidad</dt><dd>${esc(order.quantity)}</dd></div>
        <div><dt>Precio unitario</dt><dd>${fmtCOP(order.unit_price)}</dd></div>
        <div><dt>Total</dt><dd>${fmtCOP(order.total)}</dd></div>
      </dl>
    </div>

    <div class="order-detail-section">
      <h3>Personalización</h3>
      <p>${order.customization ? esc(order.customization) : 'Sin indicaciones de personalización.'}</p>
    </div>

    ${order.notes ? `
      <div class="order-detail-section">
        <h3>Observaciones</h3>
        <p>${esc(order.notes)}</p>
      </div>` : ''}

    <form class="order-status-form" id="order-status-form" novalidate>
      <div class="form-field">
        <label for="order-status-select">Cambiar estado del pedido</label>
        <select id="order-status-select" name="status">${statusOptions(order.status)}</select>
      </div>
      <button type="submit" class="btn btn-primary" id="order-status-submit">
        ${icon('save', 16)}<span>Actualizar estado</span>
      </button>
      <div class="form-alert" role="alert" hidden style="flex-basis:100%;"></div>
    </form>`;
}

function openOrderDetail(order, { onUpdated } = {}) {
  openModal({
    title: `Pedido ${order.code}`,
    subtitle: `${order.customer_name} · ${fmtDate(order.created_at, { time: true })}`,
    size: 'lg',
    className: 'admin-modal',
    content: orderDetailHtml(order),
    initialFocus: '#order-status-select',
    onMount(instance) {
      const form = instance.panel.querySelector('#order-status-form');
      if (!form) return;
      const select = form.querySelector('#order-status-select');
      const submitButton = form.querySelector('#order-status-submit');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        setFormAlert(form, '');
        const nextStatus = select.value;
        if (nextStatus === order.status) {
          setFormAlert(form, 'Selecciona un estado diferente al actual para guardar el cambio.');
          select.focus();
          return;
        }
        setBusy(submitButton, true, 'Actualizando…');
        try {
          const res = await api.patch(`/orders/${order.id}/status`, { status: nextStatus });
          instance.close();
          SwitchAlert.toast('success', res.message || 'Estado del pedido actualizado');
          if (typeof onUpdated === 'function') onUpdated(res.order);
        } catch (error) {
          if (error.sessionExpired) return;
          setFormAlert(form, error.message || 'No se pudo actualizar el estado del pedido.');
        } finally {
          setBusy(submitButton, false);
        }
      });
    }
  });
}

export async function renderOrders(container, ctx = {}) {
  const params = ctx.params || {};
  const state = {
    search: String(params.q || params.buscar || ''),
    status: ORDER_STATUSES.some((status) => status.id === params.estado) ? params.estado : '',
    items: [],
    total: 0,
    summary: {},
    requestId: 0
  };

  container.innerHTML = `
    <div class="admin-toolbar">
      <div class="admin-toolbar-group" style="flex:1 1 260px;">
        <div class="search-box">
          ${icon('search', 16)}
          <input type="search" id="orders-search" placeholder="Buscar por código, cliente, correo o producto…"
            aria-label="Buscar pedidos" value="${esc(state.search)}" autocomplete="off">
        </div>
      </div>
      <div class="admin-toolbar-group">
        <button type="button" class="btn btn-ghost" id="orders-refresh">
          ${icon('reset', 16)}<span>Actualizar</span>
        </button>
      </div>
    </div>
    <div class="filter-tabs" id="orders-tabs" role="group" aria-label="Filtrar pedidos por estado"></div>
    <section class="panel-card table-card" aria-labelledby="orders-list-title">
      <div class="panel-card-head">
        <div>
          <h2 class="panel-card-title" id="orders-list-title">${icon('clipboard', 20)} Pedidos y cotizaciones</h2>
          <p class="panel-card-sub" id="orders-count">Cargando pedidos…</p>
        </div>
      </div>
      <div class="table-wrap" id="orders-table" aria-live="polite">
        <table class="data-table"><tbody>${tableLoadingRow(6, 'Cargando pedidos…')}</tbody></table>
      </div>
    </section>`;

  const searchInput = container.querySelector('#orders-search');
  const refreshButton = container.querySelector('#orders-refresh');
  const tabsEl = container.querySelector('#orders-tabs');
  const tableWrap = container.querySelector('#orders-table');
  const countEl = container.querySelector('#orders-count');

  function summaryCount(statusId) {
    return Number((state.summary || {})[statusId] || 0);
  }

  function renderTabs() {
    const totalAll = ORDER_STATUSES.reduce((sum, status) => sum + summaryCount(status.id), 0);
    const tabs = [{ id: '', label: 'Todos', count: totalAll }].concat(
      ORDER_STATUSES.map((status) => ({ id: status.id, label: status.label, count: summaryCount(status.id) }))
    );
    tabsEl.innerHTML = tabs.map((tab) => {
      const active = state.status === tab.id;
      return `
        <button type="button" class="filter-chip ${active ? 'is-active' : ''}" data-order-tab="${esc(tab.id)}" aria-pressed="${active}">
          ${esc(tab.label)}<span class="chip-count">${tab.count}</span>
        </button>`;
    }).join('');
  }

  function rowHtml(order) {
    return `
      <tr>
        <td>
          <span class="code-chip">${esc(order.code)}</span>
          <span class="table-sub" style="margin-top:.3rem;">${esc(fmtDate(order.created_at, { time: true }))}</span>
        </td>
        <td>
          <div class="customer-cell">
            <strong>${esc(order.customer_name)}</strong>
            <a href="mailto:${esc(order.customer_email)}">${esc(order.customer_email)}</a>
            ${order.customer_phone ? `<small>${icon('phone', 12)} ${esc(order.customer_phone)}</small>` : ''}
          </div>
        </td>
        <td>
          <span class="table-title">${esc(order.product_name)}</span>
          <span class="table-sub">Cantidad: ${esc(order.quantity)}</span>
        </td>
        <td><span class="cell-money">${fmtCOP(order.total)}</span></td>
        <td>${statusBadge(order.status, orderStatusLabel(order.status))}</td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-soft btn-sm" data-order-view="${order.id}">
              ${icon('eye', 15)}<span>Ver detalle</span>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function renderTable() {
    tableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Cliente</th>
            <th>Producto</th>
            <th>Total</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${state.items.length
            ? state.items.map(rowHtml).join('')
            : tableEmptyRow(6, 'No hay pedidos que coincidan con los filtros actuales.')}
        </tbody>
      </table>`;
    const filtered = Boolean(state.search.trim() || state.status);
    countEl.textContent = filtered
      ? `${plural(state.total, 'pedido', 'pedidos')} con los filtros actuales`
      : `${plural(state.total, 'pedido registrado', 'pedidos registrados')}`;
  }

  async function load() {
    const request = ++state.requestId;
    countEl.textContent = 'Cargando pedidos…';
    tableWrap.innerHTML = `<table class="data-table"><tbody>${tableLoadingRow(6, 'Cargando pedidos…')}</tbody></table>`;
    const query = new URLSearchParams({ limit: '200' });
    if (state.status) query.set('status', state.status);
    if (state.search.trim()) query.set('search', state.search.trim());
    try {
      const res = await api.get(`/orders?${query.toString()}`);
      if (request !== state.requestId || !tableWrap.isConnected) return;
      state.items = Array.isArray(res.items) ? res.items : [];
      state.total = Number(res.total) || 0;
      state.summary = res.summary && typeof res.summary === 'object' ? res.summary : {};
      renderTabs();
      renderTable();
    } catch (error) {
      if (request !== state.requestId || !tableWrap.isConnected || error.sessionExpired) return;
      countEl.textContent = 'No se pudo cargar la información';
      renderPageError(tableWrap, error, load, { title: 'No pudimos cargar los pedidos' });
    }
  }

  const debouncedSearch = debounce(() => { load(); }, 320);
  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    debouncedSearch();
  });

  refreshButton.addEventListener('click', async () => {
    setBusy(refreshButton, true, 'Actualizando…');
    await load();
    setBusy(refreshButton, false);
  });

  tabsEl.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-order-tab]');
    if (!tab) return;
    state.status = tab.dataset.orderTab || '';
    tabsEl.querySelectorAll('[data-order-tab]').forEach((button) => {
      const active = (button.dataset.orderTab || '') === state.status;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    load();
  });

  tableWrap.addEventListener('click', (event) => {
    const viewButton = event.target.closest('[data-order-view]');
    if (!viewButton) return;
    const order = state.items.find((item) => Number(item.id) === Number(viewButton.dataset.orderView));
    if (!order) return;
    openOrderDetail(order, {
      onUpdated: () => {
        load();
      }
    });
  });

  await load();
}
