#!/usr/bin/env node
/**
 * Reinicializa la base de datos de desarrollo (conserva nada: borra y vuelve a sembrar).
 * Uso: npm run seed  |  node server/scripts/seed.js --data-dir <ruta>
 */
const { resolveDataDir, ensureDataDir } = require('../config');
const { openDatabase } = require('../db');

const argIndex = process.argv.indexOf('--data-dir');
const dataDir = argIndex > -1 ? process.argv[argIndex + 1] : resolveDataDir();
ensureDataDir(dataDir);

const db = openDatabase({ dataDir, seed: true, forceReset: true });
const counts = {
  usuarios: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
  categorias: db.prepare('SELECT COUNT(*) AS n FROM categories').get().n,
  productos: db.prepare('SELECT COUNT(*) AS n FROM products').get().n,
  pedidos: db.prepare('SELECT COUNT(*) AS n FROM orders').get().n
};
db.close();

console.log(`Base de datos reinicializada en: ${dataDir}`);
console.log(`Registros: ${JSON.stringify(counts)}`);
