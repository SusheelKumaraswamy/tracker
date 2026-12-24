import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createWebHandler, initializeVercelDatabase } from './vercel.js';

const origin = 'https://tracker.example';

test('Vercel handler initializes once and supports account and tracker requests', async () => {
  const database = new PGlite();
  const db = {
    query: (...args) => database.query(...args),
    connect: async () => ({ query: (...args) => database.query(...args), release() {} }),
  };
  try {
    await initializeVercelDatabase(db);
    const handler = createWebHandler(db, origin);
    const signup = await handler(new Request(`${origin}/api/handler?endpoint=auth/signup`, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'owner', password: 'example-password-123' }),
    }));
    assert.equal(signup.status, 201);
    assert.deepEqual(await signup.json(), { authenticated: true, username: 'owner' });
    const cookie = signup.headers.get('set-cookie').split(';')[0];
    assert.match(signup.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Max-Age=\d+; Secure/);

    await initializeVercelDatabase(db);
    const second = await handler(new Request(`${origin}/api/auth/signup`, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'other', password: 'different-password-456' }),
    }));
    assert.equal(second.status, 201);
    const secondCookie = second.headers.get('set-cookie').split(';')[0];
    const accounts = await database.query('SELECT id FROM tracker_account ORDER BY id');
    assert.deepEqual(accounts.rows.map((row) => row.id), [1, 2]);

    const session = await handler(new Request(`${origin}/api/handler?endpoint=auth/session`, { headers: { cookie } }));
    assert.deepEqual(await session.json(), { authenticated: true, username: 'owner' });
    const data = {
      schemaVersion: 1,
      isDark: true,
      proteinTarget: 140,
      studyGoalMinutes: 90,
      proteinLogs: [],
      checklist: [],
      quickNotes: 'Protein 🥚',
      heightCm: '',
      weightKg: '',
      dailyStudy: {},
      timerPresetId: 'focus-25',
      selectedTopic: 'Core Java',
    };
    const save = await handler(new Request(`${origin}/api/handler?endpoint=tracker`, {
      method: 'PUT',
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: JSON.stringify({ version: 0, data }),
    }));
    assert.equal(save.status, 200);
    const tracker = await handler(new Request(`${origin}/api/handler?endpoint=tracker`, { headers: { cookie } }));
    assert.deepEqual(await tracker.json(), { version: 1, data });
    const otherTracker = await handler(new Request(`${origin}/api/handler?endpoint=tracker`, {
      headers: { cookie: secondCookie },
    }));
    assert.deepEqual(await otherTracker.json(), { version: 0, data: null });
    const denied = await handler(new Request(`${origin}/api/handler?endpoint=tracker`));
    assert.equal(denied.status, 401);
    const crossOrigin = await handler(new Request(`${origin}/api/handler?endpoint=auth/logout`, {
      method: 'POST',
      headers: { cookie, origin: 'https://other.example', 'content-type': 'application/json' },
      body: '{}',
    }));
    assert.equal(crossOrigin.status, 403);
    const logout = await handler(new Request(`${origin}/api/handler?endpoint=auth/logout`, {
      method: 'POST',
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: '{}',
    }));
    assert.equal(logout.status, 200);
    const expired = await handler(new Request(`${origin}/api/handler?endpoint=auth/session`, { headers: { cookie } }));
    assert.deepEqual(await expired.json(), { authenticated: false });
  } finally {
    await database.close();
  }
});
