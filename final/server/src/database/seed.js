import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { db, migrate, transaction, closeDatabase } from './connection.js';

const pad = (value) => String(value).padStart(2, '0');
const localStamp = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
const at = (days, hour = 9, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return localStamp(date);
};
const ago = (hours) => localStamp(new Date(Date.now() - hours * 60 * 60 * 1000));

const users = [
  { name: 'Dr. Sarah Mitchell', email: 'admin@campushub.edu', password: 'Admin@123', role: 'admin', student_id: 'ADM-001', department: 'Administration', phone: '020 7946 0100', points: 0 },
  { name: 'John Doe', email: 'student@campushub.edu', password: 'Student@123', role: 'student', student_id: 'STU-2024001', department: 'Computer Science', phone: '020 7946 0101', points: 120 },
  { name: 'Emma Wilson', email: 'emma@campushub.edu', password: 'Student@123', role: 'student', student_id: 'STU-2024002', department: 'Business Administration', phone: '020 7946 0102', points: 85 },
  { name: 'Liam Chen', email: 'liam@campushub.edu', password: 'Student@123', role: 'student', student_id: 'STU-2024003', department: 'Engineering', phone: '020 7946 0103', points: 60 },
  { name: 'Olivia Brown', email: 'olivia@campushub.edu', password: 'Student@123', role: 'student', student_id: 'STU-2024004', department: 'Design', phone: '020 7946 0104', points: 45 },
  { name: 'Noah Davis', email: 'noah@campushub.edu', password: 'Student@123', role: 'student', student_id: 'STU-2024005', department: 'Information Technology', phone: '020 7946 0105', points: 30 },
  { name: 'Ava Martinez', email: 'ava@campushub.edu', password: 'Student@123', role: 'student', student_id: 'STU-2024006', department: 'Marketing', phone: '020 7946 0106', points: 15 }
];

const categories = [
  { name: 'Technology', description: 'Innovation, computing and emerging technology', color: '#2563eb', icon: 'cpu' },
  { name: 'Career', description: 'Recruitment, placements and professional growth', color: '#8b5cf6', icon: 'briefcase' },
  { name: 'Sports', description: 'Competitions, fitness and team activities', color: '#10b981', icon: 'trophy' },
  { name: 'Culture', description: 'Music, arts and community celebrations', color: '#f59e0b', icon: 'music' },
  { name: 'Workshop', description: 'Hands-on learning and skill sessions', color: '#06b6d4', icon: 'wrench' },
  { name: 'Wellness', description: 'Health, wellbeing and mindfulness', color: '#ec4899', icon: 'heart' }
];

// Index 0 is the category id, so the event objects can use simple numbers.
const events = [
  { title: 'Tech Innovation Summit', description: 'A full-day summit exploring artificial intelligence, cloud computing and the future of digital products. Includes keynote talks and a live demo stage.', category: 1, location: 'Main Auditorium', start: at(10, 9, 0), end: at(10, 12, 0), capacity: 12, image: '/images/event-tech.svg', status: 'upcoming', bookers: [2, 3, 5] },
  { title: 'AI & Machine Learning Workshop', description: 'Practical, beginner-friendly workshop covering neural networks, prompt engineering and responsible AI with real datasets.', category: 5, location: 'Engineering Lab B', start: at(14, 14, 0), end: at(14, 17, 0), capacity: 10, image: '/images/event-workshop.svg', status: 'upcoming', bookers: [2, 5, 6] },
  { title: 'Career Fair 2026', description: 'Meet more than 30 employers, explore internship opportunities and attend short CV clinics with careers advisors.', category: 2, location: 'University Hall', start: at(21, 10, 0), end: at(21, 15, 0), capacity: 20, image: '/images/event-career.svg', status: 'upcoming', bookers: [3, 6, 7] },
  { title: 'Inter-University Basketball Tournament', description: 'Cheer on the CampusHub team as they face three rival universities in a fast-paced tournament.', category: 3, location: 'Sports Centre', start: at(7, 13, 0), end: at(7, 18, 0), capacity: 8, image: '/images/event-sports.svg', status: 'upcoming', bookers: [4, 7] },
  { title: 'Spring Music Festival', description: 'An evening of live student bands, food stalls and activities on the campus green. Open to all students and staff.', category: 4, location: 'Campus Green', start: at(30, 17, 0), end: at(30, 22, 0), capacity: 30, image: '/images/event-culture.svg', status: 'upcoming', bookers: [3, 7] },
  { title: 'Design Thinking Bootcamp', description: 'Learn how to frame problems, prototype quickly and test ideas with users in this collaborative design session.', category: 5, location: 'Design Studio 2', start: at(18, 9, 30), end: at(18, 16, 30), capacity: 8, image: '/images/event-workshop.svg', status: 'upcoming', bookers: [5, 7] },
  { title: 'Mental Wellness Session', description: 'A calm, guided session on stress management, mindfulness and where to find university support services.', category: 6, location: 'Wellbeing Centre', start: at(5, 11, 0), end: at(5, 12, 30), capacity: 12, image: '/images/event-wellness.svg', status: 'upcoming', bookers: [2, 5, 6, 7] },
  { title: 'Startup Pitch Competition', description: 'Student teams pitch original business ideas to a panel of alumni judges for seed funding and mentorship.', category: 2, location: 'Innovation Hub', start: at(25, 13, 0), end: at(25, 17, 0), capacity: 10, image: '/images/event-career.svg', status: 'upcoming', bookers: [4, 6] },
  { title: '24-Hour Coding Hackathon', description: 'Build a working prototype in 24 hours, attend mentor clinics and present your solution at the final demo. Fully booked.', category: 1, location: 'Computer Science Building', start: at(12, 10, 0), end: at(13, 10, 0), capacity: 6, image: '/images/event-workshop.svg', status: 'upcoming', bookers: [2, 3, 4, 5, 6, 7] },
  { title: 'Academic Orientation', description: 'Welcome session for new students covering campus facilities, support services and academic expectations.', category: 4, location: 'Main Auditorium', start: at(-20, 9, 0), end: at(-20, 12, 0), capacity: 15, image: '/images/event-culture.svg', status: 'completed', bookers: [2, 3, 4] }
];

