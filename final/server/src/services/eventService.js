import { db, transaction } from '../database/connection.js';
import { AppError } from '../utils/AppError.js';
import { parseDateTime, nowStamp } from '../utils/date.js';
import { logActivity } from './activityService.js';

const EVENT_SELECT = `
  SELECT e.*,
         c.name AS category_name,
         c.color AS category_color,
         (SELECT COUNT(*) FROM bookings b WHERE b.event_id = e.id AND b.status = 'confirmed') AS booked_count
  FROM events e
  JOIN categories c ON c.id = e.category_id
`;

const SORT_OPTIONS = {
  upcoming: "CASE WHEN e.status = 'upcoming' THEN 0 ELSE 1 END, date(e.start_at) ASC, time(e.start_at) ASC",
  newest: 'e.created_at DESC',
  oldest: 'e.created_at ASC',
  title: 'e.title COLLATE NOCASE ASC',
  seats: 'e.seats_available DESC'
};

function mapEvent(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    location: row.location,
    startAt: row.start_at,
    endAt: row.end_at,
    capacity: row.capacity,
    seatsAvailable: row.seats_available,
    bookedCount: row.booked_count,
    imageUrl: row.image_url,
    status: row.status,
    createdAt: row.created_at,
    isFull: row.seats_available <= 0,
    isPast: new Date(row.end_at).getTime() < Date.now()
  };
}

function buildFilters(query = {}) {
  const conditions = [];
  const params = [];

  if (query.search) {
    conditions.push('(e.title LIKE ? OR e.description LIKE ? OR e.location LIKE ?)');
    const term = `%${query.search}%`;
    params.push(term, term, term);
  }
  if (query.category) {
    conditions.push('e.category_id = ?');
    params.push(Number(query.category));
  }
  if (query.status) {
    conditions.push('e.status = ?');
    params.push(query.status);
  }
  if (query.dateFrom) {
    conditions.push('date(e.start_at) >= date(?)');
    params.push(query.dateFrom);
  }
  if (query.dateTo) {
    conditions.push('date(e.start_at) <= date(?)');
    params.push(query.dateTo);
  }
  if (query.date === 'today') {
    conditions.push("date(e.start_at) = date('now', 'localtime')");
  } else if (query.date === 'week') {
    conditions.push("date(e.start_at) BETWEEN date('now', 'localtime') AND date('now', 'localtime', '+7 days')");
  } else if (query.date === 'month') {
    conditions.push("date(e.start_at) BETWEEN date('now', 'localtime') AND date('now', 'localtime', '+30 days')");
  } else if (query.date === 'past') {
    conditions.push("date(e.start_at) < date('now', 'localtime')");
  }

  return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

export function listEvents(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 9));
  const { where, params } = buildFilters(query);
  const orderBy = SORT_OPTIONS[query.sort] || SORT_OPTIONS.upcoming;

  const total = db.prepare(`SELECT COUNT(*) AS count FROM events e JOIN categories c ON c.id = e.category_id ${where}`).get(...params).count;
  const rows = db.prepare(`${EVENT_SELECT} ${where} ORDER BY ${orderBy}, e.id ASC LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit);

  return {
    events: rows.map(mapEvent),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit))
  };
}

export function getEvent(id) {
  const row = db.prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(id);
  if (!row) throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  return mapEvent(row);
}

export function getParticipants(id) {
  getEvent(id);
  return db.prepare(`
    SELECT b.id AS booking_id, b.booked_at, b.status,
           u.id AS user_id, u.name, u.email, u.student_id, u.department, u.avatar_url
    FROM bookings b
    JOIN users u ON u.id = b.user_id
    WHERE b.event_id = ? AND b.status = 'confirmed'
    ORDER BY b.booked_at ASC
  `).all(id);
}

export function getCategories() {
  return db.prepare('SELECT id, name, description, color, icon FROM categories ORDER BY name ASC').all();
}

function parseEventDates(startAt, endAt) {
  try {
    const start = parseDateTime(startAt, 'Start date and time');
    const end = parseDateTime(endAt, 'End date and time');
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      throw new Error('End date and time must be after the start');
    }
    return { start, end };
  } catch (error) {
    throw new AppError(error.message, 400, 'INVALID_DATE_RANGE');
  }
}

export function createEvent(payload, adminId) {
  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(payload.categoryId);
  if (!category) throw new AppError('Please choose a valid category', 400, 'INVALID_CATEGORY');

  const { start, end } = parseEventDates(payload.startAt, payload.endAt);

  const id = transaction(() => {
    const result = db.prepare(`
      INSERT INTO events (title, description, category_id, location, start_at, end_at,
                          capacity, seats_available, image_url, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      payload.title,
      payload.description,
      payload.categoryId,
      payload.location,
      start,
      end,
      payload.capacity,
      payload.capacity,
      payload.imageUrl || '/images/event-tech.svg',
      payload.status || 'upcoming',
      adminId
    );

    const newId = Number(result.lastInsertRowid);
    logActivity({
      userId: adminId,
      action: 'event_created',
      entityType: 'event',
      entityId: newId,
      description: `New event added: “${payload.title}”`
    });
    return newId;
  });

  return getEvent(id);
}

export function updateEvent(id, payload, adminId) {
  const existing = getEvent(id);

  const categoryId = payload.categoryId ?? existing.categoryId;
  if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
    throw new AppError('Please choose a valid category', 400, 'INVALID_CATEGORY');
  }

  const startInput = payload.startAt ?? existing.startAt;
  const endInput = payload.endAt ?? existing.endAt;
  const { start, end } = parseEventDates(startInput, endInput);

  const capacity = payload.capacity ?? existing.capacity;
  if (capacity < existing.bookedCount) {
    throw new AppError(
      `Capacity cannot be lower than the ${existing.bookedCount} confirmed bookings already on this event`,
      400,
      'CAPACITY_TOO_LOW'
    );
  }

  const title = payload.title ?? existing.title;
  const seatsAvailable = capacity - existing.bookedCount;

  transaction(() => {
    db.prepare(`
      UPDATE events
         SET title = ?, description = ?, category_id = ?, location = ?, start_at = ?, end_at = ?,
             capacity = ?, seats_available = ?, image_url = ?, status = ?, updated_at = ?
       WHERE id = ?
    `).run(
      title,
      payload.description ?? existing.description,
      categoryId,
      payload.location ?? existing.location,
      start,
      end,
      capacity,
      seatsAvailable,
      payload.imageUrl ?? existing.imageUrl,
      payload.status ?? existing.status,
      nowStamp(),
      id
    );

    logActivity({
      userId: adminId,
      action: 'event_updated',
      entityType: 'event',
      entityId: id,
      description: `Event updated: “${title}”`
    });
  });

  return getEvent(id);
}

export function deleteEvent(id, adminId) {
  const existing = getEvent(id);

  transaction(() => {
    db.prepare('DELETE FROM events WHERE id = ?').run(id);
    logActivity({
      userId: adminId,
      action: 'event_deleted',
      entityType: 'event',
      entityId: id,
      description: `Event deleted: “${existing.title}”`
    });
  });

  return { deletedBookings: existing.bookedCount };
}
