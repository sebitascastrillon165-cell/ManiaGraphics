const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const { ensureDataDir } = require('./config');
const seedData = require('./seed-data');

const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

function openDatabase({ dataDir, seed = true, forceReset = false } = {}) {
  if (!dataDir) throw new Error('openDatabase requiere dataDir');
  ensureDataDir(dataDir);
  const file = path.join(dataDir, 'mania.db');
  if (forceReset) {
    for (const suffix of ['', '-wal', '-shm']) {
      try { fs.unlinkSync(file + suffix); } catch (err) { if (err.code !== 'ENOENT') throw err; }
    }
  }
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));
  if (seed) seedDatabase(db);
  return db;
}

function isSeeded(db) {
  const row = db.prepare('SELECT COUNT(*) AS total FROM categories').get();
  return Number(row.total) > 0;
}

function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (_) { /* la transacción ya fue revertida */ }
    throw err;
  }
}

function seedDatabase(db, { force = false } = {}) {
  if (!force && isSeeded(db)) return false;

  transaction(db, () => {
    if (force) {
      db.exec('DELETE FROM audit_log; DELETE FROM orders; DELETE FROM products; DELETE FROM categories; DELETE FROM users;');
      db.exec("DELETE FROM sqlite_sequence WHERE name IN ('users','categories','products','orders','audit_log');");
    }

    const categoryIds = new Map();
    const insertCategory = db.prepare(
      'INSERT INTO categories (name, slug, description, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const c of seedData.categories) {
      const info = insertCategory.run(c.name, c.slug, c.description, c.icon, c.color, c.sort_order);
      categoryIds.set(c.slug, Number(info.lastInsertRowid));
    }

    const productIds = new Map();
    const insertProduct = db.prepare(`
      INSERT INTO products
        (sku, name, slug, category_id, description, price, stock, color, material, dimensions,
         image_url, model_type, model_color, featured, active, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of seedData.products) {
      const categoryId = categoryIds.get(p.category);
      if (!categoryId) throw new Error(`Categoría desconocida en seed: ${p.category}`);
      const info = insertProduct.run(
        p.sku, p.name, p.slug, categoryId, p.description, p.price, p.stock, p.color, p.material,
        p.dimensions, p.image_url, p.model_type, p.model_color, p.featured ? 1 : 0, 1, p.tags
      );
      productIds.set(p.sku, { id: Number(info.lastInsertRowid), product: p });
    }

    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)'
    );
    for (const u of seedData.users) {
      const hash = bcrypt.hashSync(u.password, 10);
      insertUser.run(u.name, u.email.toLowerCase(), hash, u.role, u.phone || '');
    }

    const insertOrder = db.prepare(`
      INSERT INTO orders
        (code, customer_name, customer_email, customer_phone, product_id, product_name, quantity,
         customization, notes, unit_price, total, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const o of seedData.orders) {
      const entry = productIds.get(o.product_sku);
      if (!entry) throw new Error(`Producto desconocido en pedido seed: ${o.product_sku}`);
      const unit = entry.product.price;
      insertOrder.run(
        o.code, o.customer_name, o.customer_email, o.customer_phone, entry.id, entry.product.name,
        o.quantity, o.customization, o.notes, unit, unit * o.quantity, o.status
      );
    }

    db.prepare(
      "INSERT INTO audit_log (action, entity, entity_id, detail) VALUES ('seed', 'database', 'seed', 'Datos iniciales de Manía Graphics cargados')"
    ).run();
  });

  return true;
}

module.exports = { openDatabase, seedDatabase, transaction };
