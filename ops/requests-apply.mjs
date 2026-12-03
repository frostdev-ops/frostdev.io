#!/usr/bin/env node
// Writes the owner's decisions from frostdev HQ (/hq#requests: Approve, Decline, Later; docs/hq.md, Requests) into Kiln's
// request list on this PC, /mnt/Dongus/kiln-wave/REQUESTS.md. Each run:
//   1. takes the waiting decisions from the HQ server over the ssh access the sync already uses
//      (`docker exec glaze-gallery node request-decisions.mjs --pending`; no HTTP route, no secret, no env file read);
//   2. writes them into the file (server/requests.mjs, applyDecisions): the entry's waiting tag becomes
//      **[OWNER GO via HQ 12-03 3:40 pm]**, **[DECLINED via HQ …]** or **[LATER via HQ …]**, nothing else changes. The
//      file is read, changed in memory and written to a temporary file beside it, then checked again (same size, time,
//      inode and bytes) right before it is renamed over the list; if someone edited it meanwhile, it starts over (up to 5
//      times). The list is never written in place, so it is never truncated. A decision whose entry isn't there, or was
//      decided in the file meanwhile, is reported (to HQ, which shows why, and to the events log), never guessed. A custom
//      note goes in front as **[OWNER NOTE via HQ 12-03 4:20 pm: <note>]** and the entry keeps its status;
//   3. appends one line per decision to the support session's events log (its wake signal):
//      `<ISO-UTC> HQ DECISION <approve|decline|later>: <title, at most 120 characters>` (a note: `<ISO-UTC> HQ DECISION
//      custom: <title> :: <note>`), and for one it couldn't write
//      `<ISO-UTC> HQ DECISION NOT WRITTEN <decision>: <title> (<why>)`;
//   4. runs the request sync (requests-sync.sh, beside this script) so HQ shows the new state, then acknowledges the
//      decisions it wrote (`--ack`), and only those. One written but not yet acknowledged (the server was out of reach) is
//      kept in a state file and acknowledged next run, without writing or announcing it twice.
//
//   node ops/requests-apply.mjs            one run (what frostdev-requests-apply.service runs, every minute by its timer)
//   node ops/requests-apply.mjs --install  install this script with requests.mjs and requests-sync.sh in
//                                          ~/.local/share/frostdev-hq and its user units, and start the timer
// KILN_REQUESTS_FILE and KILN_REQUESTS_HOST override the list and the ssh host alias (as for requests-sync.sh);
// KILN_REQUESTS_EVENTS the events log; KILN_REQUESTS_STATE the state file.
import { spawnSync } from 'node:child_process';
import { closeSync, copyFileSync, chmodSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync,
  unlinkSync, writeFileSync, writeSync, appendFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// installed, the parser sits beside this script; in the repository it is server/requests.mjs
const parserFile = existsSync(path.join(here, 'requests.mjs')) ? path.join(here, 'requests.mjs') : path.join(here, '..', 'server', 'requests.mjs');
const { applyDecisions } = await import(pathToFileURL(parserFile).href);

export const DEFAULTS = {
  file: '/mnt/Dongus/kiln-wave/REQUESTS.md',
  events: '/mnt/Dongus/kiln-wave/emf/out/discord/triage/events.log',
  host: 'loothing-vps',
};
const VERBS = ['approve', 'decline', 'later', 'custom'];
const CARD_ID = /^[A-Za-z0-9_-]{10}(?:-[1-9]\d{0,3})?$/;
const WHY = { 'not-found': 'its entry is not in REQUESTS.md any more', 'not-open': 'the entry was decided in the file meanwhile',
  unexpected: 'the entry could not be changed safely' };

/** "2026-12-03T20:40:00Z", as the events log writes times. */
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
/** A title for one log line: one line, no control characters, at most 120 characters. */
export const logTitle = (title) => {
  const t = String(title || '(untitled)').replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ').replace(/\s+/g, ' ').trim() || '(untitled)';
  return t.length > 120 ? `${t.slice(0, 119)}…` : t;
};

/** A custom note for one log line: one line, no control characters, at most 500 characters. */
export const logNote = (note) => {
  const t = String(note || '').replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return t.length > 500 ? `${t.slice(0, 499)}…` : t;
};
/** One events log line's words for a decision: "custom: <title> :: <note>" for a note. */
const told = (d) => `${d.decision}: ${logTitle(d.title)}${d.decision === 'custom' ? ` :: ${logNote(d.note)}` : ''}`;

/** A decision as the server sent it, checked, or null. A custom one needs its note. */
const checked = (d) => (d && Number.isSafeInteger(d.seq) && d.seq > 0 && typeof d.card === 'string' && CARD_ID.test(d.card)
  && VERBS.includes(d.decision) && Number.isFinite(d.at) && d.at > 0 && (d.decision !== 'custom' || (typeof d.note === 'string' && d.note.trim()))
  ? { seq: d.seq, card: d.card, decision: d.decision, at: d.at, title: typeof d.title === 'string' ? d.title : '', ...(d.decision === 'custom' && { note: d.note }) } : null);

/** The HQ server's decisions, over ssh into its container. Every argument is a number or a fixed word. */
export function sshRemote(host) {
  const call = (args) => {
    const r = spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=10', '-o', 'LogLevel=ERROR', host,
      `docker exec glaze-gallery node request-decisions.mjs ${args.join(' ')}`], { encoding: 'utf8', timeout: 90e3, maxBuffer: 4 << 20 });
    if (r.status !== 0) throw new Error(`${host}: ${r.error ? r.error.message : `exit ${r.status}`}${r.stderr ? ` (${r.stderr.trim().slice(0, 300)})` : ''}`);
    try { return JSON.parse(r.stdout); } catch { throw new Error(`${host}: the answer wasn't JSON`); }
  };
  const seqs = (list) => { if (!list.every((s) => Number.isSafeInteger(s) && s > 0)) throw new Error('bad decision number'); return list.map(String); };
  return {
    pending: () => call(['--pending']).decisions,
    ack: (list) => call(['--ack', ...seqs(list)]),
    fail: (seq, reason) => { if (!Object.hasOwn(WHY, reason)) throw new Error('bad reason'); return call(['--fail', ...seqs([seq]), reason]); },
  };
}

