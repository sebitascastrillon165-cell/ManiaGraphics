const Swal = window.Swal;

const BUTTON_CLASSES = {
  confirmButton: 'btn btn-primary swal-btn',
  cancelButton: 'btn btn-ghost swal-btn',
  denyButton: 'btn btn-soft swal-btn'
};

const base = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  focusConfirm: false,
  customClass: {
    popup: 'mania-swal',
    title: 'swal-title',
    htmlContainer: 'swal-html',
    actions: 'swal-actions',
    confirmButton: BUTTON_CLASSES.confirmButton,
    cancelButton: BUTTON_CLASSES.cancelButton,
    denyButton: BUTTON_CLASSES.denyButton,
    closeButton: 'swal-close',
    validationMessage: 'swal-validation'
  }
});

const toastMixin = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3400,
  timerProgressBar: true,
  buttonsStyling: false,
  customClass: { popup: 'mania-toast', title: 'mania-toast-title' }
});

function call(options) {
  return base.fire({ confirmButtonText: 'Entendido', ...options });
}

export const SwitchAlert = {
  raw: Swal,
  base,
  fire: (options) => call(options),
  success(title, text = '') {
    return call({ icon: 'success', title, text });
  },
  error(title, text = '') {
    return call({ icon: 'error', title, text, confirmButtonText: 'Cerrar' });
  },
  warning(title, text = '') {
    return call({ icon: 'warning', title, text });
  },
  info(title, text = '') {
    return call({ icon: 'info', title, text });
  },
  confirm({ title, text = '', html, icon = 'warning', confirmButtonText = 'Sí, continuar', cancelButtonText = 'Cancelar', danger = false }) {
    return base.fire({
      title, text, html, icon,
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText,
      customClass: { confirmButton: danger ? 'btn btn-danger swal-btn' : BUTTON_CLASSES.confirmButton }
    });
  },
  loading(title = 'Procesando…') {
    return Swal.fire({
      title,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading(),
      customClass: { popup: 'mania-swal' }
    });
  },
  toast(icon, title) {
    return toastMixin.fire({ icon, title });
  },
  close() {
    Swal.close();
  }
};
