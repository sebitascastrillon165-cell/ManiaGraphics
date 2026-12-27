const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const { APP_NAME, APP_VERSION, resolveDataDir, ensureDataDir, getJwtSecret } = require('./config');
const { openDatabase } = require('./db');
const { createAuth } = require('./auth');
const { ApiError } = require('./utils');
const authRoutes = require('./routes/auth.routes');
const catalogRoutes = require('./routes/catalog.routes');
const orderRoutes = require('./routes/orders.routes');
const userRoutes = require('./routes/users.routes');
const statsRoutes = require('./routes/stats.routes');
const uploadRoutes = require('./routes/upload.routes');
const auditRoutes = require('./routes/audit.routes');

function createApp(options = {}) {
  const rootDir = options.rootDir || path.resolve(__dirname, '..');
  const publicDir = options.publicDir || path.join(rootDir, 'public');
  const dataDir = resolveDataDir(options.dataDir);
  ensureDataDir(dataDir);
  const uploadsDir = path.join(dataDir, 'uploads');
  const db = openDatabase({ dataDir, seed: options.seed !== false, forceReset: Boolean(options.forceReset) });
  const secret = options.jwtSecret || getJwtSecret(dataDir);
  const app = express();

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'self'"
    );
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    let dbOk = false;
    try { dbOk = Number(db.prepare('SELECT 1 AS ok').get().ok) === 1; } catch (_) { dbOk = false; }
    res.json({
      status: dbOk ? 'ok' : 'degraded',
      name: APP_NAME,
      version: APP_VERSION,
      database: dbOk ? 'ok' : 'error',
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/meta', (_req, res) => {
    res.json({
      name: APP_NAME,
      version: APP_VERSION,
      currency: 'COP',
      locale: 'es-CO',
      roles: ['admin', 'gestor'],
      order_statuses: ['pendiente', 'en_proceso', 'listo', 'entregado', 'cancelado'],
      model_types: ['mug', 'frame', 'photo', 'hoodie', 'sticker', 'moto', 'relief']
    });
  });

  const { authenticate, optionalAuth, requireRole } = createAuth({ db, secret });

  app.use('/api/auth', authRoutes({ db, secret, authenticate }));
  const catalog = catalogRoutes({ db, authenticate, requireRole, optionalAuth });
  app.use('/api/products', catalog.products);
  app.use('/api/categories', catalog.categories);
  app.use('/api/orders', orderRoutes({ db, authenticate, requireRole, optionalAuth }));
  app.use('/api/users', userRoutes({ db, authenticate, requireRole }));
  app.use('/api/uploads', uploadRoutes({ uploadsDir, authenticate, requireRole }));
  app.use('/api/audit', auditRoutes({ db, authenticate, requireRole }));
  app.use('/api', statsRoutes({ db, authenticate, requireRole }));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta de API no encontrada', code: 'NOT_FOUND' });
  });

  app.use('/uploads', express.static(uploadsDir, { index: false, fallthrough: true }));
  app.use(express.static(publicDir, { index: 'index.html', etag: true }));

  const indexFile = path.join(publicDir, 'index.html');
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !path.extname(req.path) && fs.existsSync(indexFile)) {
      return res.sendFile(indexFile);
    }
    return next();
  });

  app.use((req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Ruta de API no encontrada', code: 'NOT_FOUND' });
    return res.status(404).send('Recurso no encontrado');
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'El cuerpo de la solicitud no es un JSON válido', code: 'INVALID_JSON' });
    }
    if (err && (err instanceof ApiError || err.status)) {
      const body = { error: err.message || 'Error en la solicitud' };
      if (err.code) body.code = err.code;
      if (err.details !== undefined) body.details = err.details;
      return res.status(err.status || 400).json(body);
    }
    const message = String(err && err.message ? err.message : err);
    if (message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Ya existe un registro con esos datos únicos (SKU, slug o correo).', code: 'DUPLICATE' });
    }
    if (message.includes('FOREIGN KEY constraint failed')) {
      return res.status(409).json({ error: 'La operación está bloqueada por registros relacionados.', code: 'FK_CONFLICT' });
    }
    if (message.includes('CHECK constraint failed')) {
      return res.status(400).json({ error: 'Los datos enviados no cumplen las reglas de validación de la base de datos.', code: 'CHECK_FAILED' });
    }
    console.error('[Manía Graphics] Error no controlado:', err);
    return res.status(500).json({ error: 'Ocurrió un error interno en el servidor. Intenta nuevamente.', code: 'INTERNAL_ERROR' });
  });

  app.locals.db = db;
  app.locals.dataDir = dataDir;
  app.locals.uploadsDir = uploadsDir;
  app.locals.close = () => {
    try { db.close(); } catch (_) { /* ya cerrada */ }
  };

  return app;
}

module.exports = { createApp };
