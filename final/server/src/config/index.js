import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(currentDir, '../../..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const resolvePath = (value, fallback) => {
  const selected = value || fallback;
  return path.isAbsolute(selected) ? selected : path.resolve(ROOT_DIR, selected);
};

export const config = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'campushub-development-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: resolvePath(process.env.DB_PATH, 'server/data/campushub.db'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  verificationTtlMinutes: Number(process.env.VERIFICATION_TTL_MINUTES) || 1440,
  resetTtlMinutes: Number(process.env.RESET_TTL_MINUTES) || 30,
  resendCooldownSeconds: Number(process.env.RESEND_COOLDOWN_SECONDS) || 60,
  nodeEnv: process.env.NODE_ENV || 'development'
};
