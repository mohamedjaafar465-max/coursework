import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { db, transaction } from '../database/connection.js';
import { AppError } from '../utils/AppError.js';
import { logActivity } from './activityService.js';
import {
  issueAuthToken,
  consumeAuthToken,
  invalidateAuthTokens,
  resendWaitSeconds
} from './authTokenService.js';
import { sendVerificationEmail, sendPasswordResetEmail, listMail } from './mailService.js';

const USER_FIELDS = `
  id, name, email, role, student_id, phone, department, avatar_url, points, status,
  email_verified_at, created_at
`;

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.student_id,
    phone: user.phone,
    department: user.department,
    avatarUrl: user.avatar_url,
    points: user.points,
    status: user.status,
    emailVerifiedAt: user.email_verified_at || null,
    emailVerified: Boolean(user.email_verified_at),
    createdAt: user.created_at
  };
}

export function getUserById(id) {
  return db.prepare(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`).get(id);
}

export function getUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email);
}

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

export function registerStudent(payload) {
  if (getUserByEmail(payload.email)) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_TAKEN');
  }
  if (payload.studentId && db.prepare('SELECT id FROM users WHERE student_id = ?').get(payload.studentId)) {
    throw new AppError('This student ID is already registered', 409, 'STUDENT_ID_TAKEN');
  }

  const id = transaction(() => {
    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, student_id, phone, department)
      VALUES (?, ?, ?, 'student', ?, ?, ?)
    `).run(
      payload.name,
      payload.email,
      bcrypt.hashSync(payload.password, 10),
      payload.studentId || null,
      payload.phone || null,
      payload.department || null
    );

    const newId = Number(result.lastInsertRowid);
    logActivity({
      userId: newId,
      action: 'account_created',
      entityType: 'user',
      entityId: newId,
      description: `${payload.name} created a CampusHub account`
    });
    return newId;
  });

  const user = getUserById(id);
  const { token } = issueAuthToken(id, 'verify_email');
  logActivity({
    userId: id,
    action: 'email_verification_sent',
    entityType: 'user',
    entityId: id,
    description: 'A verification email was sent to your address'
  });
  sendVerificationEmail(user, token);

  return toPublicUser(user);
}

export function login(email, password) {
  const user = getUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    throw new AppError('The email or password is incorrect', 401, 'INVALID_CREDENTIALS');
  }
  if (user.status !== 'active') {
    throw new AppError('This account has been deactivated. Please contact the administrator.', 403, 'ACCOUNT_INACTIVE');
  }
  return { user: toPublicUser(user), token: signToken(user) };
}

export function updateProfile(userId, payload) {
  const current = getUserById(userId);
  if (!current) throw new AppError('Account not found', 404, 'NOT_FOUND');

  const emailOwner = getUserByEmail(payload.email);
  if (emailOwner && emailOwner.id !== userId) {
    throw new AppError('This email address is already in use', 409, 'EMAIL_TAKEN');
  }
  if (payload.studentId) {
    const owner = db.prepare('SELECT id FROM users WHERE student_id = ?').get(payload.studentId);
    if (owner && owner.id !== userId) {
      throw new AppError('This student ID is already in use', 409, 'STUDENT_ID_TAKEN');
    }
  }

  const nextEmail = payload.email ?? current.email;
  const emailChanged = nextEmail.toLowerCase() !== current.email.toLowerCase();

  db.prepare(`
    UPDATE users
       SET name = ?, email = ?, phone = ?, department = ?, student_id = ?, avatar_url = ?,
           email_verified_at = ?, updated_at = ?
     WHERE id = ?
  `).run(
    payload.name ?? current.name,
    nextEmail,
    payload.phone ?? current.phone,
    payload.department ?? current.department,
    payload.studentId ?? current.student_id,
    payload.avatarUrl ?? current.avatar_url,
    emailChanged ? null : current.email_verified_at,
    new Date().toISOString(),
    userId
  );

  logActivity({
    userId,
    action: 'profile_updated',
    entityType: 'user',
    entityId: userId,
    description: 'You updated your profile information'
  });

  const updated = getUserById(userId);
  if (emailChanged) {
    const { token } = issueAuthToken(userId, 'verify_email');
    logActivity({
      userId,
      action: 'email_verification_sent',
      entityType: 'user',
      entityId: userId,
      description: 'A verification email was sent to your new address'
    });
    sendVerificationEmail(updated, token);
  }

  return toPublicUser(updated);
}

export function changePassword(userId, { currentPassword, newPassword }) {
  const user = getUserByEmailById(userId);
  if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) {
    throw new AppError('Your current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
    .run(bcrypt.hashSync(newPassword, 10), new Date().toISOString(), userId);

  logActivity({
    userId,
    action: 'password_changed',
    entityType: 'user',
    entityId: userId,
    description: 'You changed your account password'
  });
}

function getUserByEmailById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

/** Verify an email address with a single-use link token. */
export function verifyEmail(token) {
  return transaction(() => {
    const record = consumeAuthToken(token, 'verify_email');

    db.prepare('UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), new Date().toISOString(), record.user_id);

    logActivity({
      userId: record.user_id,
      action: 'email_verified',
      entityType: 'user',
      entityId: record.user_id,
      description: 'You verified your email address'
    });

    return toPublicUser(getUserById(record.user_id));
  });
}

/** Send (or resend) a verification email to the signed-in user. */
export function resendVerification(userId) {
  const user = getUserById(userId);
  if (!user) throw new AppError('Account not found', 404, 'NOT_FOUND');
  if (user.email_verified_at) {
    throw new AppError('Your email address is already verified', 400, 'ALREADY_VERIFIED');
  }

  const wait = resendWaitSeconds(userId);
  if (wait > 0) {
    throw new AppError(`Please wait ${wait} seconds before requesting another email`, 429, 'TOO_MANY_REQUESTS');
  }

  const { token } = issueAuthToken(userId, 'verify_email');
  logActivity({
    userId,
    action: 'email_verification_sent',
    entityType: 'user',
    entityId: userId,
    description: 'A verification email was resent to your address'
  });
  sendVerificationEmail(user, token);
}

/**
 * Start password recovery. Always resolves, even when the email is unknown,
 * so the endpoint cannot be used to enumerate registered accounts.
 */
export function requestPasswordReset(email) {
  const user = getUserByEmail(email);
  if (!user || user.status !== 'active') return { accepted: true };

  const { token } = issueAuthToken(user.id, 'reset_password');
  logActivity({
    userId: user.id,
    action: 'password_reset_requested',
    entityType: 'user',
    entityId: user.id,
    description: 'A password reset link was requested'
  });
  sendPasswordResetEmail(user, token);
  return { accepted: true };
}

/** Set a new password with a valid reset token and invalidate other reset links. */
export function resetPassword(token, newPassword) {
  return transaction(() => {
    const record = consumeAuthToken(token, 'reset_password');

    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(bcrypt.hashSync(newPassword, 10), new Date().toISOString(), record.user_id);

    invalidateAuthTokens(record.user_id, 'reset_password');

    logActivity({
      userId: record.user_id,
      action: 'password_reset_completed',
      entityType: 'user',
      entityId: record.user_id,
      description: 'Your password was reset using an email link'
    });

    return { accepted: true };
  });
}

/** Messages sent to the signed-in user's address (development mailbox). */
export function getMyMailbox(userId, limit = 20) {
  const user = getUserById(userId);
  if (!user) throw new AppError('Account not found', 404, 'NOT_FOUND');
  return listMail({ email: user.email, limit });
}
