const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ApiError, slugify, isEmail, isValidHex, cleanText, toNumber, parseId, boolFrom,
  safeJsonParse, addMinutes
} = require('../../server/utils');
const {
  hashPassword, verifyPassword, signToken, verifyToken, publicUser, extractBearer
} = require('../../server/auth');

test('slugify normaliza tildes, espacios y símbolos', () => {
  assert.equal(slugify('Tazas Personalizadas Ñandú'), 'tazas-personalizadas-nandu');
  assert.equal(slugify('  ***  '), 'item');
  assert.equal(slugify('A -- B'), 'a-b');
  assert.equal(slugify('x'.repeat(120)).length, 80);
});

test('validadores de correo y color hexadecimal', () => {
  assert.equal(isEmail('cliente@maniagraphics.com'), true);
  assert.equal(isEmail('  cliente@maniagraphics.com  '), true);
  assert.equal(isEmail('correo-invalido'), false);
  assert.equal(isEmail('a@b.c'), false);
  assert.equal(isEmail(null), false);
  assert.equal(isValidHex('#7C3AED'), true);
  assert.equal(isValidHex('#abc'), true);
  assert.equal(isValidHex('7C3AED'), false);
  assert.equal(isValidHex('#12345'), false);
});

test('cleanText recorta, valida obligatorios y límites', () => {
  assert.equal(cleanText('  Manía Graphics  ', { max: 50 }), 'Manía Graphics');
  assert.equal(cleanText(undefined, { field: 'nota' }), '');
  assert.equal(cleanText(123, { max: 10 }), '123');
  assert.throws(() => cleanText(undefined, { required: true, field: 'nombre' }), /El campo nombre es obligatorio/);
  assert.throws(() => cleanText('   ', { required: true, field: 'nombre' }), /El campo nombre es obligatorio/);
  assert.throws(() => cleanText('ab', { min: 3, field: 'nombre' }), /al menos 3 caracteres/);
  assert.throws(() => cleanText('abcdef', { max: 5, field: 'nombre' }), /no puede superar 5 caracteres/);
  assert.throws(() => cleanText({}, { field: 'nombre' }), /debe ser texto/);
  assert.equal(cleanText(null, { field: 'nota' }), '');
  assert.throws(() => cleanText(null, { required: true, field: 'nota' }), /El campo nota es obligatorio/);
});

test('cleanText lanza ApiError con estado 400', () => {
  assert.throws(
    () => cleanText(undefined, { required: true, field: 'correo' }),
    (error) => error instanceof ApiError && error.status === 400
  );
});

test('toNumber acepta números, separadores y aplica rangos', () => {
  assert.equal(toNumber('1 250,5'), 1250.5);
  assert.equal(toNumber('42', { integer: true }), 42);
  assert.equal(toNumber(undefined, { required: false, field: 'stock' }), undefined);
  assert.throws(() => toNumber(undefined, { field: 'precio' }), /obligatorio/);
  assert.throws(() => toNumber('abc', { field: 'precio' }), /debe ser numérico/);
  assert.throws(() => toNumber(1.5, { integer: true, field: 'stock' }), /número entero/);
  assert.throws(() => toNumber(-1, { min: 0, field: 'precio' }), /mayor o igual a 0/);
  assert.throws(() => toNumber(11, { max: 10, field: 'precio' }), /menor o igual a 10/);
});

test('parseId y boolFrom interpretan valores de formulario', () => {
  assert.equal(parseId('12'), 12);
  assert.throws(() => parseId('0'), /no es válido/);
  assert.throws(() => parseId('1.5'), /no es válido/);
  assert.throws(() => parseId('abc'), /no es válido/);
  assert.equal(boolFrom(true), 1);
  assert.equal(boolFrom('true'), 1);
  assert.equal(boolFrom('1'), 1);
  assert.equal(boolFrom('false'), 0);
  assert.equal(boolFrom(undefined), 0);
});

test('safeJsonParse devuelve fallback y addMinutes calcula fechas', () => {
  assert.deepEqual(safeJsonParse('{"a":1}', {}), { a: 1 });
  assert.deepEqual(safeJsonParse('no-json', { fallback: true }), { fallback: true });
  const base = new Date('2026-01-01T00:00:00.000Z');
  assert.equal(addMinutes(base, 15).toISOString(), '2026-01-01T00:15:00.000Z');
  assert.equal(base.toISOString(), '2026-01-01T00:00:00.000Z');
});

test('hashPassword y verifyPassword funcionan con bcrypt', () => {
  const hash = hashPassword('Mania2026*');
  assert.notEqual(hash, 'Mania2026*');
  assert.equal(verifyPassword('Mania2026*', hash), true);
  assert.equal(verifyPassword('otra-clave', hash), false);
  assert.equal(verifyPassword('Mania2026*', 'hash-invalido'), false);
});

test('signToken y verifyToken incluyen claims, emisor y audiencia', () => {
  const user = { id: 7, role: 'gestor', email: 'gestor@maniagraphics.com', name: 'Laura Gestora' };
  const secret = 'secreto-de-prueba-para-jwt';
  const short = signToken(user, secret, false);
  const remembered = signToken(user, secret, true);
  assert.equal(short.expiresIn, 28800);
  assert.equal(remembered.expiresIn, 604800);
  const payload = verifyToken(short.token, secret);
  assert.equal(payload.sub, '7');
  assert.equal(payload.role, 'gestor');
  assert.equal(payload.iss, 'mania-graphics');
  assert.equal(payload.aud, 'mania-graphics-web');
  assert.throws(() => verifyToken(short.token, 'otro-secreto'));
});

test('publicUser expone solo campos públicos y parsea preferencias', () => {
  const row = {
    id: 3,
    name: 'Ana',
    email: 'ana@example.com',
    role: 'admin',
    phone: null,
    active: 1,
    last_login: null,
    created_at: '2026-01-01',
    updated_at: '2026-01-02',
    preferences: '{"theme":"dark"}',
    password_hash: 'oculto',
    failed_attempts: 0
  };
  const user = publicUser(row);
  assert.equal(user.id, 3);
  assert.equal(user.active, true);
  assert.deepEqual(user.preferences, { theme: 'dark' });
  assert.equal('password_hash' in user, false);
  assert.equal('failed_attempts' in user, false);
  assert.deepEqual(publicUser({ ...row, preferences: '[]' }).preferences, {});
  assert.equal(publicUser(null), null);
});

test('extractBearer lee el encabezado Authorization', () => {
  assert.equal(extractBearer({ headers: { authorization: 'Bearer abc.def' } }), 'abc.def');
  assert.equal(extractBearer({ headers: { authorization: 'bearer  xyz ' } }), 'xyz');
  assert.equal(extractBearer({ headers: { authorization: 'Basic abc' } }), null);
  assert.equal(extractBearer({ headers: { authorization: 'Bearer   ' } }), null);
  assert.equal(extractBearer({ headers: {} }), null);
});
