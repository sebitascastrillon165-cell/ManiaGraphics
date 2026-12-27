import { api } from './api.js';
import { setUser, notifyAuthChanged } from './store.js';
import { icon } from './icons.js';
import { SwitchAlert } from './alerts.js';
import { openModal } from './modal.js';
import {
  esc, fmtDate, relativeTime, initials, plural, setBusy, setFormAlert, ROLE_LABELS
} from './utils.js';
import { tableLoadingRow, renderPageError } from './admin-helpers.js';

function userFormHtml(user, currentUserId) {
  const editing = Boolean(user);
  const isSelf = editing && Number(user.id) === Number(currentUserId);
  const role = editing ? user.role : 'gestor';
  return `
    <form id="user-form" class="form-grid" novalidate>
      <div class="admin-form-section">Datos de la cuenta</div>
      <div class="form-field">
        <label for="uf-name">Nombre completo *</label>
        <input id="uf-name" name="name" type="text" required minlength="2" maxlength="80" autocomplete="off"
          value="${esc(user ? user.name : '')}" placeholder="Ej. Laura Gómez">
      </div>
      <div class="form-field">
        <label for="uf-email">Correo electrónico *</label>
        <input id="uf-email" name="email" type="email" required maxlength="120" autocomplete="off"
          value="${esc(user ? user.email : '')}" placeholder="persona@maniagraphics.com">
      </div>
      <div class="form-field">
        <label for="uf-phone">Teléfono <small>Opcional</small></label>
        <input id="uf-phone" name="phone" type="tel" maxlength="30" autocomplete="off"
          value="${esc(user ? user.phone || '' : '')}" placeholder="Número de contacto">
      </div>
      <div class="form-field">
        <label for="uf-role">Rol *</label>
        <select id="uf-role" name="role" ${isSelf ? 'disabled' : ''}>
          <option value="gestor" ${role === 'gestor' ? 'selected' : ''}>Gestor</option>
          <option value="admin" ${role === 'admin' ? 'selected' : ''}>Administrador</option>
        </select>
        <p class="form-hint">${isSelf
          ? 'No puedes cambiar tu propio rol ni desactivar tu cuenta.'
          : 'Los administradores también pueden gestionar usuarios y eliminar categorías.'}</p>
      </div>

      <div class="admin-form-section">Seguridad y acceso</div>
      <div class="form-field">
        <label for="uf-password">${editing ? 'Nueva contraseña <small>Opcional</small>' : 'Contraseña *'}</label>
        <input id="uf-password" name="password" type="password" minlength="8" maxlength="128"
          autocomplete="new-password" ${editing ? '' : 'required'} placeholder="${editing ? 'Déjala vacía para conservarla' : 'Mínimo 8 caracteres'}">
        <p class="form-hint">Debe tener al menos 8 caracteres, una letra y un número.</p>
      </div>
      <div class="form-field">
        <label>Estado de la cuenta</label>
        <div class="check-row" style="min-height:2.7rem;align-items:center;">
          <label class="checkbox">
            <input type="checkbox" id="uf-active" ${!editing || user.active ? 'checked' : ''} ${isSelf ? 'disabled' : ''}>
            Cuenta activa (puede iniciar sesión)
          </label>
        </div>
      </div>

      <div class="form-alert span-2" role="alert" hidden></div>
      <div class="form-actions span-2">
        <button type="button" class="btn btn-ghost" data-modal-close>Cancelar</button>
        <button type="submit" class="btn btn-primary" id="uf-submit">
          ${icon('save', 17)}<span>${editing ? 'Guardar cambios' : 'Crear usuario'}</span>
        </button>
      </div>
    </form>`;
}