const activities = [
  { user: 2, action: 'booking_created', entityType: 'booking', entityId: 1, description: 'You registered for “Tech Innovation Summit”', created: ago(2) },
  { user: 1, action: 'event_created', entityType: 'event', entityId: 2, description: 'New event added: “AI & Machine Learning Workshop”', created: ago(26) },
  { user: 2, action: 'points_awarded', entityType: 'user', entityId: 2, description: 'You earned 10 points for registering', created: ago(50) },
  { user: 3, action: 'booking_cancelled', entityType: 'booking', entityId: 99, description: 'Emma Wilson cancelled a booking for “Career Fair 2026”', created: ago(72) },
  { user: 1, action: 'event_created', entityType: 'event', entityId: 1, description: 'New event added: “Tech Innovation Summit”', created: ago(96) }
];

export function seed({ force = false } = {}) {
  migrate();

  if (force) {
    transaction(() => {
      db.exec('DELETE FROM activity_logs; DELETE FROM bookings; DELETE FROM events; DELETE FROM categories; DELETE FROM auth_tokens; DELETE FROM email_outbox; DELETE FROM users;');
      db.exec("DELETE FROM sqlite_sequence WHERE name IN ('activity_logs','bookings','events','categories','auth_tokens','email_outbox','users');");
    });
  }

  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existing > 0 && !force) {
    console.log('Seed skipped: database already contains data. Use npm run seed:reset to replace it.');
    return;
  }

  transaction(() => {
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, student_id, phone, department, points, email_verified_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const user of users) {
      insertUser.run(
        user.name,
        user.email,
        bcrypt.hashSync(user.password, 10),
        user.role,
        user.student_id,
        user.phone,
        user.department,
        user.points,
        ago(48 * 7)
      );
    }

    const insertCategory = db.prepare('INSERT INTO categories (name, description, color, icon) VALUES (?, ?, ?, ?)');
    for (const category of categories) {
      insertCategory.run(category.name, category.description, category.color, category.icon);
    }

    const insertEvent = db.prepare(`
      INSERT INTO events (title, description, category_id, location, start_at, end_at, capacity, seats_available, image_url, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const event of events) {
      insertEvent.run(
        event.title,
        event.description,
        event.category,
        event.location,
        event.start,
        event.end,
        event.capacity,
        event.capacity,
        event.image,
        event.status
      );
    }

    const insertBooking = db.prepare('INSERT INTO bookings (user_id, event_id, booked_at) VALUES (?, ?, ?)');
    events.forEach((event, index) => {
      event.bookers.forEach((userId) => {
        insertBooking.run(userId, index + 1, ago(24 * (index + 1)));
      });
    });

    // Derive seats from the actual booking rows so the numbers can never drift.
    const bookedCounts = db.prepare("SELECT event_id, COUNT(*) AS count FROM bookings WHERE status = 'confirmed' GROUP BY event_id").all();
    const updateSeats = db.prepare('UPDATE events SET seats_available = capacity - ? WHERE id = ?');
    for (const row of bookedCounts) updateSeats.run(row.count, row.event_id);

    const insertActivity = db.prepare(`
      INSERT INTO activity_logs (user_id, action, entity_type, entity_id, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const activity of activities) {
      insertActivity.run(activity.user, activity.action, activity.entityType, activity.entityId, activity.description, activity.created);
    }
  });

  console.log(`Seed complete: ${users.length} users, ${categories.length} categories, ${events.length} events and sample bookings created.`);
  console.log('Student login: student@campushub.edu / Student@123');
  console.log('Admin login:   admin@campushub.edu / Admin@123');
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isDirectRun) {
  seed({ force: process.argv.includes('--force') });
  closeDatabase();
}
