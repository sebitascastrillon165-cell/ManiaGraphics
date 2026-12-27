function logAudit(db, { userId = null, action, entity, entityId = '', detail = '' }) {
  try {
    db.prepare(
      'INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)'
    ).run(userId === null ? null : Number(userId), action, entity, String(entityId), String(detail).slice(0, 500));
  } catch (_) {
    /* el registro de auditoría nunca debe interrumpir la operación principal */
  }
}

module.exports = { logAudit };
