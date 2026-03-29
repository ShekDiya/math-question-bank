import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'questions.db');
const sqlite = new Database(dbPath);

// Enable WAL mode for better concurrent read performance
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });

// Initialize tables if they don't exist
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS instructor_profile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT 'Instructor',
    title TEXT,
    bio TEXT,
    image_url TEXT,
    email TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS topics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    parent_id INTEGER REFERENCES topics(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('mcq', 'subjective')),
    content TEXT NOT NULL,
    content_hash TEXT,
    solution TEXT,
    solution_image_url TEXT,
    image_url TEXT,
    difficulty TEXT,
    source TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS question_topics (
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    PRIMARY KEY (question_id, topic_id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('incorrect', 'unclear', 'formatting', 'other')),
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Insert default instructor profile if none exists
  INSERT OR IGNORE INTO instructor_profile (id, name, title) VALUES (1, 'Instructor', 'Mathematics Instructor');
`);

// Migration: add content_hash column if it doesn't exist
try {
    sqlite.exec(`ALTER TABLE questions ADD COLUMN content_hash TEXT`);
} catch (e) {
    // Column already exists, ignore
}

// Backfill content_hash for existing questions that don't have one
const rowsToFix = sqlite.prepare(`SELECT id, content FROM questions WHERE content_hash IS NULL`).all();
if (rowsToFix.length > 0) {
    const updateStmt = sqlite.prepare(`UPDATE questions SET content_hash = ? WHERE id = ?`);
    for (const row of rowsToFix) {
        const hash = computeContentHash(row.content);
        updateStmt.run(hash, row.id);
    }
}

/**
 * Compute a SHA-256 hash of normalized content for deduplication.
 */
export function computeContentHash(content) {
    const normalized = content.trim().replace(/\s+/g, ' ').toLowerCase();
    return crypto.createHash('sha256').update(normalized).digest('hex');
}

export default db;
