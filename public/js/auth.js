import { api, clearSession, getToken, setSession } from './api.js';
import { store, setUser, isStaff, notifyAuthChanged } from './store.js';
import { icon } from './icons.js';
import { SwitchAlert } from './alerts.js';
import { hydrateFromUser, handleLogout, openPanel, getState, subscribe, THEMES, VISION_MODES } from './a11y.js';
import { navigate } from './navigate.js';
import {
  esc, fmtDate, initials, safeNext, setBusy, setFormAlert, ROLE_LABELS
} from './utils.js';

const DEMO_USERS = [
  { role: 'Administrador', email: 'admin@maniagraphics.com', password: 'Mania2026*', name: 'Manía Administrador' },
  { role: 'Gestor', email: 'gestor@maniagraphics.com', password: 'Gestion2026*', name: 'Laura Gestora' }
];

export async function logout({ silent = false, redirect = true } = {}) {
  const token = getToken();
  clearSession();
  setUser(null);
  handleLogout();
  notifyAuthChanged();
  if (token) {
    try {
      await api.post('/auth/logout', {}, { auth: false, headers: { Authorization: `Bearer ${token}` } });
    } catch (_) { /* el cierre local ya se completó */ }
  }
  if (!silent) SwitchAlert.toast('success', 'Sesión cerrada. ¡Hasta pronto!');
  if (redirect) navigate('/');
}

export async function confirmLogout() {
  const result = await SwitchAlert.base.fire({
    icon: 'warning',
    title: '¿Cerrar sesión?',
    text: 'Tendrás que ingresar tus credenciales nuevamente para acceder al panel de gestión.',
    showCancelButton: true,
    confirmButtonText: 'Sí, cerrar sesión',
    cancelButtonText: 'Quedarme'
  });
  if (result.isConfirmed) await logout();
  return result.isConfirmed;
}

