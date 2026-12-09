import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { createAuthRouter } from './auth/routes.js';
import { createEmployeesRouter } from './employees/routes.js';
import { handleApiError } from './middleware/errors.js';
import { preventApiCaching, validateApiRequest } from './middleware/security.js';

interface AppOptions {
  secureCookies?: boolean;
  appOrigin?: string;
  staticDir?: string;
}

export function createApp(database: DatabaseSync, options: AppOptions = {}) {
  const app = express();
  const secureCookies = options.secureCookies ?? false;

  app.disable('x-powered-by');

  app.use(
    helmet({
      strictTransportSecurity: secureCookies ? undefined : false,
      contentSecurityPolicy: {
        directives: { upgradeInsecureRequests: secureCookies ? [] : null },
      },
    }),
  );

  app.use('/api', preventApiCaching, validateApiRequest(options.appOrigin));
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(database, secureCookies));
  app.use('/api/employees', createEmployeesRouter(database));

  app.use('/api', (_request, response) => {
    response.status(404).json({ message: 'Маршрут не найден.' });
  });

  if (options.staticDir) {
    const indexPath = join(options.staticDir, 'index.html');

    if (existsSync(indexPath)) {
      app.use(express.static(options.staticDir));

      app.get('/{*path}', (_request, response) => {
        response.sendFile(indexPath);
      });
    }
  }

  app.use(handleApiError);

  return app;
}
