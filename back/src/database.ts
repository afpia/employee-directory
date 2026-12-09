import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface Employee {
  id: number;
  fullName: string;
  position: string;
  department: string;
}

export const demoEmployees = [
  ['Александрова Анна Сергеевна', 'Frontend-разработчик', 'Разработка'],
  ['Морозов Дмитрий Андреевич', 'Backend-разработчик', 'Разработка'],
  ['Соколова Мария Игоревна', 'Продуктовый дизайнер', 'Дизайн'],
  ['Козлов Артём Павлович', 'Менеджер по персоналу', 'HR'],
  ['Волкова Елена Олеговна', 'Маркетолог', 'Маркетинг'],
] as const;

export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  // SQLite lower() only handles ASCII; this also makes Cyrillic search case-insensitive.
  db.function('casefold', { deterministic: true }, (value) =>
    String(value).normalize('NFKC').toLowerCase(),
  );
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiration ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      position TEXT NOT NULL,
      department TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS employees_department ON employees(department);
    CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);

  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare("SELECT 1 FROM metadata WHERE key = 'demo_seeded'").get()) {
      const insert = db.prepare(
        'INSERT INTO employees (full_name, position, department) VALUES (?, ?, ?)',
      );
      for (const employee of demoEmployees) insert.run(...employee);
      db.prepare("INSERT INTO metadata (key, value) VALUES ('demo_seeded', '1')").run();
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  return db;
}
