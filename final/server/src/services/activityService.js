import { db } from '../database/connection.js';

export function logActivity({ userId = null, action, entityType, entityId = null, description }) {
  db.prepare(`
    INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, created_at)
    VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  `).run(userId, action, entityType, entityId, description);
}

export function getActivities({ limit = 10, userId = null, includeGlobal = false } = {}) {
  const conditions = [];
  const params = [];

  if (userId && !includeGlobal) {
    conditions.push('user_id = ?');
    params.push(userId);
  } else if (userId && includeGlobal) {
    conditions.push("(user_id = ? OR action IN ('event_created', 'event_updated', 'event_deleted'))");
    params.push(userId);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return db.prepare(`
    SELECT a.id, a.action, a.entity_type, a.entity_id, a.description, a.created_at,
           u.name AS user_name
    FROM activity_logs a
    LEFT JOIN users u ON u.id = a.user_id
    ${where}
    ORDER BY a.created_at DESC
    LIMIT ?
  `).all(...params, limit);
}
