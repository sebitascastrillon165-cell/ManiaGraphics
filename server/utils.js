class ApiError extends Error {
  constructor(status, message, details = undefined, code = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';
}

function isEmail(value) {
  return typeof value === 'string' && value.length <= 120 && EMAIL_RE.test(value.trim());
}

function isValidHex(value) {
  return typeof value === 'string' && HEX_RE.test(value.trim());
}

function cleanText(value, { max = 500, min = 0, field = 'campo', required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new ApiError(400, `El campo ${field} es obligatorio`);
    return '';
  }
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new ApiError(400, `El campo ${field} debe ser texto`);
  }
  const text = String(value).trim();
  if (required && text.length === 0) throw new ApiError(400, `El campo ${field} es obligatorio`);
  if (text.length < min) throw new ApiError(400, `El campo ${field} debe tener al menos ${min} caracteres`);
  if (text.length > max) throw new ApiError(400, `El campo ${field} no puede superar ${max} caracteres`);
  return text;
}

function toNumber(value, { field = 'valor', min = -Infinity, max = Infinity, integer = false, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `El campo ${field} es obligatorio`);
    return undefined;
  }
  const num = typeof value === 'number' ? value : Number(String(value).replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(num)) throw new ApiError(400, `El campo ${field} debe ser numérico`);
  if (integer && !Number.isInteger(num)) throw new ApiError(400, `El campo ${field} debe ser un número entero`);
  if (num < min) throw new ApiError(400, `El campo ${field} debe ser mayor o igual a ${min}`);
  if (num > max) throw new ApiError(400, `El campo ${field} debe ser menor o igual a ${max}`);
  return num;
}

function parseId(value, field = 'id') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) throw new ApiError(400, `El ${field} no es válido`);
  return num;
}

function boolFrom(value) {
  if (value === true || value === 1 || value === '1' || value === 'true') return 1;
  return 0;
}

function safeJsonParse(text, fallback) {
  try { return JSON.parse(text); } catch (_) { return fallback; }
}

function nowIso() {
  return new Date().toISOString();
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

module.exports = {
  ApiError, asyncHandler, slugify, isEmail, isValidHex, cleanText, toNumber, parseId, boolFrom,
  safeJsonParse, nowIso, addMinutes, EMAIL_RE, SLUG_RE, HEX_RE
};
