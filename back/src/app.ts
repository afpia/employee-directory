import express, { type ErrorRequestHandler } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { ZodError } from 'zod';
import type { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  cookieOptions,
  createSession,
  getToken,
  hashPassword,
  requireAuth,
  sessionCookie,
  tokenHash,
  verifyPassword,
  type User,
} from './auth.js';
import { credentialsSchema, employeeSchema, filterSchema } from './validation.js';
import type { Employee } from './database.js';

interface AppOptions {
  secureCookies?: boolean;
  appOrigin?: string;
  staticDir?: string;
  authLimit?: number;
}

export function createApp(db: DatabaseSync, options: AppOptions = {}) {
  const app = express();
  const secure = options.secureCookies ?? false;
  const authenticated = requireAuth(db);
  app.disable('x-powered-by');
  app.use(
    helmet({
      strictTransportSecurity: secure ? undefined : false,
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: secure ? [] : null } },
    }),
  );
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }
    const origin = req.get('origin');
    const allowed = options.appOrigin ?? `${req.protocol}://${req.get('host')}`;
    if ((origin && origin !== allowed) || req.get('sec-fetch-site') === 'cross-site') {
      res.status(403).json({ message: 'Запрос с этого сайта не разрешён.' });
      return;
    }
    if (!req.is('application/json')) {
      res.status(415).json({ message: 'Ожидается тело запроса в формате JSON.' });
      return;
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: options.authLimit ?? 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Слишком много попыток. Попробуйте через 15 минут.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.post('/api/auth/register', authLimiter, async (req, res) => {
    const { email, password } = credentialsSchema.parse(req.body);
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      res.status(409).json({
        message: 'Этот email уже зарегистрирован.',
        fields: { email: 'Этот email уже зарегистрирован.' },
      });
      return;
    }
    const passwordHash = await hashPassword(password);
    // ON CONFLICT also handles concurrent registrations for the same address.
    const result = db
      .prepare(
        'INSERT INTO users (email, password_hash) VALUES (?, ?) ON CONFLICT(email) DO NOTHING',
      )
      .run(email, passwordHash);
    if (!result.changes) {
      res.status(409).json({ message: 'Этот email уже зарегистрирован.' });
      return;
    }
    const user = { id: Number(result.lastInsertRowid), email };
    createSession(db, req, res, user.id, secure);
    res.status(201).json({ user });
  });

  // A fixed dummy hash keeps password derivation on the unknown-email path too.
  const dummyHash = `scrypt$32768$8$3$${'0'.repeat(32)}$${'0'.repeat(128)}`;
  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const { email, password } = credentialsSchema.parse(req.body);
    const row = db
      .prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
      .get(email) as (User & { password_hash: string }) | undefined;
    const valid = await verifyPassword(password, row?.password_hash ?? dummyHash);
    if (!row || !valid) {
      res.status(401).json({ message: 'Неверный email или пароль.' });
      return;
    }
    createSession(db, req, res, row.id, secure);
    res.json({ user: { id: row.id, email: row.email } });
  });
  app.get('/api/auth/me', authenticated, (_req, res) => {
    res.json({ user: res.locals.user });
  });
  app.post('/api/auth/logout', (req, res) => {
    const token = getToken(req);
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
    res.clearCookie(sessionCookie, cookieOptions(secure));
    res.status(204).end();
  });

  app.use('/api/employees', authenticated);
  app.get('/api/employees', (req, res) => {
    const { search, department } = filterSchema.parse(req.query);
    const employees = db
      .prepare(
        `
      SELECT id, full_name AS fullName, position, department FROM employees
      WHERE (? = '' OR instr(casefold(full_name), casefold(?)) > 0)
        AND (? = '' OR department = ?)
      ORDER BY id DESC
    `,
      )
      .all(search, search, department, department) as unknown as Employee[];
    const departments = db
      .prepare('SELECT DISTINCT department FROM employees ORDER BY department')
      .all()
      .map((row) => row.department as string);
    const total = db.prepare('SELECT COUNT(*) AS count FROM employees').get()!.count;
    res.json({ employees, departments, total });
  });
  app.post('/api/employees', (req, res) => {
    const employee = employeeSchema.parse(req.body);
    const result = db
      .prepare('INSERT INTO employees (full_name, position, department) VALUES (?, ?, ?)')
      .run(employee.fullName, employee.position, employee.department);
    res.status(201).json({ employee: { id: Number(result.lastInsertRowid), ...employee } });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'Маршрут не найден.' });
  });
  if (options.staticDir && existsSync(join(options.staticDir, 'index.html'))) {
    app.use(express.static(options.staticDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(join(options.staticDir!, 'index.html'));
    });
  }

  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) {
        const key = String(issue.path[0] ?? 'form');
        fields[key] ??= issue.message;
      }
      res.status(400).json({ message: 'Проверьте заполнение полей.', fields });
      return;
    }
    if (error?.type === 'entity.parse.failed') {
      res.status(400).json({ message: 'Некорректный JSON.' });
      return;
    }
    if (error?.type === 'entity.too.large') {
      res.status(413).json({ message: 'Слишком большой запрос.' });
      return;
    }
    console.error(error);
    res.status(500).json({ message: 'Ошибка сервера. Попробуйте позже.' });
  };
  app.use(errorHandler);
  return app;
}
