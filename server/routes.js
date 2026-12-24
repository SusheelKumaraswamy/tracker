import { readTracker, saveTracker } from './store.js';
import { saveRequestSchema } from '../src/tracker-schema.js';
import { z } from 'zod';
import { credentialsSchema, deleteSession, getSessionAccount, getSessionAccountId, getSessionToken, registerAccount, sessionCookie, signIn } from './auth.js';

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const loginSchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
}).strict();

export function createHandler(db, allowedOrigin) {
  const secure = new URL(allowedOrigin).protocol === 'https:';
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const respond = (status, data) => res.writeHead(status).end(JSON.stringify(data));
    const token = getSessionToken(req.headers.cookie);
    if (req.headers.origin && req.headers.origin !== allowedOrigin) {
      return respond(403, { error: 'Request origin is not allowed.' });
    }
    try {
      if (req.url === '/api/auth/session' && req.method === 'GET') {
        const account = await getSessionAccount(db, token);
        return respond(200, account
          ? { authenticated: true, username: account.username }
          : { authenticated: false });
      }
      if (req.url === '/api/tracker' && req.method === 'GET') {
        const accountId = await getSessionAccountId(db, token);
        if (accountId === null) return respond(401, { error: 'Please sign in.' });
        return respond(200, await readTracker(db, accountId));
      }
      const login = req.url === '/api/auth/login' && req.method === 'POST';
      const signup = req.url === '/api/auth/signup' && req.method === 'POST';
      const logout = req.url === '/api/auth/logout' && req.method === 'POST';
      const save = req.url === '/api/tracker' && req.method === 'PUT';
      if (!login && !signup && !logout && !save) return respond(404, { error: 'Not found.' });
      if (req.headers.origin !== allowedOrigin || req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        return respond(403, { error: 'A same-origin JSON request is required.' });
      }
      if (logout) {
        await deleteSession(db, token);
        res.setHeader('Set-Cookie', sessionCookie('', secure));
        return respond(200, { ok: true });
      }
      const accountId = save ? await getSessionAccountId(db, token) : null;
      if (save && accountId === null) return respond(401, { error: 'Please sign in.' });
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > (login || signup ? 4096 : MAX_BODY_BYTES)) return respond(413, { error: 'Request is too large.' });
        chunks.push(chunk);
      }
      let parsed;
      try {
        parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return respond(400, { error: 'Invalid JSON.' });
      }
      if (login) {
        const credentials = loginSchema.safeParse(parsed);
        if (!credentials.success) return respond(400, { error: 'Enter a valid username and password.' });
        const result = await signIn(db, credentials.data.username, credentials.data.password);
        if (result.limited) return respond(429, { error: 'Too many attempts. Please wait 15 minutes and try again.' });
        if (!result.token) return respond(401, { error: 'Incorrect username or password.' });
        res.setHeader('Set-Cookie', sessionCookie(result.token, secure));
        return respond(200, { authenticated: true, username: result.username });
      }
      if (signup) {
        const credentials = credentialsSchema.safeParse(parsed);
        if (!credentials.success) {
          return respond(400, { error: 'Choose a valid username and a password of at least 12 characters.' });
        }
        if (!await registerAccount(db, credentials.data.username, credentials.data.password)) {
          return respond(409, { error: 'An account already exists. Sign in with that account instead.' });
        }
        const result = await signIn(db, credentials.data.username, credentials.data.password);
        if (result.limited || !result.token) {
          return respond(429, { error: 'Account created, but automatic sign-in was blocked. Please sign in instead.' });
        }
        res.setHeader('Set-Cookie', sessionCookie(result.token, secure));
        return respond(201, { authenticated: true, username: result.username });
      }
      const request = saveRequestSchema.safeParse(parsed);
      if (!request.success) return respond(400, { error: 'Tracker data is invalid and was not saved.' });
      const version = await saveTracker(db, accountId, request.data.version, request.data.data);
      if (version === null) return respond(409, { error: 'The tracker changed in another tab or device.' });
      return respond(200, { version });
    } catch (error) {
      console.error('Tracker database request failed:', error.code || error.name);
      return respond(500, { error: 'Database request failed. Check the server and database connection.' });
    }
  };
}
