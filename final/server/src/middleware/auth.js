import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { db } from '../database/connection.js';
import { AppError } from '../utils/AppError.js';

export function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Please log in to continue', 401, 'UNAUTHENTICATED');
    }

    const token = header.slice(7).trim();
    const payload = jwt.verify(token, config.jwtSecret);
    const user = db.prepare(`
      SELECT id, name, email, role, student_id, department, phone, avatar_url, points, status,
             email_verified_at
      FROM users WHERE id = ?
    `).get(payload.sub);

    if (!user) throw new AppError('This account no longer exists', 401, 'UNAUTHENTICATED');
    if (user.status !== 'active') throw new AppError('This account has been deactivated', 403, 'ACCOUNT_INACTIVE');

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return next(error);
    }
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(new AppError('Please log in to continue', 401, 'UNAUTHENTICATED'));
  if (req.user.role !== 'admin') {
    return next(new AppError('Administrator access is required for this action', 403, 'FORBIDDEN'));
  }
  next();
}
