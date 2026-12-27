import { api } from './api.js';
import { icon, categoryIcon } from './icons.js';
import { SwitchAlert } from './alerts.js';
import { openModal } from './modal.js';
import { emptyState } from './ui.js';
import { esc, plural, setBusy, setFormAlert } from './utils.js';
import {
  CATEGORY_ICON_OPTIONS, refreshCategories, renderPageError
} from './admin-helpers.js';

function categoryCard(category, isAdmin) {
  const color = category.color || '#7C3AED';
  const productCount = Number(category.product_count || 0);
  return `
    <article class="cat-admin-card" style="--cat:${esc(color)}">
      <div class="cat-admin-head">
        <span class="category-icon" style="color:${esc(color)};background:color-mix(in srgb, ${esc(color)} 16%, var(--surface));">${categoryIcon(category.icon || 'cube', 24)}</span>
        <div>
          <h3>${esc(category.name)}</h3>
          <small>${esc(category.slug)}</small>
        </div>
      </div>
      <p class="cat-admin-desc">${esc(category.description || 'Sin descripción. Añade un texto breve para ayudar a tus clientes a identificar esta línea.')}</p>
      <div class="cat-admin-meta">
        <span class="badge">${icon('box', 12)} ${esc(plural(productCount, 'producto activo', 'productos activos'))}</span>
        <span class="badge">${icon('tag', 12)} ${esc(color)}</span>
        <span class="badge">${icon('layers', 12)} Orden ${esc(category.sort_order)}</span>
      </div>
      <div class="cat-admin-actions">
        <button type="button" class="btn btn-soft btn-sm" data-edit-category="${category.id}">
          ${icon('edit', 15)}<span>Editar</span>
        </button>
        ${isAdmin
          ? `<button type="button" class="btn btn-danger-soft btn-sm" data-delete-category="${category.id}">
              ${icon('trash', 15)}<span>Eliminar</span>
            </button>`
          : ''}
      </div>
    </article>`;
}

function categoryFormHtml(category) {
  const editing = Boolean(category);
  const icons = CATEGORY_ICON_OPTIONS;
  const selectedIcon = category && icons.some((item) => item.id === category.icon) ? category.icon : 'cube';
  const color = category && /^#[0-9a-fA-F]{6}$/.test(String(category.color)) ? category.color : '#7C3AED';
  return `
    <form id="category-form" class="form-grid" novalidate>
      <div class="admin-form-section">Información de la categoría</div>
      <div class="form-field">
        <label for="cf-name">Nombre *</label>
        <input id="cf-name" name="name" type="text" required minlength="2" maxlength="60" autocomplete="off"
          value="${esc(category ? category.name : '')}" placeholder="Ej. Mugs personalizados">
      </div>
      <div class="form-field">
        <label for="cf-slug">Slug <small>Opcional</small></label>
        <input id="cf-slug" name="slug" type="text" maxlength="60" autocomplete="off"
          value="${esc(category ? category.slug : '')}" placeholder="Se genera del nombre">
        <p class="form-hint">Identificador para la URL del catálogo.</p>
      </div>
      <div class="form-field span-2">
        <label for="cf-description">Descripción <small>Opcional</small></label>
        <textarea id="cf-description" name="description" maxlength="300" rows="3"
          placeholder="Describe brevemente qué productos encontrarás en esta categoría.">${esc(category ? category.description || '' : '')}</textarea>
      </div>
      <div class="form-field">
        <label for="cf-icon">Icono *</label>
        <select id="cf-icon" name="icon">
          ${icons.map((item) => (
            `<option value="${esc(item.id)}" ${item.id === selectedIcon ? 'selected' : ''}>${esc(item.label)}</option>`
          )).join('')}
        </select>
        <p class="form-hint">Vista previa: <span id="cf-icon-preview" aria-hidden="true">${categoryIcon(selectedIcon, 17)}</span></p>
      </div>
      <div class="form-field">
        <label for="cf-color">Color de la categoría *</label>
        <div class="color-field">
          <input type="color" id="cf-color" value="${esc(color.toLowerCase())}" aria-label="Selector de color de la categoría">
          <input type="text" id="cf-color-hex" maxlength="7" autocomplete="off"
            value="${esc(color.toUpperCase())}" aria-label="Código hexadecimal del color de la categoría">
        </div>
        <p class="form-hint">Se usa en las tarjetas, etiquetas y el catálogo.</p>
      </div>
      <div class="form-field">
        <label for="cf-order">Orden de aparición *</label>
        <input id="cf-order" name="sort_order" type="number" min="0" max="999" step="1" inputmode="numeric" required
          value="${esc(category ? category.sort_order : 0)}">
        <p class="form-hint">Los números menores aparecen primero.</p>
      </div>

      <div class="form-alert span-2" role="alert" hidden></div>
      <div class="form-actions span-2">
        <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
        <button type="submit" class="btn btn-primary" id="cf-submit">
          ${icon('save', 17)}<span>${editing ? 'Guardar cambios' : 'Crear categoría'}</span>
        </button>
      </div>
    </form>`;
}

