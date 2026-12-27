import { api } from './api.js';
import { icon } from './icons.js';
import { statusBadge } from './ui.js';
import {
  esc, fmtCOP, fmtDate, relativeTime, plural, stockInfo, orderStatusLabel,
  ORDER_STATUSES, ROLE_LABELS
} from './utils.js';
import { activityMeta } from './admin-helpers.js';

const STATUS_BARS = {
  pendiente: 'var(--warning)',
  en_proceso: 'var(--info)',
  listo: 'var(--accent)',
  entregado: 'var(--success)',
  cancelado: 'var(--danger)'
};

function activityItem(activity) {
  const meta = activityMeta(activity.action, activity.entity);
  const who = activity.user_name || 'Sistema / Invitado';
  return `
    <div class="activity-item">
      <span class="activity-icon" style="--tone:${meta.tone}">${icon(meta.iconName, 18)}</span>
      <div class="activity-body">
        <div class="activity-top">
          <strong>${esc(meta.label)}</strong>
          <span class="activity-time" title="${esc(fmtDate(activity.created_at, { time: true }))}">${esc(relativeTime(activity.created_at))}</span>
        </div>
        <p class="activity-detail">${esc(activity.detail || 'Sin detalle adicional.')}</p>
        <p class="activity-user">${esc(who)}</p>
      </div>
    </div>`;
}

