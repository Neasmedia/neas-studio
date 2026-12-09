import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const FILES_DIR = path.join(DATA_DIR, "files");
fs.mkdirSync(FILES_DIR, { recursive: true });

const g = globalThis as unknown as { __db?: Database.Database };

function init(): Database.Database {
  const db = new Database(path.join(DATA_DIR, "studio.db"));
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, notes TEXT DEFAULT '', created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS assets (
      id INTEGER PRIMARY KEY, folder_id INTEGER REFERENCES folders(id) ON DELETE CASCADE,
      file TEXT NOT NULL, mime TEXT NOT NULL, label TEXT DEFAULT '', created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY, user_id INTEGER, folder_id INTEGER, kind TEXT NOT NULL,
      model_id TEXT NOT NULL, provider TEXT, provider_task TEXT, prompt TEXT NOT NULL,
      params TEXT NOT NULL, status TEXT NOT NULL, est_cost REAL, cost REAL,
      result_file TEXT, result_url TEXT, error TEXT, tried TEXT DEFAULT '[]',
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS jobs_created ON jobs(created_at DESC);
  `);
  // Seed first admin from env
  const n = db.prepare("SELECT COUNT(*) c FROM users").get() as { c: number };
  if (n.c === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    db.prepare("INSERT INTO users (email,name,password_hash,role,created_at) VALUES (?,?,?,?,?)").run(
      process.env.ADMIN_EMAIL.toLowerCase(), "Admin", bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10), "admin", Date.now(),
    );
  }
  return db;
}

export function db() {
  if (!g.__db) g.__db = init();
  return g.__db;
}
