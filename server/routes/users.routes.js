const express = require('express');
const {
  ApiError, asyncHandler, cleanText, isEmail, parseId, nowIso
} = require('../utils');
const { hashPassword, publicUser } = require('../auth');
const { logAudit } = require('../audit');

function passwordPolicy(password, field = 'La contraseña') {
  if (typeof password !== 'string' || password.length < 8) throw new ApiError(400, `${field} debe tener al menos 8 caracteres`);
  if (password.length > 128) throw new ApiError(400, `${field} es demasiado larga`);
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password) || !/\d/.test(password)) throw new ApiError(400, `${field} debe incluir al menos una letra y un número`);
  return password;
}

module.exports = function userRoutes({ db, authenticate, requireRole }) {
  const router = express.Router();
  router.use(authenticate, requireRole('admin'));
  const byId = db.prepare('SELECT * FROM users WHERE id = ?');
  const list = db.prepare('SELECT * FROM users ORDER BY created_at DESC, id DESC');

  router.get('/', asyncHandler(async (_req, res) => {
    res.json({ items: list.all().map(publicUser) });
  }));

  router.get('/:id', asyncHandler(async (req, res) => {
    const row = byId.get(parseId(req.params.id));
    if (!row) throw new ApiError(404, 'Usuario no encontrado');
    res.json({ user: publicUser(row) });
  }));

  router.post('/', asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = cleanText(body.name, { min: 2, max: 80, field: 'nombre', required: true });
    const email = cleanText(body.email, { max: 120, field: 'correo electrónico', required: true }).toLowerCase();
    if (!isEmail(email)) throw new ApiError(400, 'Ingresa un correo electrónico válido');
    const phone = cleanText(body.phone, { max: 30, field: 'teléfono' });
    const role = String(body.role || 'gestor');
    if (!['admin', 'gestor'].includes(role)) throw new ApiError(400, 'El rol debe ser admin o gestor');
    passwordPolicy(body.password);
    if (db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email)) {
      throw new ApiError(409, 'Ya existe un usuario registrado con ese correo electrónico');
    }
    const active = body.active === false || body.active === 0 ? 0 : 1;
    const info = db.prepare(
      'INSERT INTO users (name, email, password_hash, role, phone, active) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name, email, hashPassword(body.password), role, phone, active);
    const created = byId.get(Number(info.lastInsertRowid));
    logAudit(db, { userId: req.user.id, action: 'user.create', entity: 'user', entityId: created.id, detail: `Usuario creado: ${email} (${role})` });
    res.status(201).json({ user: publicUser(created), message: 'Usuario creado correctamente' });
  }));

  router.put('/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = byId.get(id);
    if (!existing) throw new ApiError(404, 'Usuario no encontrado');
    const body = req.body || {};
    const pick = (key, fallback) => (body[key] !== undefined ? body[key] : fallback);
    const name = cleanText(pick('name', existing.name), { min: 2, max: 80, field: 'nombre', required: true });
    const email = cleanText(pick('email', existing.email), { max: 120, field: 'correo electrónico', required: true }).toLowerCase();
    if (!isEmail(email)) throw new ApiError(400, 'Ingresa un correo electrónico válido');
    const phone = cleanText(pick('phone', existing.phone), { max: 30, field: 'teléfono' });
    const role = String(pick('role', existing.role));
    if (!['admin', 'gestor'].includes(role)) throw new ApiError(400, 'El rol debe ser admin o gestor');
    const active = pick('active', existing.active) ? 1 : 0;

    if (id === req.user.id && role !== 'admin') throw new ApiError(400, 'No puedes quitarte a ti mismo el rol de administrador');
    if (id === req.user.id && active === 0) throw new ApiError(400, 'No puedes desactivar tu propia cuenta');
    if (existing.role === 'admin' && existing.active && (role !== 'admin' || active === 0)) {
      const others = Number(db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND active = 1 AND id <> ?").get(id).total);
      if (others === 0) throw new ApiError(400, 'Debe existir al menos un administrador activo');
    }
    const conflict = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE AND id <> ?').get(email, id);
    if (conflict) throw new ApiError(409, 'Ya existe otro usuario con ese correo electrónico');

    let passwordHash = existing.password_hash;
    if (body.password !== undefined && body.password !== '') {
      passwordPolicy(body.password, 'La nueva contraseña');
      passwordHash = hashPassword(body.password);
    }
    db.prepare(
      'UPDATE users SET name = ?, email = ?, phone = ?, role = ?, active = ?, password_hash = ?, updated_at = ? WHERE id = ?'
    ).run(name, email, phone, role, active, passwordHash, nowIso(), id);
    const updated = byId.get(id);
    logAudit(db, { userId: req.user.id, action: 'user.update', entity: 'user', entityId: id, detail: `Usuario actualizado: ${email} (${role}${active ? '' : ', inactivo'})` });
    res.json({ user: publicUser(updated), message: 'Usuario actualizado correctamente' });
  }));

  router.delete('/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = byId.get(id);
    if (!existing) throw new ApiError(404, 'Usuario no encontrado');
    if (id === req.user.id) throw new ApiError(400, 'No puedes eliminar tu propia cuenta');
    if (existing.role === 'admin') {
      const others = Number(db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND active = 1 AND id <> ?").get(id).total);
      if (others === 0) throw new ApiError(400, 'Debe existir al menos un administrador activo');
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    logAudit(db, { userId: req.user.id, action: 'user.delete', entity: 'user', entityId: id, detail: `Usuario eliminado: ${existing.email}` });
    res.json({ ok: true, message: 'Usuario eliminado correctamente' });
  }));

  return router;
};