function openCategoryForm(category, { onSaved, defaultOrder = 0 } = {}) {
  const editing = Boolean(category);
  openModal({
    title: editing ? 'Editar categoría' : 'Nueva categoría',
    subtitle: editing
      ? `Actualiza la información de "${category.name}".`
      : 'Crea una nueva línea de productos para el catálogo.',
    size: 'md',
    className: 'admin-modal',
    content: categoryFormHtml(category),
    initialFocus: '#cf-name',
    onMount(instance) {
      const form = instance.panel.querySelector('#category-form');
      if (!form) return;
      const nameInput = form.querySelector('#cf-name');
      const slugInput = form.querySelector('#cf-slug');
      const descriptionInput = form.querySelector('#cf-description');
      const iconSelect = form.querySelector('#cf-icon');
      const iconPreview = form.querySelector('#cf-icon-preview');
      const colorInput = form.querySelector('#cf-color');
      const colorHexInput = form.querySelector('#cf-color-hex');
      const orderInput = form.querySelector('#cf-order');
      const submitButton = form.querySelector('#cf-submit');
      if (!editing) orderInput.value = String(defaultOrder);

      iconSelect.addEventListener('change', () => {
        iconPreview.innerHTML = categoryIcon(iconSelect.value, 17);
      });
      colorInput.addEventListener('input', () => {
        colorHexInput.value = colorInput.value.toUpperCase();
      });
      colorHexInput.addEventListener('input', () => {
        const value = colorHexInput.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(value)) colorInput.value = value.toLowerCase();
      });
      colorHexInput.addEventListener('blur', () => {
        let value = colorHexInput.value.trim();
        if (value && !value.startsWith('#')) value = `#${value}`;
        if (/^#[0-9a-fA-F]{6}$/.test(value)) {
          colorHexInput.value = value.toUpperCase();
          colorInput.value = value.toLowerCase();
        } else {
          colorHexInput.value = colorInput.value.toUpperCase();
        }
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        setFormAlert(form, '');
        const name = nameInput.value.trim();
        const color = colorHexInput.value.trim();
        const orderValue = orderInput.value.trim();
        if (name.length < 2) {
          setFormAlert(form, 'El nombre debe tener al menos 2 caracteres.');
          nameInput.focus();
          return;
        }
        if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
          setFormAlert(form, 'El color debe tener el formato hexadecimal #RRGGBB.');
          colorHexInput.focus();
          return;
        }
        if (orderValue === '' || !Number.isInteger(Number(orderValue)) || Number(orderValue) < 0 || Number(orderValue) > 999) {
          setFormAlert(form, 'El orden debe ser un número entero entre 0 y 999.');
          orderInput.focus();
          return;
        }
        const payload = {
          name,
          slug: slugInput.value.trim(),
          description: descriptionInput.value.trim(),
          icon: iconSelect.value,
          color: color.toLowerCase(),
          sort_order: Number(orderValue)
        };
        setBusy(submitButton, true, editing ? 'Guardando…' : 'Creando…');
        try {
          const res = editing
            ? await api.put(`/categories/${category.id}`, payload)
            : await api.post('/categories', payload);
          instance.close();
          SwitchAlert.toast('success', res.message || 'Categoría guardada correctamente');
          if (typeof onSaved === 'function') onSaved(res.category);
        } catch (error) {
          if (error.sessionExpired) return;
          setFormAlert(form, error.message || 'No se pudo guardar la categoría.');
        } finally {
          setBusy(submitButton, false);
        }
      });
    }
  });
}

