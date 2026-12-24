import { trackerSchema } from '../src/tracker-schema.js';

export async function initializeStore(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS tracker_state (
    account_id integer PRIMARY KEY REFERENCES tracker_account(id),
    version integer NOT NULL CHECK (version > 0),
    data jsonb NOT NULL
  )`);
  const stateColumns = await db.query(`SELECT column_name FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'tracker_state'`);
  if (stateColumns.rows.some((column) => column.column_name === 'id')) {
    await db.query('ALTER TABLE tracker_state ADD COLUMN IF NOT EXISTS account_id integer');
    await db.query(`UPDATE tracker_state SET account_id = id
      WHERE account_id IS NULL
        AND EXISTS (SELECT 1 FROM tracker_account WHERE tracker_account.id = tracker_state.id)`);
    const unassignedState = await db.query('SELECT 1 FROM tracker_state WHERE account_id IS NULL LIMIT 1');
    if (unassignedState.rows.length) {
      const owner = await db.query('SELECT id FROM tracker_account ORDER BY id LIMIT 1');
      if (!owner.rows.length) throw new Error('Cannot migrate existing tracker data because no account exists.');
      await db.query('UPDATE tracker_state SET account_id = $1 WHERE account_id IS NULL', [owner.rows[0].id]);
    }
    await db.query('ALTER TABLE tracker_state DROP COLUMN id');
  }
  await db.query('ALTER TABLE tracker_state ALTER COLUMN account_id SET NOT NULL');
  await db.query('CREATE UNIQUE INDEX IF NOT EXISTS tracker_state_account_id_idx ON tracker_state (account_id)');
  const stateForeignKey = await db.query(`SELECT 1 FROM pg_constraint
    WHERE conname = 'tracker_state_account_id_fkey'
      AND conrelid = 'tracker_state'::regclass`);
  if (!stateForeignKey.rows.length) {
    await db.query(`ALTER TABLE tracker_state ADD CONSTRAINT tracker_state_account_id_fkey
      FOREIGN KEY (account_id) REFERENCES tracker_account(id)`);
  }
}

export async function readTracker(db, accountId) {
  const result = await db.query('SELECT version, data FROM tracker_state WHERE account_id = $1', [accountId]);
  if (result.rows.length === 0) return { version: 0, data: null };
  return { version: result.rows[0].version, data: trackerSchema.parse(result.rows[0].data) };
}

export async function saveTracker(db, accountId, version, data) {
  const serialized = JSON.stringify(trackerSchema.parse(data));
  const result = version === 0
    ? await db.query(
      'INSERT INTO tracker_state (account_id, version, data) VALUES ($1, 1, $2::jsonb) ON CONFLICT (account_id) DO NOTHING RETURNING version',
      [accountId, serialized]
    )
    : await db.query(
      'UPDATE tracker_state SET data = $1::jsonb, version = version + 1 WHERE account_id = $2 AND version = $3 RETURNING version',
      [serialized, accountId, version]
    );
  return result.rows[0]?.version ?? null;
}
