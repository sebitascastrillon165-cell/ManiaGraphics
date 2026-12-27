import { api } from './api.js';
import { store } from './store.js';
import { icon, categoryIcon } from './icons.js';
import { SwitchAlert } from './alerts.js';
import { openModal } from './modal.js';
import { categoryOptions } from './ui.js';
import {
  esc, fmtCOP, debounce, setBusy, setFormAlert, stockInfo, plural, MODEL_LABELS
} from './utils.js';
import {
  MODEL_TYPE_OPTIONS, refreshCategories, tableLoadingRow, tableEmptyRow, renderPageError
} from './admin-helpers.js';

const IMAGE_PATTERN = /^(\/assets\/|\/uploads\/|https?:\/\/)/;

function rowHtml(product) {
  const stock = stockInfo(product.stock);
  const category = product.category || {};
  const categoryColor = category.color || '#7C3AED';
  return `
    <tr>
      <td>
        <div class="table-product">
          <img class="table-thumb" src="${esc(product.image_url)}" alt="" loading="lazy" decoding="async">
          <div>
            <span class="table-title">${esc(product.name)}</span>
            <span class="table-sub">${esc(product.sku)}</span>
          </div>
        </div>
      </td>
      <td>
        <span class="chip" style="--chip:${esc(categoryColor)}">${categoryIcon(category.icon || 'cube', 14)} ${esc(category.name || 'Sin categoría')}</span>
      </td>
      <td><span class="cell-money">${fmtCOP(product.price)}</span></td>
      <td><span class="stock-badge tone-${stock.tone}">${esc(stock.label)}</span></td>
      <td><span class="badge">${esc(MODEL_LABELS[product.model_type] || product.model_type || 'Sin modelo')}</span></td>
      <td>
        <span class="badge ${product.active ? 'badge-success' : 'badge-warning'}">${product.active ? 'Activo' : 'Archivado'}</span>
        ${product.featured ? `<span class="badge badge-accent">${icon('star', 12)} Destacado</span>` : ''}
      </td>
      <td>
        <div class="table-actions">
          <button type="button" class="btn btn-soft btn-sm" data-edit-product="${product.id}">
            ${icon('edit', 15)}<span>Editar</span>
          </button>
          ${product.active
            ? `<button type="button" class="btn btn-ghost btn-sm" data-archive-product="${product.id}">
                ${icon('archive', 15)}<span>Archivar</span>
              </button>`
            : `<button type="button" class="btn btn-ghost btn-sm" data-restore-product="${product.id}">
                ${icon('restore', 15)}<span>Restaurar</span>
              </button>`}
        </div>
      </td>
    </tr>`;
}

