import { icon } from './icons.js';
import { api, getToken } from './api.js';
import { SwitchAlert } from './alerts.js';

const STORAGE_KEY = 'mania.a11y';
const ALLOWED_TEXT_SIZES = [100, 110, 125, 140];

export const THEMES = [
  { id: 'mania', name: 'Manía', accent: '#7C3AED', accent2: '#EC4899' },
  { id: 'oceano', name: 'Océano', accent: '#0E7490', accent2: '#2563EB' },
  { id: 'bosque', name: 'Bosque', accent: '#15803D', accent2: '#0D9488' },
  { id: 'atardecer', name: 'Atardecer', accent: '#C2410C', accent2: '#DB2777' },
  { id: 'rosa', name: 'Rosa', accent: '#BE185D', accent2: '#7C3AED' },
  { id: 'grafito', name: 'Grafito', accent: '#334155', accent2: '#0F766E' }
];

export const VISION_MODES = [
  { id: 'none', name: 'Visión estándar', desc: 'Colores originales', filter: 'none' },
  { id: 'protanopia', name: 'Protanopia', desc: 'Dificultad con el rojo', filter: 'url(#f-protanopia)' },
  { id: 'deuteranopia', name: 'Deuteranopia', desc: 'Dificultad con el verde', filter: 'url(#f-deuteranopia)' },
  { id: 'tritanopia', name: 'Tritanopia', desc: 'Dificultad con el azul', filter: 'url(#f-tritanopia)' },
  { id: 'achromatopsia', name: 'Acromatopsia', desc: 'Visión sin color', filter: 'url(#f-achromatopsia)' }
];

const BASE_DEFAULTS = {
  themeId: 'mania',
  accent: null,
  themeMode: 'auto',
  vision: 'none',
  textSize: 100,
  highContrast: false,
  dyslexia: false,
  spacing: false,
  reduceMotion: false
};

function defaultReduceMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
}

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 124, g: 58, b: 237 };
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastOn(hex) {
  const L = luminance(hex);
  const white = 1.05 / (L + 0.05);
  const black = (L + 0.05) / 0.05;
  return white >= black ? '#ffffff' : '#120a24';
}

function sanitizeState(raw) {
  const s = { ...BASE_DEFAULTS, reduceMotion: defaultReduceMotion(), ...(raw && typeof raw === 'object' ? raw : {}) };
  const clean = { ...BASE_DEFAULTS };
  clean.reduceMotion = Boolean(s.reduceMotion);
  clean.themeId = THEMES.some((t) => t.id === s.themeId) ? s.themeId : 'mania';
  clean.accent = typeof s.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.accent) ? s.accent.toUpperCase() : null;
  clean.themeMode = ['light', 'dark', 'auto'].includes(s.themeMode) ? s.themeMode : 'auto';
  clean.vision = VISION_MODES.some((v) => v.id === s.vision) ? s.vision : 'none';
  clean.textSize = ALLOWED_TEXT_SIZES.includes(Number(s.textSize)) ? Number(s.textSize) : 100;
  clean.highContrast = Boolean(s.highContrast);
  clean.dyslexia = Boolean(s.dyslexia);
  clean.spacing = Boolean(s.spacing);
  return clean;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch (_) { /* preferencias corruptas: usar valores por defecto */ }
  return sanitizeState(null);
}

let state = loadState();
let initialized = false;
let fab = null;
let panel = null;
let backdrop = null;
let liveRegion = null;
let syncTimer = null;
let lastFocused = null;
const listeners = new Set();

function emit() {
  for (const fn of listeners) {
    try { fn(getState()); } catch (_) { /* el oyente no debe romper la UI */ }
  }
}

export function getState() {
  return { ...state };
}

export function currentPalette() {
  const theme = THEMES.find((t) => t.id === state.themeId) || THEMES[0];
  const accent = state.accent || theme.accent;
  const accent2 = theme.accent2;
  return { accent, accent2 };
}

export function prefersReducedMotion() {
  if (state.reduceMotion) return true;
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function persistLocal() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* sin almacenamiento */ }
}

function setSyncNote(text, tone = '') {
  const el = document.getElementById('a11y-sync-note');
  if (!el) return;
  el.textContent = text;
  el.dataset.tone = tone;
}

function scheduleSync() {
  if (!getToken()) {
    setSyncNote('Tus preferencias se guardan en este dispositivo.');
    return;
  }
  clearTimeout(syncTimer);
  setSyncNote('Guardando preferencias en tu cuenta…');
  syncTimer = setTimeout(async () => {
    if (!getToken()) return;
    try {
      await api.put('/auth/preferences', { preferences: { accessibility: state } });
      setSyncNote('Preferencias sincronizadas con tu cuenta.', 'ok');
    } catch (err) {
      if (err.status !== 401) setSyncNote('Guardadas en este dispositivo (no se pudo sincronizar con la cuenta).', 'warn');
    }
  }, 650);
}

