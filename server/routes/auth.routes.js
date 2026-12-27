const express = require('express');
const bcrypt = require('bcryptjs');
const {
  ApiError, asyncHandler, cleanText, isEmail, nowIso, addMinutes, safeJsonParse
} = require('../utils');
const {
  hashPassword, verifyPassword, signToken, publicUser
} = require('../auth');
const { logAudit } = require('../audit');

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const DUMMY_HASH = bcrypt.hashSync('mania-dummy-password', 10);

function passwordPolicy(password, field = 'La contraseña') {
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, `${field} debe tener al menos 8 caracteres`);
  }
  if (password.length > 128) throw new ApiError(400, `${field} es demasiado larga`);
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password) || !/\d/.test(password)) {
    throw new ApiError(400, `${field} debe incluir al menos una letra y un número`);
  }
  return password;
}

module.exports = function authRoutes({ db, secret, authenticate }) {
  const router = express.Router();
  const findById = db.prepare('SELECT * FROM users WHERE id = ?');
  const findByEmail = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE');

  router.post('/login', asyncHandler(async (req, res) => {
    const body = req.body || {};
    const email = cleanText(body.email, { max: 120, field: 'correo electrónico', required: true }).toLowerCase();
    if (!isEmail(email)) throw new ApiError(400, 'Ingresa un correo electrónico válido');
    if (typeof body.password !== 'string' || body.password.length === 0) {
      throw new ApiError(400, 'Ingresa tu contraseña');
    }
    if (body.password.length > 200) throw new ApiError(400, 'Credenciales no válidas');
    const remember = body.remember === true || body.remember === 'true' || body.remember === 1;

    const user = findByEmail.get(email);
    if (!user) {
      bcrypt.compareSync(body.password, DUMMY_HASH);
      logAudit(db, { action: 'login_failed', entity: 'user', entityId: '', detail: `Intento con correo no registrado: ${email.slice(0, 60)}` });
      throw new ApiError(401, 'Correo o contraseña incorrectos', undefined, 'INVALID_CREDENTIALS');
    }

    const now = new Date();
    if (user.locked_until) {
      const lockedUntil = new Date(user.locked_until);
      if (!Number.isNaN(lockedUntil.getTime()) && lockedUntil > now) {
        const minutes = Math.max(1, Math.ceil((lockedUntil - now) / 60000));
        throw new ApiError(423, `Cuenta bloqueada temporalmente por intentos fallidos. Intenta de nuevo en ${minutes} minuto(s).`, { retryAfterMinutes: minutes }, 'ACCOUNT_LOCKED');
      }
      db.prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?').run(user.id);
      user.failed_attempts = 0;
      user.locked_until = null;
    }

    const valid = verifyPassword(body.password, user.password_hash);
    if (!valid) {
      const attempts = Number(user.failed_attempts || 0) + 1;
      if (attempts >= MAX_ATTEMPTS) {
        const until = addMinutes(new Date(), LOCK_MINUTES).toISOString();
        db.prepare('UPDATE users SET failed_attempts = 0, locked_until = ?, updated_at = ? WHERE id = ?').run(until, nowIso(), user.id);
        logAudit(db, { userId: user.id, action: 'login_locked', entity: 'user', entityId: user.id, detail: `Cuenta bloqueada ${LOCK_MINUTES} min por ${MAX_ATTEMPTS} intentos fallidos` });
        throw new ApiError(423, `Cuenta bloqueada temporalmente por ${MAX_ATTEMPTS} intentos fallidos. Intenta de nuevo en ${LOCK_MINUTES} minutos.`, { retryAfterMinutes: LOCK_MINUTES }, 'ACCOUNT_LOCKED');
      }
      db.prepare('UPDATE users SET failed_attempts = ?, updated_at = ? WHERE id = ?').run(attempts, nowIso(), user.id);
      logAudit(db, { userId: user.id, action: 'login_failed', entity: 'user', entityId: user.id, detail: `Contraseña incorrecta (intento ${attempts} de ${MAX_ATTEMPTS})` });
      const remaining = MAX_ATTEMPTS - attempts;
      throw new ApiError(
        401,
        `Correo o contraseña incorrectos. Te ${remaining === 1 ? 'queda 1 intento' : `quedan ${remaining} intentos`} antes del bloqueo temporal.`,
        { remainingAttempts: remaining },
        'INVALID_CREDENTIALS'
      );
    }

    if (!user.active) {
      logAudit(db, { userId: user.id, action: 'login_failed', entity: 'user', entityId: user.id, detail: 'Cuenta desactivada' });
      throw new ApiError(403, 'Tu cuenta está desactivada. Contacta al administrador de Manía Graphics.', undefined, 'ACCOUNT_DISABLED');
    }

    const timestamp = nowIso();
    db.prepare(
      'UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login = ?, updated_at = ? WHERE id = ?'
    ).run(timestamp, timestamp, user.id);
    const fresh = findById.get(user.id);
    const { token, expiresIn } = signToken(fresh, secret, remember);
    logAudit(db, { userId: fresh.id, action: 'login', entity: 'user', entityId: fresh.id, detail: 'Inicio de sesión exitoso' });
    res.json({ token, token_type: 'Bearer', expires_in: expiresIn, user: publicUser(fresh) });
  }));

  router.get('/me', authenticate, asyncHandler(async (req, res) => {
    const row = findById.get(req.user.id);
    if (!row) throw new ApiError(404, 'Usuario no encontrado');
    res.json({ user: publicUser(row) });
  }));

  router.post('/logout', authenticate, asyncHandler(async (req, res) => {
    logAudit(db, { userId: req.user.id, action: 'logout', entity: 'user', entityId: req.user.id, detail: 'Cierre de sesión' });
    res.json({ ok: true, message: 'Sesión finalizada' });
  }));

  router.put('/password', authenticate, asyncHandler(async (req, res) => {
    const { current_password: currentPassword, new_password: newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || !currentPassword) throw new ApiError(400, 'Debes ingresar tu contraseña actual');
    passwordPolicy(newPassword, 'La nueva contraseña');
    if (currentPassword === newPassword) throw new ApiError(400, 'La nueva contraseña debe ser diferente a la actual');
    const row = findById.get(req.user.id);
    if (!verifyPassword(currentPassword, row.password_hash)) {
      throw new ApiError(401, 'La contraseña actual no es correcta', undefined, 'INVALID_PASSWORD');
    }
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(newPassword), nowIso(), row.id);
    logAudit(db, { userId: row.id, action: 'password.change', entity: 'user', entityId: row.id, detail: 'Contraseña actualizada por el usuario' });
    res.json({ ok: true, message: 'Contraseña actualizada correctamente' });
  }));

  router.put('/profile', authenticate, asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = cleanText(body.name ?? req.user.name, { min: 2, max: 80, field: 'nombre', required: true });
    const phone = cleanText(body.phone ?? req.user.phone, { max: 30, field: 'teléfono' });
    db.prepare('UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?').run(name, phone, nowIso(), req.user.id);
    const row = findById.get(req.user.id);
    res.json({ user: publicUser(row), message: 'Perfil actualizado correctamente' });
  }));

  router.put('/preferences', authenticate, asyncHandler(async (req, res) => {
    const prefs = req.body ? req.body.preferences : undefined;
    if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) {
      throw new ApiError(400, 'Las preferencias deben enviarse como un objeto JSON');
    }
    const serialized = JSON.stringify(prefs);
    if (serialized.length > 4000) throw new ApiError(413, 'Las preferencias superan el tamaño máximo permitido');
    db.prepare('UPDATE users SET preferences = ?, updated_at = ? WHERE id = ?').run(serialized, nowIso(), req.user.id);
    logAudit(db, { userId: req.user.id, action: 'preferences.update', entity: 'user', entityId: req.user.id, detail: 'Preferencias de accesibilidad actualizadas' });
    res.json({ ok: true, preferences: safeJsonParse(serialized, {}) });
  }));

  return router;
};
