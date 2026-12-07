#!/usr/bin/env node
// Invoked by the VPS system timer via docker exec. Does not need sessions, keys, members or an intact ledger to reap.
import { DatabaseSync } from 'node:sqlite';
import { runnerEnv, runnerService } from './hq-runner.mjs';
const db = new DatabaseSync(process.env.DB || '/data/gallery.db');
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
try {
  const { deleted, failed } = await runnerService({ db, config: runnerEnv() }).reap();
  console.log(`runner-reaper: ${deleted.length} deleted, ${failed.length} failed`);
  if (failed.length) process.exitCode = 1;
} catch {
  console.error('runner-reaper: failed; no provider response or credentials logged');
  process.exitCode = 1;
} finally { db.close(); }
