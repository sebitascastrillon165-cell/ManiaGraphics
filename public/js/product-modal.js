import { api } from './api.js';
import { store } from './store.js';
import { icon, categoryIcon } from './icons.js';
import { SwitchAlert } from './alerts.js';
import { openModal } from './modal.js';
import { prefersReducedMotion } from './a11y.js';
import { esc, fmtCOP, stockInfo, MODEL_LABELS } from './utils.js';

function detailHtml(product) {
  const category = product.category || {};
  const stock = stockInfo(product.stock);
  const tags = Array.isArray(product.tags) ? product.tags : [];
  const modelLabel = MODEL_LABELS[product.model_type] || 'Modelo 3D';
  return `
    <div class="viewer-layout">
      <div class="viewer-stage-wrap">
        <div class="viewer-stage" id="viewer-stage">
          <div class="viewer-loading" id="viewer-loading">
            <span class="spinner spinner-lg" aria-hidden="true"></span>
            <p>Preparando tu modelo 3D…</p>
          </div>
          <span class="viewer-badge">${icon('rotate3d', 14)} Vista 3D interactiva</span>
          <span class="viewer-type" id="viewer-type">${esc(modelLabel)}</span>
        </div>
        <div class="viewer-toolbar" id="viewer-toolbar" role="toolbar" aria-label="Controles de la vista 3D">
          <button type="button" class="tool-btn is-active" data-viewer-action="rotate" aria-pressed="true" title="Pausar el giro automático">
            ${icon('rotate3d', 16)}<span>Giro automático</span>
          </button>
          <button type="button" class="tool-btn" data-viewer-action="zoom-in" title="Acercar el modelo">
            ${icon('zoomIn', 16)}<span>Acercar</span>
          </button>
          <button type="button" class="tool-btn" data-viewer-action="zoom-out" title="Alejar el modelo">
            ${icon('zoomOut', 16)}<span>Alejar</span>
          </button>
          <button type="button" class="tool-btn" data-viewer-action="reset" title="Volver a la vista inicial">
            ${icon('reset', 16)}<span>Centrar</span>
          </button>
        </div>
        <p class="viewer-hint">${icon('info', 14)} Arrastra para girar el modelo · Usa la rueda o el gesto de pellizco para acercar</p>
      </div>
      <div class="viewer-info">
        <span class="chip" style="--chip:${esc(category.color || '#7C3AED')}">${categoryIcon(category.icon || 'cube', 14)} ${esc(category.name || 'Manía')}</span>
        <div class="viewer-price-row">
          <div class="viewer-price">
            <span>Precio unitario</span>
            <strong>${fmtCOP(product.price)}</strong>
          </div>
          <span class="stock-badge tone-${stock.tone}">${esc(stock.label)}</span>
        </div>
        <p class="viewer-desc">${esc(product.description)}</p>
        <div class="spec-grid">
          <div class="spec-item"><span>SKU</span><strong>${esc(product.sku)}</strong></div>
          <div class="spec-item"><span>Material</span><strong>${esc(product.material || 'A convenir')}</strong></div>
          <div class="spec-item"><span>Color</span><strong>${esc(product.color || 'Personalizable')}</strong></div>
          <div class="spec-item"><span>Medidas</span><strong>${esc(product.dimensions || 'A medida')}</strong></div>
        </div>
        ${tags.length ? `<div class="tag-list" aria-label="Etiquetas del producto">${tags.map((tag) => `<span class="tag">#${esc(tag)}</span>`).join('')}</div>` : ''}
        <div class="viewer-actions">
          <button type="button" class="btn btn-primary btn-lg" id="quote-btn">
            ${icon('receipt', 18)}<span>Cotizar este producto</span>
          </button>
          <p class="viewer-note">${icon('shield', 15)} <span>Sin pagos en línea: confirmamos disponibilidad, tiempos y entrega antes de producir tu pieza.</span></p>
        </div>
      </div>
    </div>`;
}

