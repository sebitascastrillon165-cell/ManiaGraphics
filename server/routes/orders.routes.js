const express = require('express');
const {
  ApiError, asyncHandler, cleanText, isEmail, parseId, toNumber, nowIso
} = require('../utils');
const { logAudit } = require('../audit');

const STATUSES = ['pendiente', 'en_proceso', 'listo', 'entregado', 'cancelado'];

function serializeOrder(row) {
  return {
    id: Number(row.id),
    code: row.code,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    customer_phone: row.customer_phone,
    product_id: row.product_id === null ? null : Number(row.product_id),
    product_name: row.product_name,
    quantity: Number(row.quantity),
    customization: row.customization,
    notes: row.notes,
    unit_price: Number(row.unit_price),
    total: Number(row.total),
    status: row.status,
    user_id: row.user_id === null ? null : Number(row.user_id),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

module.exports = function orderRoutes({ db, authenticate, requireRole, optionalAuth }) {
  const router = express.Router();
  const staff = [authenticate, requireRole('admin', 'gestor')];
  const orderById = db.prepare('SELECT * FROM orders WHERE id = ?');

  const nextCode = () => {
    const year = new Date().getFullYear();
    const prefix = `MG-${year}-`;
    const rows = db.prepare('SELECT code FROM orders WHERE code LIKE ?').all(`${prefix}%`);
    let max = 0;
    for (const row of rows) {
      const m = row.code.match(/-(\d+)$/);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `${prefix}${String(max + 1).padStart(4, '0')}`;
  };

  router.post('/', optionalAuth, asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      throw new ApiError(400, 'No se pudo procesar la solicitud');
    }
    const customerName = cleanText(body.customer_name, { min: 2, max: 100, field: 'nombre', required: true });
    const customerEmail = cleanText(body.customer_email, { max: 120, field: 'correo electrónico', required: true }).toLowerCase();
    if (!isEmail(customerEmail)) throw new ApiError(400, 'Ingresa un correo electrónico válido');
    const customerPhone = cleanText(body.customer_phone, { max: 30, field: 'teléfono' });
    const productId = parseId(body.product_id, 'producto');
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    if (!product || !product.active) throw new ApiError(404, 'El producto seleccionado no existe o no está disponible');
    const quantity = toNumber(body.quantity ?? 1, { field: 'cantidad', min: 1, max: 500, integer: true });
    const customization = cleanText(body.customization, { max: 600, field: 'personalización' });
    const notes = cleanText(body.notes, { max: 600, field: 'observaciones' });

    const unitPrice = Number(product.price);
    const total = Math.round(unitPrice * quantity * 100) / 100;
    const code = nextCode();
    const timestamp = nowIso();
    const info = db.prepare(`
      INSERT INTO orders (code, customer_name, customer_email, customer_phone, product_id, product_name, quantity, customization, notes, unit_price, total, status, user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, ?)
    `).run(code, customerName, customerEmail, customerPhone, product.id, product.name, quantity, customization, notes, unitPrice, total, req.user ? req.user.id : null, timestamp, timestamp);
    const created = orderById.get(Number(info.lastInsertRowid));
    logAudit(db, { userId: req.user ? req.user.id : null, action: 'order.create', entity: 'order', entityId: created.id, detail: `Cotización ${code} creada por ${customerEmail} · ${product.name} x${quantity}` });
    res.status(201).json({
      order: serializeOrder(created),
      message: `Tu solicitud ${code} fue registrada. Te contactaremos para confirmar los detalles de tu personalización.`
    });
  }));

  router.get('/', ...staff, asyncHandler(async (req, res) => {
    const where = [];
    const params = [];
    const status = String(req.query.status || '').trim();
    if (status) {
      if (!STATUSES.includes(status)) throw new ApiError(400, `Estado no válido. Usa: ${STATUSES.join(', ')}`);
      where.push('status = ?'); params.push(status);
    }
    const search = String(req.query.search || '').trim();
    if (search) {
      const like = `%${search.replace(/[%_]/g, '')}%`;
      where.push('(code LIKE ? COLLATE NOCASE OR customer_name LIKE ? COLLATE NOCASE OR customer_email LIKE ? COLLATE NOCASE OR product_name LIKE ? COLLATE NOCASE)');
      params.push(like, like, like, like);
    }
    const whereSql = where.length ? ` WHERE ${where.join(' AND ')}` : '';
    const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 200));
    const rows = db.prepare(`SELECT * FROM orders${whereSql} ORDER BY created_at DESC, id DESC LIMIT ?`).all(...params, limit);
    const summaryRows = db.prepare('SELECT status, COUNT(*) AS total FROM orders GROUP BY status').all();
    const summary = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    for (const row of summaryRows) summary[row.status] = Number(row.total);
    const total = Number(db.prepare(`SELECT COUNT(*) AS total FROM orders${whereSql}`).get(...params).total);
    res.json({ items: rows.map(serializeOrder), total, summary });
  }));

  router.get('/:id', ...staff, asyncHandler(async (req, res) => {
    const row = orderById.get(parseId(req.params.id));
    if (!row) throw new ApiError(404, 'Pedido no encontrado');
    res.json({ order: serializeOrder(row) });
  }));

  router.patch('/:id/status', ...staff, asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = orderById.get(id);
    if (!existing) throw new ApiError(404, 'Pedido no encontrado');
    const status = String((req.body || {}).status || '');
    if (!STATUSES.includes(status)) throw new ApiError(400, `Estado no válido. Usa: ${STATUSES.join(', ')}`);
    if (existing.status === status) {
      return res.json({ order: serializeOrder(existing), message: 'El pedido ya se encuentra en ese estado' });
    }
    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), id);
    const updated = orderById.get(id);
    logAudit(db, { userId: req.user.id, action: 'order.status', entity: 'order', entityId: id, detail: `Pedido ${existing.code}: ${existing.status} → ${status}` });
    res.json({ order: serializeOrder(updated), message: `Estado del pedido ${existing.code} actualizado a "${status.replace('_', ' ')}"` });
  }));

  return router;
};

module.exports.STATUSES = STATUSES;
module.exports.serializeOrder = serializeOrder;
