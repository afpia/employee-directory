import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createApp } from './app.js';
import { openDatabase } from './database.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT ?? 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be between 1 and 65535.');
}

const databasePath = resolve(backendDirectory, process.env.DB_PATH ?? 'data/employees.sqlite');
const database = openDatabase(databasePath);

const app = createApp(database, {
  secureCookies: process.env.COOKIE_SECURE === 'true',
  appOrigin: process.env.APP_ORIGIN,
  staticDir: resolve(backendDirectory, '../front/dist'),
});

const server = app.listen(port, () => {
  console.log(`Employee directory API: http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