function buildOverviewHtml(stats, ctx) {
  const { user } = ctx;
  const { products, orders, users, categories, low_stock: lowStock, recent_activity: recentActivity } = stats;
  const summary = orders.summary || {};
  const recentOrders = orders.recent || [];
  const distribution = categories.distribution || [];
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const firstName = String(user.name || '').trim().split(/\s+/)[0] || 'equipo';
  const today = new Intl.DateTimeFormat('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(new Date());
  const todayLabel = today.charAt(0).toUpperCase() + today.slice(1);

  const pipelineCount = ['pendiente', 'en_proceso', 'listo'].reduce((sum, key) => sum + Number((summary[key] || {}).count || 0), 0);
  const maxOrders = Math.max(1, ...ORDER_STATUSES.map((status) => Number((summary[status.id] || {}).count || 0)));
  const maxCategory = Math.max(1, ...distribution.map((cat) => Number(cat.total || 0)));

  const cards = [
    {
      label: 'Productos activos', value: products.active, iconName: 'box', tone: 'var(--accent)',
      sub: `${plural(products.total, 'producto', 'productos')} en total · ${products.archived || 0} archivados`
    },
    {
      label: 'Valor del inventario', value: fmtCOP(products.inventory_value), iconName: 'layers', tone: 'var(--success)',
      sub: `Precio promedio: ${fmtCOP(products.average_price)}`
    },
    {
      label: 'Pedidos registrados', value: orders.total, iconName: 'clipboard', tone: 'var(--info)',
      sub: `${pipelineCount} en curso · ${fmtCOP(orders.pipeline_value)} en pipeline`
    },
    {
      label: 'Alertas de inventario', value: products.low_stock, iconName: 'alertTriangle', tone: 'var(--warning)',
      sub: `${plural(products.out_of_stock, 'producto agotado', 'productos agotados')} · stock bajo (≤ 3 unidades)`
    },
    {
      label: 'Usuarios activos', value: users.active, iconName: 'users', tone: 'var(--accent-2)',
      sub: `${plural(users.total, 'cuenta', 'cuentas')} · ${plural(users.admins, 'administrador', 'administradores')}`
    }
  ];

  return `
    <section class="welcome-strip" aria-label="Resumen de bienvenida">
      <div>
        <span class="eyebrow">${esc(todayLabel)}</span>
        <h2>Hola de nuevo, ${esc(firstName)}</h2>
        <p>Este es el pulso de Manía Graphics hoy. Revisa stock, pedidos recientes y la actividad del equipo desde un solo lugar.</p>
      </div>
      <div class="welcome-actions">
        <a class="btn btn-primary" href="#/panel/productos?nuevo=1">${icon('plus', 17)}<span>Nuevo producto</span></a>
        <a class="btn btn-ghost" href="#/panel/pedidos">${icon('clipboard', 17)}<span>Revisar pedidos</span></a>
      </div>
    </section>

    <section class="stat-grid" aria-label="Indicadores principales">
      ${cards.map((card) => `
        <article class="stat-card" style="--stat:${card.tone}">
          <div class="stat-head">
            <span class="stat-label">${esc(card.label)}</span>
            <span class="stat-icon">${icon(card.iconName, 21)}</span>
          </div>
          <span class="stat-value">${esc(card.value)}</span>
          <span class="stat-sub">${esc(card.sub)}</span>
        </article>`).join('')}
    </section>

    <div class="admin-grid-2">
      <section class="panel-card" aria-labelledby="overview-orders-title">
        <div class="panel-card-head">
          <div>
            <h2 class="panel-card-title" id="overview-orders-title">${icon('clipboard', 20)} Pedidos por estado</h2>
            <p class="panel-card-sub">Distribución de las cotizaciones y pedidos registrados.</p>
          </div>
          <a class="section-link" href="#/panel/pedidos">Ver todos ${icon('arrowRight', 15)}</a>
        </div>
        <div class="panel-card-body">
          ${orders.total ? `
            <div class="bar-list">
              ${ORDER_STATUSES.map((status) => {
                const item = summary[status.id] || { count: 0, amount: 0 };
                const count = Number(item.count) || 0;
                const amount = Number(item.amount) || 0;
                const width = count ? Math.max(4, Math.round((count / maxOrders) * 100)) : 0;
                return `
                  <div class="bar-row">
                    <div class="bar-top">
                      <span class="bar-label"><span class="legend-dot" style="--bar:${STATUS_BARS[status.id]}"></span>${esc(status.label)}</span>
                      <span class="bar-value">${plural(count, 'pedido', 'pedidos')} · ${fmtCOP(amount)}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="--bar:${STATUS_BARS[status.id]};width:${width}%"></div></div>
                  </div>`;
              }).join('')}
            </div>` : `<p class="muted" style="margin:0;">Aún no se han registrado pedidos ni cotizaciones.</p>`}
        </div>
      </section>

      <section class="panel-card" aria-labelledby="overview-categories-title">
        <div class="panel-card-head">
          <div>
            <h2 class="panel-card-title" id="overview-categories-title">${icon('layers', 20)} Catálogo por categoría</h2>
            <p class="panel-card-sub">Productos activos distribuidos en cada línea.</p>
          </div>
          <a class="section-link" href="#/panel/categorias">Gestionar ${icon('arrowRight', 15)}</a>
        </div>
        <div class="panel-card-body">
          ${distribution.length ? `
            <div class="bar-list">
              ${distribution.map((cat) => {
                const total = Number(cat.total) || 0;
                const width = total ? Math.max(4, Math.round((total / maxCategory) * 100)) : 0;
                const color = cat.color || '#7C3AED';
                return `
                  <div class="bar-row">
                    <div class="bar-top">
                      <span class="bar-label"><span class="legend-dot" style="--bar:${esc(color)}"></span>${esc(cat.name)}</span>
                      <span class="bar-value">${plural(total, 'producto', 'productos')}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="--bar:${esc(color)};width:${width}%"></div></div>
                  </div>`;
              }).join('')}
            </div>` : `<p class="muted" style="margin:0;">Todavía no hay categorías registradas.</p>`}
        </div>
      </section>
    </div>

    <div class="admin-grid-2">
      <section class="panel-card" aria-labelledby="overview-stock-title">
        <div class="panel-card-head">
          <div>
            <h2 class="panel-card-title" id="overview-stock-title">${icon('alertTriangle', 20)} Inventario por reponer</h2>
            <p class="panel-card-sub">Productos activos con 3 unidades o menos.</p>
          </div>
          <a class="section-link" href="#/panel/productos">Ver productos ${icon('arrowRight', 15)}</a>
        </div>
        <div class="panel-card-body">
          ${lowStock.length ? `
            <div class="stock-list">
              ${lowStock.map((item) => {
                const stock = stockInfo(item.stock);
                return `
                  <div class="stock-row">
                    <div class="stock-main">
                      <span class="stat-icon">${icon('box', 18)}</span>
                      <div class="stock-main-text">
                        <strong>${esc(item.name)}</strong>
                        <small>${esc(item.sku)} · ${esc(item.category_name || 'Sin categoría')}</small>
                      </div>
                    </div>
                    <div class="stock-side">
                      <span class="stock-badge tone-${stock.tone}">${esc(stock.label)}</span>
                    </div>
                  </div>`;
              }).join('')}
            </div>` : `<p class="muted" style="margin:0;">Todo el inventario activo está en niveles saludables.</p>`}
        </div>
      </section>

      <section class="panel-card" aria-labelledby="overview-recent-title">
        <div class="panel-card-head">
          <div>
            <h2 class="panel-card-title" id="overview-recent-title">${icon('receipt', 20)} Últimos pedidos</h2>
            <p class="panel-card-sub">Las solicitudes más recientes del catálogo.</p>
          </div>
          <a class="section-link" href="#/panel/pedidos">Gestionar ${icon('arrowRight', 15)}</a>
        </div>
        <div class="panel-card-body">
          ${recentOrders.length ? `
            <div class="recent-order-list">
              ${recentOrders.map((order) => `
                <div class="recent-order">
                  <div class="recent-order-main">
                    <strong>${esc(order.code)} · ${esc(order.customer_name)}</strong>
                    <small>${esc(order.product_name)} x${order.quantity} · ${esc(fmtDate(order.created_at, { time: true }))}</small>
                  </div>
                  <div class="recent-order-side">
                    <strong>${fmtCOP(order.total)}</strong>
                    ${statusBadge(order.status, orderStatusLabel(order.status))}
                  </div>
                </div>`).join('')}
            </div>` : `<p class="muted" style="margin:0;">Aún no hay pedidos registrados.</p>`}
        </div>
      </section>
    </div>

    <section class="panel-card" aria-labelledby="overview-activity-title">
      <div class="panel-card-head">
        <div>
          <h2 class="panel-card-title" id="overview-activity-title">${icon('activity', 20)} Actividad reciente</h2>
          <p class="panel-card-sub">Últimos movimientos registrados en el sistema.</p>
        </div>
        <a class="section-link" href="#/panel/actividad">Ver historial completo ${icon('arrowRight', 15)}</a>
      </div>
      ${recentActivity.length
        ? `<div class="activity-list">${recentActivity.map(activityItem).join('')}</div>`
        : `<div class="panel-card-body"><p class="muted" style="margin:0;">Sin actividad registrada por el momento.</p></div>`}
    </section>`;
}

export async function renderOverview(container, ctx) {
  const stats = await api.get('/stats');
  container.innerHTML = buildOverviewHtml(stats, ctx);
}
