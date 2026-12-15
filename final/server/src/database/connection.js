import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config/index.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

export const db = new DatabaseSync(config.dbPath);

// Explicitly enable referential integrity, as required by the assessment brief.
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');

export function migrate() {
  const schemaPath = path.join(currentDir, 'schema.sql');
  db.exec(fs.readFileSync(schemaPath, 'utf8'));

  // CREATE TABLE IF NOT EXISTS does not add columns to an existing database.
  // Add new authentication columns here so upgrades keep existing data.
  const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
  if (!userColumns.includes('email_verified_at')) {
    db.exec('ALTER TABLE users ADD COLUMN email_verified_at TEXT;');
  }
}

/**
 * Run several SQLite statements atomically.
 * If any statement throws, every change in the callback is rolled back.
 */
export function transaction(callback) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors so the original business error is preserved.
    }
    throw error;
  }
}

export function closeDatabase() {
  db.close();
}
