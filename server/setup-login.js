import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import pg from 'pg';
import './config.js';
import { createAccount, credentialsSchema, initializeAuthStore } from './auth.js';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. See README.md.');
if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Run setup in an interactive terminal.');
if (process.argv.slice(2).some((arg) => arg !== '--reset')) throw new Error('Only --reset is supported.');

let muted = false;
const output = new Writable({
  write(chunk, encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});
const readline = createInterface({ input: process.stdin, output, terminal: true });

function prompt(label, secret = false) {
  return new Promise((resolve, reject) => {
    const closed = () => {
      muted = false;
      reject(new Error('Setup cancelled.'));
    };
    readline.once('close', closed);
    if (secret) {
      process.stdout.write(label);
      muted = true;
    }
    readline.question(secret ? '' : label, (answer) => {
      readline.removeListener('close', closed);
      muted = false;
      if (secret) process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
try {
  const username = await prompt('Username (letters, numbers, ., _, -): ');
  const password = await prompt('Password (at least 12 characters): ', true);
  const confirmation = await prompt('Confirm password: ', true);
  if (password !== confirmation) throw new Error('Passwords do not match.');
  if (!credentialsSchema.safeParse({ username, password }).success) {
    throw new Error('Username or password does not meet the displayed requirements.');
  }
  await initializeAuthStore(db);
  await createAccount(db, username, password, process.argv.includes('--reset'));
  console.log('Login configured.');
} catch (error) {
  console.error('Login setup failed:', error.code || error.message);
  process.exitCode = 1;
} finally {
  readline.close();
  await db.end();
}
