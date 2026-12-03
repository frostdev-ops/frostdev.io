// The owner's decisions on Kiln's request list, made in HQ (/hq#requests, docs/hq.md, Requests): approve, decline or
// "later" on a request card, kept here until the owner's PC has written them into REQUESTS.md (ops/requests-apply.mjs).
// The list itself stays a file on the PC: HQ never edits it. A decision waits in the gallery's database, shown on its
// card; the PC fetches the waiting ones over ssh (`docker exec glaze-gallery node request-decisions.mjs --pending`, the
// CLI below; no HTTP route, no secret), writes them into the file and acknowledges each one it wrote (`--ack`), or reports
// one it could not place (`--fail`).
//
// A custom note ("approve but for 32.17", "ask X first") travels the same way: the PC writes it in front of the entry as
// [OWNER NOTE via HQ <time>: <note>] and the entry keeps its status.
//
// A decision is, in turn: waiting (the owner can undo it or change it), being written (the PC has taken it; it can no
// longer be undone from HQ, so the file and HQ never disagree), then applied, failed (the PC couldn't place it: the reason
// shows on the page for a day) or undone. At most one decision per card is open (waiting or being written) at a time.
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

export const DECISIONS = ['approve', 'decline', 'later', 'custom'];
// A custom note's length, in characters (as a textarea's maxlength counts them).
export const NOTE_MAX = 500;
/** A custom note as it is kept: one line (line breaks become spaces), no control characters, trimmed; '' when nothing is left. */
export const cleanNote = (note) => (typeof note === 'string'
  ? note.replace(/\s*(?:\r\n?|[\n\u2028\u2029])\s*/g, ' ').replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, (c) => (c === '\t' ? ' ' : '')).trim() : '');
// The ids requests.mjs gives entries: 10 base64url characters, then -2, -3 … for entries named alike.
export const CARD_ID = /^[A-Za-z0-9_-]{10}(?:-[1-9]\d{0,3})?$/;
// A taken decision the PC hasn't acknowledged within this time is handed out again (the PC was cut off mid-run).
export const CLAIM_LEASE = 5 * 60e3;
// How long a decision the PC couldn't place stays on the page.
export const FAILED_SHOWN = 24 * 3600e3;
// Open decisions at once (all cards): more is refused, a guard on the table's size.
export const OPEN_MAX = 500;
// Why the PC couldn't write a decision (`--fail <seq> <reason>`), as the page says it.
export const FAILURES = {
  'not-found': 'Not written: this request’s entry wasn’t found in REQUESTS.md (it was edited or removed since). Decide again on the updated card.',
  'not-open': 'Not written: the entry was decided in REQUESTS.md in the meantime.',
  unexpected: 'Not written: the entry couldn’t be changed safely. It needs a hand edit.',
};
const SEQ = /^[1-9]\d{0,15}$/;

