import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Use an isolated database so automated tests never damage the demo data.
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campushub-test-'));
process.env.DB_PATH = path.join(tempDir, 'campushub-test.db');
process.env.JWT_SECRET = 'campushub-test-secret';
process.env.NODE_ENV = 'test';

const { default: app } = await import('../src/app.js');
const { migrate, closeDatabase } = await import('../src/database/connection.js');
const { seed } = await import('../src/database/seed.js');
const { DatabaseSync } = await import('node:sqlite');

migrate();
seed({ force: true });

const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

after(() => {
  server.close();
  closeDatabase();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

async function request(endpoint, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json();
  return { status: response.status, data };
}

const login = async (email, password) => {
  const result = await request('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(result.status, 200, result.data.error?.message);
  return result.data.token;
};

let studentToken;
let adminToken;
let secondStudentToken;

test('authentication returns JWT tokens for seeded accounts', async () => {
  studentToken = await login('student@campushub.edu', 'Student@123');
  adminToken = await login('admin@campushub.edu', 'Admin@123');
  secondStudentToken = await login('emma@campushub.edu', 'Student@123');

  assert.ok(studentToken && adminToken && secondStudentToken);

  const me = await request('/auth/me', { token: studentToken });
  assert.equal(me.data.user.emailVerified, true);

  const badLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'student@campushub.edu', password: 'wrong-password' }
  });
  assert.equal(badLogin.status, 401);
});

test('events endpoint supports search, category and status filters', async () => {
  const all = await request('/events');
  assert.equal(all.status, 200);
  assert.ok(all.data.total >= 10);

  const search = await request('/events?search=innovation');
  assert.equal(search.status, 200);
  assert.ok(search.data.events.some((event) => event.title.includes('Innovation')));

  const category = await request('/events?category=3');
  assert.ok(category.data.events.every((event) => event.categoryName === 'Sports'));

  const status = await request('/events?status=completed');
  assert.ok(status.data.events.every((event) => event.status === 'completed'));
});

test('student cannot create an event; admin can create, edit and delete one', async () => {
  const forbidden = await request('/events', {
    method: 'POST',
    token: studentToken,
    body: { title: 'Unauthorised Event' }
  });
  assert.equal(forbidden.status, 403);

  const start = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const payload = {
    title: 'Automated Test Event',
    description: 'An event created by the automated integration test suite.',
    categoryId: 1,
    location: 'Test Lab',
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    capacity: 4,
    status: 'upcoming',
    imageUrl: '/images/event-tech.svg'
  };

  const created = await request('/events', { method: 'POST', token: adminToken, body: payload });
  assert.equal(created.status, 201, created.data.error?.message);
  const eventId = created.data.event.id;
  assert.equal(created.data.event.seatsAvailable, 4);

  const updated = await request(`/events/${eventId}`, {
    method: 'PUT',
    token: adminToken,
    body: { ...payload, title: 'Automated Test Event Updated', capacity: 5 }
  });
  assert.equal(updated.status, 200, updated.data.error?.message);
  assert.equal(updated.data.event.title, 'Automated Test Event Updated');
  assert.equal(updated.data.event.capacity, 5);

  const deleted = await request(`/events/${eventId}`, { method: 'DELETE', token: adminToken });
  assert.equal(deleted.status, 200);
  assert.equal((await request(`/events/${eventId}`)).status, 404);
});

test('duplicate registrations are rejected', async () => {
  const result = await request('/bookings', {
    method: 'POST',
    token: studentToken,
    body: { eventId: 1 }
  });
  assert.equal(result.status, 409);
  assert.equal(result.data.error.code, 'DUPLICATE_BOOKING');
});

test('capacity rules, cancellation and re-registration stay consistent', async () => {
  const start = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const created = await request('/events', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Capacity Test Event',
      description: 'Used to verify transaction-based seat handling.',
      categoryId: 5,
      location: 'Room 101',
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      capacity: 1,
      status: 'upcoming'
    }
  });
  assert.equal(created.status, 201);
  const eventId = created.data.event.id;

  const first = await request('/bookings', { method: 'POST', token: studentToken, body: { eventId } });
  assert.equal(first.status, 201, first.data.error?.message);

  const full = await request('/bookings', { method: 'POST', token: secondStudentToken, body: { eventId } });
  assert.equal(full.status, 409);
  assert.equal(full.data.error.code, 'EVENT_FULL');

  const afterFirst = await request(`/events/${eventId}`);
  assert.equal(afterFirst.data.event.seatsAvailable, 0);

  const cancelled = await request(`/bookings/${first.data.booking.id}/cancel`, {
    method: 'PATCH',
    token: studentToken
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.booking.status, 'cancelled');

  const afterCancel = await request(`/events/${eventId}`);
  assert.equal(afterCancel.data.event.seatsAvailable, 1);

  const rebook = await request('/bookings', { method: 'POST', token: secondStudentToken, body: { eventId } });
  assert.equal(rebook.status, 201, rebook.data.error?.message);
});

