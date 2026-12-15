import { db } from '../database/connection.js';
import { listEvents } from './eventService.js';
import { getActivities } from './activityService.js';
import { getUserById, toPublicUser } from './authService.js';

export function getStudentDashboard(userId) {
  const user = getUserById(userId);
  if (!user) {
    return { stats: { upcomingEvents: 0, myBookings: 0, totalEvents: 0, points: 0 }, upcomingEvents: [], recentActivities: [], profile: null };
  }

  const stats = {
    upcomingEvents: db.prepare(`
      SELECT COUNT(*) AS count FROM events
      WHERE status = 'upcoming' AND date(start_at) >= date('now', 'localtime')
    `).get().count,
    myBookings: db.prepare(`
      SELECT COUNT(*) AS count FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ? AND b.status = 'confirmed' AND e.status = 'upcoming'
    `).get(userId).count,
    totalEvents: db.prepare('SELECT COUNT(*) AS count FROM events').get().count,
    points: user.points
  };

  return {
    stats,
    upcomingEvents: listEvents({ status: 'upcoming', sort: 'upcoming', limit: 3 }).events,
    recentActivities: getActivities({ limit: 5, userId, includeGlobal: true }),
    profile: toPublicUser(user)
  };
}

export function getAdminDashboard() {
  const stats = {
    totalStudents: db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'student'").get().count,
    totalEvents: db.prepare('SELECT COUNT(*) AS count FROM events').get().count,
    totalRegistrations: db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status = 'confirmed'").get().count,
    activeEvents: db.prepare("SELECT COUNT(*) AS count FROM events WHERE status = 'upcoming'").get().count,
    totalCategories: db.prepare('SELECT COUNT(*) AS count FROM categories').get().count
  };

  const registrationsByMonth = db.prepare(`
    SELECT substr(booked_at, 1, 7) AS month, COUNT(*) AS count
    FROM bookings WHERE status = 'confirmed'
    GROUP BY month ORDER BY month DESC LIMIT 6
  `).all().reverse();

  const eventsByCategory = db.prepare(`
    SELECT c.name, c.color, COUNT(e.id) AS count
    FROM categories c LEFT JOIN events e ON e.category_id = c.id
    GROUP BY c.id ORDER BY count DESC, c.name ASC
  `).all();

  return {
    stats,
    registrationsByMonth,
    eventsByCategory,
    recentActivities: getActivities({ limit: 7 })
  };
}
