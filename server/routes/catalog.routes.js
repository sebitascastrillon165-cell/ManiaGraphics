const express = require('express');
const {
  ApiError, asyncHandler, slugify, cleanText, isValidHex, toNumber, parseId, boolFrom, nowIso
} = require('../utils');
const { logAudit } = require('../audit');

const MODEL_TYPES = ['mug', 'frame', 'photo', 'hoodie', 'sticker', 'moto', 'relief'];
const CATEGORY_ICONS = ['mug', 'hoodie', 'photo', 'sticker', 'moto', 'frame', 'cube', 'sparkles'];
const SORTS = {
  recent: 'p.created_at DESC, p.id DESC',
  name_asc: 'p.name COLLATE NOCASE ASC',
  name_desc: 'p.name COLLATE NOCASE DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  stock_asc: 'p.stock ASC',
  featured: 'p.featured DESC, p.created_at DESC'
};

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.color AS category_color, c.icon AS category_icon
  FROM products p JOIN categories c ON c.id = p.category_id
`;

function parseTags(value) {
  const raw = Array.isArray(value) ? value.join(',') : String(value ?? '');
  const tags = raw.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
  const unique = [...new Set(tags)].slice(0, 12);
  for (const tag of unique) {
    if (tag.length > 24) throw new ApiError(400, 'Cada etiqueta puede tener máximo 24 caracteres');
  }
  return unique.join(',');
}

function serializeProduct(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    category_id: Number(row.category_id),
    category: {
      id: Number(row.category_id),
      name: row.category_name,
      slug: row.category_slug,
      color: row.category_color,
      icon: row.category_icon
    },
    description: row.description,
    price: Number(row.price),
    stock: Number(row.stock),
    color: row.color,
    material: row.material,
    dimensions: row.dimensions,
    image_url: row.image_url,
    model_type: row.model_type,
    model_color: row.model_color,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    tags: row.tags ? row.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function serializeCategory(row) {
  return {
    id: Number(row.id),
    name: row.name,
    slug: row.slug,
    description: row.description,
    icon: row.icon,
    color: row.color,
    sort_order: Number(row.sort_order),
    product_count: row.product_count !== undefined ? Number(row.product_count) : undefined,
    created_at: row.created_at
  };
}

module.exports = function catalogRoutes({ db, authenticate, requireRole, optionalAuth }) {
  const staff = [authenticate, requireRole('admin', 'gestor')];
  const adminOnly = [authenticate, requireRole('admin')];
  const products = express.Router();
  const categories = express.Router();

  const productById = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`);
  const productBySlug = db.prepare(`${PRODUCT_SELECT} WHERE p.slug = ?`);
  const categoryById = db.prepare('SELECT * FROM categories WHERE id = ?');
  const categoryBySlug = db.prepare('SELECT * FROM categories WHERE slug = ?');

  const uniqueSlug = (base, table, excludeId = null) => {
    let slug = slugify(base);
    let n = 1;
    const stmtBase = `SELECT id FROM ${table} WHERE slug = ?`;
    for (;;) {
      const candidate = n === 1 ? slug : `${slug}-${n}`;
      const row = excludeId
        ? db.prepare(`${stmtBase} AND id <> ?`).get(candidate, excludeId)
        : db.prepare(stmtBase).get(candidate);
      if (!row) return candidate;
      n += 1;
    }
  };

  const nextSku = (category) => {
    const prefix = `MG-${category.slug.replace(/[^a-z]/g, '').slice(0, 3).toUpperCase() || 'GEN'}-`;
    const rows = db.prepare('SELECT sku FROM products WHERE sku LIKE ?').all(`${prefix}%`);
    let max = 0;
    for (const row of rows) {
      const m = row.sku.match(/-(\d+)$/);
      if (m) max = Math.max(max, Number(m[1]));
    }
    let n = max + 1;
    while (db.prepare('SELECT 1 AS x FROM products WHERE sku = ?').get(`${prefix}${String(n).padStart(3, '0')}`)) n += 1;
    return `${prefix}${String(n).padStart(3, '0')}`;
  };

  const buildProduct = (body, existing = null) => {
    const partial = Boolean(existing);
    const pick = (key, fallback) => (body[key] !== undefined ? body[key] : partial ? existing[key] : fallback);

    const name = cleanText(pick('name'), { min: 3, max: 120, field: 'nombre', required: true });
    const categoryId = parseId(pick('category_id'), 'categoría');
    const category = categoryById.get(categoryId);
    if (!category) throw new ApiError(400, 'La categoría seleccionada no existe');

    let sku = cleanText(pick('sku', ''), { max: 30, field: 'SKU' }).toUpperCase();
    if (!sku) sku = nextSku(category);
    if (!/^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(sku)) {
      throw new ApiError(400, 'El SKU debe tener entre 3 y 30 caracteres (letras mayúsculas, números, guion o guion bajo)');
    }
    const skuConflict = existing
      ? db.prepare('SELECT id FROM products WHERE sku = ? AND id <> ?').get(sku, existing.id)
      : db.prepare('SELECT id FROM products WHERE sku = ?').get(sku);
    if (skuConflict) throw new ApiError(409, `El SKU "${sku}" ya está registrado por otro producto`, { field: 'sku' });

    const slugInput = pick('slug', '');
    const slugCandidate = slugInput ? slugify(slugInput) : slugify(name);
    const slug = uniqueSlug(slugCandidate, 'products', existing ? existing.id : null);

    const description = cleanText(pick('description', ''), { min: 10, max: 1500, field: 'descripción', required: true });
    const price = toNumber(pick('price'), { field: 'precio', min: 0, max: 100000000 });
    const stock = toNumber(pick('stock', 0), { field: 'stock', min: 0, max: 100000, integer: true });
    const color = cleanText(pick('color', ''), { max: 60, field: 'color' });
    const material = cleanText(pick('material', ''), { max: 80, field: 'material' });
    const dimensions = cleanText(pick('dimensions', ''), { max: 80, field: 'dimensiones' });
    const tags = parseTags(pick('tags', ''));

    const imageUrl = cleanText(pick('image_url', ''), { max: 500, field: 'imagen', required: true });
    if (!/^(\/assets\/|\/uploads\/|https?:\/\/)/.test(imageUrl)) {
      throw new ApiError(400, 'La imagen debe ser una ruta local (/assets/... o /uploads/...) o una URL http(s) válida');
    }

    let modelType = String(pick('model_type', 'frame') || 'frame');
    if (!MODEL_TYPES.includes(modelType)) {
      throw new ApiError(400, `El modelo 3D debe ser uno de: ${MODEL_TYPES.join(', ')}`);
    }
    let modelColor = String(pick('model_color', '#ffffff') || '#ffffff');
    if (!isValidHex(modelColor)) throw new ApiError(400, 'El color del modelo debe estar en formato hexadecimal (#RRGGBB)');

    const featured = boolFrom(pick('featured', 0));
    const active = existing && body.active === undefined ? Number(existing.active) : boolFrom(pick('active', 1));

    return {
      sku, name, slug, category_id: categoryId, description, price: Math.round(price * 100) / 100,
      stock, color, material, dimensions, image_url: imageUrl, model_type: modelType,
      model_color: modelColor.toLowerCase(), featured, active, tags
    };
  };

  /* ------------------------------- PRODUCTOS ------------------------------- */
  products.get('/', optionalAuth, asyncHandler(async (req, res) => {
    const isStaff = req.user && ['admin', 'gestor'].includes(req.user.role);
    const where = [];
    const params = [];
    const includeInactive = isStaff && ['1', 'true', 'yes'].includes(String(req.query.includeInactive || ''));

    if (!includeInactive) where.push('p.active = 1');
    else if (req.query.active === '0' || req.query.active === '1') { where.push('p.active = ?'); params.push(Number(req.query.active)); }

    const category = String(req.query.category || '').trim();
    if (category) {
      if (/^\d+$/.test(category)) { where.push('p.category_id = ?'); params.push(Number(category)); }
      else { where.push('c.slug = ?'); params.push(category); }
    }

    const search = String(req.query.search || '').trim();
    if (search) {
      const like = `%${search.replace(/[%_]/g, '')}%`;
      where.push('(p.name LIKE ? COLLATE NOCASE OR p.description LIKE ? COLLATE NOCASE OR p.tags LIKE ? COLLATE NOCASE OR p.sku LIKE ? COLLATE NOCASE)');
      params.push(like, like, like, like);
    }

    if (['1', 'true'].includes(String(req.query.featured || ''))) where.push('p.featured = 1');
    if (req.query.model_type && MODEL_TYPES.includes(String(req.query.model_type))) { where.push('p.model_type = ?'); params.push(String(req.query.model_type)); }

    const whereSql = where.length ? ` WHERE ${where.join(' AND ')}` : '';
    const sortKey = SORTS[String(req.query.sort || 'recent')] ? String(req.query.sort || 'recent') : 'recent';
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
    const offset = Math.max(0, Number(req.query.offset) || 0);

    const total = Number(db.prepare(`SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id${whereSql}`).get(...params).total);
    const rows = db.prepare(`${PRODUCT_SELECT}${whereSql} ORDER BY ${SORTS[sortKey]} LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ items: rows.map(serializeProduct), total, limit, offset });
  }));

  products.get('/:idOrSlug', optionalAuth, asyncHandler(async (req, res) => {
    const key = String(req.params.idOrSlug);
    const row = /^\d+$/.test(key) ? productById.get(Number(key)) : productBySlug.get(key);
    if (!row) throw new ApiError(404, 'Producto no encontrado');
    const isStaff = req.user && ['admin', 'gestor'].includes(req.user.role);
    if (!row.active && !isStaff) throw new ApiError(404, 'Producto no encontrado');
    res.json({ product: serializeProduct(row) });
  }));

  products.post('/', ...staff, asyncHandler(async (req, res) => {
    const data = buildProduct(req.body || {});
    const info = db.prepare(`
      INSERT INTO products (sku, name, slug, category_id, description, price, stock, color, material, dimensions, image_url, model_type, model_color, featured, active, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(data.sku, data.name, data.slug, data.category_id, data.description, data.price, data.stock, data.color, data.material, data.dimensions, data.image_url, data.model_type, data.model_color, data.featured, data.active, data.tags);
    const created = productById.get(Number(info.lastInsertRowid));
    logAudit(db, { userId: req.user.id, action: 'product.create', entity: 'product', entityId: created.id, detail: `Producto creado: ${created.name} (${created.sku})` });
    res.status(201).json({ product: serializeProduct(created), message: 'Producto creado correctamente' });
  }));

  products.put('/:id', ...staff, asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = productById.get(id);
    if (!existing) throw new ApiError(404, 'Producto no encontrado');
    const data = buildProduct(req.body || {}, existing);
    db.prepare(`
      UPDATE products SET sku = ?, name = ?, slug = ?, category_id = ?, description = ?, price = ?, stock = ?, color = ?, material = ?, dimensions = ?, image_url = ?, model_type = ?, model_color = ?, featured = ?, active = ?, tags = ?, updated_at = ? WHERE id = ?
    `).run(data.sku, data.name, data.slug, data.category_id, data.description, data.price, data.stock, data.color, data.material, data.dimensions, data.image_url, data.model_type, data.model_color, data.featured, data.active, data.tags, nowIso(), id);
    const updated = productById.get(id);
    logAudit(db, { userId: req.user.id, action: 'product.update', entity: 'product', entityId: id, detail: `Producto actualizado: ${updated.name} (${updated.sku})` });
    res.json({ product: serializeProduct(updated), message: 'Producto actualizado correctamente' });
  }));

  products.delete('/:id', ...staff, asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = productById.get(id);
    if (!existing) throw new ApiError(404, 'Producto no encontrado');
    db.prepare('UPDATE products SET active = 0, updated_at = ? WHERE id = ?').run(nowIso(), id);
    logAudit(db, { userId: req.user.id, action: 'product.archive', entity: 'product', entityId: id, detail: `Producto archivado: ${existing.name} (${existing.sku})` });
    res.json({ product: serializeProduct(productById.get(id)), message: 'Producto archivado. Ya no se muestra en el catálogo público.' });
  }));

  products.post('/:id/restore', ...staff, asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = productById.get(id);
    if (!existing) throw new ApiError(404, 'Producto no encontrado');
    db.prepare('UPDATE products SET active = 1, updated_at = ? WHERE id = ?').run(nowIso(), id);
    logAudit(db, { userId: req.user.id, action: 'product.restore', entity: 'product', entityId: id, detail: `Producto restaurado: ${existing.name} (${existing.sku})` });
    res.json({ product: serializeProduct(productById.get(id)), message: 'Producto restaurado y visible nuevamente en el catálogo.' });
  }));

  /* ------------------------------ CATEGORÍAS ------------------------------- */
  categories.get('/', asyncHandler(async (_req, res) => {
    const rows = db.prepare(`
      SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.active = 1) AS product_count
      FROM categories c ORDER BY c.sort_order ASC, c.name COLLATE NOCASE ASC
    `).all();
    res.json({ items: rows.map(serializeCategory) });
  }));

  const buildCategory = (body, existing = null) => {
    const partial = Boolean(existing);
    const pick = (key, fallback) => (body[key] !== undefined ? body[key] : partial ? existing[key] : fallback);
    const name = cleanText(pick('name'), { min: 2, max: 60, field: 'nombre', required: true });
    const description = cleanText(pick('description', ''), { max: 300, field: 'descripción' });
    const icon = String(pick('icon', 'cube') || 'cube');
    if (!CATEGORY_ICONS.includes(icon)) throw new ApiError(400, `El icono debe ser uno de: ${CATEGORY_ICONS.join(', ')}`);
    const color = String(pick('color', '#7C3AED') || '#7C3AED');
    if (!isValidHex(color)) throw new ApiError(400, 'El color debe estar en formato hexadecimal (#RRGGBB)');
    const sortOrder = toNumber(pick('sort_order', 0), { field: 'orden', min: 0, max: 999, integer: true });
    const slugInput = pick('slug', '');
    const slug = uniqueSlug(slugInput || name, 'categories', existing ? existing.id : null);
    return { name, slug, description, icon, color, sort_order: sortOrder };
  };

  categories.post('/', ...staff, asyncHandler(async (req, res) => {
    const data = buildCategory(req.body || {});
    const info = db.prepare('INSERT INTO categories (name, slug, description, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)').run(data.name, data.slug, data.description, data.icon, data.color, data.sort_order);
    const created = categoryById.get(Number(info.lastInsertRowid));
    logAudit(db, { userId: req.user.id, action: 'category.create', entity: 'category', entityId: created.id, detail: `Categoría creada: ${created.name}` });
    res.status(201).json({ category: serializeCategory(created), message: 'Categoría creada correctamente' });
  }));

  categories.put('/:id', ...staff, asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = categoryById.get(id);
    if (!existing) throw new ApiError(404, 'Categoría no encontrada');
    const data = buildCategory(req.body || {}, existing);
    db.prepare('UPDATE categories SET name = ?, slug = ?, description = ?, icon = ?, color = ?, sort_order = ? WHERE id = ?').run(data.name, data.slug, data.description, data.icon, data.color, data.sort_order, id);
    const updated = categoryById.get(id);
    logAudit(db, { userId: req.user.id, action: 'category.update', entity: 'category', entityId: id, detail: `Categoría actualizada: ${updated.name}` });
    res.json({ category: serializeCategory(updated), message: 'Categoría actualizada correctamente' });
  }));

  categories.delete('/:id', ...adminOnly, asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = categoryById.get(id);
    if (!existing) throw new ApiError(404, 'Categoría no encontrada');
    const count = Number(db.prepare('SELECT COUNT(*) AS total FROM products WHERE category_id = ?').get(id).total);
    if (count > 0) {
      throw new ApiError(409, `No se puede eliminar "${existing.name}": tiene ${count} producto(s) asociado(s). Reasígnalos o elíminalos primero.`);
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    logAudit(db, { userId: req.user.id, action: 'category.delete', entity: 'category', entityId: id, detail: `Categoría eliminada: ${existing.name}` });
    res.json({ ok: true, message: 'Categoría eliminada correctamente' });
  }));

  return { products, categories };
};

module.exports.MODEL_TYPES = MODEL_TYPES;
module.exports.CATEGORY_ICONS = CATEGORY_ICONS;
module.exports.serializeProduct = serializeProduct;
module.exports.serializeCategory = serializeCategory;