test('invalid input is rejected by the backend', async () => {
  const invalid = await request('/events', {
    method: 'POST',
    token: adminToken,
    body: { title: '', description: 'short', categoryId: 0, capacity: -1 }
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.data.error.code, 'VALIDATION_ERROR');

  const missingAuth = await request('/bookings');
  assert.equal(missingAuth.status, 401);
});

test('dashboard and admin endpoints return role-appropriate data', async () => {
  const studentDashboard = await request('/dashboard/student', { token: studentToken });
  assert.equal(studentDashboard.status, 200, studentDashboard.data.error?.message);
  assert.equal(studentDashboard.data.profile.role, 'student');
  assert.ok(studentDashboard.data.stats.totalEvents >= 10);

  const adminDashboard = await request('/dashboard/admin', { token: adminToken });
  assert.equal(adminDashboard.status, 200);
  assert.ok(adminDashboard.data.stats.totalStudents >= 6);

  const forbidden = await request('/dashboard/admin', { token: studentToken });
  assert.equal(forbidden.status, 403);

  const students = await request('/admin/students', { token: adminToken });
  assert.ok(students.data.students.length >= 6);
});

test('data is persisted in the SQLite file', async () => {
  const checkDb = new DatabaseSync(process.env.DB_PATH);
  const count = checkDb.prepare("SELECT COUNT(*) AS count FROM events WHERE title LIKE 'Capacity Test%'").get().count;
  checkDb.close();
  assert.equal(count, 1);
});

const tokenFromLink = (link) => new URL(link).searchParams.get('token');

test('email verification uses a single-use link and marks the account verified', async () => {
  const email = 'verify.test@example.edu';
  const registered = await request('/auth/register', {
    method: 'POST',
    body: { name: 'Verify Tester', email, password: 'Test@123' }
  });
  assert.equal(registered.status, 201, registered.data.error?.message);
  assert.equal(registered.data.user.emailVerified, false);

  const cooldown = await request('/auth/resend-verification', {
    method: 'POST',
    token: registered.data.token
  });
  assert.equal(cooldown.status, 429);
  assert.equal(cooldown.data.error.code, 'TOO_MANY_REQUESTS');

  const mailbox = await request('/auth/mailbox', { token: registered.data.token });
  assert.equal(mailbox.status, 200);
  const verificationMail = mailbox.data.messages.find((message) => message.subject.includes('Verify'));
  assert.ok(verificationMail);

  const token = tokenFromLink(verificationMail.link);
  const verified = await request('/auth/verify-email', { method: 'POST', body: { token } });
  assert.equal(verified.status, 200, verified.data.error?.message);
  assert.equal(verified.data.user.emailVerified, true);

  const reused = await request('/auth/verify-email', { method: 'POST', body: { token } });
  assert.equal(reused.status, 400);
  assert.equal(reused.data.error.code, 'TOKEN_USED');

  const updatedMe = await request('/auth/me', { token: registered.data.token });
  assert.equal(updatedMe.data.user.emailVerified, true);
});

test('password recovery resets the password with a single-use link', async () => {
  const email = 'reset.test@example.edu';
  const registered = await request('/auth/register', {
    method: 'POST',
    body: { name: 'Reset Tester', email, password: 'OldPass@123' }
  });
  assert.equal(registered.status, 201, registered.data.error?.message);

  const unknown = await request('/auth/forgot-password', {
    method: 'POST',
    body: { email: 'nobody@example.edu' }
  });
  assert.equal(unknown.status, 200);

  const requested = await request('/auth/forgot-password', { method: 'POST', body: { email } });
  assert.equal(requested.status, 200);

  const mailbox = await request('/auth/mailbox', { token: registered.data.token });
  const resetMail = mailbox.data.messages.find((message) => message.subject.includes('Reset'));
  assert.ok(resetMail);
  const token = tokenFromLink(resetMail.link);

  const invalid = await request('/auth/reset-password', {
    method: 'POST',
    body: { token: 'not-a-real-token', password: 'NewPass@123' }
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.data.error.code, 'INVALID_TOKEN');

  const reset = await request('/auth/reset-password', {
    method: 'POST',
    body: { token, password: 'NewPass@123' }
  });
  assert.equal(reset.status, 200, reset.data.error?.message);

  const reused = await request('/auth/reset-password', {
    method: 'POST',
    body: { token, password: 'Another@123' }
  });
  assert.equal(reused.status, 400);
  assert.equal(reused.data.error.code, 'TOKEN_USED');

  const oldLogin = await request('/auth/login', {
    method: 'POST',
    body: { email, password: 'OldPass@123' }
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await request('/auth/login', {
    method: 'POST',
    body: { email, password: 'NewPass@123' }
  });
  assert.equal(newLogin.status, 200);
});