export function renderLogin(main, { next = '' } = {}) {
  const fallbackNext = next && !String(next).startsWith('/login') ? safeNext(next, '') : '';
  main.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <aside class="auth-visual" aria-label="Información de Manía Graphics">
          <a class="auth-brand" href="#/" aria-label="Manía Graphics, ir al inicio">
            <img src="/assets/brand/logo-192.png" alt="">
            <span><strong>Manía Graphics</strong><small>Estudio de personalización</small></span>
          </a>
          <div class="auth-visual-body">
            <h1>Tu creatividad también se administra.</h1>
            <p>Inicia sesión para gestionar productos, categorías, pedidos y usuarios de Manía Graphics desde un solo lugar.</p>
            <ul class="auth-points">
              <li>${icon('checkCircle', 17)} Catálogo, stock y vista 3D siempre al día</li>
              <li>${icon('checkCircle', 17)} Cotizaciones y pedidos organizados por estado</li>
              <li>${icon('checkCircle', 17)} Preferencias de accesibilidad sincronizadas con tu cuenta</li>
            </ul>
          </div>
          <span class="auth-visual-foot">Manía Graphics · Panel de gestión</span>
        </aside>
        <section class="auth-panel" aria-labelledby="login-title">
          <a class="auth-back" href="#/">${icon('chevronLeft', 16)} Volver al sitio</a>
          <h2 id="login-title">Bienvenido de nuevo</h2>
          <p class="auth-sub">Ingresa con tu cuenta de administrador o gestor.</p>
          <form class="auth-form" id="login-form" novalidate>
            <div class="form-field">
              <label for="login-email">Correo electrónico</label>
              <input id="login-email" name="email" type="email" required autocomplete="username" placeholder="tucorreo@ejemplo.com" autofocus>
            </div>
            <div class="form-field">
              <label for="login-password">Contraseña</label>
              <div class="password-field">
                <input id="login-password" name="password" type="password" required minlength="8" autocomplete="current-password" placeholder="Tu contraseña">
                <button type="button" class="password-toggle" id="toggle-password" aria-label="Mostrar contraseña" aria-pressed="false">${icon('eye', 19)}</button>
              </div>
            </div>
            <div class="auth-row">
              <label class="checkbox" for="login-remember">
                <input type="checkbox" id="login-remember" name="remember">
                Recordar mi sesión
              </label>
              <span class="muted" style="font-size: .78rem;">Sesión protegida con JWT</span>
            </div>
            <div class="form-alert" id="login-error" role="alert" hidden></div>
            <button type="submit" class="btn btn-primary btn-lg btn-block" id="login-submit">
              ${icon('logIn', 18)}<span>Iniciar sesión</span>
            </button>
          </form>
          <details class="demo-creds">
            <summary>Credenciales de demostración</summary>
            ${DEMO_USERS.map((demo, index) => `
              <div class="demo-cred">
                <div>
                  <strong>${esc(demo.role)}</strong>
                  <code>${esc(demo.email)}</code>
                  <small>Contraseña: ${esc(demo.password)}</small>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-fill-demo="${index}">Usar</button>
              </div>`).join('')}
          </details>
        </section>
      </div>
    </div>`;

  const root = main.querySelector('.auth-page');
  const form = root.querySelector('#login-form');
  const emailInput = root.querySelector('#login-email');
  const passwordInput = root.querySelector('#login-password');
  const toggleButton = root.querySelector('#toggle-password');
  const submitButton = root.querySelector('#login-submit');
  const errorBox = root.querySelector('#login-error');
  const rememberInput = root.querySelector('#login-remember');

  const showInlineError = (message) => {
    setFormAlert(form, message);
    if (message) errorBox.focus?.();
  };

  toggleButton.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    toggleButton.setAttribute('aria-pressed', String(show));
    toggleButton.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    toggleButton.innerHTML = icon(show ? 'eyeOff' : 'eye', 19);
    passwordInput.focus();
  });

  root.addEventListener('click', (event) => {
    const fill = event.target.closest('[data-fill-demo]');
    if (!fill) return;
    const demo = DEMO_USERS[Number(fill.dataset.fillDemo)];
    if (!demo) return;
    emailInput.value = demo.email;
    passwordInput.value = demo.password;
    showInlineError('');
    submitButton.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showInlineError('');
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email) {
      showInlineError('Ingresa tu correo electrónico.');
      emailInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showInlineError('Ingresa un correo electrónico válido.');
      emailInput.focus();
      return;
    }
    if (!password) {
      showInlineError('Ingresa tu contraseña.');
      passwordInput.focus();
      return;
    }
    setBusy(submitButton, true, 'Ingresando…');
    try {
      const remember = rememberInput.checked;
      const res = await api.post('/auth/login', { email, password, remember }, { auth: false });
      setSession({ token: res.token, user: res.user, remember });
      setUser(res.user, { persist: false });
      notifyAuthChanged();
      try { await hydrateFromUser(res.user); } catch (_) { /* preferencias locales siguen vigentes */ }
      const defaultNext = isStaff(res.user) ? '/panel' : '/perfil';
      const destination = fallbackNext || defaultNext;
      const firstName = String(res.user.name || '').trim().split(/\s+/)[0] || 'de nuevo';
      setBusy(submitButton, false);
      await SwitchAlert.fire({
        icon: 'success',
        title: `¡Hola, ${firstName}!`,
        text: 'Tu sesión se inició correctamente.',
        confirmButtonText: 'Continuar',
        timer: 1700,
        timerProgressBar: true
      });
      navigate(destination);
    } catch (error) {
      setBusy(submitButton, false);
      if (error.status === 423) {
        await SwitchAlert.warning('Cuenta bloqueada temporalmente', error.message);
      } else {
        showInlineError(error.message || 'No se pudo iniciar sesión.');
        SwitchAlert.error('No pudimos iniciar sesión', error.message || 'Revisa tus datos e inténtalo nuevamente.');
      }
    }
  });
}

function prefSummary() {
  const state = getState();
  const theme = THEMES.find((t) => t.id === state.themeId) || THEMES[0];
  const vision = VISION_MODES.find((v) => v.id === state.vision) || VISION_MODES[0];
  const modes = { light: 'Claro', dark: 'Oscuro', auto: 'Automático' };
  return [
    ['Tema', state.accent ? `Personalizado (${state.accent})` : theme.name],
    ['Apariencia', modes[state.themeMode] || 'Automático'],
    ['Perfil de visión', vision.name],
    ['Tamaño de texto', `${state.textSize}%`],
    ['Alto contraste', state.highContrast ? 'Activado' : 'Desactivado'],
    ['Fuente para dislexia', state.dyslexia ? 'Activada' : 'Desactivada'],
    ['Espaciado de lectura', state.spacing ? 'Activado' : 'Desactivado'],
    ['Reducir movimiento', state.reduceMotion ? 'Activado' : 'Desactivado']
  ];
}

export function renderPerfil(main) {
  const user = store.user;
  if (!user) return;
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const firstName = String(user.name || '').trim().split(/\s+/)[0] || 'Hola';

  main.innerHTML = `
    <div class="container profile-page">
      <header class="profile-head">
        <span class="avatar avatar-lg" id="profile-avatar" aria-hidden="true">${esc(initials(user.name))}</span>
        <div class="profile-meta">
          <h1 id="profile-greeting">Hola, ${esc(firstName)}</h1>
          <p>${esc(user.email)} · ${esc(roleLabel)}</p>
          <div class="profile-badges">
            <span class="badge badge-accent">${icon('shield', 13)} ${esc(roleLabel)}</span>
            <span class="badge">${icon('calendar', 13)} Miembro desde ${esc(fmtDate(user.created_at))}</span>
            ${user.last_login ? `<span class="badge">${icon('clock', 13)} Último ingreso: ${esc(fmtDate(user.last_login, { time: true }))}</span>` : ''}
          </div>
        </div>
        <div class="profile-actions">
          ${isStaff(user) ? `<a class="btn btn-primary" href="#/panel">${icon('dashboard', 17)}<span>Ir al panel</span></a>` : ''}
          <button type="button" class="btn btn-danger-soft" id="profile-logout">${icon('logOut', 17)}<span>Cerrar sesión</span></button>
        </div>
      </header>

      <div class="profile-grid">
        <section class="panel-card" aria-labelledby="profile-data-title">
          <div class="panel-card-head">
            <div>
              <h2 class="panel-card-title" id="profile-data-title">${icon('user', 20)} Datos personales</h2>
              <p class="panel-card-sub">Actualiza la información con la que te identificamos.</p>
            </div>
          </div>
          <div class="panel-card-body">
            <form id="profile-form" class="form-grid" novalidate>
              <div class="form-field">
                <label for="profile-name">Nombre completo *</label>
                <input id="profile-name" name="name" type="text" required minlength="2" maxlength="80" autocomplete="name" value="${esc(user.name)}">
              </div>
              <div class="form-field">
                <label for="profile-phone">Teléfono / WhatsApp</label>
                <input id="profile-phone" name="phone" type="tel" maxlength="30" autocomplete="tel" value="${esc(user.phone || '')}" placeholder="Opcional">
              </div>
              <div class="form-field span-2">
                <label for="profile-email">Correo electrónico</label>
                <input id="profile-email" type="email" value="${esc(user.email)}" disabled>
                <p class="form-hint">El correo solo puede cambiarlo un administrador desde el panel de usuarios.</p>
              </div>
              <div class="form-alert span-2" role="alert" hidden></div>
              <div class="form-actions span-2">
                <button type="submit" class="btn btn-primary" id="profile-save">${icon('save', 17)}<span>Guardar cambios</span></button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel-card" aria-labelledby="profile-security-title">
          <div class="panel-card-head">
            <div>
              <h2 class="panel-card-title" id="profile-security-title">${icon('lock', 20)} Seguridad</h2>
              <p class="panel-card-sub">Cambia tu contraseña periódicamente para cuidar tu cuenta.</p>
            </div>
          </div>
          <div class="panel-card-body">
            <form id="password-form" class="form-grid" novalidate>
              <div class="form-field span-2">
                <label for="pw-current">Contraseña actual *</label>
                <input id="pw-current" name="current_password" type="password" required autocomplete="current-password">
              </div>
              <div class="form-field">
                <label for="pw-new">Nueva contraseña *</label>
                <input id="pw-new" name="new_password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Mínimo 8 caracteres">
              </div>
              <div class="form-field">
                <label for="pw-confirm">Confirmar contraseña *</label>
                <input id="pw-confirm" name="confirm_password" type="password" required autocomplete="new-password" placeholder="Repite la nueva contraseña">
              </div>
              <p class="form-hint span-2">Debe incluir al menos una letra y un número.</p>
              <div class="form-alert span-2" role="alert" hidden></div>
              <div class="form-actions span-2">
                <button type="submit" class="btn btn-primary" id="password-save">${icon('shield', 17)}<span>Actualizar contraseña</span></button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel-card span-2" aria-labelledby="profile-a11y-title">
          <div class="panel-card-head">
            <div>
              <h2 class="panel-card-title" id="profile-a11y-title">${icon('palette', 20)} Apariencia y accesibilidad</h2>
              <p class="panel-card-sub">Tus preferencias se guardan en esta cuenta y te acompañan en cada sesión.</p>
            </div>
            <button type="button" class="btn btn-soft btn-sm" id="open-a11y">${icon('accessibility', 16)}<span>Abrir panel</span></button>
          </div>
          <div class="panel-card-body">
            <div class="pref-list" id="pref-list">
              ${prefSummary().map(([label, value]) => `<div class="pref-pill"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}
            </div>
            <p class="form-hint">${icon('info', 14)} También puedes abrir este panel desde el botón flotante de accesibilidad en cualquier pantalla.</p>
          </div>
        </section>
      </div>
    </div>`;

  const root = main.querySelector('.profile-page');
  const profileForm = root.querySelector('#profile-form');
  const passwordForm = root.querySelector('#password-form');

  root.querySelector('#profile-logout').addEventListener('click', () => { confirmLogout(); });
  root.querySelector('#open-a11y').addEventListener('click', () => { openPanel(); });
  const prefList = root.querySelector('#pref-list');
  const unsubscribePrefs = subscribe(() => {
    if (!prefList.isConnected) {
      unsubscribePrefs();
      return;
    }
    prefList.innerHTML = prefSummary().map(([label, value]) => `<div class="pref-pill"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('');
  });

  profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormAlert(profileForm, '');
    const nameInput = profileForm.querySelector('#profile-name');
    const phoneInput = profileForm.querySelector('#profile-phone');
    const name = nameInput.value.trim();
    if (name.length < 2) {
      setFormAlert(profileForm, 'El nombre debe tener al menos 2 caracteres.');
      nameInput.focus();
      return;
    }
    const button = profileForm.querySelector('#profile-save');
    setBusy(button, true, 'Guardando…');
    try {
      const res = await api.put('/auth/profile', { name, phone: phoneInput.value.trim() });
      setUser(res.user);
      notifyAuthChanged();
      const newFirst = String(res.user.name || '').trim().split(/\s+/)[0] || 'Hola';
      root.querySelector('#profile-greeting').textContent = `Hola, ${newFirst}`;
      root.querySelector('#profile-avatar').textContent = initials(res.user.name);
      SwitchAlert.toast('success', res.message || 'Perfil actualizado correctamente');
    } catch (error) {
      setFormAlert(profileForm, error.message || 'No se pudo actualizar el perfil.');
    } finally {
      setBusy(button, false);
    }
  });

  passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormAlert(passwordForm, '');
    const currentInput = passwordForm.querySelector('#pw-current');
    const newInput = passwordForm.querySelector('#pw-new');
    const confirmInput = passwordForm.querySelector('#pw-confirm');
    const currentPassword = currentInput.value;
    const newPassword = newInput.value;
    if (!currentPassword) {
      setFormAlert(passwordForm, 'Ingresa tu contraseña actual.');
      currentInput.focus();
      return;
    }
    if (newPassword.length < 8) {
      setFormAlert(passwordForm, 'La nueva contraseña debe tener al menos 8 caracteres.');
      newInput.focus();
      return;
    }
    if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(newPassword) || !/\d/.test(newPassword)) {
      setFormAlert(passwordForm, 'La nueva contraseña debe incluir al menos una letra y un número.');
      newInput.focus();
      return;
    }
    if (newPassword !== confirmInput.value) {
      setFormAlert(passwordForm, 'La confirmación no coincide con la nueva contraseña.');
      confirmInput.focus();
      return;
    }
    if (newPassword === currentPassword) {
      setFormAlert(passwordForm, 'La nueva contraseña debe ser diferente a la actual.');
      newInput.focus();
      return;
    }
    const button = passwordForm.querySelector('#password-save');
    setBusy(button, true, 'Actualizando…');
    try {
      const res = await api.put('/auth/password', { current_password: currentPassword, new_password: newPassword });
      passwordForm.reset();
      SwitchAlert.toast('success', res.message || 'Contraseña actualizada correctamente');
    } catch (error) {
      setFormAlert(passwordForm, error.message || 'No se pudo actualizar la contraseña.');
    } finally {
      setBusy(button, false);
    }
  });
}
