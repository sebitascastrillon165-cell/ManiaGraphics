const { app, BrowserWindow, Menu, dialog, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');

const isQaCheck = process.argv.includes('--qa-check');
const appRoot = path.resolve(__dirname, '..');
const publicDir = path.join(appRoot, 'public');

let mainWindow = null;
let httpServer = null;
let serverApp = null;
let serverUrl = '';
let qaDataDir = null;
let resourcesClosed = false;

if (isQaCheck) app.disableHardwareAcceleration();

function getDataDir() {
  if (process.env.MANIA_DATA_DIR) return path.resolve(process.env.MANIA_DATA_DIR);
  if (isQaCheck) {
    qaDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mania-graphics-qa-'));
    return qaDataDir;
  }
  return path.join(app.getPath('userData'), 'data');
}

function cleanupResources() {
  if (resourcesClosed) return;
  resourcesClosed = true;
  try { if (httpServer) httpServer.close(); } catch (_) { /* ya cerrado */ }
  try { if (serverApp && typeof serverApp.locals.close === 'function') serverApp.locals.close(); } catch (_) { /* ya cerrado */ }
  if (qaDataDir) {
    try { fs.rmSync(qaDataDir, { recursive: true, force: true }); } catch (_) { /* limpieza opcional */ }
  }
}

function startServer() {
  const { createApp } = require('../server/app');
  serverApp = createApp({
    rootDir: appRoot,
    publicDir,
    dataDir: getDataDir(),
    seed: true
  });
  return new Promise((resolve, reject) => {
    const server = serverApp.listen(0, '127.0.0.1');
    server.once('listening', () => {
      httpServer = server;
      const address = server.address();
      serverUrl = `http://127.0.0.1:${address.port}`;
      resolve(serverUrl);
    });
    server.once('error', reject);
  });
}

function isExternalAllowed(url) {
  return /^(https?:|mailto:)/i.test(String(url || ''));
}

function openExternalSafe(url) {
  if (!isExternalAllowed(url)) return;
  try {
    if (url.startsWith(serverUrl)) return;
  } catch (_) { /* URL inválida */ }
  shell.openExternal(url).catch(() => { /* sin navegador externo disponible */ });
}

function attachNavigationGuards(window, baseUrl) {
  const origin = new URL(baseUrl).origin;
  const contents = window.webContents;
  contents.setWindowOpenHandler(({ url }) => {
    openExternalSafe(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    let target;
    try { target = new URL(url); } catch (_) { target = null; }
    if (target && target.origin === origin) return;
    event.preventDefault();
    openExternalSafe(url);
  });
}

function createWindow({ show = true } = {}) {
  const window = new BrowserWindow({
    width: 1380,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    title: 'Manía Graphics',
    backgroundColor: '#f6f3fb',
    icon: path.join(publicDir, 'assets', 'brand', 'logo.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webSecurity: true,
      backgroundThrottling: false
    }
  });

  attachNavigationGuards(window, serverUrl);

  window.once('ready-to-show', () => {
    if (show) window.show();
  });

  window.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    if (isQaCheck) return;
    dialog.showErrorBox(
      'No se pudo cargar Manía Graphics',
      `La interfaz no respondió correctamente (${errorCode}: ${errorDescription}).\n\nCierra la aplicación e inténtalo nuevamente.`
    );
  });

  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null;
  });

  window.loadURL(`${serverUrl}/`).catch(() => { /* handled by did-fail-load */ });
  return window;
}

