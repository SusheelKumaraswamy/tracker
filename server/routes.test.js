import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { createHandler } from './routes.js';
import { initializeStore } from './store.js';
import { createAccount, getSessionAccountId, initializeAuthStore } from './auth.js';

const origin = 'http://localhost:5173';
const data = {
  schemaVersion: 1,
  isDark: true,
  proteinTarget: 140,
  studyGoalMinutes: 90,
  proteinLogs: [{ id: 'one', name: '🥚 Egg', protein: 6, calories: 70, timestamp: 1000, dateKey: '2026-12-24' }],
  checklist: [{ id: 'task', category: 'Core Java', title: 'Review', completed: true }],
  quickNotes: 'Test notes',
  heightCm: '175',
  weightKg: '70',
  dailyStudy: { '2026-12-24': { studyMinutes: 25, topicsChecked: 1 } },
  timerPresetId: 'focus-25',
  selectedTopic: 'Core Java',
};

async function request(handler, method, body, headers = {}, url = '/api/tracker') {
  const buffer = Buffer.from(body || '');
  const emoji = buffer.indexOf(Buffer.from('🥚'));
  const parts = emoji < 0 ? [buffer] : [buffer.subarray(0, emoji + 2), buffer.subarray(emoji + 2)];
  const req = {
    url,
    method,
    headers,
    async *[Symbol.asyncIterator]() { for (const part of parts) yield part; },
  };
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    writeHead(status) { this.status = status; return this; },
    end(value) { this.body = JSON.parse(value); return this; },
  };
  await handler(req, res);
  return res;
}

test('PostgreSQL saves and reloads all tracker data, rejecting stale writes', async () => {
  const db = new PGlite();
  try {
    await initializeAuthStore(db);
    await initializeStore(db);
    await createAccount(db, 'owner', 'example-password-123');
    const handler = createHandler(db, origin);
    const headers = { origin, 'content-type': 'application/json' };
    assert.equal((await request(handler, 'GET')).status, 401);
    assert.equal((await request(handler, 'PUT', JSON.stringify({ version: 0, data }), headers)).status, 401);
    const login = await request(handler, 'POST', JSON.stringify({ username: 'owner', password: 'example-password-123' }), headers, '/api/auth/login');
    assert.equal(login.status, 200);
    assert.deepEqual(login.body, { authenticated: true, username: 'owner' });
    assert.match(login.headers['set-cookie'], /HttpOnly; SameSite=Strict/);
    const cookie = login.headers['set-cookie'].split(';')[0];
    const authorized = { ...headers, cookie };
    assert.deepEqual((await request(handler, 'GET', null, { cookie }, '/api/auth/session')).body, {
      authenticated: true,
      username: 'owner',
    });
    assert.deepEqual((await request(handler, 'GET', null, { cookie })).body, { version: 0, data: null });
    const first = await request(handler, 'PUT', JSON.stringify({ version: 0, data }), authorized);
    assert.equal(first.status, 200);
    assert.deepEqual(first.body, { version: 1 });
    assert.deepEqual((await request(handler, 'GET', null, { cookie })).body, { version: 1, data });
    const second = await request(handler, 'PUT', JSON.stringify({ version: 1, data: { ...data, weightKg: '71' } }), authorized);
    assert.deepEqual(second.body, { version: 2 });
    assert.equal((await request(handler, 'PUT', JSON.stringify({ version: 1, data }), authorized)).status, 409);
    assert.equal((await request(handler, 'GET', null, { cookie })).body.data.weightKg, '71');
    assert.equal((await request(handler, 'PUT', JSON.stringify({ version: 2, data: { ...data, dailyStudy: null } }), authorized)).status, 400);
    assert.equal((await request(handler, 'PUT', JSON.stringify({ version: 2, data }), { ...authorized, origin: 'https://other.example' })).status, 403);
    assert.equal((await request(handler, 'GET', null, { cookie })).body.version, 2);
    const snapshot = await db.dumpDataDir();
    const reopened = await PGlite.create({ loadDataDir: snapshot });
    try {
      const restored = await request(createHandler(reopened, origin), 'GET', null, { cookie });
      assert.equal(restored.body.version, 2);
      assert.equal(restored.body.data.weightKg, '71');
      assert.equal(restored.body.data.proteinLogs[0].name, '🥚 Egg');
    } finally {
      await reopened.close();
    }
    assert.equal((await request(handler, 'POST', '{}', authorized, '/api/auth/logout')).status, 200);
    assert.deepEqual((await request(handler, 'GET', null, { cookie }, '/api/auth/session')).body, { authenticated: false });
    assert.equal((await request(handler, 'GET', null, { cookie })).status, 401);
  } finally {
    await db.close();
  }
});

