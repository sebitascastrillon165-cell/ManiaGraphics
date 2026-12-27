import { icon } from './icons.js';
import { esc, trapFocus } from './utils.js';

let activeModal = null;

export function closeAllModals() {
  if (activeModal) activeModal.close({ immediate: true });
}

export function openModal({
  title = '',
  subtitle = '',
  content = '',
  size = 'md',
  className = '',
  onMount,
  onClose,
  initialFocus = null
}) {
  if (activeModal) activeModal.close({ immediate: true });
  const previousFocus = document.activeElement;

  const root = document.createElement('div');
  root.className = `modal-backdrop ${className}`.trim();
  const titleId = 'modal-title';
  root.innerHTML = `
    <div class="modal-panel modal-size-${esc(size)}" role="dialog" aria-modal="true" ${title ? `aria-labelledby="${titleId}"` : 'aria-label="Ventana de diálogo"'}>
      ${title ? `
      <header class="modal-head">
        <div class="modal-head-text">
          <h2 class="modal-title" id="${titleId}">${esc(title)}</h2>
          ${subtitle ? `<p class="modal-subtitle">${esc(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn" data-modal-close aria-label="Cerrar ventana">${icon('close', 18)}</button>
      </header>` : ''}
      <div class="modal-body">${content}</div>
    </div>`;

  const panel = root.querySelector('.modal-panel');
  let closed = false;
  let removeTimer = null;

  const onKey = (event) => {
    if (closed) return;
    if (event.key === 'Escape') {
      if (document.querySelector('.swal2-container')) return;
      event.stopPropagation();
      close();
      return;
    }
    if (event.target && root.contains(event.target)) trapFocus(event, panel);
  };

  function close({ immediate = false } = {}) {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    root.classList.remove('is-open');
    if (activeModal && activeModal.root === root) activeModal = null;
    const finalize = () => {
      root.remove();
      if (activeModal) return;
      if (!document.querySelector('.modal-backdrop')) document.body.classList.remove('modal-open');
    };
    if (immediate) finalize();
    else {
      removeTimer = setTimeout(() => {
        finalize();
        if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
          previousFocus.focus({ preventScroll: true });
        }
        if (typeof onClose === 'function') {
          try { onClose(); } catch (error) { console.error(error); }
        }
      }, 220);
    }
  }

  root.addEventListener('mousedown', (event) => {
    if (event.target === root) close();
  });
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-modal-close]')) close();
  });
  document.addEventListener('keydown', onKey, true);

  document.getElementById('overlay-root').appendChild(root);
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => root.classList.add('is-open'));

  const instance = {
    root,
    panel,
    close,
    isClosed: () => closed,
    setContent(html) {
      const body = panel.querySelector('.modal-body');
      if (body) body.innerHTML = html;
    }
  };
  activeModal = instance;

  const target = (initialFocus && panel.querySelector(initialFocus))
    || panel.querySelector('[autofocus]')
    || panel.querySelector('.modal-body input:not([type="hidden"]):not([disabled]), .modal-body select:not([disabled]), .modal-body textarea:not([disabled])')
    || panel.querySelector('[data-modal-close]');
  if (target) setTimeout(() => { if (!closed) target.focus({ preventScroll: true }); }, 60);

  if (typeof onMount === 'function') {
    try { onMount(instance); } catch (error) { console.error(error); }
  }
  return instance;
}
