import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';

export interface User {
  id: number;
  email: string;
}
export const sessionCookie = 'employees_session';
export const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function deriveKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, scryptOptions, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt);
  return `scrypt$32768$8$3$${salt}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [algorithm, n, r, p, salt, digest] = hash.split('$');
  if (algorithm !== 'scrypt' || n !== '32768' || r !== '8' || p !== '3' || !salt || !digest)
    return false;
  const expected = Buffer.from(digest, 'hex');
  const actual = await deriveKey(password, salt);
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function getToken(req: Request): string | undefined {
  const token: unknown = req.cookies?.[sessionCookie];
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}

export function cookieOptions(secure: boolean) {
  return { httpOnly: true, sameSite: 'lax' as const, secure, path: '/' };
}

export function createSession(
  db: DatabaseSync,
  req: Request,
  res: Response,
  userId: number,
  secure: boolean,
) {
  const token = randomBytes(32).toString('hex');
  const previous = getToken(req);
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
    if (previous) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(previous));
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
      tokenHash(token),
      userId,
      Date.now() + sessionLifetime,
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  res.cookie(sessionCookie, token, { ...cookieOptions(secure), maxAge: sessionLifetime });
}

export function requireAuth(db: DatabaseSync) {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = getToken(req);
    const user = token
      ? (db
          .prepare(
            `
      SELECT users.id, users.email FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE token_hash = ? AND expires_at > ?
    `,
          )
          .get(tokenHash(token), Date.now()) as User | undefined)
      : undefined;
    if (!user) {
      res.status(401).json({ message: 'Войдите в аккаунт, чтобы продолжить.' });
      return;
    }
    res.locals.user = user;
    next();
  };
}
