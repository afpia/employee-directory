import type { DatabaseSync } from 'node:sqlite';

export interface User {
  id: number;
  email: string;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export function findUserByEmail(
  database: DatabaseSync,
  email: string,
): UserWithPassword | undefined {
  return database
    .prepare(
      `
    SELECT id, email, password_hash AS passwordHash
    FROM users
    WHERE email = ?
  `,
    )
    .get(email) as UserWithPassword | undefined;
}

export function createUser(
  database: DatabaseSync,
  email: string,
  passwordHash: string,
): User | null {
  const result = database
    .prepare(
      `
    INSERT INTO users (email, password_hash)
    VALUES (?, ?)
    ON CONFLICT(email) DO NOTHING
  `,
    )
    .run(email, passwordHash);

  if (!result.changes) {
    return null;
  }

  return { id: Number(result.lastInsertRowid), email };
}
