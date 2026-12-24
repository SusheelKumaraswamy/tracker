import pg from 'pg';
import { createWebHandler, initializeVercelDatabase } from '../server/vercel.js';

let handlerPromise;

async function getHandler() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN is required.');
  const origin = new URL(process.env.APP_ORIGIN);
  if (origin.origin !== process.env.APP_ORIGIN || origin.protocol !== 'https:') {
    throw new Error('APP_ORIGIN must be the exact HTTPS origin of the deployed app.');
  }

  const db = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10000,
    max: 2,
    idleTimeoutMillis: 10000,
  });
  try {
    await initializeVercelDatabase(db);
    return createWebHandler(db, origin.origin);
  } catch (error) {
    await db.end();
    throw error;
  }
}

export default {
  async fetch(request) {
    if (!handlerPromise) {
      handlerPromise = getHandler().catch((error) => {
        handlerPromise = undefined;
        throw error;
      });
    }
    try {
      return await (await handlerPromise)(request);
    } catch (error) {
      console.error('Tracker API request failed:', error.code || error.name);
      return Response.json({ error: 'The login service is unavailable. Check the deployment configuration.' }, {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
  },
};