function showFallback(stage, loading, product, toolbar) {
  if (loading) loading.remove();
  if (stage.querySelector('.viewer-fallback')) return;
  stage.insertAdjacentHTML('beforeend', `
    <div class="viewer-fallback">
      <img src="${esc(product.image_url)}" alt="${esc(product.name)}">
      <p>No pudimos iniciar la vista 3D en este dispositivo. Te mostramos la imagen del producto.</p>
    </div>`);
  if (toolbar) toolbar.querySelectorAll('button').forEach((button) => { button.disabled = true; });
}

function quoteFormHtml(product) {
  const user = store.user || {};
  const unit = Number(product.price) || 0;
  return `
    <form id="quote-form" class="quote-form" novalidate>
      <div class="quote-product-line">
        <img src="${esc(product.image_url)}" alt="">
        <div>
          <strong>${esc(product.name)}</strong>
          <small>${esc(product.sku)} · ${fmtCOP(unit)} c/u</small>
        </div>
      </div>
      <div class="form-grid">
        <div class="form-field">
          <label for="quote-name">Nombre completo *</label>
          <input id="quote-name" name="customer_name" type="text" required minlength="2" maxlength="100" autocomplete="name" value="${esc(user.name || '')}" placeholder="Ej. Camila Rojas">
        </div>
        <div class="form-field">
          <label for="quote-email">Correo electrónico *</label>
          <input id="quote-email" name="customer_email" type="email" required maxlength="120" autocomplete="email" value="${esc(user.email || '')}" placeholder="tucorreo@ejemplo.com">
        </div>
        <div class="form-field">
          <label for="quote-phone">Teléfono / WhatsApp</label>
          <input id="quote-phone" name="customer_phone" type="tel" maxlength="30" autocomplete="tel" value="${esc(user.phone || '')}" placeholder="Opcional">
        </div>
        <div class="form-field">
          <label for="quote-quantity">Cantidad *</label>
          <input id="quote-quantity" name="quantity" type="number" min="1" max="500" step="1" value="1" required inputmode="numeric">
        </div>
        <div class="form-field span-2">
          <label for="quote-custom">¿Cómo quieres personalizarlo? *</label>
          <textarea id="quote-custom" name="customization" rows="3" required maxlength="600" placeholder="Nombres, frases, colores, logo o referencias que tengas en mente…"></textarea>
        </div>
        <div class="form-field span-2">
          <label for="quote-notes">Notas adicionales</label>
          <textarea id="quote-notes" name="notes" rows="2" maxlength="600" placeholder="Fecha deseada, ciudad de entrega, detalles de empaque…"></textarea>
        </div>
        <div class="form-field span-2 honeypot" aria-hidden="true">
          <label for="quote-website">No completar este campo</label>
          <input id="quote-website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>
      </div>
      <div class="quote-summary">
        <span>Total estimado <small>(la cotización final se confirma contigo)</small></span>
        <strong id="quote-total">${fmtCOP(unit)}</strong>
      </div>
      <input type="hidden" name="product_id" value="${esc(product.id)}">
    </form>`;
}

