import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Request, Response, RequestHandler } from 'express';
import type { User } from './users.js';

const sessionCookieName = 'employees_session';
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function readSessionToken(request: Request): string | undefined {
  const token: unknown = request.cookies?.[sessionCookieName];

  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return undefined;
  }

  return token;
}

function getCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
  };
}

function deleteSession(database: DatabaseSync, request: Request) {
  const token = readSessionToken(request);

  if (token) {
    database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token));
  }
}

export function startSession(
  database: DatabaseSync,
  request: Request,
  response: Response,
  userId: number,
  secure: boolean,
) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + sessionLifetime;

  database.exec('BEGIN');

  try {
    database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
    deleteSession(database, request);

    database
      .prepare(
        `
      INSERT INTO sessions (token_hash, user_id, expires_at)
      VALUES (?, ?, ?)
    `,
      )
      .run(hashSessionToken(token), userId, expiresAt);

    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }

  response.cookie(sessionCookieName, token, {
    ...getCookieOptions(secure),
    maxAge: sessionLifetime,
  });
}

export function endSession(
  database: DatabaseSync,
  request: Request,
  response: Response,
  secure: boolean,
) {
  deleteSession(database, request);
  response.clearCookie(sessionCookieName, getCookieOptions(secure));
}

export function requireAuthenticatedUser(database: DatabaseSync): RequestHandler {
  return (request, response, next) => {
    const token = readSessionToken(request);

    if (!token) {
      response.status(401).json({ message: 'Войдите в аккаунт, чтобы продолжить.' });
      return;
    }

    const user = database
      .prepare(
        `
      SELECT users.id, users.email
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE token_hash = ? AND expires_at > ?
    `,
      )
      .get(hashSessionToken(token), Date.now()) as User | undefined;

    if (!user) {
      response.status(401).json({ message: 'Войдите в аккаунт, чтобы продолжить.' });
      return;
    }

    response.locals.user = user;
    next();
  };
}
