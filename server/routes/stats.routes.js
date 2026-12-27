const express = require('express');
const { asyncHandler } = require('../utils');
const { serializeOrder } = require('./orders.routes');

module.exports = function statsRoutes({ db, authenticate, requireRole }) {
  const router = express.Router();
  router.get('/stats', authenticate, requireRole('admin', 'gestor'), asyncHandler(async (_req, res) => {
    const p = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN active = 0 THEN 1 ELSE 0 END) AS archived,
        SUM(CASE WHEN active = 1 AND stock <= 3 THEN 1 ELSE 0 END) AS low_stock,
        SUM(CASE WHEN active = 1 AND stock = 0 THEN 1 ELSE 0 END) AS out_of_stock,
        COALESCE(SUM(CASE WHEN active = 1 THEN price * stock ELSE 0 END), 0) AS inventory_value,
        COALESCE(AVG(CASE WHEN active = 1 THEN price END), 0) AS average_price
      FROM products
    `).get();

    const orderSummaryRows = db.prepare('SELECT status, COUNT(*) AS total, COALESCE(SUM(total), 0) AS amount FROM orders GROUP BY status').all();
    const orderSummary = { pendiente: { count: 0, amount: 0 }, en_proceso: { count: 0, amount: 0 }, listo: { count: 0, amount: 0 }, entregado: { count: 0, amount: 0 }, cancelado: { count: 0, amount: 0 } };
    for (const row of orderSummaryRows) {
      orderSummary[row.status] = { count: Number(row.total), amount: Math.round(Number(row.amount) * 100) / 100 };
    }
    const totalOrders = Object.values(orderSummary).reduce((acc, v) => acc + v.count, 0);
    const pipelineValue = ['pendiente', 'en_proceso', 'listo'].reduce((acc, k) => acc + orderSummary[k].amount, 0);

    const users = db.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active, SUM(CASE WHEN role = 'admin' AND active = 1 THEN 1 ELSE 0 END) AS admins FROM users`).get();
    const categories = Number(db.prepare('SELECT COUNT(*) AS total FROM categories').get().total);

    const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 6').all().map(serializeOrder);

    const lowStock = db.prepare(`
      SELECT p.id, p.sku, p.name, p.stock, p.price, c.name AS category_name, p.model_type
      FROM products p JOIN categories c ON c.id = p.category_id
      WHERE p.active = 1 AND p.stock <= 3 ORDER BY p.stock ASC, p.name ASC LIMIT 10
    `).all().map((r) => ({ ...r, id: Number(r.id), stock: Number(r.stock), price: Number(r.price) }));

    const topCategories = db.prepare(`
      SELECT c.id, c.name, c.color, c.icon, COUNT(p.id) AS total
      FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
      GROUP BY c.id ORDER BY total DESC, c.name ASC
    `).all().map((r) => ({ ...r, id: Number(r.id), total: Number(r.total) }));

    const recentActivity = db.prepare(`
      SELECT a.id, a.action, a.entity, a.entity_id, a.detail, a.created_at, u.name AS user_name
      FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.id DESC LIMIT 8
    `).all();

    res.json({
      products: {
        total: Number(p.total), active: Number(p.active || 0), archived: Number(p.archived || 0),
        low_stock: Number(p.low_stock || 0), out_of_stock: Number(p.out_of_stock || 0),
        inventory_value: Math.round(Number(p.inventory_value) * 100) / 100,
        average_price: Math.round(Number(p.average_price) * 100) / 100
      },
      orders: {
        total: totalOrders, summary: orderSummary,
        pipeline_value: Math.round(pipelineValue * 100) / 100,
        recent: recentOrders
      },
      users: { total: Number(users.total), active: Number(users.active || 0), admins: Number(users.admins || 0) },
      categories: { total: categories, distribution: topCategories },
      low_stock: lowStock,
      recent_activity: recentActivity
    });
  }));

  return router;
};
