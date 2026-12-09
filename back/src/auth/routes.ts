import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { DatabaseSync } from 'node:sqlite';
import { credentialsSchema } from '../validation.js';
import { fallbackPasswordHash, hashPassword, verifyPassword } from './passwords.js';
import { endSession, requireAuthenticatedUser, startSession } from './sessions.js';
import { createUser, findUserByEmail } from './users.js';

function sendEmailConflict(response: Response) {
  response.status(409).json({
    message: 'Этот email уже зарегистрирован.',
    fields: { email: 'Этот email уже зарегистрирован.' },
  });
}

export function createAuthRouter(database: DatabaseSync, secureCookies: boolean) {
  const router = Router();
  const requireAuth = requireAuthenticatedUser(database);

  const limitAuthAttempts = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Слишком много попыток. Попробуйте через 15 минут.' },
  });

  async function register(request: Request, response: Response) {
    const { email, password } = credentialsSchema.parse(request.body);
    const existingUser = findUserByEmail(database, email);

    if (existingUser) {
      sendEmailConflict(response);
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = createUser(database, email, passwordHash);

    if (!user) {
      sendEmailConflict(response);
      return;
    }

    startSession(database, request, response, user.id, secureCookies);
    response.status(201).json({ user });
  }

  async function login(request: Request, response: Response) {
    const { email, password } = credentialsSchema.parse(request.body);
    const user = findUserByEmail(database, email);

    const storedHash = user?.passwordHash ?? fallbackPasswordHash;
    const isPasswordCorrect = await verifyPassword(password, storedHash);

    if (!user || !isPasswordCorrect) {
      response.status(401).json({ message: 'Неверный email или пароль.' });
      return;
    }

    startSession(database, request, response, user.id, secureCookies);
    response.json({ user: { id: user.id, email: user.email } });
  }

  function logout(request: Request, response: Response) {
    endSession(database, request, response, secureCookies);
    response.status(204).end();
  }

  function getCurrentUser(_request: Request, response: Response) {
    response.json({ user: response.locals.user });
  }

  router.post('/register', limitAuthAttempts, register);
  router.post('/login', limitAuthAttempts, login);
  router.post('/logout', logout);
  router.get('/me', requireAuth, getCurrentUser);

  return router;
}
