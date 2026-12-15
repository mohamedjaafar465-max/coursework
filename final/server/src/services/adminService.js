import { db } from '../database/connection.js';
import { AppError } from '../utils/AppError.js';
import { logActivity } from './activityService.js';

const STUDENT_SELECT = `
  SELECT u.id, u.name, u.email, u.role, u.student_id, u.phone, u.department,
         u.points, u.status, u.created_at,
         (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id AND b.status = 'confirmed') AS booking_count
  FROM users u
`;

function mapStudent(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    studentId: row.student_id,
    phone: row.phone,
    department: row.department,
    points: row.points,
    status: row.status,
    createdAt: row.created_at,
    bookingCount: row.booking_count
  };
}

export function listStudents(query = {}) {
  const conditions = [];
  const params = [];
  const role = query.role || 'student';

  conditions.push('u.role = ?');
  params.push(role);

  if (query.search) {
    conditions.push('(u.name LIKE ? OR u.email LIKE ? OR u.student_id LIKE ?)');
    const term = `%${query.search}%`;
    params.push(term, term, term);
  }
  if (query.status) {
    conditions.push('u.status = ?');
    params.push(query.status);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));

  const total = db.prepare(`SELECT COUNT(*) AS count FROM users u ${where}`).get(...params).count;
  const rows = db.prepare(`
    ${STUDENT_SELECT} ${where}
    ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?
  `).all(...params, limit, (page - 1) * limit);

  return { students: rows.map(mapStudent), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function getStudent(id) {
  const row = db.prepare(`${STUDENT_SELECT} WHERE u.id = ?`).get(id);
  if (!row) throw new AppError('Student not found', 404, 'STUDENT_NOT_FOUND');

  const registrations = db.prepare(`
    SELECT b.id AS booking_id, b.status AS booking_status, b.booked_at, b.cancelled_at,
           e.id AS event_id, e.title AS event_title, e.start_at AS event_start, e.location, e.image_url,
           c.name AS category_name
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    JOIN categories c ON c.id = e.category_id
    WHERE b.user_id = ?
    ORDER BY b.booked_at DESC
  `).all(id);

  return { student: mapStudent(row), registrations };
}

export function updateStudent(id, payload, actor) {
  const existing = getStudent(id).student;

  const emailOwner = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(payload.email ?? existing.email);
  if (emailOwner && emailOwner.id !== id) {
    throw new AppError('This email address is already in use', 409, 'EMAIL_TAKEN');
  }
  if (payload.studentId) {
    const owner = db.prepare('SELECT id FROM users WHERE student_id = ?').get(payload.studentId);
    if (owner && owner.id !== id) {
      throw new AppError('This student ID is already in use', 409, 'STUDENT_ID_TAKEN');
    }
  }
  if (actor && actor.id === id && payload.status === 'inactive') {
    throw new AppError('You cannot deactivate your own administrator account', 400, 'SELF_DEACTIVATION');
  }

  db.prepare(`
    UPDATE users
       SET name = ?, email = ?, student_id = ?, phone = ?, department = ?, role = ?, status = ?, updated_at = ?
     WHERE id = ?
  `).run(
    payload.name ?? existing.name,
    payload.email ?? existing.email,
    payload.studentId ?? existing.studentId,
    payload.phone ?? existing.phone,
    payload.department ?? existing.department,
    payload.role ?? existing.role,
    payload.status ?? existing.status,
    new Date().toISOString(),
    id
  );

  logActivity({
    userId: actor?.id ?? null,
    action: 'student_updated',
    entityType: 'user',
    entityId: id,
    description: `Student account updated: ${payload.name ?? existing.name}`
  });

  return getStudent(id);
}