function openUserForm(user, { currentUserId, onSaved } = {}) {
  const editing = Boolean(user);
  const isSelf = editing && Number(user.id) === Number(currentUserId);
  openModal({
    title: editing ? 'Editar usuario' : 'Nuevo usuario',
    subtitle: editing
      ? `Actualiza los datos y permisos de ${user.name}.`
      : 'Crea una cuenta para que otra persona acceda al panel de gestión.',
    size: 'md',
    className: 'admin-modal',
    content: userFormHtml(user, currentUserId),
    initialFocus: '#uf-name',
    onMount(instance) {
      const form = instance.panel.querySelector('#user-form');
      if (!form) return;
      const nameInput = form.querySelector('#uf-name');
      const emailInput = form.querySelector('#uf-email');
      const phoneInput = form.querySelector('#uf-phone');
      const roleSelect = form.querySelector('#uf-role');
      const passwordInput = form.querySelector('#uf-password');
      const activeInput = form.querySelector('#uf-active');
      const submitButton = form.querySelector('#uf-submit');

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        setFormAlert(form, '');
        const name = nameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;
        const role = roleSelect.value;
        const active = activeInput.checked;

        if (name.length < 2) {
          setFormAlert(form, 'El nombre debe tener al menos 2 caracteres.');
          nameInput.focus();
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFormAlert(form, 'Ingresa un correo electrónico válido.');
          emailInput.focus();
          return;
        }
        if (!['admin', 'gestor'].includes(role)) {
          setFormAlert(form, 'Selecciona un rol válido.');
          roleSelect.focus();
          return;
        }
        if (!editing || password !== '') {
          if (password.length < 8) {
            setFormAlert(form, 'La contraseña debe tener al menos 8 caracteres.');
            passwordInput.focus();
            return;
          }
          if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password) || !/\d/.test(password)) {
            setFormAlert(form, 'La contraseña debe incluir al menos una letra y un número.');
            passwordInput.focus();
            return;
          }
        }

        const payload = {
          name,
          email,
          phone: phoneInput.value.trim(),
          role,
          active
        };
        if (password !== '') payload.password = password;

        setBusy(submitButton, true, editing ? 'Guardando…' : 'Creando…');
        try {
          const res = editing
            ? await api.put(`/users/${user.id}`, payload)
            : await api.post('/users', payload);
          if (isSelf && res.user) {
            setUser(res.user);
            notifyAuthChanged();
          }
          instance.close();
          SwitchAlert.toast('success', res.message || 'Usuario guardado correctamente');
          if (typeof onSaved === 'function') onSaved(res.user);
        } catch (error) {
          if (error.sessionExpired) return;
          setFormAlert(form, error.message || 'No se pudo guardar el usuario.');
          if (error.status === 409) emailInput.focus();
        } finally {
          setBusy(submitButton, false);
        }
      });
    }
  });
}