const readState = (file) => {
  try { const s = JSON.parse(readFileSync(file, 'utf8')); return s && typeof s.written === 'object' && s.written ? s : { written: {} }; } catch { return { written: {} }; }
};
const saveState = (file, state) => {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(state)}\n`);
  renameSync(tmp, file);
};

/**
 * Writes `decisions` into `file` and returns { results, wrote }. The file is replaced only by a rename of a complete copy,
 * and only when it is exactly as it was read (size, time, inode, bytes) just before the rename; otherwise it is read and
 * changed again, up to `tries` times (then it throws, and the decisions stay with the server for the next run).
 * `beforeRename(attempt)` is the tests' way in to edit the file at the worst moment.
 */
export async function writeDecisions(file, decisions, { tries = 5, beforeRename = null, pause = (n) => sleep(150 * n) } = {}) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    const st = statSync(file);
    if (!st.isFile()) throw new Error(`${file} is not a regular file`);
    const bytes = readFileSync(file);
    const st2 = statSync(file);
    if (st2.mtimeMs !== st.mtimeMs || st2.size !== st.size || st2.ino !== st.ino || bytes.length !== st.size) { await pause(attempt); continue; }
    const text = bytes.toString('utf8');
    if (!Buffer.from(text, 'utf8').equals(bytes)) throw new Error(`${file} is not UTF-8 text; not touching it`);
    const { text: next, results } = applyDecisions(text, decisions, { modified: st.mtimeMs });
    if (!results.some((r) => r.outcome === 'applied')) return { results, wrote: false };
    // only first lines changed: the same lines, and never less than the tags it took out
    if (next.split('\n').length !== text.split('\n').length || !next.length) throw new Error('the change would not keep the list whole; not writing');
    const tmp = path.join(path.dirname(file), `.${path.basename(file)}.hq-${process.pid}-${attempt}.tmp`);
    const fd = openSync(tmp, 'wx', st.mode & 0o777);
    try { writeSync(fd, next); fsyncSync(fd); } finally { closeSync(fd); }
    try {
      await beforeRename?.(attempt);
      const now = statSync(file);
      if (now.mtimeMs !== st.mtimeMs || now.size !== st.size || now.ino !== st.ino || !readFileSync(file).equals(bytes)) {
        unlinkSync(tmp);
        await pause(attempt);
        continue;
      }
      renameSync(tmp, file);
    } catch (e) { rmSync(tmp, { force: true }); throw e; }
    return { results, wrote: true };
  }
  throw new Error(`${file} kept changing while the decisions were being written; trying again next run`);
}

/** Runs `requests-sync.sh` beside this script (or KILN_REQUESTS_SYNC); false when it failed. */
export function runSync() {
  const script = process.env.KILN_REQUESTS_SYNC || path.join(here, 'requests-sync.sh');
  const r = spawnSync(script, [], { encoding: 'utf8', timeout: 120e3, stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.status !== 0) throw new Error(`the request sync failed: ${r.error ? r.error.message : (r.stderr || '').trim().slice(0, 300) || `exit ${r.status}`}`);
  return true;
}

/**
 * One run. remote: { pending(), ack(seqs), fail(seq, reason) }; sync(): the request sync. → a summary
 * { applied, failed, acked } (numbers of decisions).
 */
export async function run({ file = DEFAULTS.file, events = DEFAULTS.events, stateFile, remote, sync = runSync, now = Date.now,
  log = console.log, warn = console.error, write = {} } = {}) {
  const state = readState(stateFile);
  const line = (text) => `${iso(now())} ${text}\n`;
  const announce = (entries) => { if (entries.length) appendFileSync(events, entries.map((d) => line(`HQ DECISION ${told(d)}`)).join('')); };
  const ackWritten = () => {
    const seqs = Object.keys(state.written).map(Number);
    if (!seqs.length) return 0;
    const out = remote.ack(seqs);
    for (const seq of out.acked || []) delete state.written[seq];
    for (const { seq, state: was } of out.refused || []) {
      // written into the file, but HQ no longer has it as open: say so, the file and HQ disagree
      warn(`requests-apply: decision ${seq} (${state.written[seq]?.decision}: ${logTitle(state.written[seq]?.title)}) is in REQUESTS.md but HQ has it ${was}; check the entry by hand`);
      delete state.written[seq];
    }
    saveState(stateFile, state);
    return (out.acked || []).length;
  };

  // an earlier run's decisions: announced if that run stopped before it could, then acknowledged
  const unlogged = Object.values(state.written).filter((w) => !w.logged);
  if (unlogged.length) { announce(unlogged); for (const w of unlogged) w.logged = true; saveState(stateFile, state); }
  let acked = ackWritten();

  const taken = (remote.pending() || []).map(checked);
  if (taken.some((d) => !d)) warn('requests-apply: HQ sent a decision this script does not understand; skipped');
  const decisions = taken.filter((d) => d && !state.written[d.seq]);
  if (!decisions.length) return { applied: 0, failed: 0, acked };

  const { results, wrote } = await writeDecisions(file, decisions, write);
  const bySeq = new Map(decisions.map((d) => [d.seq, d]));
  const done = results.filter((r) => r.outcome === 'applied' || r.outcome === 'already');
  for (const r of done) {
    const d = bySeq.get(r.seq);
    state.written[r.seq] = { decision: d.decision, title: r.title || d.title, card: d.card, at: d.at, ...(d.note && { note: d.note }), logged: false };
  }
  if (done.length) saveState(stateFile, state);
  // the support session's wake signal, once per decision
  announce(done.map((r) => state.written[r.seq]));
  for (const r of done) state.written[r.seq].logged = true;
  if (done.length) saveState(stateFile, state);

  const failed = results.filter((r) => !done.includes(r));
  if (failed.length) {
    appendFileSync(events, failed.map((r) => {
      const d = bySeq.get(r.seq);
      return line(`HQ DECISION NOT WRITTEN ${d.decision}: ${logTitle(r.title || d.title)} (${WHY[r.outcome] || WHY.unexpected})`);
    }).join(''));
  }
  for (const r of failed) {
    const d = bySeq.get(r.seq);
    warn(`requests-apply: decision ${r.seq} (${d.decision}: ${logTitle(r.title || d.title)}) not written: ${WHY[r.outcome] || WHY.unexpected}`);
    try { remote.fail(r.seq, Object.hasOwn(WHY, r.outcome) ? r.outcome : 'unexpected'); } catch (e) { warn(`requests-apply: couldn't tell HQ: ${e.message}`); }
  }

  if (wrote) {
    log(`requests-apply: wrote ${done.length} decision${done.length === 1 ? '' : 's'} into ${file}`);
    try { sync(); } catch (e) { warn(`requests-apply: ${e.message} (the path unit syncs it too)`); }
  }
  acked += ackWritten();
  return { applied: done.length, failed: failed.length, acked };
}

