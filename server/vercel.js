import { createHandler } from './routes.js';
import { initializeAuthStore } from './auth.js';
import { initializeStore } from './store.js';

export async function initializeVercelDatabase(db) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(1948637291)');
    await client.query(`CREATE TABLE IF NOT EXISTS tracker_schema_version (
      id integer PRIMARY KEY CHECK (id = 1),
      version integer NOT NULL
    )`);
    const version = await client.query('SELECT version FROM tracker_schema_version WHERE id = 1');
    if (!version.rows.length) {
      await initializeAuthStore(client);
      await initializeStore(client);
      await client.query('INSERT INTO tracker_schema_version (id, version) VALUES (1, 1)');
    } else if (version.rows[0].version !== 1) {
      throw new Error('Unsupported tracker database schema version.');
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export function createWebHandler(db, allowedOrigin) {
  const handler = createHandler(db, allowedOrigin);
  return async (request) => {
    const url = new URL(request.url);
    const endpoint = url.pathname === '/api/handler' ? url.searchParams.get('endpoint') : null;
    const nodeRequest = {
      method: request.method,
      url: endpoint === null ? url.pathname : `/api/${endpoint}`,
      headers: Object.fromEntries(request.headers),
      async *[Symbol.asyncIterator]() {
        if (request.body) yield* request.body;
      },
    };
    const headers = new Headers();
    let response;
    const nodeResponse = {
      setHeader(name, value) { headers.set(name, value); },
      writeHead(status) { this.status = status; return this; },
      end(body) { response = new Response(body, { status: this.status, headers }); return this; },
    };
    await handler(nodeRequest, nodeResponse);
    return response;
  };
}