export async function openQuoteForm(product) {
  const unit = Number(product.price) || 0;
  const result = await SwitchAlert.base.fire({
    title: 'Cotiza tu personalización',
    html: quoteFormHtml(product),
    showCancelButton: true,
    confirmButtonText: 'Enviar solicitud',
    cancelButtonText: 'Cancelar',
    focusConfirm: false,
    didOpen: () => {
      const popup = SwitchAlert.raw.getPopup();
      const form = popup ? popup.querySelector('#quote-form') : null;
      if (!form) return;
      const quantity = form.querySelector('#quote-quantity');
      const total = form.querySelector('#quote-total');
      quantity.addEventListener('input', () => {
        const n = Math.min(500, Math.max(1, parseInt(quantity.value, 10) || 1));
        total.textContent = fmtCOP(unit * n);
      });
    },
    preConfirm: async () => {
      const popup = SwitchAlert.raw.getPopup();
      const form = popup ? popup.querySelector('#quote-form') : null;
      if (!form) return false;
      if (!form.reportValidity()) return false;
      const data = Object.fromEntries(new FormData(form).entries());
      const payload = {
        customer_name: String(data.customer_name || '').trim(),
        customer_email: String(data.customer_email || '').trim(),
        customer_phone: String(data.customer_phone || '').trim(),
        product_id: Number(product.id),
        quantity: Number(data.quantity) || 1,
        customization: String(data.customization || '').trim(),
        notes: String(data.notes || '').trim(),
        website: String(data.website || '')
      };
      try {
        return await api.post('/orders', payload);
      } catch (error) {
        SwitchAlert.raw.showValidationMessage(error.message || 'No se pudo enviar la solicitud. Inténtalo nuevamente.');
        return false;
      }
    }
  });

  if (!result.isConfirmed || !result.value || !result.value.order) return null;
  const order = result.value.order;
  await SwitchAlert.fire({
    icon: 'success',
    title: '¡Solicitud registrada!',
    html: `
      <div class="quote-success">
        <div class="quote-code">${esc(order.code)}</div>
        <p>Guardamos tu cotización de <strong>${esc(order.product_name)}</strong> × ${Number(order.quantity)} por un total estimado de <strong>${fmtCOP(order.total)}</strong>.</p>
        <p>Te contactaremos a <strong>${esc(order.customer_email)}</strong> para confirmar tu personalización y los detalles de entrega.</p>
      </div>`,
    confirmButtonText: 'Perfecto'
  });
  return order;
}

export async function openProductModal(idOrSlug) {
  let product;
  try {
    const res = await api.get(`/products/${encodeURIComponent(idOrSlug)}`);
    product = res.product;
    if (!product) throw new Error('Producto no encontrado');
  } catch (error) {
    if (error.status === 404) SwitchAlert.warning('Producto no disponible', 'Este producto ya no se encuentra en el catálogo.');
    else SwitchAlert.error('No pudimos abrir el producto', error.message);
    return null;
  }

  let viewer = null;
  let stage = null;
  let toolbar = null;

  const modal = openModal({
    title: product.name,
    subtitle: `${product.sku} · ${product.category ? product.category.name : 'Manía Graphics'}`,
    content: detailHtml(product),
    size: 'xl',
    className: 'viewer-modal',
    onMount(instance) {
      stage = instance.panel.querySelector('#viewer-stage');
      toolbar = instance.panel.querySelector('#viewer-toolbar');
      const loading = instance.panel.querySelector('#viewer-loading');
      const quoteButton = instance.panel.querySelector('#quote-btn');

      if (quoteButton) {
        quoteButton.addEventListener('click', () => { openQuoteForm(product); });
      }

      if (toolbar) {
        toolbar.addEventListener('click', (event) => {
          const button = event.target.closest('[data-viewer-action]');
          if (!button || button.disabled || !viewer) return;
          const action = button.dataset.viewerAction;
          if (action === 'rotate') {
            const active = viewer.toggleAutoRotate();
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
            button.title = active ? 'Pausar el giro automático' : 'Activar el giro automático';
          } else if (action === 'zoom-in') {
            viewer.zoom(0.82);
          } else if (action === 'zoom-out') {
            viewer.zoom(1.22);
          } else if (action === 'reset') {
            viewer.resetView();
          }
        });
      }

      (async () => {
        try {
          const mod = await import('./viewer3d.js');
          if (instance.isClosed()) return;
          const created = await mod.createViewer(stage, product, { reducedMotion: prefersReducedMotion() });
          if (instance.isClosed()) {
            created.dispose();
            return;
          }
          viewer = created;
          if (loading) loading.remove();
          const rotateBtn = instance.panel.querySelector('[data-viewer-action="rotate"]');
          if (rotateBtn) {
            rotateBtn.classList.toggle('is-active', created.autoRotate);
            rotateBtn.setAttribute('aria-pressed', String(created.autoRotate));
            rotateBtn.title = created.autoRotate ? 'Pausar el giro automático' : 'Activar el giro automático';
          }
        } catch (error) {
          if (instance.isClosed()) return;
          showFallback(stage, loading, product, toolbar);
        }
      })();
    },
    onClose() {
      if (viewer) {
        try { viewer.dispose(); } catch (_) { /* ya liberado */ }
        viewer = null;
      }
    }
  });

  return modal;
}
