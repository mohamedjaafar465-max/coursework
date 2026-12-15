import { db, transaction } from '../database/connection.js';
import { AppError } from '../utils/AppError.js';
import { nowStamp } from '../utils/date.js';
import { logActivity } from './activityService.js';

const BOOKING_SELECT = `
  SELECT b.id, b.user_id, b.event_id, b.status, b.notes, b.booked_at, b.cancelled_at,
         e.title AS event_title, e.start_at, e.end_at, e.location, e.image_url,
         e.status AS event_status, e.capacity, e.seats_available,
         c.name AS category_name, c.color AS category_color,
         u.name AS student_name, u.email AS student_email, u.student_id, u.department
  FROM bookings b
  JOIN events e ON e.id = b.event_id
  JOIN categories c ON c.id = e.category_id
  JOIN users u ON u.id = b.user_id
`;

function mapBooking(row) {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    status: row.status,
    notes: row.notes,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
    eventTitle: row.event_title,
    eventStartAt: row.start_at,
    eventEndAt: row.end_at,
    eventLocation: row.location,
    eventImageUrl: row.image_url,
    eventStatus: row.event_status,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    studentName: row.student_name,
    studentEmail: row.student_email,
    studentId: row.student_id,
    department: row.department
  };
}

export function listBookings(user, query = {}) {
  const conditions = [];
  const params = [];

  if (user.role !== 'admin') {
    conditions.push('b.user_id = ?');
    params.push(user.id);
  }
  if (query.status) {
    conditions.push('b.status = ?');
    params.push(query.status);
  }
  if (query.eventId) {
    conditions.push('b.event_id = ?');
    params.push(Number(query.eventId));
  }
  if (query.search) {
    conditions.push('(e.title LIKE ? OR u.name LIKE ? OR u.student_id LIKE ?)');
    const term = `%${query.search}%`;
    params.push(term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));

  const total = db.prepare(`
    SELECT COUNT(*) AS count FROM bookings b
    JOIN events e ON e.id = b.event_id
    JOIN users u ON u.id = b.user_id
    ${where}
  `).get(...params).count;

  const rows = db.prepare(`${BOOKING_SELECT} ${where} ORDER BY b.booked_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit);

  return { bookings: rows.map(mapBooking), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function getBooking(id, user) {
  const row = db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id);
  if (!row) throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  if (user.role !== 'admin' && row.user_id !== user.id) {
    throw new AppError('You are not allowed to view this booking', 403, 'FORBIDDEN');
  }
  return mapBooking(row);
}

export function createBooking(userId, eventId, notes = null) {
  return transaction(() => {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!event) throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    if (event.status !== 'upcoming') {
      throw new AppError('Registrations are closed for this event', 400, 'REGISTRATION_CLOSED');
    }
    if (new Date(event.start_at).getTime() <= Date.now()) {
      throw new AppError('This event has already started', 400, 'EVENT_STARTED');
    }

    const duplicate = db.prepare(`
      SELECT id FROM bookings WHERE user_id = ? AND event_id = ? AND status = 'confirmed'
    `).get(userId, eventId);
    if (duplicate) {
      throw new AppError('You are already registered for this event', 409, 'DUPLICATE_BOOKING');
    }

    const seatUpdate = db.prepare(`
      UPDATE events SET seats_available = seats_available - 1, updated_at = ?
      WHERE id = ? AND seats_available > 0
    `).run(nowStamp(), eventId);
    if (seatUpdate.changes === 0) {
      throw new AppError('This event is fully booked', 409, 'EVENT_FULL');
    }

    const result = db.prepare(`
      INSERT INTO bookings (user_id, event_id, status, notes, booked_at)
      VALUES (?, ?, 'confirmed', ?, ?)
    `).run(userId, eventId, notes || null, nowStamp());

    db.prepare('UPDATE users SET points = points + 10, updated_at = ? WHERE id = ?')
      .run(nowStamp(), userId);

    const bookingId = Number(result.lastInsertRowid);
    logActivity({
      userId,
      action: 'booking_created',
      entityType: 'booking',
      entityId: bookingId,
      description: `You registered for “${event.title}”`
    });

    return getBooking(bookingId, { id: userId, role: 'student' });
  });
}

export function cancelBooking(id, user) {
  return transaction(() => {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!booking) throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    if (user.role !== 'admin' && booking.user_id !== user.id) {
      throw new AppError('You are not allowed to cancel this booking', 403, 'FORBIDDEN');
    }
    if (booking.status === 'cancelled') {
      throw new AppError('This booking has already been cancelled', 400, 'ALREADY_CANCELLED');
    }

    const event = db.prepare('SELECT title, capacity FROM events WHERE id = ?').get(booking.event_id);

    db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?")
      .run(nowStamp(), id);

    const seatUpdate = db.prepare(`
      UPDATE events SET seats_available = seats_available + 1, updated_at = ?
      WHERE id = ? AND seats_available < capacity
    `).run(nowStamp(), booking.event_id);
    if (seatUpdate.changes === 0) {
      throw new AppError('Seat count could not be restored. Please contact an administrator.', 500, 'CAPACITY_INCONSISTENT');
    }

    db.prepare('UPDATE users SET points = MAX(points - 10, 0), updated_at = ? WHERE id = ?')
      .run(nowStamp(), booking.user_id);

    logActivity({
      userId: user.id,
      action: 'booking_cancelled',
      entityType: 'booking',
      entityId: id,
      description: user.role === 'admin'
        ? `You cancelled a student booking for “${event?.title || 'an event'}”`
        : `You cancelled your booking for “${event?.title || 'an event'}”`
    });

    return getBooking(id, user);
  });
}