function apply() {
  const html = document.documentElement;
  const palette = currentPalette();
  html.dataset.themeMode = state.themeMode;
  html.dataset.vision = state.vision;
  html.dataset.textSize = String(state.textSize);
  html.style.setProperty('--accent', palette.accent);
  html.style.setProperty('--accent-2', palette.accent2);
  html.style.setProperty('--accent-contrast', contrastOn(palette.accent));
  html.style.setProperty('--text-scale', String(state.textSize / 100));
  html.style.setProperty('--vision-filter', (VISION_MODES.find((v) => v.id === state.vision) || VISION_MODES[0]).filter);
  html.classList.toggle('a11y-contrast', state.highContrast);
  html.classList.toggle('a11y-dyslexia', state.dyslexia);
  html.classList.toggle('a11y-spacing', state.spacing);
  html.classList.toggle('a11y-reduce-motion', state.reduceMotion);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', palette.accent);
}

function announce(text) {
  if (liveRegion) {
    liveRegion.textContent = '';
    window.setTimeout(() => { liveRegion.textContent = text; }, 30);
  }
}

function updatePanelUI() {
  if (!panel) return;
  const palette = currentPalette();
  panel.querySelectorAll('[data-theme]').forEach((btn) => {
    const active = !state.accent && btn.dataset.theme === state.themeId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  panel.querySelectorAll('[data-theme-mode]').forEach((btn) => {
    const active = btn.dataset.themeMode === state.themeMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  panel.querySelectorAll('[data-vision]').forEach((btn) => {
    const active = btn.dataset.vision === state.vision;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  panel.querySelectorAll('[data-text-size]').forEach((btn) => {
    const active = Number(btn.dataset.textSize) === state.textSize;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  panel.querySelectorAll('[data-toggle]').forEach((btn) => {
    const active = Boolean(state[btn.dataset.toggle]);
    btn.setAttribute('aria-checked', String(active));
    btn.classList.toggle('is-on', active);
  });
  const custom = panel.querySelector('#a11y-custom-color');
  const hex = panel.querySelector('#a11y-color-hex');
  if (custom) custom.value = palette.accent.toLowerCase();
  if (hex) hex.textContent = palette.accent.toUpperCase();
  panel.style.setProperty('--swatch-current', palette.accent);
}

function commit({ announceText, sync = true } = {}) {
  persistLocal();
  apply();
  updatePanelUI();
  if (sync) scheduleSync();
  if (announceText) announce(announceText);
  emit();
}

function filtersSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('id', 'vision-filters');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  const matrices = {
    protanopia: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
    deuteranopia: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
    tritanopia: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
    achromatopsia: '0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0'
  };
  for (const [name, values] of Object.entries(matrices)) {
    const filter = document.createElementNS(ns, 'filter');
    filter.setAttribute('id', `f-${name}`);
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const matrix = document.createElementNS(ns, 'feColorMatrix');
    matrix.setAttribute('type', 'matrix');
    matrix.setAttribute('values', values);
    filter.appendChild(matrix);
    svg.appendChild(filter);
  }
  return svg;
}

function panelTemplate() {
  const themeButtons = THEMES.map((t) => `
    <button type="button" class="theme-swatch" data-theme="${t.id}" aria-pressed="false" style="--sw-a:${t.accent};--sw-b:${t.accent2}">
      <span class="theme-dots" aria-hidden="true"><i></i><i></i></span>
      <span class="theme-name">${t.name}</span>
    </button>`).join('');

  const visionButtons = VISION_MODES.map((v) => `
    <button type="button" class="vision-card" data-vision="${v.id}" aria-pressed="false">
      <span class="vision-dot vision-dot-${v.id}" aria-hidden="true"></span>
      <span><strong>${v.name}</strong><small>${v.desc}</small></span>
    </button>`).join('');

  const toggleRow = (key, title, desc) => `
    <div class="switch-row">
      <div><strong>${title}</strong><small>${desc}</small></div>
      <button type="button" class="switch" role="switch" aria-checked="false" aria-label="${title}" data-toggle="${key}"><span class="switch-knob"></span></button>
    </div>`;

  return `
    <div class="a11y-head">
      <span class="a11y-head-icon">${icon('palette', 24)}</span>
      <div class="a11y-head-text">
        <h2 id="a11y-title">Accesibilidad y apariencia</h2>
        <p>Ajusta colores, visión y lectura a tu medida.</p>
      </div>
      <button type="button" class="icon-btn" id="a11y-close" aria-label="Cerrar panel de accesibilidad">${icon('close', 20)}</button>
    </div>
    <div class="a11y-body">
      <section class="a11y-section" aria-labelledby="a11y-colors-title">
        <h3 id="a11y-colors-title">Color de la interfaz</h3>
        <div class="theme-grid">${themeButtons}</div>
        <label class="custom-color" for="a11y-custom-color">
          <span class="custom-color-chip" aria-hidden="true"></span>
          <span class="custom-color-label"><strong>Color personalizado</strong><small>Elige cualquier tono para los acentos</small></span>
          <span class="custom-color-value" id="a11y-color-hex">#7C3AED</span>
          <input type="color" id="a11y-custom-color" value="#7c3aed" aria-label="Color de acento personalizado">
        </label>
      </section>

      <section class="a11y-section" aria-labelledby="a11y-mode-title">
        <h3 id="a11y-mode-title">Apariencia</h3>
        <div class="segmented" role="group" aria-label="Modo de apariencia">
          <button type="button" data-theme-mode="light" aria-pressed="false">${icon('sun', 16)}<span>Claro</span></button>
          <button type="button" data-theme-mode="auto" aria-pressed="false">${icon('monitor', 16)}<span>Auto</span></button>
          <button type="button" data-theme-mode="dark" aria-pressed="false">${icon('moon', 16)}<span>Oscuro</span></button>
        </div>
      </section>

      <section class="a11y-section" aria-labelledby="a11y-vision-title">
        <h3 id="a11y-vision-title">Perfil de visión</h3>
        <div class="vision-grid">${visionButtons}</div>
        <p class="a11y-hint">${icon('info', 14)} El filtro de color se aplica a toda la interfaz, incluidas las vistas 3D.</p>
      </section>

      <section class="a11y-section" aria-labelledby="a11y-reading-title">
        <h3 id="a11y-reading-title">Lectura y comodidad</h3>
        <div class="option-label">Tamaño del texto</div>
        <div class="segmented" role="group" aria-label="Tamaño del texto">
          ${ALLOWED_TEXT_SIZES.map((s) => `<button type="button" data-text-size="${s}" aria-pressed="false"><span>${s}%</span></button>`).join('')}
        </div>
        <div class="switch-list">
          ${toggleRow('highContrast', 'Alto contraste', 'Refuerza textos, bordes y fondos.')}
          ${toggleRow('dyslexia', 'Fuente para dislexia', 'Atkinson Hyperlegible, letras más distinguibles.')}
          ${toggleRow('spacing', 'Espaciado de lectura', 'Más aire entre letras, palabras y líneas.')}
          ${toggleRow('reduceMotion', 'Reducir movimiento', 'Desactiva animaciones y el giro automático 3D.')}
        </div>
      </section>
    </div>
    <div class="a11y-foot">
      <p class="a11y-sync" id="a11y-sync-note" role="status">Tus preferencias se guardan en este dispositivo.</p>
      <button type="button" class="btn btn-soft btn-sm" id="a11y-reset">${icon('reset', 16)}<span>Restablecer</span></button>
    </div>
    <div class="sr-only" id="a11y-live" aria-live="polite"></div>`;
}

export function openPanel() {
  if (!panel || panel.classList.contains('is-open')) return;
  lastFocused = document.activeElement;
  backdrop.hidden = false;
  requestAnimationFrame(() => backdrop.classList.add('is-visible'));
  panel.classList.add('is-open');
  panel.setAttribute('aria-hidden', 'false');
  fab.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('a11y-panel-open');
  window.setTimeout(() => {
    const closeBtn = panel.querySelector('#a11y-close');
    if (closeBtn) closeBtn.focus();
  }, 80);
}

export function closePanel({ restoreFocus = true } = {}) {
  if (!panel || !panel.classList.contains('is-open')) return;
  panel.classList.remove('is-open');
  panel.setAttribute('aria-hidden', 'true');
  fab.setAttribute('aria-expanded', 'false');
  backdrop.classList.remove('is-visible');
  document.documentElement.classList.remove('a11y-panel-open');
  window.setTimeout(() => { if (!panel.classList.contains('is-open')) backdrop.hidden = true; }, 240);
  if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

function togglePanel() {
  if (panel.classList.contains('is-open')) closePanel();
  else openPanel();
}

function bindEvents() {
  fab.addEventListener('click', togglePanel);
  backdrop.addEventListener('click', () => closePanel());
  panel.querySelector('#a11y-close').addEventListener('click', () => closePanel());

  panel.addEventListener('click', (event) => {
    const themeBtn = event.target.closest('[data-theme]');
    if (themeBtn) {
      state.themeId = themeBtn.dataset.theme;
      state.accent = null;
      commit({ announceText: `Tema ${themeBtn.querySelector('.theme-name').textContent} aplicado` });
      return;
    }
    const modeBtn = event.target.closest('[data-theme-mode]');
    if (modeBtn) {
      state.themeMode = modeBtn.dataset.themeMode;
      const names = { light: 'claro', dark: 'oscuro', auto: 'automático' };
      commit({ announceText: `Modo de apariencia ${names[state.themeMode]}` });
      return;
    }
    const visionBtn = event.target.closest('[data-vision]');
    if (visionBtn) {
      state.vision = visionBtn.dataset.vision;
      const mode = VISION_MODES.find((v) => v.id === state.vision);
      commit({ announceText: `Perfil de visión: ${mode ? mode.name : 'estándar'}` });
      return;
    }
    const sizeBtn = event.target.closest('[data-text-size]');
    if (sizeBtn) {
      state.textSize = Number(sizeBtn.dataset.textSize);
      commit({ announceText: `Tamaño de texto ${state.textSize} por ciento` });
      return;
    }
    const toggleBtn = event.target.closest('[data-toggle]');
    if (toggleBtn) {
      const key = toggleBtn.dataset.toggle;
      state[key] = !state[key];
      const label = toggleBtn.getAttribute('aria-label');
      commit({ announceText: `${label}: ${state[key] ? 'activado' : 'desactivado'}` });
      return;
    }
    if (event.target.closest('#a11y-reset')) {
      state = sanitizeState({ ...BASE_DEFAULTS, reduceMotion: false });
      commit({ announceText: 'Apariencia restablecida' });
      SwitchAlert.toast('success', 'Apariencia restablecida');
    }
  });

  panel.addEventListener('input', (event) => {
    const input = event.target.closest('#a11y-custom-color');
    if (!input) return;
    state.accent = String(input.value).toUpperCase();
    state.themeId = 'mania';
    commit({ announceText: `Color personalizado ${state.accent}` });
  });

  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      closePanel();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = [...panel.querySelectorAll('button, input, [href], select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel.classList.contains('is-open')) closePanel();
  });
}

export function initA11y() {
  if (initialized) return;
  initialized = true;

  if (!document.getElementById('vision-filters')) document.body.appendChild(filtersSvg());

  fab = document.createElement('button');
  fab.type = 'button';
  fab.id = 'a11y-fab';
  fab.className = 'a11y-fab';
  fab.setAttribute('aria-label', 'Abrir panel de accesibilidad y apariencia');
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'a11y-panel');
  fab.setAttribute('title', 'Accesibilidad y apariencia');
  fab.innerHTML = `${icon('accessibility', 26)}<span class="a11y-fab-ring" aria-hidden="true"></span>`;
  document.body.appendChild(fab);

  backdrop = document.createElement('div');
  backdrop.className = 'a11y-backdrop';
  backdrop.hidden = true;
  document.body.appendChild(backdrop);

  panel = document.createElement('aside');
  panel.id = 'a11y-panel';
  panel.className = 'a11y-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'a11y-title');
  panel.setAttribute('aria-hidden', 'true');
  panel.tabIndex = -1;
  panel.innerHTML = panelTemplate();
  document.body.appendChild(panel);

  liveRegion = panel.querySelector('#a11y-live');
  updatePanelUI();
  apply();
  bindEvents();

  if (getToken()) setSyncNote('Tus preferencias se sincronizan con tu cuenta.');
}

/** Aplica las preferencias guardadas en la cuenta del usuario tras iniciar sesión. */
export async function hydrateFromUser(user) {
  const saved = user && user.preferences && user.preferences.accessibility;
  if (saved && typeof saved === 'object' && Object.keys(saved).length) {
    state = sanitizeState({ ...state, ...saved });
    persistLocal();
    apply();
    updatePanelUI();
    setSyncNote('Preferencias cargadas desde tu cuenta.', 'ok');
    emit();
    return 'loaded';
  }
  if (getToken()) {
    try {
      await api.put('/auth/preferences', { preferences: { accessibility: state } });
      setSyncNote('Preferencias sincronizadas con tu cuenta.', 'ok');
    } catch (_) { /* se reintentará en el próximo cambio */ }
  }
  return 'uploaded';
}

export function handleLogout() {
  clearTimeout(syncTimer);
  setSyncNote('Tus preferencias se guardan en este dispositivo.');
}

export const A11y = {
  init: initA11y, open: openPanel, close: closePanel, getState, subscribe, hydrateFromUser, handleLogout,
  prefersReducedMotion, currentPalette, THEMES, VISION_MODES
};
