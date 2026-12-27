const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ApiError, safeJsonParse } = require('./utils');

const BCRYPT_ROUNDS = 10;

function hashPassword(plain) {
  return bcrypt.hashSync(String(plain), BCRYPT_ROUNDS);
}

function verifyPassword(plain, hash) {
  try {
    return bcrypt.compareSync(String(plain), String(hash));
  } catch (_) {
    return false;
  }
}

function signToken(user, secret, remember = false) {
  const expiresIn = remember ? '7d' : '8h';
  const token = jwt.sign(
    { sub: String(user.id), role: user.role, email: user.email, name: user.name },
    secret,
    { expiresIn, issuer: 'mania-graphics', audience: 'mania-graphics-web' }
  );
  return { token, expiresIn: remember ? 604800 : 28800 };
}

function verifyToken(token, secret) {
  return jwt.verify(token, secret, { issuer: 'mania-graphics', audience: 'mania-graphics-web' });
}

function publicUser(row) {
  if (!row) return null;
  const prefs = safeJsonParse(row.preferences, {});
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || '',
    active: Boolean(row.active),
    last_login: row.last_login || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    preferences: prefs && typeof prefs === 'object' && !Array.isArray(prefs) ? prefs : {}
  };
}

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (!header.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function createAuth({ db, secret }) {
  const findUser = db.prepare('SELECT * FROM users WHERE id = ?');

  const authenticate = (req, _res, next) => {
    const token = extractBearer(req);
    if (!token) return next(new ApiError(401, 'Debes iniciar sesión para continuar', undefined, 'NO_TOKEN'));
    let payload;
    try {
      payload = verifyToken(token, secret);
    } catch (err) {
      const code = err && err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
      return next(new ApiError(401, 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.', undefined, code));
    }
    const row = findUser.get(Number(payload.sub));
    if (!row || !row.active) {
      return next(new ApiError(401, 'La cuenta no existe o está desactivada', undefined, 'ACCOUNT_DISABLED'));
    }
    req.user = publicUser(row);
    req.tokenPayload = payload;
    return next();
  };

  const optionalAuth = (req, _res, next) => {
    const token = extractBearer(req);
    if (!token) return next();
    try {
      const payload = verifyToken(token, secret);
      const row = findUser.get(Number(payload.sub));
      if (row && row.active) req.user = publicUser(row);
    } catch (_) { /* token opcional inválido: continuar como anónimo */ }
    return next();
  };

  const requireRole = (...roles) => (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Debes iniciar sesión para continuar', undefined, 'NO_TOKEN'));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'No tienes permisos para realizar esta acción', undefined, 'FORBIDDEN'));
    }
    return next();
  };

  return { authenticate, optionalAuth, requireRole, findUser };
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, publicUser, createAuth, extractBearer };
