import { icon, categoryIcon } from './icons.js';
import { esc, fmtCOP, stockInfo, plural } from './utils.js';

export function productCard(product) {
  const category = product.category || {};
  const stock = stockInfo(product.stock);
  const name = esc(product.name);
  return `
    <article class="product-card" style="--cat:${esc(category.color || '#7C3AED')}">
      <button type="button" class="product-media" data-action="view-product" data-id="${esc(product.id)}" aria-label="Ver ${name} en 3D">
        <img class="product-img" src="${esc(product.image_url)}" alt="" loading="lazy" decoding="async">
        <span class="product-cat">${categoryIcon(category.icon || 'cube', 14)} ${esc(category.name || 'Manía')}</span>
        ${product.featured ? `<span class="product-flag">${icon('sparkles', 12)} Destacado</span>` : ''}
        <span class="stock-badge tone-${stock.tone}">${esc(stock.label)}</span>
      </button>
      <div class="product-body">
        <h3 class="product-title">${name}</h3>
        <p class="product-desc">${esc(product.description)}</p>
        <div class="product-foot">
          <div class="product-price">
            <small>Precio</small>
            <strong>${fmtCOP(product.price)}</strong>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="view-product" data-id="${esc(product.id)}">
            ${icon('cube', 16)}<span>Ver en 3D</span>
          </button>
        </div>
      </div>
    </article>`;
}

export function categoryCard(category) {
  return `
    <a class="category-card" href="#/categoria/${esc(category.slug)}" style="--cat:${esc(category.color || '#7C3AED')}">
      <div class="category-card-top">
        <span class="category-icon">${categoryIcon(category.icon || 'cube', 24)}</span>
        <span class="category-count">${esc(plural(category.product_count || 0, 'producto', 'productos'))}</span>
      </div>
      <h3>${esc(category.name)}</h3>
      <p>${esc(category.description || 'Diseños personalizados hechos a tu medida.')}</p>
      <span class="category-link">Explorar categoría ${icon('arrowRight', 15)}</span>
    </a>`;
}

export function skeletonCards(count = 8) {
  return Array.from({ length: count }, () => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton sk-media"></div>
      <div class="sk-body">
        <div class="skeleton sk-line w-70"></div>
        <div class="skeleton sk-line w-90"></div>
        <div class="skeleton sk-line w-45"></div>
        <div class="skeleton sk-line w-70"></div>
      </div>
    </div>`).join('');
}

export function emptyState({
  title,
  text = '',
  iconName = 'search',
  actionHtml = ''
}) {
  return `
    <div class="empty-state">
      <span class="empty-icon">${icon(iconName, 26)}</span>
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      ${actionHtml}
    </div>`;
}

export function statusBadge(status, label) {
  return `<span class="badge status-${esc(status)}">${esc(label || status)}</span>`;
}

export function categoryOptions(categories, selectedId, { includeAll = false, allLabel = 'Todas las categorías' } = {}) {
  const options = categories.map((c) => (
    `<option value="${esc(c.id)}" ${String(c.id) === String(selectedId) ? 'selected' : ''}>${esc(c.name)}</option>`
  )).join('');
  return includeAll ? `<option value="">${esc(allLabel)}</option>${options}` : options;
}
