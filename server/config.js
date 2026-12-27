const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');

function resolveDataDir(explicit) {
  const dir = explicit || process.env.MANIA_DATA_DIR || path.join(ROOT, 'data');
  return path.resolve(dir);
}

function ensureDataDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  return dir;
}

function getJwtSecret(dataDir) {
  if (process.env.MANIA_JWT_SECRET) return process.env.MANIA_JWT_SECRET;
  const file = path.join(dataDir, '.jwt-secret');
  if (fs.existsSync(file)) {
    const existing = fs.readFileSync(file, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

const APP_NAME = 'Manía Graphics';
const APP_VERSION = '1.0.0';

module.exports = { ROOT, APP_NAME, APP_VERSION, resolveDataDir, ensureDataDir, getJwtSecret };