test('rejects invalid login, cross-origin requests, and limits repeated attempts', async () => {
  const db = new PGlite();
  try {
    await initializeAuthStore(db);
    await initializeStore(db);
    await createAccount(db, 'owner', 'example-password-123');
    const handler = createHandler(db, origin);
    const headers = { origin, 'content-type': 'application/json' };
    const wrong = JSON.stringify({ username: 'owner', password: 'not-the-password' });
    assert.equal((await request(handler, 'POST', wrong, { ...headers, origin: 'https://other.example' }, '/api/auth/login')).status, 403);
    for (let i = 0; i < 5; i++) {
      assert.equal((await request(handler, 'POST', wrong, headers, '/api/auth/login')).status, 401);
    }
    assert.equal((await request(handler, 'POST', wrong, headers, '/api/auth/login')).status, 429);
    await db.query("UPDATE tracker_login_attempts SET expires_at = now() - interval '1 second' WHERE username = 'owner'");
    const login = await request(handler, 'POST', JSON.stringify({ username: 'owner', password: 'example-password-123' }), headers, '/api/auth/login');
    assert.equal(login.status, 200);
    const cookie = login.headers['set-cookie'].split(';')[0];
    await db.query("UPDATE tracker_sessions SET expires_at = now() - interval '1 second'");
    assert.equal((await request(handler, 'GET', null, { cookie }, '/api/auth/session')).body.authenticated, false);
    assert.equal((await request(handler, 'GET', null, { cookie })).status, 401);
  } finally {
    await db.close();
  }
});

test('allows multiple signups while isolating each account tracker data', async () => {
  const db = new PGlite();
  try {
    await initializeAuthStore(db);
    await initializeStore(db);
    const handler = createHandler(db, origin);
    const headers = { origin, 'content-type': 'application/json' };

    const invalid = await request(handler, 'POST', JSON.stringify({
      username: 'owner',
      password: 'short',
    }), headers, '/api/auth/signup');
    assert.equal(invalid.status, 400);

    const signup = await request(handler, 'POST', JSON.stringify({
      username: 'owner',
      password: 'example-password-123',
    }), headers, '/api/auth/signup');
    assert.equal(signup.status, 201);
    assert.deepEqual(signup.body, { authenticated: true, username: 'owner' });
    assert.match(signup.headers['set-cookie'], /HttpOnly; SameSite=Strict/);

    const anotherSignup = await request(handler, 'POST', JSON.stringify({
      username: 'another',
      password: 'different-password-456',
    }), headers, '/api/auth/signup');
    assert.equal(anotherSignup.status, 201);

    const duplicate = await request(handler, 'POST', JSON.stringify({
      username: 'owner',
      password: 'different-password-456',
    }), headers, '/api/auth/signup');
    assert.equal(duplicate.status, 409);

    const ownerCookie = signup.headers['set-cookie'].split(';')[0];
    const anotherCookie = anotherSignup.headers['set-cookie'].split(';')[0];
    assert.deepEqual((await request(handler, 'GET', null, { cookie: anotherCookie }, '/api/auth/session')).body, {
      authenticated: true,
      username: 'another',
    });
    assert.deepEqual((await request(handler, 'GET', null, { cookie: ownerCookie })).body, { version: 0, data: null });
    assert.deepEqual((await request(handler, 'GET', null, { cookie: anotherCookie })).body, { version: 0, data: null });
    assert.equal((await request(handler, 'PUT', JSON.stringify({ version: 0, data }), headersWithCookie(headers, ownerCookie))).status, 200);
    assert.deepEqual((await request(handler, 'GET', null, { cookie: ownerCookie })).body, { version: 1, data });
    assert.deepEqual((await request(handler, 'GET', null, { cookie: anotherCookie })).body, { version: 0, data: null });
  } finally {
    await db.close();
  }
});