function tableHtml(items) {
  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Producto</th>
          <th>Categoría</th>
          <th>Precio</th>
          <th>Stock</th>
          <th>Modelo 3D</th>
          <th>Estado</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${items.length
          ? items.map(rowHtml).join('')
          : tableEmptyRow(7, 'No se encontraron productos con los filtros actuales.')}
      </tbody>
    </table>`;
}

function previewHtml(url) {
  const value = String(url || '').trim();
  return value
    ? `<img src="${esc(value)}" alt="Vista previa del producto">`
    : icon('image', 26);
}

function attachPreviewFallback(preview) {
  const img = preview.querySelector('img');
  if (!img) return;
  img.addEventListener('error', () => {
    preview.innerHTML = icon('image', 26);
  }, { once: true });
}

function productFormHtml(product) {
  const editing = Boolean(product);
  const categoryId = product ? product.category_id : (store.categories[0] ? store.categories[0].id : '');
  const modelColor = /^#[0-9a-fA-F]{6}$/.test(String(product && product.model_color || ''))
    ? product.model_color
    : '#7c3aed';
  const imageUrl = product ? product.image_url : '';
  return `
    <form id="product-form" class="form-grid" novalidate>
      <div class="admin-form-section">Información básica</div>
      <div class="form-field span-2">
        <label for="pf-name">Nombre del producto *</label>
        <input id="pf-name" name="name" type="text" required minlength="3" maxlength="120" autocomplete="off"
          value="${esc(product ? product.name : '')}" placeholder="Ej. Mug mágico personalizado">
      </div>
      <div class="form-field">
        <label for="pf-sku">SKU <small>Opcional</small></label>
        <input id="pf-sku" name="sku" type="text" maxlength="30" autocomplete="off"
          value="${esc(product ? product.sku : '')}" placeholder="Se genera automáticamente">
        <p class="form-hint">Letras mayúsculas, números, guion o guion bajo (3 a 30 caracteres).</p>
      </div>
      <div class="form-field">
        <label for="pf-category">Categoría *</label>
        <select id="pf-category" name="category_id" required>
          ${categoryOptions(store.categories, categoryId)}
        </select>
      </div>
      <div class="form-field span-2">
        <label for="pf-description">Descripción *</label>
        <textarea id="pf-description" name="description" required minlength="10" maxlength="1500" rows="4"
          placeholder="Cuenta qué hace especial a este producto y qué se puede personalizar.">${esc(product ? product.description : '')}</textarea>
        <p class="form-hint">Mínimo 10 caracteres. Se muestra en el catálogo y en la vista 3D.</p>
      </div>

      <div class="admin-form-section">Precio e inventario</div>
      <div class="form-field">
        <label for="pf-price">Precio (COP) *</label>
        <input id="pf-price" name="price" type="number" required min="0" max="100000000" step="0.01"
          inputmode="decimal" value="${product ? Number(product.price) : ''}" placeholder="0">
      </div>
      <div class="form-field">
        <label for="pf-stock">Stock disponible *</label>
        <input id="pf-stock" name="stock" type="number" required min="0" max="100000" step="1"
          inputmode="numeric" value="${product ? Number(product.stock) : 0}">
      </div>
      <div class="form-field span-2">
        <div class="check-row">
          <label class="checkbox">
            <input type="checkbox" id="pf-featured" ${product && product.featured ? 'checked' : ''}>
            Destacado en el inicio
          </label>
          <label class="checkbox">
            <input type="checkbox" id="pf-active" ${!product || product.active ? 'checked' : ''}>
            Visible en el catálogo público
          </label>
        </div>
      </div>

      <div class="admin-form-section">Detalles y etiquetas</div>
      <div class="form-field">
        <label for="pf-color">Color <small>Opcional</small></label>
        <input id="pf-color" name="color" type="text" maxlength="60" autocomplete="off"
          value="${esc(product ? product.color || '' : '')}" placeholder="Ej. Blanco mate">
      </div>
      <div class="form-field">
        <label for="pf-material">Material <small>Opcional</small></label>
        <input id="pf-material" name="material" type="text" maxlength="80" autocomplete="off"
          value="${esc(product ? product.material || '' : '')}" placeholder="Ej. Cerámica premium">
      </div>
      <div class="form-field">
        <label for="pf-dimensions">Medidas <small>Opcional</small></label>
        <input id="pf-dimensions" name="dimensions" type="text" maxlength="80" autocomplete="off"
          value="${esc(product ? product.dimensions || '' : '')}" placeholder="Ej. 11 oz / 325 ml">
      </div>
      <div class="form-field">
        <label for="pf-tags">Etiquetas <small>Opcional</small></label>
        <input id="pf-tags" name="tags" type="text" maxlength="300" autocomplete="off"
          value="${esc(product ? (product.tags || []).join(', ') : '')}" placeholder="regalo, pareja, personalizado">
        <p class="form-hint">Sepáralas con comas. Máximo 12 etiquetas de 24 caracteres.</p>
      </div>

      <div class="admin-form-section">Imagen y modelo 3D</div>
      <div class="form-field span-2">
        <label for="pf-image-url">Imagen del producto *</label>
        <div class="image-input-row">
          <div class="image-preview" id="pf-image-preview">${previewHtml(imageUrl)}</div>
          <div class="image-input-controls">
            <input id="pf-image-url" name="image_url" type="text" required maxlength="500" inputmode="url" autocomplete="off"
              value="${esc(imageUrl)}" placeholder="/assets/products/mi-producto.png">
            <div class="admin-toolbar-group">
              <button type="button" class="btn btn-ghost btn-sm upload-btn" id="pf-upload-btn">
                ${icon('upload', 15)}<span>Subir imagen</span>
              </button>
              <input type="file" id="pf-image-file" class="sr-only" tabindex="-1" aria-hidden="true"
                accept="image/png,image/jpeg,image/webp,image/gif">
              <span class="form-hint" id="pf-upload-note">PNG, JPG, WEBP o GIF · máximo 5 MB.</span>
            </div>
            <p class="form-hint">Puedes usar una ruta local (/assets/..., /uploads/...) o una URL http(s).</p>
          </div>
        </div>
      </div>
      <div class="form-field">
        <label for="pf-model-type">Modelo 3D *</label>
        <select id="pf-model-type" name="model_type">
          ${MODEL_TYPE_OPTIONS.map((model) => (
            `<option value="${esc(model.id)}" ${product && product.model_type === model.id ? 'selected' : ''}>${esc(model.label)}</option>`
          )).join('')}
        </select>
      </div>
      <div class="form-field">
        <label for="pf-model-color">Color del modelo 3D *</label>
        <div class="color-field">
          <input type="color" id="pf-model-color" value="${esc(modelColor.toLowerCase())}" aria-label="Selector de color del modelo 3D">
          <input type="text" id="pf-model-color-hex" maxlength="7" autocomplete="off"
            value="${esc(modelColor.toUpperCase())}" aria-label="Código hexadecimal del color del modelo 3D">
        </div>
        <p class="form-hint">Color base con el que se renderiza el modelo en la vista 3D.</p>
      </div>

      <div class="form-alert span-2" role="alert" hidden></div>
      <div class="form-actions span-2">
        <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
        <button type="submit" class="btn btn-primary" id="pf-submit">
          ${icon('save', 17)}<span>${editing ? 'Guardar cambios' : 'Crear producto'}</span>
        </button>
      </div>
    </form>`;
}

function openProductForm(product, { onSaved } = {}) {
  const editing = Boolean(product);
  openModal({
    title: editing ? 'Editar producto' : 'Nuevo producto',
    subtitle: editing
      ? `${product.name} · ${product.sku}`
      : 'Completa los datos para publicarlo en el catálogo y en la vista 3D.',
    size: 'lg',
    className: 'admin-modal',
    content: productFormHtml(product),
    initialFocus: '#pf-name',
    onMount(instance) {
      const form = instance.panel.querySelector('#product-form');
      if (!form) return;
      const nameInput = form.querySelector('#pf-name');
      const skuInput = form.querySelector('#pf-sku');
      const categorySelect = form.querySelector('#pf-category');
      const descriptionInput = form.querySelector('#pf-description');
      const priceInput = form.querySelector('#pf-price');
      const stockInput = form.querySelector('#pf-stock');
      const featuredInput = form.querySelector('#pf-featured');
      const activeInput = form.querySelector('#pf-active');
      const baseColorInput = form.querySelector('#pf-color');
      const materialInput = form.querySelector('#pf-material');
      const dimensionsInput = form.querySelector('#pf-dimensions');
      const tagsInput = form.querySelector('#pf-tags');
      const imageUrlInput = form.querySelector('#pf-image-url');
      const preview = form.querySelector('#pf-image-preview');
      const uploadButton = form.querySelector('#pf-upload-btn');
      const fileInput = form.querySelector('#pf-image-file');
      const uploadNote = form.querySelector('#pf-upload-note');
      const modelTypeSelect = form.querySelector('#pf-model-type');
      const modelColorInput = form.querySelector('#pf-model-color');
      const modelHexInput = form.querySelector('#pf-model-color-hex');
      const submitButton = form.querySelector('#pf-submit');

      const updatePreview = () => {
        preview.innerHTML = previewHtml(imageUrlInput.value);
        attachPreviewFallback(preview);
      };
      attachPreviewFallback(preview);

      imageUrlInput.addEventListener('input', updatePreview);
      imageUrlInput.addEventListener('change', updatePreview);

      uploadButton.addEventListener('click', () => { fileInput.click(); });
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          uploadNote.textContent = 'La imagen supera el límite de 5 MB.';
          fileInput.value = '';
          return;
        }
        setBusy(uploadButton, true, 'Subiendo…');
        uploadNote.textContent = 'Subiendo imagen…';
        try {
          const res = await api.upload(file);
          imageUrlInput.value = res.url;
          updatePreview();
          const kb = Math.max(1, Math.round(Number(res.size || file.size || 0) / 1024));
          uploadNote.textContent = `Imagen subida (${kb} KB).`;
          SwitchAlert.toast('success', res.message || 'Imagen subida correctamente');
        } catch (error) {
          uploadNote.textContent = 'No se pudo subir la imagen.';
          if (!error.sessionExpired) {
            SwitchAlert.error('Error al subir la imagen', error.message || 'Intenta nuevamente.');
          }
        } finally {
          setBusy(uploadButton, false);
          fileInput.value = '';
        }
      });

      modelColorInput.addEventListener('input', () => {
        modelHexInput.value = modelColorInput.value.toUpperCase();
      });
      modelHexInput.addEventListener('input', () => {
        const value = modelHexInput.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(value)) modelColorInput.value = value.toLowerCase();
      });
      modelHexInput.addEventListener('blur', () => {
        let value = modelHexInput.value.trim();
        if (value && !value.startsWith('#')) value = `#${value}`;
        if (/^#[0-9a-fA-F]{6}$/.test(value)) {
          modelHexInput.value = value.toUpperCase();
          modelColorInput.value = value.toLowerCase();
        } else {
          modelHexInput.value = modelColorInput.value.toUpperCase();
        }
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        setFormAlert(form, '');
        const name = nameInput.value.trim();
        const description = descriptionInput.value.trim();
        const imageUrl = imageUrlInput.value.trim();
        const modelColor = modelHexInput.value.trim();
        const priceValue = priceInput.value.trim();
        const stockValue = stockInput.value.trim();

        if (name.length < 3) {
          setFormAlert(form, 'El nombre debe tener al menos 3 caracteres.');
          nameInput.focus();
          return;
        }
        if (!categorySelect.value) {
          setFormAlert(form, 'Selecciona una categoría para el producto.');
          categorySelect.focus();
          return;
        }
        if (description.length < 10) {
          setFormAlert(form, 'La descripción debe tener al menos 10 caracteres.');
          descriptionInput.focus();
          return;
        }
        if (priceValue === '' || Number.isNaN(Number(priceValue)) || Number(priceValue) < 0) {
          setFormAlert(form, 'Ingresa un precio válido mayor o igual a 0.');
          priceInput.focus();
          return;
        }
        if (stockValue === '' || !Number.isInteger(Number(stockValue)) || Number(stockValue) < 0) {
          setFormAlert(form, 'El stock debe ser un número entero mayor o igual a 0.');
          stockInput.focus();
          return;
        }
        if (!IMAGE_PATTERN.test(imageUrl)) {
          setFormAlert(form, 'La imagen debe ser una ruta local (/assets/..., /uploads/...) o una URL http(s) válida.');
          imageUrlInput.focus();
          return;
        }
        if (!/^#[0-9a-fA-F]{6}$/.test(modelColor)) {
          setFormAlert(form, 'El color del modelo 3D debe tener el formato hexadecimal #RRGGBB.');
          modelHexInput.focus();
          return;
        }

        const payload = {
          name,
          sku: skuInput.value.trim(),
          category_id: Number(categorySelect.value),
          description,
          price: Number(priceValue),
          stock: Number(stockValue),
          color: baseColorInput.value.trim(),
          material: materialInput.value.trim(),
          dimensions: dimensionsInput.value.trim(),
          tags: tagsInput.value.trim(),
          image_url: imageUrl,
          model_type: modelTypeSelect.value,
          model_color: modelColor.toLowerCase(),
          featured: featuredInput.checked,
          active: activeInput.checked
        };

        setBusy(submitButton, true, editing ? 'Guardando…' : 'Creando…');
        try {
          const res = editing
            ? await api.put(`/products/${product.id}`, payload)
            : await api.post('/products', payload);
          instance.close();
          SwitchAlert.toast('success', res.message || 'Producto guardado correctamente');
          if (typeof onSaved === 'function') onSaved(res.product);
        } catch (error) {
          if (error.sessionExpired) return;
          setFormAlert(form, error.message || 'No se pudo guardar el producto.');
          const field = error.details && error.details.field;
          if (field === 'sku') skuInput.focus();
          else if (field === 'name' || field === 'nombre') nameInput.focus();
          else if (field === 'image_url' || field === 'imagen') imageUrlInput.focus();
          else if (field === 'category_id') categorySelect.focus();
        } finally {
          setBusy(submitButton, false);
        }
      });
    }
  });
}

