import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const demoEmployees = [
  {
    fullName: 'Александрова Анна Сергеевна',
    position: 'Frontend-разработчик',
    department: 'Разработка',
  },
  {
    fullName: 'Морозов Дмитрий Андреевич',
    position: 'Backend-разработчик',
    department: 'Разработка',
  },
  { fullName: 'Соколова Мария Игоревна', position: 'Продуктовый дизайнер', department: 'Дизайн' },
  { fullName: 'Козлов Артём Павлович', position: 'Менеджер по персоналу', department: 'HR' },
  { fullName: 'Волкова Елена Олеговна', position: 'Маркетолог', department: 'Маркетинг' },
];

function createTables(database: DatabaseSync) {
  database.exec(`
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
}

function seedDemoEmployees(database: DatabaseSync) {
  database.exec('BEGIN IMMEDIATE');

  try {
    const seedMarker = database.prepare("SELECT 1 FROM metadata WHERE key = 'demo_seeded'").get();

    if (!seedMarker) {
      const insertEmployee = database.prepare(`
        INSERT INTO employees (full_name, position, department)
        VALUES (?, ?, ?)
      `);

      for (const employee of demoEmployees) {
        insertEmployee.run(employee.fullName, employee.position, employee.department);
      }

      database.prepare("INSERT INTO metadata (key, value) VALUES ('demo_seeded', '1')").run();
    }

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }

  const database = new DatabaseSync(path);

  try {
    database.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
    `);

    database.function('casefold', { deterministic: true }, (value) => {
      return String(value).normalize('NFKC').toLowerCase();
    });

    createTables(database);
    seedDemoEmployees(database);

    database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());

    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}
