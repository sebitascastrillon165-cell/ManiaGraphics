const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../../server/app');

function findBrowser() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const candidates = process.platform === 'win32'
    ? [
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function waitNotLoading(page, selector) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    if (el.getAttribute('aria-busy') === 'true') return false;
    return !el.querySelector('.admin-loading') && !el.querySelector('.spinner');
  }, selector, { timeout: 15000 });
}

async function clickAdminNav(page, href, readySelector) {
  await page.locator(`.admin-nav-link[href="${href}"]`).click();
  await page.waitForSelector(readySelector, { timeout: 15000 });
  await waitNotLoading(page, '#admin-content');
}

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mania-e2e-'));
  const evidenceDir = process.env.E2E_SCREENSHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'evidencias');
  fs.mkdirSync(evidenceDir, { recursive: true });

  const app = createApp({ dataDir, seed: true, forceReset: true });
  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    instance.once('error', reject);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const executablePath = findBrowser();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--disable-gpu']
  });

  const results = { base, orderCode: '', screenshots: [], errors: [] };
  let page;

  try {
    const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    page = await context.newPage();
    page.setDefaultTimeout(15000);

    page.on('pageerror', (error) => results.errors.push(`pageerror: ${error.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') results.errors.push(`console: ${msg.text()}`);
    });
    page.on('requestfailed', (req) => {
      results.errors.push(`requestfailed: ${req.method()} ${req.url()} ${req.failure() ? req.failure().errorText : ''}`);
    });

    const shot = async (name) => {
      const file = path.join(evidenceDir, name);
      await page.screenshot({ path: file, fullPage: false });
      results.screenshots.push(path.relative(path.join(__dirname, '..', '..'), file));
    };

    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.hero h1');
    const home = {
      title: await page.title(),
      categoryCards: await page.locator('.category-card').count(),
      productCards: await page.locator('#featured-grid .product-card').count(),
      navLinks: await page.locator('.main-nav .nav-link').count(),
      footerCategoryLinks: await page.locator('.site-footer .footer-col a[href^="#/categoria/"]').count()
    };
    assert.match(home.title, /Manía Graphics/);
    assert.equal(home.categoryCards, 7);
    assert.equal(home.productCards, 7);
    assert.equal(home.navLinks, 4);
    assert.equal(home.footerCategoryLinks, 7);
    const categoryHref = await page.locator('.category-card').first().getAttribute('href');
    await shot('captura-home.png');
    results.home = home;

    await page.goto(`${base}/#/catalogo`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#catalog-grid .product-card');
    const catalog = {
      title: await page.title(),
      productCards: await page.locator('#catalog-grid .product-card').count(),
      activeNav: (await page.locator('.main-nav .nav-link.is-active').innerText()).trim(),
      countText: (await page.locator('#catalog-count').innerText()).trim()
    };
    assert.equal(catalog.productCards, 12);
    assert.equal(catalog.activeNav, 'Catálogo');
    assert.match(catalog.countText, /12 de 22/);
    results.catalog = catalog;

    const firstProduct = page.locator('#catalog-grid [data-action="view-product"]').first();
    const firstProductId = await firstProduct.getAttribute('data-id');
    await firstProduct.click();
    await page.waitForSelector('.viewer-modal');
    await page.waitForSelector('#viewer-stage');
    await page.waitForTimeout(700);
    const modalTitle = (await page.locator('.viewer-modal .modal-title').innerText()).trim();
    assert.ok(modalTitle.length > 0);
    await shot('captura-catalogo-3d.png');

    await page.locator('#quote-btn').click();
    await page.waitForSelector('#quote-form');
    await page.locator('#quote-name').fill('Mariana Cliente E2E');
    await page.locator('#quote-email').fill('mariana.e2e@example.com');
    await page.locator('#quote-phone').fill('3009876543');
    await page.locator('#quote-quantity').fill('2');
    await page.locator('#quote-custom').fill('Nombres Mariana y Sofía con acabado holográfico');
    await page.locator('.swal2-confirm').click();
    await page.waitForSelector('.quote-code');
    const orderCode = (await page.locator('.quote-code').innerText()).trim();
    assert.match(orderCode, /^MG-\d{4}-\d{4}$/);
    results.orderCode = orderCode;
    await page.locator('.swal2-confirm').click();
    await page.waitForFunction(() => !document.querySelector('.swal2-container'));
    const viewerClose = page.locator('.viewer-modal [data-modal-close]').first();
    if (await viewerClose.isVisible().catch(() => false)) await viewerClose.click();
    await page.waitForFunction(() => !document.querySelector('.viewer-modal'));
    await page.waitForSelector('#catalog-grid .product-card');
    results.productModal = { title: modalTitle, id: firstProductId, quoteOrder: orderCode };

    await page.goto(`${base}/${categoryHref}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#catalog-grid .product-card');
    const category = {
      href: categoryHref,
      title: await page.title(),
      activeNav: (await page.locator('.main-nav .nav-link.is-active').innerText()).trim(),
      productCards: await page.locator('#catalog-grid .product-card').count()
    };
    assert.ok(category.productCards >= 1);
    results.category = category;

    await page.goto(`${base}/#/proceso`, { waitUntil: 'networkidle' });
    results.proceso = {
      activeNav: (await page.locator('.main-nav .nav-link.is-active').innerText()).trim(),
      faqs: await page.locator('.faq-list details').count()
    };
    assert.equal(results.proceso.faqs, 5);

    await page.goto(`${base}/#/categorias`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.categories-page-grid .cat-tile');
    results.categorias = { tiles: await page.locator('.categories-page-grid .cat-tile').count() };
    assert.equal(results.categorias.tiles, 7);

    await page.goto(`${base}/#/perfil`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.auth-card');
    const guestHash = await page.evaluate(() => location.hash);
    assert.ok(guestHash.startsWith('#/login?next='));
    results.guestPerfil = { hash: guestHash, title: await page.title() };

    await page.goto(`${base}/#/login`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#login-form');
    await page.locator('#login-email').fill('admin@maniagraphics.com');
    await page.locator('#login-password').fill('Mania2026*');
    await page.locator('#login-submit').click();
    await page.waitForSelector('.admin-shell');
    const loginHash = await page.evaluate(() => location.hash);
    assert.match(loginHash, /^#\/panel/);
    assert.equal(await page.locator('#site-header').evaluate((el) => el.hidden), true);
    assert.equal(await page.locator('#site-footer').evaluate((el) => el.hidden), true);
    results.login = { hash: loginHash };

    await page.waitForSelector('.stat-grid');
    await waitNotLoading(page, '#admin-content');
    results.admin = {
      overview: {
        title: (await page.locator('.admin-topbar-title h1').innerText()).trim(),
        statCards: await page.locator('.stat-card').count(),
        navLinks: await page.locator('.admin-nav-link').count()
      }
    };
    assert.equal(results.admin.overview.statCards, 5);
    assert.equal(results.admin.overview.navLinks, 6);
    await shot('captura-panel.png');

    await clickAdminNav(page, '#/panel/productos', '#products-table .data-table tbody tr');
    results.admin.products = {
      title: (await page.locator('.admin-topbar-title h1').innerText()).trim(),
      rows: await page.locator('#products-table tbody tr').count(),
      countText: (await page.locator('#products-count').innerText()).trim()
    };
    assert.equal(results.admin.products.rows, 22);

    await clickAdminNav(page, '#/panel/categorias', '.cat-admin-card');
    results.admin.categories = {
      title: (await page.locator('.admin-topbar-title h1').innerText()).trim(),
      cards: await page.locator('.cat-admin-card').count()
    };
    assert.equal(results.admin.categories.cards, 7);

    await clickAdminNav(page, '#/panel/pedidos', '#orders-table .data-table tbody tr');
    await page.waitForFunction(() => {
      const text = document.querySelector('#orders-count')?.textContent || '';
      return !/Cargando/.test(text);
    });
    results.admin.orders = {
      title: (await page.locator('.admin-topbar-title h1').innerText()).trim(),
      rows: await page.locator('#orders-table tbody tr').count(),
      tabs: await page.locator('#orders-tabs .filter-chip').count()
    };
    assert.equal(results.admin.orders.rows, 6);
    assert.equal(results.admin.orders.tabs, 6);
    const firstRowText = await page.locator('#orders-table tbody tr').first().innerText();
    assert.ok(firstRowText.includes(orderCode));
    await shot('captura-pedidos.png');

    await page.locator('#orders-table [data-order-view]').first().click();
    await page.waitForSelector('#order-status-form');
    const modalTitleText = (await page.locator('.modal-title').innerText()).trim();
    const statusOptions = await page.locator('#order-status-select option').count();
    assert.equal(statusOptions, 5);
    assert.ok(modalTitleText.includes(orderCode));
    const select = page.locator('#order-status-select');
    const currentStatus = await select.inputValue();
    const targetStatus = currentStatus === 'entregado' ? 'listo' : 'entregado';
    const targetLabel = (await select.locator(`option[value="${targetStatus}"]`).innerText()).trim();
    await select.selectOption(targetStatus);
    await page.locator('#order-status-submit').click();
    await page.waitForFunction(() => !document.querySelector('#order-status-form'));
    await page.waitForFunction(
      (label) => {
        const cell = document.querySelector('#orders-table tbody tr:first-child td:nth-child(5)');
        return Boolean(cell && cell.textContent && cell.textContent.includes(label));
      },
      targetLabel,
      { timeout: 15000 }
    );
    results.admin.orders.modalTitle = modalTitleText;
    results.admin.orders.statusChange = `${currentStatus} → ${targetStatus}`;

    await clickAdminNav(page, '#/panel/usuarios', '#users-table .data-table tbody tr');
    results.admin.users = {
      title: (await page.locator('.admin-topbar-title h1').innerText()).trim(),
      rows: await page.locator('#users-table tbody tr').count()
    };
    assert.equal(results.admin.users.rows, 2);

    await clickAdminNav(page, '#/panel/actividad', '#activity-table .data-table tbody tr');
    results.admin.activity = {
      title: (await page.locator('.admin-topbar-title h1').innerText()).trim(),
      rows: await page.locator('#activity-table tbody tr').count()
    };
    assert.ok(results.admin.activity.rows >= 5);
    const activityText = await page.locator('#activity-table').innerText();
    assert.ok(activityText.includes(orderCode));

    await page.setViewportSize({ width: 540, height: 850 });
    await page.locator('#admin-menu-btn').click();
    await page.waitForFunction(() => document.querySelector('#admin-sidebar')?.classList.contains('is-open'));
    results.admin.mobileMenu = {
      open: await page.locator('#admin-sidebar').evaluate((el) => el.classList.contains('is-open')),
      overlayHidden: await page.locator('#admin-overlay').evaluate((el) => el.hidden)
    };
    assert.equal(results.admin.mobileMenu.open, true);
    await page.locator('#admin-overlay').click({ position: { x: 520, y: 400 } }).catch(async () => {
      await page.locator('#admin-sidebar-close').click();
    });
    await page.waitForFunction(() => !document.querySelector('#admin-sidebar')?.classList.contains('is-open'));
    results.admin.mobileMenu.closed = true;

    await page.setViewportSize({ width: 1360, height: 900 });
    await page.locator('#admin-logout').click();
    await page.waitForSelector('.swal2-confirm');
    await page.locator('.swal2-confirm').click();
    await page.waitForFunction(() => location.hash === '#/' || location.hash === '', null, { timeout: 15000 });
    await page.waitForSelector('.hero h1');
    results.logout = {
      hash: await page.evaluate(() => location.hash),
      headerHidden: await page.locator('#site-header').evaluate((el) => el.hidden)
    };
    assert.equal(results.logout.headerHidden, false);

    assert.deepEqual(results.errors, []);
    console.log(JSON.stringify(results, null, 2));
  } catch (error) {
    if (page) {
      const failureFile = path.join(os.tmpdir(), 'mania-e2e-failure.png');
      await page.screenshot({ path: failureFile, fullPage: true }).catch(() => {});
      console.error(`Captura de fallo: ${failureFile}`);
    }
    console.error('E2E FAILED:', error);
    process.exitCode = 1;
  } finally {
    await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
    try { app.locals.close(); } catch (_) { /* base ya cerrada */ }
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

main();
