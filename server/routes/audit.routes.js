const express = require('express');
const { asyncHandler } = require('../utils');

module.exports = function auditRoutes({ db, authenticate, requireRole }) {
  const router = express.Router();
  router.use(authenticate, requireRole('admin', 'gestor'));

  router.get('/', asyncHandler(async (req, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const rows = db.prepare(`
      SELECT a.id, a.user_id, a.action, a.entity, a.entity_id, a.detail, a.created_at, u.name AS user_name, u.email AS user_email
      FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.id DESC LIMIT ?
    `).all(limit);
    res.json({ items: rows });
  }));

  return router;
};