export async function renderUsers(container, ctx = {}) {
  const currentUser = ctx.user || {};
  let items = [];
  let query = '';

  container.innerHTML = `
    <div class="notice-strip" role="note">
      ${icon('shield', 19)}
      <span>Los administradores pueden crear, editar y eliminar cuentas. Los gestores acceden al catálogo, las categorías y los pedidos, pero no a la gestión de usuarios.</span>
    </div>
    <div class="admin-toolbar">
      <div class="admin-toolbar-group" style="flex:1 1 260px;">
        <div class="search-box">
          ${icon('search', 16)}
          <input type="search" id="users-search" placeholder="Buscar por nombre, correo o rol…"
            aria-label="Buscar usuarios" autocomplete="off">
        </div>
      </div>
      <div class="admin-toolbar-group">
        <button type="button" class="btn btn-primary" id="users-new">
          ${icon('plus', 17)}<span>Nuevo usuario</span>
        </button>
      </div>
    </div>
    <section class="panel-card table-card" aria-labelledby="users-list-title">
      <div class="panel-card-head">
        <div>
          <h2 class="panel-card-title" id="users-list-title">${icon('users', 20)} Cuentas del equipo</h2>
          <p class="panel-card-sub" id="users-count">Cargando usuarios…</p>
        </div>
      </div>
      <div class="table-wrap" id="users-table" aria-live="polite">
        <table class="data-table"><tbody>${tableLoadingRow(6, 'Cargando usuarios…')}</tbody></table>
      </div>
    </section>`;

  const searchInput = container.querySelector('#users-search');
  const newButton = container.querySelector('#users-new');
  const tableWrap = container.querySelector('#users-table');
  const countEl = container.querySelector('#users-count');

  function userRow(user) {
    const roleLabel = ROLE_LABELS[user.role] || user.role;
    const isSelf = Number(user.id) === Number(currentUser.id);
    return `
      <tr>
        <td>
          <div class="table-product">
            <span class="avatar">${esc(initials(user.name))}</span>
            <div>
              <span class="table-title">${esc(user.name)} ${isSelf ? '<span class="badge badge-accent">Tú</span>' : ''}</span>
              <span class="table-sub">${esc(user.email)}</span>
            </div>
          </div>
        </td>
        <td>
          <span class="badge ${user.role === 'admin' ? 'badge-accent' : ''}">
            ${icon('shield', 12)} ${esc(roleLabel)}
          </span>
        </td>
        <td>${esc(user.phone || '—')}</td>
        <td>
          <span class="badge ${user.active ? 'badge-success' : 'badge-warning'}">
            ${user.active ? 'Activo' : 'Inactivo'}
          </span>
        </td>
        <td>
          <span class="table-sub" style="margin-top:0;" title="${esc(user.last_login ? fmtDate(user.last_login, { time: true }) : '')}">
            ${user.last_login ? esc(relativeTime(user.last_login)) : 'Sin ingresos'}
          </span>
        </td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-soft btn-sm" data-edit-user="${user.id}">
              ${icon('edit', 15)}<span>Editar</span>
            </button>
            ${isSelf ? '' : `
              <button type="button" class="btn btn-danger-soft btn-sm" data-delete-user="${user.id}">
                ${icon('trash', 15)}<span>Eliminar</span>
              </button>`}
          </div>
        </td>
      </tr>`;
  }

  function renderTable() {
    const term = query.trim().toLowerCase();
    const filtered = !term ? items : items.filter((user) => {
      const haystack = [user.name, user.email, user.phone, user.role, ROLE_LABELS[user.role]].join(' ').toLowerCase();
      return haystack.includes(term);
    });
    tableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Teléfono</th>
            <th>Estado</th>
            <th>Último ingreso</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.length
            ? filtered.map(userRow).join('')
            : `<tr><td colspan="6" class="table-empty">${esc(term
              ? 'No hay usuarios que coincidan con la búsqueda.'
              : 'Aún no hay usuarios registrados.')}</td></tr>`}
        </tbody>
      </table>`;
    countEl.textContent = term
      ? `${filtered.length} de ${plural(items.length, 'usuario', 'usuarios')} coinciden con la búsqueda`
      : plural(items.length, 'usuario registrado', 'usuarios registrados');
  }

  async function load() {
    countEl.textContent = 'Cargando usuarios…';
    tableWrap.innerHTML = `<table class="data-table"><tbody>${tableLoadingRow(6, 'Cargando usuarios…')}</tbody></table>`;
    try {
      const res = await api.get('/users');
      if (!tableWrap.isConnected) return;
      items = Array.isArray(res.items) ? res.items : [];
      renderTable();
    } catch (error) {
      if (!tableWrap.isConnected || error.sessionExpired) return;
      countEl.textContent = 'No se pudo cargar la información';
      renderPageError(tableWrap, error, load, { title: 'No pudimos cargar los usuarios' });
    }
  }

  const onSaved = () => { load(); };

  searchInput.addEventListener('input', () => {
    query = searchInput.value;
    renderTable();
  });

  newButton.addEventListener('click', () => {
    openUserForm(null, { currentUserId: currentUser.id, onSaved });
  });

  tableWrap.addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit-user]');
    if (editButton) {
      const user = items.find((item) => Number(item.id) === Number(editButton.dataset.editUser));
      if (user) openUserForm(user, { currentUserId: currentUser.id, onSaved });
      return;
    }
    const deleteButton = event.target.closest('[data-delete-user]');
    if (!deleteButton) return;
    const user = items.find((item) => Number(item.id) === Number(deleteButton.dataset.deleteUser));
    if (!user) return;
    const result = await SwitchAlert.confirm({
      title: `¿Eliminar a ${user.name}?`,
      text: `Se eliminará la cuenta ${user.email} y no podrá volver a iniciar sesión. Los pedidos asociados se conservarán en el historial.`,
      icon: 'warning',
      confirmButtonText: 'Sí, eliminar',
      danger: true
    });
    if (!result.isConfirmed) return;
    setBusy(deleteButton, true, 'Eliminando…');
    try {
      const res = await api.delete(`/users/${user.id}`);
      SwitchAlert.toast('success', res.message || 'Usuario eliminado correctamente');
      await load();
    } catch (error) {
      setBusy(deleteButton, false);
      if (error.sessionExpired) return;
      SwitchAlert.error('No se pudo eliminar el usuario', error.message || 'Intenta nuevamente.');
    }
  });

  await load();
}