export async function renderProducts(container, ctx = {}) {
  const params = ctx.params || {};
  const state = {
    search: String(params.q || params.buscar || ''),
    category: String(params.categoria || ''),
    status: ['all', 'active', 'archived'].includes(params.estado) ? params.estado : 'all',
    items: [],
    total: 0,
    requestId: 0,
    openedNew: false
  };

  container.innerHTML = `
    <div class="admin-toolbar">
      <div class="admin-toolbar-group">
        <div class="search-box">
          ${icon('search', 16)}
          <input type="search" id="products-search" placeholder="Buscar por nombre, SKU o etiqueta…"
            aria-label="Buscar productos" value="${esc(state.search)}" autocomplete="off">
        </div>
      </div>
      <div class="admin-toolbar-group">
        <select id="products-category" aria-label="Filtrar por categoría">
          ${categoryOptions(store.categories, state.category, { includeAll: true, allLabel: 'Todas las categorías' })}
        </select>
        <select id="products-status" aria-label="Filtrar por estado">
          <option value="all" ${state.status === 'all' ? 'selected' : ''}>Todos los estados</option>
          <option value="active" ${state.status === 'active' ? 'selected' : ''}>Solo activos</option>
          <option value="archived" ${state.status === 'archived' ? 'selected' : ''}>Solo archivados</option>
        </select>
        <button type="button" class="btn btn-primary" id="products-new">
          ${icon('plus', 17)}<span>Nuevo producto</span>
        </button>
      </div>
    </div>

    <section class="panel-card table-card" aria-labelledby="products-list-title">
      <div class="panel-card-head">
        <div>
          <h2 class="panel-card-title" id="products-list-title">${icon('box', 20)} Productos registrados</h2>
          <p class="panel-card-sub" id="products-count">Cargando productos…</p>
        </div>
      </div>
      <div class="table-wrap" id="products-table" aria-live="polite">
        <table class="data-table"><tbody>${tableLoadingRow(7, 'Cargando productos…')}</tbody></table>
      </div>
    </section>`;

  const tableWrap = container.querySelector('#products-table');
  const countEl = container.querySelector('#products-count');
  const searchInput = container.querySelector('#products-search');
  const categorySelect = container.querySelector('#products-category');
  const statusSelect = container.querySelector('#products-status');
  const newButton = container.querySelector('#products-new');

  const onSaved = () => {
    load();
    refreshCategories().catch(() => {});
  };

  function renderTable() {
    tableWrap.innerHTML = tableHtml(state.items);
    countEl.textContent = state.total > state.items.length
      ? `Mostrando ${state.items.length} de ${state.total} productos`
      : `${plural(state.total, 'producto', 'productos')} encontrados`;
  }

  async function load() {
    const request = ++state.requestId;
    countEl.textContent = 'Cargando productos…';
    tableWrap.innerHTML = `<table class="data-table"><tbody>${tableLoadingRow(7, 'Cargando productos…')}</tbody></table>`;
    const query = new URLSearchParams({ limit: '100', sort: 'recent', includeInactive: '1' });
    if (state.search.trim()) query.set('search', state.search.trim());
    if (state.category) query.set('category', state.category);
    if (state.status === 'active') query.set('active', '1');
    if (state.status === 'archived') query.set('active', '0');
    try {
      const res = await api.get(`/products?${query.toString()}`);
      if (request !== state.requestId || !tableWrap.isConnected) return;
      state.items = Array.isArray(res.items) ? res.items : [];
      state.total = Number(res.total) || 0;
      renderTable();
    } catch (error) {
      if (request !== state.requestId || !tableWrap.isConnected) return;
      countEl.textContent = 'No se pudo cargar la información';
      if (error.sessionExpired) return;
      renderPageError(tableWrap, error, load, { title: 'No pudimos cargar los productos' });
    }
  }

  const debouncedSearch = debounce(() => { load(); }, 320);

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    debouncedSearch();
  });
  categorySelect.addEventListener('change', () => {
    state.category = categorySelect.value;
    load();
  });
  statusSelect.addEventListener('change', () => {
    state.status = statusSelect.value;
    load();
  });
  newButton.addEventListener('click', () => {
    openProductForm(null, { onSaved });
  });

  tableWrap.addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit-product]');
    if (editButton) {
      const product = state.items.find((item) => Number(item.id) === Number(editButton.dataset.editProduct));
      if (product) openProductForm(product, { onSaved });
      return;
    }
    const archiveButton = event.target.closest('[data-archive-product]');
    if (archiveButton) {
      const product = state.items.find((item) => Number(item.id) === Number(archiveButton.dataset.archiveProduct));
      if (!product) return;
      const result = await SwitchAlert.confirm({
        title: `¿Archivar "${product.name}"?`,
        text: 'Dejará de mostrarse en el catálogo público y en las cotizaciones. Podrás restaurarlo cuando quieras.',
        icon: 'warning',
        confirmButtonText: 'Sí, archivar',
        danger: true
      });
      if (!result.isConfirmed) return;
      setBusy(archiveButton, true, 'Archivando…');
      try {
        const res = await api.delete(`/products/${product.id}`);
        SwitchAlert.toast('success', res.message || 'Producto archivado correctamente');
        await load();
        refreshCategories().catch(() => {});
      } catch (error) {
        setBusy(archiveButton, false);
        if (error.sessionExpired) return;
        SwitchAlert.error('No se pudo archivar', error.message || 'Intenta nuevamente.');
      }
      return;
    }
    const restoreButton = event.target.closest('[data-restore-product]');
    if (restoreButton) {
      const product = state.items.find((item) => Number(item.id) === Number(restoreButton.dataset.restoreProduct));
      if (!product) return;
      const result = await SwitchAlert.confirm({
        title: `¿Restaurar "${product.name}"?`,
        text: 'El producto volverá a estar visible en el catálogo público y disponible para cotizar.',
        icon: 'question',
        confirmButtonText: 'Sí, restaurar'
      });
      if (!result.isConfirmed) return;
      setBusy(restoreButton, true, 'Restaurando…');
      try {
        const res = await api.post(`/products/${product.id}/restore`, {});
        SwitchAlert.toast('success', res.message || 'Producto restaurado correctamente');
        await load();
        refreshCategories().catch(() => {});
      } catch (error) {
        setBusy(restoreButton, false);
        if (error.sessionExpired) return;
        SwitchAlert.error('No se pudo restaurar', error.message || 'Intenta nuevamente.');
      }
    }
  });

  await load();
  if (!container.isConnected) return;

  if (params.nuevo === '1' && !state.openedNew) {
    state.openedNew = true;
    try { history.replaceState(null, '', '#/panel/productos'); } catch (_) { /* historial no disponible */ }
    openProductForm(null, { onSaved });
  }
}