/** One run at a time: a lock directory, taken over when it is older than 10 minutes (a run that died). */
function locked(dir, fn) {
  const lock = path.join(dir, 'requests-apply.lock');
  mkdirSync(dir, { recursive: true });
  try { mkdirSync(lock); } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    let old = false;
    try { old = Date.now() - statSync(lock).mtimeMs > 10 * 60e3; } catch { /* just released */ }
    if (!old) { console.log('requests-apply: another run is going on'); return Promise.resolve(); }
    rmSync(lock, { recursive: true, force: true });
    mkdirSync(lock);
  }
  return Promise.resolve().then(fn).finally(() => rmSync(lock, { recursive: true, force: true }));
}

function install() {
  const share = path.join(os.homedir(), '.local/share/frostdev-hq');
  const units = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'systemd/user');
  mkdirSync(share, { recursive: true }); mkdirSync(units, { recursive: true });
  const put = (from, to, mode) => { copyFileSync(from, `${to}.new`); chmodSync(`${to}.new`, mode); renameSync(`${to}.new`, to); };
  put(fileURLToPath(import.meta.url), path.join(share, 'requests-apply.mjs'), 0o755);
  put(parserFile, path.join(share, 'requests.mjs'), 0o644);
  put(path.join(here, 'requests-sync.sh'), path.join(share, 'requests-sync.sh'), 0o755);
  for (const kind of ['service', 'timer']) put(path.join(here, `frostdev-requests-apply.${kind}`), path.join(units, `frostdev-requests-apply.${kind}`), 0o644);
  for (const args of [['daemon-reload'], ['enable', '--now', 'frostdev-requests-apply.timer']]) {
    const r = spawnSync('systemctl', ['--user', ...args], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`systemctl --user ${args.join(' ')} failed`);
  }
  console.log(`requests-apply: installed in ${share}; frostdev-requests-apply.timer runs it every minute`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  try {
    if (args[0] === '--install' && args.length === 1) install();
    else if (args.length) { console.error(`Usage: ${path.basename(process.argv[1])} [--install]`); process.exit(2); }
    else {
      const stateDir = path.join(process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local/state'), 'frostdev-hq');
      const file = process.env.KILN_REQUESTS_FILE || DEFAULTS.file;
      await locked(stateDir, () => run({
        file,
        events: process.env.KILN_REQUESTS_EVENTS || DEFAULTS.events,
        stateFile: process.env.KILN_REQUESTS_STATE || path.join(stateDir, 'requests-apply.json'),
        remote: sshRemote(process.env.KILN_REQUESTS_HOST || DEFAULTS.host),
        // another copy of the list is never uploaded over HQ's, unless KILN_REQUESTS_SYNC names the sync to run
        sync: file === DEFAULTS.file || process.env.KILN_REQUESTS_SYNC ? runSync : () => console.log(`requests-apply: ${file} is not the real list; not syncing it`),
      }));
    }
  } catch (e) {
    console.error(`requests-apply: ${e.message}`);
    process.exit(1);
  }
}
