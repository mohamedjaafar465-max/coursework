import { config } from '../config/index.js';
import { db } from '../database/connection.js';

/**
 * Development mail transport.
 *
 * There is no external SMTP account in this assessment project, so "sending"
 * an email means writing it to the SQLite email_outbox table. A teacher can
 * inspect messages with `npm run mail:list` or through the authenticated
 * /api/auth/mailbox endpoint, then open the link in the browser.
 *
 * To use a real provider later, replace sendMail() with an SMTP call and keep
 * the same function signature; the rest of the application does not change.
 */
export function sendMail({ to, subject, body, link = null }) {
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO email_outbox (recipient, subject, body, link, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(to, subject, body, link, createdAt);

  if (config.nodeEnv !== 'test') {
    console.log(`[mail] ${subject} -> ${to}`);
    if (link) console.log(`[mail] ${link}`);
  }

  return { to, subject, body, link, createdAt };
}

export function listMail({ email = null, limit = 20 } = {}) {
  const clauses = [];
  const params = [];

  if (email) {
    clauses.push('recipient = ? COLLATE NOCASE');
    params.push(email);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  return db.prepare(`
    SELECT id, recipient, subject, body, link, created_at AS createdAt
    FROM email_outbox ${where}
    ORDER BY created_at DESC, id DESC
    LIMIT ?
  `).all(...params, safeLimit);
}

export function sendVerificationEmail(user, token) {
  const link = `${config.appUrl}/verify-email?token=${token}`;
  return sendMail({
    to: user.email,
    subject: 'Verify your CampusHub email address',
    body: `Hello ${user.name},\n\nPlease verify your email address by opening this link:\n${link}\n\nThis link expires in ${config.verificationTtlMinutes} minutes. If you did not create this account, you can ignore this email.\n\nCampusHub team`,
    link
  });
}

export function sendPasswordResetEmail(user, token) {
  const link = `${config.appUrl}/reset-password?token=${token}`;
  return sendMail({
    to: user.email,
    subject: 'Reset your CampusHub password',
    body: `Hello ${user.name},\n\nWe received a request to reset your password. Open this link within ${config.resetTtlMinutes} minutes:\n${link}\n\nIf you did not request this, you can ignore this email and your password will stay unchanged.\n\nCampusHub team`,
    link
  });
}