/** The decisions' store. db: the gallery's DatabaseSync; now(): ms. */
export function requestDecisions({ db, now = () => Date.now() }) {
  db.exec(`CREATE TABLE IF NOT EXISTS request_decisions (seq INTEGER PRIMARY KEY, card TEXT NOT NULL, title TEXT NOT NULL,
      decision TEXT NOT NULL, at INTEGER NOT NULL, email TEXT NOT NULL, applied INTEGER, claimed INTEGER, undone INTEGER,
      failed INTEGER, failure TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '');
    CREATE UNIQUE INDEX IF NOT EXISTS request_decisions_open ON request_decisions (card) WHERE applied IS NULL AND undone IS NULL AND failed IS NULL;
    CREATE INDEX IF NOT EXISTS request_decisions_card ON request_decisions (card, seq);`);
  // a database from before custom notes (the server and the PC's CLI may both get here first: the loser finds it added)
  if (!db.prepare('PRAGMA table_info(request_decisions)').all().some((c) => c.name === 'note')) {
    try { db.exec("ALTER TABLE request_decisions ADD COLUMN note TEXT NOT NULL DEFAULT ''"); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
  }
  const q = Object.fromEntries(Object.entries({
    open: 'SELECT * FROM request_decisions WHERE card = ? AND applied IS NULL AND undone IS NULL AND failed IS NULL',
    openCount: 'SELECT COUNT(*) n FROM request_decisions WHERE applied IS NULL AND undone IS NULL AND failed IS NULL',
    undo: 'UPDATE request_decisions SET undone = ? WHERE seq = ? AND claimed IS NULL AND applied IS NULL AND undone IS NULL AND failed IS NULL',
    insert: 'INSERT INTO request_decisions (card, title, decision, at, email, note) VALUES (?, ?, ?, ?, ?, ?) RETURNING *',
    // each card's latest decision, when it is open or failed in the last day
    shown: `SELECT d.* FROM request_decisions d JOIN (SELECT MAX(seq) seq FROM request_decisions GROUP BY card) l ON l.seq = d.seq
      WHERE (d.applied IS NULL AND d.undone IS NULL AND d.failed IS NULL) OR d.failed > ?`,
    claim: `UPDATE request_decisions SET claimed = ? WHERE applied IS NULL AND undone IS NULL AND failed IS NULL AND (claimed IS NULL OR claimed <= ?)
      RETURNING seq, card, title, decision, at, note`,
    bySeq: 'SELECT * FROM request_decisions WHERE seq = ?',
    ack: 'UPDATE request_decisions SET applied = ? WHERE seq = ? AND applied IS NULL AND undone IS NULL AND failed IS NULL',
    fail: 'UPDATE request_decisions SET failed = ?, failure = ? WHERE seq = ? AND applied IS NULL AND undone IS NULL AND failed IS NULL',
  }).map(([k, s]) => [k, db.prepare(s)]));
  const tx = (fn) => { db.exec('BEGIN IMMEDIATE'); try { const v = fn(); db.exec('COMMIT'); return v; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  /** What the page shows of a decision: { seq, decision, at, by, state: waiting|writing|failed, failure, note } */
  const view = (r) => ({ seq: r.seq, decision: r.decision, at: r.at, by: r.email, ...(r.decision === 'custom' && { note: r.note }),
    state: r.failed ? 'failed' : r.claimed ? 'writing' : 'waiting', ...(r.failed && { failure: FAILURES[r.failure] || FAILURES.unexpected }) });
  const stateOf = (r) => (!r ? 'unknown' : r.applied ? 'applied' : r.undone ? 'undone' : r.failed ? 'failed' : 'open');

  return {
    /**
     * The owner decided: { card, title, decision, email, note } → { value: view } or { status, error }. A waiting decision
     * on the card is replaced (marked undone); one being written can't be. `note` (cleanNote) only with custom.
     */
    decide({ card, title, decision, email, note = '' }) {
      const text = decision === 'custom' ? cleanNote(note) : '';
      if (!CARD_ID.test(card) || !DECISIONS.includes(decision) || (decision === 'custom' ? !text || text.length > NOTE_MAX : note)) return { status: 400, error: 'Invalid decision.' };
      return tx(() => {
        const open = q.open.get(card);
        if (open?.claimed) return { status: 409, error: 'The decision on this request is being written to the list right now. Try again in a minute.' };
        if (open) q.undo.run(now(), open.seq);
        else if (q.openCount.get().n >= OPEN_MAX) return { status: 429, error: 'Too many decisions are waiting to be written. Is the PC’s applier running?' };
        return { value: view(q.insert.get(card, String(title).slice(0, 300), decision, now(), email, text)) };
      });
    },
    /** Undo the card's waiting decision → { value: null } or { status, error }. */
    undo(card) {
      return tx(() => {
        const open = q.open.get(card);
        if (!open) return { status: 404, error: 'There is no decision on this request to undo.' };
        if (open.claimed || q.undo.run(now(), open.seq).changes !== 1) return { status: 409, error: 'Too late to undo: the decision is being written to the list.' };
        return { value: null };
      });
    },
    /** Whether the card has an open decision (waiting or being written). */
    hasOpen: (card) => !!q.open.get(card),
    /** The decisions the page shows, by card: the open ones, and ones the PC couldn't write in the last day. */
    shown() {
      const out = new Map();
      for (const r of q.shown.all(now() - FAILED_SHOWN)) out.set(r.card, { ...view(r), title: r.title });
      return out;
    },
    /** For the PC: the open decisions not taken (or taken longer than CLAIM_LEASE ago), now taken, oldest first. */
    claim: () => tx(() => q.claim.all(now(), now() - CLAIM_LEASE).sort((a, b) => a.seq - b.seq)),
    /** For the PC: these are in the file. → { acked: [seq], refused: [{ seq, state }] } (an applied one counts as acked) */
    ack(seqs) {
      const acked = [], refused = [];
      tx(() => {
        for (const seq of seqs) {
          if (q.ack.run(now(), seq).changes === 1 || stateOf(q.bySeq.get(seq)) === 'applied') acked.push(seq);
          else refused.push({ seq, state: stateOf(q.bySeq.get(seq)) });
        }
      });
      return { acked, refused };
    },
    /** For the PC: this one couldn't be written (reason: a FAILURES key). → { failed: boolean, state } */
    fail(seq, reason) {
      const ok = Object.hasOwn(FAILURES, reason) && q.fail.run(now(), reason, seq).changes === 1;
      return { failed: ok, state: stateOf(q.bySeq.get(seq)) };
    },
  };
}

// ---- the CLI the owner's PC runs in the container, over ssh (ops/requests-apply.mjs) -----------------------------------
//   node request-decisions.mjs --pending             take the waiting decisions: JSON { decisions: [{ seq, card, title, decision, at, note }] }
//   node request-decisions.mjs --ack <seq>...        they are in the file: JSON { acked, refused }
//   node request-decisions.mjs --fail <seq> <reason> it couldn't be written (not-found, not-open, unexpected): JSON { failed, state }
// It prints JSON only: never an email address, the environment or anything else.
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [cmd, ...args] = process.argv.slice(2);
  const usage = () => { console.error('Usage: request-decisions.mjs --pending | --ack <seq>... | --fail <seq> <not-found|not-open|unexpected>'); process.exit(2); };
  const ok = cmd === '--pending' ? !args.length : cmd === '--ack' ? args.length > 0 && args.length <= 500 && args.every((a) => SEQ.test(a))
    : cmd === '--fail' ? args.length === 2 && SEQ.test(args[0]) && Object.hasOwn(FAILURES, args[1]) : false;
  if (!ok) usage();
  const db = new DatabaseSync(process.env.DB || 'gallery.db');
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    const store = requestDecisions({ db });
    const out = cmd === '--pending' ? { decisions: store.claim() } : cmd === '--ack' ? store.ack(args.map(Number)) : store.fail(Number(args[0]), args[1]);
    process.stdout.write(`${JSON.stringify(out)}\n`);
  } finally { db.close(); }
}