export async function renderCategories(container, ctx = {}) {
  const isAdmin = Boolean(ctx.isAdmin);
  let categories = [];

  container.innerHTML = `
    <div class="admin-toolbar">
      <p class="muted" id="categories-count" style="margin:0;font-size:.88rem;">Cargando categorías…</p>
      <div class="admin-toolbar-group">
        <button type="button" class="btn btn-primary" id="new-category">
          ${icon('plus', 17)}<span>Nueva categoría</span>
        </button>
      </div>
    </div>
    <div id="categories-region" aria-live="polite">
      <div class="admin-loading"><span class="spinner" aria-hidden="true"></span> Cargando categorías…</div>
    </div>`;

  const countEl = container.querySelector('#categories-count');
  const region = container.querySelector('#categories-region');
  const newButton = container.querySelector('#new-category');

  const nextOrder = () => categories.reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), 0) + 1;

  function paint() {
    countEl.textContent = `${plural(categories.length, 'categoría registrada', 'categorías registradas')} · ${plural(
      categories.reduce((sum, item) => sum + Number(item.product_count || 0), 0),
      'producto activo en total',
      'productos activos en total'
    )}`;
    region.innerHTML = categories.length
      ? `<div class="cat-admin-grid">${categories.map((category) => categoryCard(category, isAdmin)).join('')}</div>`
      : `<div class="cat-admin-grid">
          <div style="grid-column:1/-1;">
            ${emptyState({
              iconName: 'layers',
              title: 'Aún no hay categorías registradas',
              text: 'Crea la primera categoría para empezar a organizar los productos del catálogo.'
            })}
          </div>
        </div>`;
  }

  async function load() {
    countEl.textContent = 'Cargando categorías…';
    region.innerHTML = `<div class="admin-loading"><span class="spinner" aria-hidden="true"></span> Cargando categorías…</div>`;
    try {
      categories = await refreshCategories();
      if (!region.isConnected) return;
      paint();
    } catch (error) {
      if (!region.isConnected || error.sessionExpired) return;
      countEl.textContent = 'No se pudo cargar la información';
      renderPageError(region, error, load, { title: 'No pudimos cargar las categorías' });
    }
  }

  const onSaved = () => { load(); };

  newButton.addEventListener('click', () => {
    openCategoryForm(null, { onSaved, defaultOrder: nextOrder() });
  });

  region.addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit-category]');
    if (editButton) {
      const category = categories.find((item) => Number(item.id) === Number(editButton.dataset.editCategory));
      if (category) openCategoryForm(category, { onSaved });
      return;
    }
    const deleteButton = event.target.closest('[data-delete-category]');
    if (!deleteButton) return;
    const category = categories.find((item) => Number(item.id) === Number(deleteButton.dataset.deleteCategory));
    if (!category) return;
    const result = await SwitchAlert.confirm({
      title: `¿Eliminar "${category.name}"?`,
      text: 'Esta acción no se puede deshacer. Solo puedes eliminar categorías que no tengan productos asociados.',
      icon: 'warning',
      confirmButtonText: 'Sí, eliminar',
      danger: true
    });
    if (!result.isConfirmed) return;
    setBusy(deleteButton, true, 'Eliminando…');
    try {
      const res = await api.delete(`/categories/${category.id}`);
      SwitchAlert.toast('success', res.message || 'Categoría eliminada correctamente');
      await load();
    } catch (error) {
      setBusy(deleteButton, false);
      if (error.sessionExpired) return;
      SwitchAlert.error('No se puede eliminar la categoría', error.message || 'La categoría tiene productos asociados o no existe.');
    }
  });

  await load();
}
