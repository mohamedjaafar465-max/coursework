import { createHash, randomBytes } from 'node:crypto';
import { config } from '../config/index.js';
import { db } from '../database/connection.js';
import { AppError } from '../utils/AppError.js';

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const ttlFor = (type) =>
  type === 'reset_password' ? config.resetTtlMinutes : config.verificationTtlMinutes;

/**
 * Create a single-use token. Only its SHA-256 hash is stored in SQLite, so a
 * database leak cannot be used directly to verify an email or reset a password.
 */
export function issueAuthToken(userId, type) {
  if (!['verify_email', 'reset_password'].includes(type)) {
    throw new AppError('Unsupported token type', 500, 'TOKEN_TYPE_ERROR');
  }

  const token = randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlFor(type) * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO auth_tokens (user_id, type, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, type, hashToken(token), expiresAt, now.toISOString());

  return { token, expiresAt, minutes: ttlFor(type) };
}

/** Find an active token. The caller wraps verification/reset in a transaction. */
export function consumeAuthToken(token, type) {
  const tokenHash = hashToken(token);
  const row = db.prepare(`
    SELECT t.id, t.user_id, t.type, t.expires_at, t.used_at,
           u.id AS uid, u.email, u.name, u.role, u.status
    FROM auth_tokens t
    JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ? AND t.type = ?
  `).get(tokenHash, type);

  if (!row) {
    throw new AppError('This link is invalid. Please request a new one.', 400, 'INVALID_TOKEN');
  }
  if (row.used_at) {
    throw new AppError('This link has already been used. Please request a new one.', 400, 'TOKEN_USED');
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    throw new AppError('This link has expired. Please request a new one.', 400, 'TOKEN_EXPIRED');
  }
  if (row.status !== 'active') {
    throw new AppError('This account is not active. Please contact an administrator.', 403, 'ACCOUNT_INACTIVE');
  }

  db.prepare('UPDATE auth_tokens SET used_at = ? WHERE id = ?')
    .run(new Date().toISOString(), row.id);

  return row;
}

/** After a successful password reset, invalidate every other reset link for the user. */
export function invalidateAuthTokens(userId, type) {
  db.prepare('UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND type = ? AND used_at IS NULL')
    .run(new Date().toISOString(), userId, type);
}

/** Return seconds remaining before another verification email may be sent. */
export function resendWaitSeconds(userId) {
  const row = db.prepare(`
    SELECT created_at FROM auth_tokens
    WHERE user_id = ? AND type = 'verify_email'
    ORDER BY created_at DESC LIMIT 1
  `).get(userId);
  if (!row) return 0;

  const elapsed = (Date.now() - new Date(row.created_at).getTime()) / 1000;
  return Math.max(0, Math.ceil(config.resendCooldownSeconds - elapsed));
}