function headersWithCookie(headers, cookie) {
  return { ...headers, cookie };
}

test('migrates existing single-account data and sessions to account-scoped storage', async () => {
  const db = new PGlite();
  const token = 'a'.repeat(64);
  try {
    await db.query(`CREATE TABLE tracker_account (
      id integer PRIMARY KEY CHECK (id = 1),
      username text NOT NULL,
      salt bytea NOT NULL,
      password_hash bytea NOT NULL,
      version integer NOT NULL DEFAULT 1
    )`);
    await db.query('INSERT INTO tracker_account (id, username, salt, password_hash) VALUES (1, $1, $2, $3)', [
      'owner',
      Buffer.alloc(16),
      Buffer.alloc(64),
    ]);
    await db.query(`CREATE TABLE tracker_sessions (
      token_hash text PRIMARY KEY,
      expires_at timestamptz NOT NULL,
      account_version integer NOT NULL
    )`);
    await db.query('INSERT INTO tracker_sessions (token_hash, expires_at, account_version) VALUES ($1, now() + interval \'1 hour\', 1)', [
      createHash('sha256').update(token).digest('hex'),
    ]);
    await db.query(`CREATE TABLE tracker_login_limit (
      id integer PRIMARY KEY CHECK (id = 1),
      attempts integer NOT NULL,
      expires_at timestamptz NOT NULL
    )`);
    await db.query(`CREATE TABLE tracker_state (
      id integer PRIMARY KEY CHECK (id = 1),
      version integer NOT NULL CHECK (version > 0),
      data jsonb NOT NULL
    )`);
    await db.query('INSERT INTO tracker_state (id, version, data) VALUES (1, 3, $1::jsonb)', [JSON.stringify(data)]);

    await initializeAuthStore(db);
    await initializeStore(db);

    const handler = createHandler(db, origin);
    const legacyCookie = { cookie: `tracker_session=${token}` };
    assert.equal(await getSessionAccountId(db, token), 1);
    assert.deepEqual((await request(handler, 'GET', null, legacyCookie)).body, { version: 3, data });

    const signup = await request(handler, 'POST', JSON.stringify({
      username: 'new-user',
      password: 'another-password-789',
    }), { origin, 'content-type': 'application/json' }, '/api/auth/signup');
    assert.equal(signup.status, 201);
    assert.deepEqual((await request(handler, 'GET', null, { cookie: signup.headers['set-cookie'].split(';')[0] })).body, {
      version: 0,
      data: null,
    });
  } finally {
    await db.close();
  }
});

test('resetting the password revokes sessions and permits only the new password', async () => {
  const db = new PGlite();
  const adapter = {
    query: (...args) => db.query(...args),
    connect: async () => ({ query: (...args) => db.query(...args), release() {} }),
  };
  try {
    await initializeAuthStore(adapter);
    await initializeStore(adapter);
    await createAccount(adapter, 'owner', 'example-password-123');
    await createAccount(adapter, 'other', 'different-password-123');
    await assert.rejects(createAccount(adapter, 'owner', 'different-password-456'), /already exists/);
    const handler = createHandler(adapter, 'https://tracker.example');
    const headers = { origin: 'https://tracker.example', 'content-type': 'application/json' };
    const login = await request(handler, 'POST', JSON.stringify({ username: 'owner', password: 'example-password-123' }), headers, '/api/auth/login');
    assert.match(login.headers['set-cookie'], /HttpOnly; SameSite=Strict; Max-Age=\d+; Secure/);
    const cookie = login.headers['set-cookie'].split(';')[0];
    await createAccount(adapter, 'owner', 'replacement-password-456', true);
    assert.equal((await request(handler, 'GET', null, { cookie })).status, 401);
    assert.equal((await request(handler, 'POST', JSON.stringify({ username: 'owner', password: 'example-password-123' }), headers, '/api/auth/login')).status, 401);
    assert.equal((await request(handler, 'POST', JSON.stringify({ username: 'owner', password: 'replacement-password-456' }), headers, '/api/auth/login')).status, 200);
  } finally {
    await db.close();
  }
});
