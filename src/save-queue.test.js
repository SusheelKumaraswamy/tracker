import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createSaveQueue } from './save-queue.js';

test('serializes overlapping edits and saves the latest data with the new version', async () => {
  const calls = [];
  let releaseFirst;
  let firstStarted;
  let allSaved;
  const started = new Promise((resolve) => { firstStarted = resolve; });
  const finished = new Promise((resolve) => { allSaved = resolve; });
  const queue = createSaveQueue({
    version: 0,
    savedData: null,
    delay: 0,
    onStatus: (status) => { if (status === 'saved') allSaved(); },
    save: async (data, version) => {
      calls.push({ data, version });
      if (calls.length === 1) {
        firstStarted();
        return new Promise((resolve) => { releaseFirst = resolve; });
      }
      return version + 1;
    },
  });
  queue.schedule({ value: 1 });
  await started;
  queue.schedule({ value: 2 });
  releaseFirst(1);
  await finished;
  assert.deepEqual(calls, [
    { data: { value: 1 }, version: 0 },
    { data: { value: 2 }, version: 1 },
  ]);
  queue.dispose();
});

test('keeps unsaved edits after failure and retries the latest version', async () => {
  const calls = [];
  let failed;
  let completed;
  const errorSeen = new Promise((resolve) => { failed = resolve; });
  const saved = new Promise((resolve) => { completed = resolve; });
  const queue = createSaveQueue({
    version: 4,
    savedData: { value: 0 },
    delay: 0,
    onStatus: (status) => {
      if (status === 'error') failed();
      if (status === 'saved') completed();
    },
    save: async (data, version) => {
      calls.push({ data, version });
      if (calls.length === 1) throw new Error('Database offline');
      return version + 1;
    },
  });
  queue.schedule({ value: 1 });
  await errorSeen;
  queue.schedule({ value: 2 });
  queue.retry();
  await saved;
  assert.deepEqual(calls, [
    { data: { value: 1 }, version: 4 },
    { data: { value: 2 }, version: 4 },
  ]);
  queue.dispose();
});

test('stops automatic saves after a version conflict', async () => {
  let calls = 0;
  let conflicted;
  const conflictSeen = new Promise((resolve) => { conflicted = resolve; });
  const queue = createSaveQueue({
    version: 2,
    savedData: { value: 0 },
    delay: 0,
    onStatus: (status) => { if (status === 'conflict') conflicted(); },
    save: async () => {
      calls += 1;
      const error = new Error('Changed elsewhere');
      error.conflict = true;
      throw error;
    },
  });
  queue.schedule({ value: 1 });
  await conflictSeen;
  queue.schedule({ value: 2 });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(calls, 1);
  queue.dispose();
});
