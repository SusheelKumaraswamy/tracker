import { createServer } from 'node:http';
import pg from 'pg';
import './config.js';
import { createHandler } from './routes.js';
import { initializeStore } from './store.js';
import { initializeAuthStore } from './auth.js';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. See README.md for setup.');
}
const allowedOrigin = process.env.APP_ORIGIN || 'http://localhost:5173';
const origin = new URL(allowedOrigin);
if (origin.origin !== allowedOrigin || (origin.protocol !== 'https:' &&
  !(origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname)))) {
  throw new Error('APP_ORIGIN must be an HTTPS origin, or an HTTP localhost origin.');
}
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
await initializeAuthStore(db);
await initializeStore(db);
const host = process.env.API_HOST || '127.0.0.1';
createServer(createHandler(db, allowedOrigin)).listen(8787, host, () => {
  console.log(`Tracker API listening on ${host}:8787`);
});