function buildMenu() {
  const template = [
    {
      label: 'Archivo',
      submenu: [{ label: 'Cerrar ventana', role: 'close' }]
    },
    {
      label: 'Editar',
      submenu: [
        { label: 'Deshacer', role: 'undo' },
        { label: 'Rehacer', role: 'redo' },
        { type: 'separator' },
        { label: 'Cortar', role: 'cut' },
        { label: 'Copiar', role: 'copy' },
        { label: 'Pegar', role: 'paste' },
        { label: 'Seleccionar todo', role: 'selectAll' }
      ]
    },
    {
      label: 'Ver',
      submenu: [
        { label: 'Recargar', role: 'reload' },
        { label: 'Pantalla completa', role: 'togglefullscreen' },
        { type: 'separator' },
        { label: 'Acercar', role: 'zoomIn' },
        { label: 'Alejar', role: 'zoomOut' },
        { label: 'Restablecer zoom', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Herramientas de desarrollo', role: 'toggleDevTools' }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Acerca de Manía Graphics',
          click: () => {
            const options = {
              type: 'info',
              title: 'Manía Graphics',
              message: 'Manía Graphics',
              detail: `Sistema de gestión y catálogo 3D para productos personalizados.\nVersión ${app.getVersion()}.`,
              buttons: ['Entendido']
            };
            if (mainWindow) dialog.showMessageBox(mainWindow, options);
            else dialog.showMessageBox(options);
          }
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function writeQaReport(payload) {
  const output = process.env.MANIA_QA_OUT;
  if (!output) return;
  try {
    const file = path.resolve(output);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  } catch (_) { /* el reporte es opcional y no debe afectar el resultado de QA */ }
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (error) { reject(error); }
      });
    });
    request.on('error', reject);
    request.setTimeout(5000, () => { request.destroy(new Error('Tiempo de espera agotado')); });
  });
}

async function waitForRenderedHome(window) {
  const started = Date.now();
  while (Date.now() - started < 15000) {
    const result = await window.webContents.executeJavaScript(`(() => {
      const title = document.querySelector('.hero h1');
      const categories = document.querySelectorAll('.category-card').length;
      const products = document.querySelectorAll('#featured-grid .product-card').length;
      return { ready: Boolean(title && categories > 0), title: title ? title.textContent.trim() : '', categories, products };
    })()`);
    if (result.ready) return result;
    await delay(200);
  }
  throw new Error('La interfaz no terminó de renderizar la página de inicio');
}

async function runQaCheck() {
  const health = await httpGetJson(`${serverUrl}/api/health`);
  if (!health || health.status !== 'ok' || health.database !== 'ok') {
    throw new Error(`Comprobación de salud fallida: ${JSON.stringify(health)}`);
  }
  const window = createWindow({ show: false });
  mainWindow = window;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Tiempo de espera agotado cargando la interfaz')), 15000);
    window.webContents.once('did-finish-load', () => { clearTimeout(timer); resolve(); });
    window.webContents.once('did-fail-load', (_event, code, description) => {
      clearTimeout(timer);
      reject(new Error(`Fallo de carga (${code}): ${description}`));
    });
  });
  const home = await waitForRenderedHome(window);
  const report = {
    status: 'ok',
    name: health.name,
    version: health.version,
    database: health.database,
    title: home.title,
    categories: home.categories,
    featured_products: home.products,
    mode: app.isPackaged ? 'packaged' : 'development'
  };
  writeQaReport({ ok: true, ...report });
  console.log(`QA_CHECK_OK ${JSON.stringify(report)}`);
  window.destroy();
  mainWindow = null;
  await new Promise((resolve) => {
    if (!httpServer) return resolve();
    httpServer.close(() => resolve());
  });
  cleanupResources();
  app.exit(0);
}

async function boot() {
  if (!isQaCheck) {
    buildMenu();
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  }
  try {
    await startServer();
    if (isQaCheck) {
      await runQaCheck();
      return;
    }
    mainWindow = createWindow({ show: true });
  } catch (error) {
    cleanupResources();
    if (isQaCheck) {
      const message = error && error.message ? error.message : String(error);
      writeQaReport({ ok: false, status: 'error', message });
      console.error('QA_CHECK_FAIL', message);
      app.exit(1);
      return;
    }
    dialog.showErrorBox('Error al iniciar Manía Graphics', String((error && error.message) || error));
    app.quit();
  }
}

let canBoot = true;
if (!isQaCheck) {
  if (!app.requestSingleInstanceLock()) {
    canBoot = false;
    app.quit();
  } else {
    app.on('second-instance', () => {
      if (!mainWindow) return;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    });
  }
}

if (canBoot) {
  app.whenReady().then(boot).catch((error) => {
    console.error(error);
    cleanupResources();
    app.exit(1);
  });

  app.on('activate', () => {
    if (isQaCheck || mainWindow || !serverUrl) return;
    mainWindow = createWindow({ show: true });
  });

  app.on('window-all-closed', () => {
    if (isQaCheck) return;
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('will-quit', () => {
    cleanupResources();
  });
}
