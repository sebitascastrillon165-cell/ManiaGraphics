const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../../server/app');

let app;
let server;
let base;
let dataDir;

async function request(urlPath, { method = 'GET', token, body, headers = {}, rawBody } = {}) {
  const options = { method, headers: { ...headers } };
  if (token) options.headers.Authorization = `Bearer ${token}`;
  if (rawBody !== undefined) {
    options.body = rawBody;
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const response = await fetch(base + urlPath, options);
  let data = null;
  try { data = await response.json(); } catch (_) { data = null; }
  return { status: response.status, data, headers: response.headers };
}

async function login(email, password) {
  const res = await request('/api/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(res.status, 200, `login ${email} falló: ${JSON.stringify(res.data)}`);
  return res.data.token;
}

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mania-api-test-'));
  app = createApp({ dataDir, seed: true, forceReset: true });
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
    server.once('error', reject);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try { app.locals.close(); } catch (_) { /* base ya cerrada */ }
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('API de Manía Graphics', async (t) => {
  let adminToken;
  let gestorToken;

  await t.test('salud, metadatos y catálogo público', async () => {
    const health = await request('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');
    assert.equal(health.data.database, 'ok');
    assert.equal(health.data.name, 'Manía Graphics');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.match(health.headers.get('content-security-policy') || '', /default-src 'self'/);

    const meta = await request('/api/meta');
    assert.equal(meta.status, 200);
    assert.equal(meta.data.currency, 'COP');
    assert.equal(meta.data.locale, 'es-CO');
    assert.deepEqual(meta.data.order_statuses, ['pendiente', 'en_proceso', 'listo', 'entregado', 'cancelado']);

    const categories = await request('/api/categories');
    assert.equal(categories.status, 200);
    assert.equal(categories.data.items.length, 7);
    const mugs = categories.data.items.find((c) => c.slug === 'mugs');
    assert.ok(mugs && mugs.product_count >= 1);
    assert.equal(categories.data.items.reduce((sum, c) => sum + c.product_count, 0), 22);

    const page = await request('/api/products?limit=5&offset=0&sort=price_asc');
    assert.equal(page.status, 200);
    assert.equal(page.data.total, 22);
    assert.equal(page.data.items.length, 5);
    assert.ok(page.data.items[0].price <= page.data.items[1].price);

    const featured = await request('/api/products?featured=1');
    assert.equal(featured.data.total, 7);
    assert.ok(featured.data.items.every((p) => p.featured === true));

    const search = await request('/api/products?search=mug');
    assert.ok(search.data.total >= 1);
    assert.ok(search.data.items.length >= 1);

    const byCategory = await request('/api/products?category=mugs');
    assert.equal(byCategory.data.total, mugs.product_count);
    assert.ok(byCategory.data.items.every((p) => p.category.slug === 'mugs'));

    const detail = await request(`/api/products/${byCategory.data.items[0].slug}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.data.product.slug, byCategory.data.items[0].slug);
    assert.ok(detail.data.product.category.name);

    const missing = await request('/api/products/no-existe-123');
    assert.equal(missing.status, 404);
    assert.match(missing.data.error, /Producto no encontrado/);

    const unknownApi = await request('/api/ruta-desconocida');
    assert.equal(unknownApi.status, 404);
    assert.equal(unknownApi.data.code, 'NOT_FOUND');
  });

  await t.test('autenticación, JWT y control de roles', async () => {
    const badEmail = await request('/api/auth/login', { method: 'POST', body: { email: 'no-es-correo', password: 'x' } });
    assert.equal(badEmail.status, 400);

    const wrong = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@maniagraphics.com', password: 'Incorrecta123' }
    });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.data.code, 'INVALID_CREDENTIALS');
    assert.equal(wrong.data.details.remainingAttempts, 4);

    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@maniagraphics.com', password: 'Mania2026*', remember: true }
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.token_type, 'Bearer');
    assert.equal(adminLogin.data.expires_in, 604800);
    assert.equal(adminLogin.data.user.role, 'admin');
    assert.equal('password_hash' in adminLogin.data.user, false);
    adminToken = adminLogin.data.token;

    const me = await request('/api/auth/me', { token: adminToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'admin@maniagraphics.com');

    const noToken = await request('/api/auth/me');
    assert.equal(noToken.status, 401);
    assert.equal(noToken.data.code, 'NO_TOKEN');

    const badToken = await request('/api/auth/me', { token: 'token.invalido' });
    assert.equal(badToken.status, 401);
    assert.equal(badToken.data.code, 'INVALID_TOKEN');

    gestorToken = await login('gestor@maniagraphics.com', 'Gestion2026*');
    const meGestor = await request('/api/auth/me', { token: gestorToken });
    assert.equal(meGestor.data.user.role, 'gestor');

    const usersAsGestor = await request('/api/users', { token: gestorToken });
    assert.equal(usersAsGestor.status, 403);
    assert.equal(usersAsGestor.data.code, 'FORBIDDEN');

    const usersAsAdmin = await request('/api/users', { token: adminToken });
    assert.equal(usersAsAdmin.status, 200);
    assert.equal(usersAsAdmin.data.items.length, 2);
    assert.ok(usersAsAdmin.data.items.every((u) => !('password_hash' in u)));

    const stats = await request('/api/stats', { token: gestorToken });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.products.total, 22);
    assert.equal(stats.data.users.total, 2);
    assert.equal(stats.data.orders.total, 5);
    assert.equal(stats.data.categories.total, 7);

    const profile = await request('/api/auth/profile', {
      method: 'PUT',
      token: gestorToken,
      body: { name: 'Laura Gestora QA', phone: '3001234567' }
    });
    assert.equal(profile.status, 200);
    assert.equal(profile.data.user.name, 'Laura Gestora QA');
    assert.equal(profile.data.user.phone, '3001234567');

    const prefs = await request('/api/auth/preferences', {
      method: 'PUT',
      token: gestorToken,
      body: { preferences: { theme: 'dark', contrast: true } }
    });
    assert.equal(prefs.status, 200);
    assert.deepEqual(prefs.data.preferences, { theme: 'dark', contrast: true });

    const invalidJson = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      rawBody: '{"email":'
    });
    assert.equal(invalidJson.status, 400);
    assert.equal(invalidJson.data.code, 'INVALID_JSON');
  });

  await t.test('pedidos públicos, honeypot y cambio de estado', async () => {
    const products = await request('/api/products?limit=1');
    const product = products.data.items[0];

    const honeypot = await request('/api/orders', {
      method: 'POST',
      body: {
        website: 'https://spam.example',
        customer_name: 'Bot Prueba',
        customer_email: 'bot@example.com',
        product_id: product.id
      }
    });
    assert.equal(honeypot.status, 400);

    const missingProduct = await request('/api/orders', {
      method: 'POST',
      body: {
        customer_name: 'Cliente Prueba',
        customer_email: 'cliente@example.com',
        product_id: 99999,
        quantity: 1
      }
    });
    assert.equal(missingProduct.status, 404);

    const created = await request('/api/orders', {
      method: 'POST',
      body: {
        customer_name: 'Cliente Prueba',
        customer_email: 'CLIENTE@example.com',
        customer_phone: '3000000000',
        product_id: product.id,
        quantity: 3,
        customization: 'Nombres y logo en vinilo',
        notes: 'Entrega en Medellín'
      }
    });
    assert.equal(created.status, 201);
    assert.match(created.data.order.code, /^MG-\d{4}-\d{4}$/);
    assert.equal(created.data.order.status, 'pendiente');
    assert.equal(created.data.order.customer_email, 'cliente@example.com');
    assert.equal(created.data.order.quantity, 3);
    assert.equal(created.data.order.unit_price, product.price);
    assert.equal(created.data.order.total, Math.round(product.price * 3 * 100) / 100);

    const orderId = created.data.order.id;
    const guestList = await request('/api/orders');
    assert.equal(guestList.status, 401);

    const list = await request('/api/orders', { token: gestorToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.total, 6);
    assert.equal(list.data.summary.pendiente, 3);
    assert.equal(list.data.items[0].id, orderId);

    const filtered = await request('/api/orders?status=pendiente&search=Cliente%20Prueba', { token: gestorToken });
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.total, 1);

    const invalidFilter = await request('/api/orders?status=invalido', { token: gestorToken });
    assert.equal(invalidFilter.status, 400);

    const detail = await request(`/api/orders/${orderId}`, { token: gestorToken });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.order.code, created.data.order.code);

    const update = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: gestorToken,
      body: { status: 'listo' }
    });
    assert.equal(update.status, 200);
    assert.equal(update.data.order.status, 'listo');

    const same = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: gestorToken,
      body: { status: 'listo' }
    });
    assert.equal(same.status, 200);
    assert.match(same.data.message, /ya se encuentra en ese estado/);

    const invalidStatus = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: gestorToken,
      body: { status: 'enviado' }
    });
    assert.equal(invalidStatus.status, 400);

    const forbidden = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: 'cancelado' }
    });
    assert.equal(forbidden.status, 401);
  });

  await t.test('CRUD de productos, categorías y reglas de negocio', async () => {
    const category = await request('/api/categories', {
      method: 'POST',
      token: gestorToken,
      body: {
        name: 'Categoría API',
        description: 'Categoría temporal para pruebas automatizadas',
        icon: 'sparkles',
        color: '#123abc',
        sort_order: 50
      }
    });
    assert.equal(category.status, 201);
    assert.equal(category.data.category.slug, 'categoria-api');
    const categoryId = category.data.category.id;

    const categoryDuplicate = await request('/api/categories', {
      method: 'POST',
      token: gestorToken,
      body: { name: 'Categoría API', icon: 'cube', color: '#7C3AED' }
    });
    assert.equal(categoryDuplicate.status, 409);

    const categorySecond = await request('/api/categories', {
      method: 'POST',
      token: gestorToken,
      body: { name: 'Categoría API Dos', icon: 'cube', color: '#7C3AED' }
    });
    assert.equal(categorySecond.status, 201);
    assert.equal(categorySecond.data.category.slug, 'categoria-api-dos');
    const secondCategoryId = categorySecond.data.category.id;

    const newProduct = {
      sku: 'TST-001',
      name: 'Producto de Prueba API',
      category_id: categoryId,
      description: 'Descripción suficiente para crear un producto de prueba.',
      price: 45000.5,
      stock: 4,
      color: 'Multicolor',
      material: 'Cerámica',
      dimensions: '11 oz',
      image_url: '/assets/products/mug-mania-personalizado.png',
      model_type: 'mug',
      model_color: '#7C3AED',
      featured: true,
      tags: 'Prueba, API, prueba'
    };

    const created = await request('/api/products', { method: 'POST', token: gestorToken, body: newProduct });
    assert.equal(created.status, 201);
    assert.equal(created.data.product.slug, 'producto-de-prueba-api');
    assert.equal(created.data.product.price, 45000.5);
    assert.equal(created.data.product.featured, true);
    assert.deepEqual(created.data.product.tags, ['prueba', 'api']);
    const productId = created.data.product.id;

    const duplicateSku = await request('/api/products', {
      method: 'POST',
      token: gestorToken,
      body: { ...newProduct, name: 'Otro producto', sku: 'TST-001' }
    });
    assert.equal(duplicateSku.status, 409);

    const invalidImage = await request('/api/products', {
      method: 'POST',
      token: gestorToken,
      body: { ...newProduct, sku: 'TST-002', name: 'Otro producto', image_url: 'javascript:alert(1)' }
    });
    assert.equal(invalidImage.status, 400);

    const forbiddenCreate = await request('/api/products', { method: 'POST', body: newProduct });
    assert.equal(forbiddenCreate.status, 401);

    const updated = await request(`/api/products/${productId}`, {
      method: 'PUT',
      token: gestorToken,
      body: { ...newProduct, name: 'Producto de Prueba Editado', price: 50000, stock: 10 }
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.product.name, 'Producto de Prueba Editado');
    assert.equal(updated.data.product.price, 50000);
    assert.equal(updated.data.product.sku, 'TST-001');

    const publicDetail = await request(`/api/products/${productId}`);
    assert.equal(publicDetail.status, 200);
    assert.equal(publicDetail.data.product.name, 'Producto de Prueba Editado');

    const archived = await request(`/api/products/${productId}`, { method: 'DELETE', token: gestorToken });
    assert.equal(archived.status, 200);
    assert.equal(archived.data.product.active, false);

    const publicAfterArchive = await request(`/api/products/${productId}`);
    assert.equal(publicAfterArchive.status, 404);

    const staffAfterArchive = await request(`/api/products/${productId}`, { token: gestorToken });
    assert.equal(staffAfterArchive.status, 200);
    assert.equal(staffAfterArchive.data.product.active, false);

    const adminList = await request('/api/products?includeInactive=1&active=0', { token: adminToken });
    assert.ok(adminList.data.items.some((p) => p.id === productId));

    const restored = await request(`/api/products/${productId}/restore`, { method: 'POST', token: gestorToken });
    assert.equal(restored.status, 200);
    assert.equal(restored.data.product.active, true);

    const categoryWithProducts = await request(`/api/categories/${categoryId}`, { method: 'DELETE', token: adminToken });
    assert.equal(categoryWithProducts.status, 409);

    const deleteAsGestor = await request(`/api/categories/${secondCategoryId}`, { method: 'DELETE', token: gestorToken });
    assert.equal(deleteAsGestor.status, 403);

    const deleteAsAdmin = await request(`/api/categories/${secondCategoryId}`, { method: 'DELETE', token: adminToken });
    assert.equal(deleteAsAdmin.status, 200);

    const moved = await request(`/api/products/${productId}`, {
      method: 'PUT',
      token: gestorToken,
      body: { ...newProduct, name: 'Producto de Prueba Editado', category_id: 1 }
    });
    assert.equal(moved.status, 200);
    assert.equal(moved.data.product.category_id, 1);

    const categoryEmpty = await request(`/api/categories/${categoryId}`, { method: 'DELETE', token: adminToken });
    assert.equal(categoryEmpty.status, 200);

    const missingProduct = await request('/api/products/99999', { method: 'DELETE', token: adminToken });
    assert.equal(missingProduct.status, 404);
  });

  await t.test('CRUD de usuarios y protecciones del administrador', async () => {
    const users = await request('/api/users', { token: adminToken });
    const adminUser = users.data.items.find((u) => u.email === 'admin@maniagraphics.com');

    const selfDemote = await request(`/api/users/${adminUser.id}`, {
      method: 'PUT',
      token: adminToken,
      body: { role: 'gestor' }
    });
    assert.equal(selfDemote.status, 400);

    const selfDeactivate = await request(`/api/users/${adminUser.id}`, {
      method: 'PUT',
      token: adminToken,
      body: { active: false }
    });
    assert.equal(selfDeactivate.status, 400);

    const selfDelete = await request(`/api/users/${adminUser.id}`, { method: 'DELETE', token: adminToken });
    assert.equal(selfDelete.status, 400);

    const weakPassword = await request('/api/users', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Usuario QA', email: 'qa@maniagraphics.com', password: 'corta', role: 'gestor' }
    });
    assert.equal(weakPassword.status, 400);

    const created = await request('/api/users', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Usuario QA', email: 'QA@maniagraphics.com', password: 'Prueba2026*', role: 'gestor', phone: '3011111111' }
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.user.email, 'qa@maniagraphics.com');
    assert.equal(created.data.user.active, true);
    const userId = created.data.user.id;

    const duplicate = await request('/api/users', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Otro QA', email: 'qa@maniagraphics.com', password: 'Prueba2026*', role: 'gestor' }
    });
    assert.equal(duplicate.status, 409);

    const qaToken = await login('qa@maniagraphics.com', 'Prueba2026*');

    const updated = await request(`/api/users/${userId}`, {
      method: 'PUT',
      token: adminToken,
      body: { name: 'Usuario QA Editado', role: 'admin', active: false, password: 'Nueva2026*' }
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.user.role, 'admin');
    assert.equal(updated.data.user.active, false);
    assert.equal(updated.data.user.name, 'Usuario QA Editado');

    const disabledMe = await request('/api/auth/me', { token: qaToken });
    assert.equal(disabledMe.status, 401);
    assert.equal(disabledMe.data.code, 'ACCOUNT_DISABLED');

    const loginDisabled = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'qa@maniagraphics.com', password: 'Nueva2026*', remember: true }
    });
    assert.equal(loginDisabled.status, 403);
    assert.equal(loginDisabled.data.code, 'ACCOUNT_DISABLED');

    const reactivated = await request(`/api/users/${userId}`, {
      method: 'PUT',
      token: adminToken,
      body: { active: true }
    });
    assert.equal(reactivated.status, 200);
    assert.equal(reactivated.data.user.active, true);

    await login('qa@maniagraphics.com', 'Nueva2026*');

    const removed = await request(`/api/users/${userId}`, { method: 'DELETE', token: adminToken });
    assert.equal(removed.status, 200);

    const missing = await request(`/api/users/${userId}`, { token: adminToken });
    assert.equal(missing.status, 404);
  });

  await t.test('subida de imágenes, actividad y auditoría', async () => {
    const unauth = await fetch(`${base}/api/uploads`, { method: 'POST' });
    assert.equal(unauth.status, 401);

    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nJ8AAAAASUVORK5CYII=',
      'base64'
    );
    const form = new FormData();
    form.append('image', new Blob([png], { type: 'image/png' }), 'pixel.png');
    const uploaded = await request('/api/uploads', { method: 'POST', token: gestorToken, rawBody: form });
    assert.equal(uploaded.status, 201);
    assert.match(uploaded.data.url, /^\/uploads\/img-.+\.png$/);
    assert.ok(uploaded.data.size > 0);

    const fileResponse = await fetch(base + uploaded.data.url);
    assert.equal(fileResponse.status, 200);
    assert.match(fileResponse.headers.get('content-type') || '', /image\/png/);

    const badForm = new FormData();
    badForm.append('image', new Blob(['no-es-imagen'], { type: 'text/plain' }), 'nota.txt');
    const badUpload = await request('/api/uploads', { method: 'POST', token: gestorToken, rawBody: badForm });
    assert.equal(badUpload.status, 400);

    const audit = await request('/api/audit?limit=5', { token: gestorToken });
    assert.equal(audit.status, 200);
    assert.equal(audit.data.items.length, 5);
    assert.ok(audit.data.items.every((item) => item.action && item.created_at));
    const fullAudit = await request('/api/audit?limit=100', { token: gestorToken });
    assert.ok(fullAudit.data.items.some((item) => item.action === 'product.create'));

    const auditForbidden = await request('/api/audit');
    assert.equal(auditForbidden.status, 401);

    const stats = await request('/api/stats', { token: adminToken });
    assert.equal(stats.status, 200);
    assert.equal(typeof stats.data.products.inventory_value, 'number');
    assert.equal(typeof stats.data.orders.pipeline_value, 'number');
    assert.ok(Array.isArray(stats.data.low_stock));
    assert.ok(Array.isArray(stats.data.recent_activity));
    assert.equal(stats.data.categories.distribution.length, 7);
  });
});
