// Kiln's request list for HQ's Requests view (/hq#requests, docs/hq.md). The list is a hand-kept markdown file on the
// owner's PC (/mnt/Dongus/kiln-wave/REQUESTS.md); ops/requests-sync.sh copies it to STATS_DIR/requests/ whenever it
// changes. It names players, Discord message ids and internal notes, so it is served only behind HQ's sign-in, like the
// statistics files, and never under a public path.
//
// The file has no fixed format, so this reads it by its habits and keeps everything it cannot place:
//   - group sections ("Waiting for the owner", "Picked by the owner", "Done", and the bullets above them): every top-level
//     bullet is a request; a sub-bullet that starts with its own [TAG] is a request too; other indented lines continue
//     the one above; a plain paragraph is a note (status "other");
//   - topic sections ("## 12-01 1:02 pm: who (where): title", "## [DONE …] title — PICKED UP …"): the heading is one
//     request and its lines are its text, except a bullet or paragraph that starts with a [TAG] or "(<date>, …)", which
//     is a request of its own;
//   - log sections (the owner's answers and decisions): the heading and its plain lines are one "other" card; a bullet or
//     paragraph that starts with a [TAG] or "(<date>, …)" is a request of its own.
// Nothing is dropped: an entry whose status words are unknown is "other", with its raw text.
// The page shows every string as text (textContent); nothing here is HTML.
import crypto from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

export const STATUSES = {
  waiting: 'Waiting for the owner',
  picked: 'Owner OK / picked up',
  done: 'Done / shipped',
  declined: 'Declined / not now',
  other: 'Other',
};

// Status words, the earliest in a tag or heading wins ("[DONE …] [OWNER GO …]" is done; "NEED OWNER OK" is waiting).
const WORDS = [
  ['declined', /\b(?:CLOSED|DECLINED|DROPPED|REJECTED)\b|\bnot planned\b|\blater, maybe\b|\bNO for now\b|\bnot now\b/gi],
  ['done', /\b(?:DONE|FIXED|SHIPPED|PUBLISHED|MERGED|COVERED)\b/gi],
  ['waiting', /\bNEED OWNER OK\b|\bOWNER CALL\b|\bOWNER:|\bPROPOSED\b|\bowner picks\b|\bowner to pick\b|\bowner decides\b|\bwaiting for (?:the )?owner\b|\bNEW, owner\b/gi],
  ['picked', /\bOWNER[ -](?:OK|GO|YES|PICK|RULE|ORDER)\b|\bHTR PICK\b|\bPICKED\b|\bAPPROVED\b|\bQUEUED\b|\bPRIORITY\b|\bBLOCKED\b|\bstanding go\b|\bsent to work-|\bhanded to\b|\bPASSED to\b|\blanes? [a-z0-9]+(?:-[a-z0-9]+)+|\b3\d\.\d{1,2} target\b/gi],
];
// In a request's own text (no tag), only clear phrases count, and the last one wins: notes are appended as things move.
const BODY_WORDS = [
  ['declined', /\bCLOSED\b|\bDROPPED\b|\bnot planned\b|\blater, maybe\b/g],
  ['done', /\bshipped (?:in|with)\b|\bPUBLISHED\b|\bpublished \d|\bCOVERED by\b|\bDONE in\b/g],
  ['waiting', /\bwaiting for (?:the )?owner|\bowner (?:picks|decides)\b|\bowner to pick\b|\bowner'?s pick\b|\bNEED OWNER OK\b/gi],
  ['picked', /\bsent to work-|\bhanded to work-|\bPASSED to\b|\bPICKED\b|\bOWNER (?:OK|GO|YES)\b|\bstanding go\b|\bapproved\b|\blanes? [a-z0-9]+(?:-[a-z0-9]+)+/gi],
];
// Lane codes of the 11-28 backlog plan: "[A4 map-color-162 · …]", "[B0-B6 admin …]", "[LL ll-api2 · …]".
const LANE_CODE = /^(?:[A-Z]\d+(?:-[A-Z]?\d+)?|LL) ([a-z0-9][a-z0-9-]*)/;
const LANE = /\blanes? ([a-z0-9]+(?:-[a-z0-9]+)+)/;
const KILN_VERSION = /(?:\b0\.2\.0-)?\bdev\.3\d(?:\.\d+)?\b|(?<![\w.])3\d\.\d{1,2}(?![\w.]*\d)/;
const PRODUCT_VERSION = /\b(Kilnwarden|Flamebound Ledger|Ledger|More Flame Altars|MFA|Auto Loot|Busy Hands|Kindred Flame|Living Legends|Dressed to Kill|Kiln) (\d+\.\d+(?:\.\d+|\.x)?)\b/;
const ANY_VERSION = /(?<![\w.])\d+\.\d+\.\d+(?![\w.]*\d)/;
// Dates are written 11-29, 2026-11-29, "12-01 1:02 pm"; two-digit months only, so "rows 9-12" is not a date.
const DATE = /(?<![\w.#/-])(?:(20\d\d)-)?(0[1-9]|1[0-2])-([0-3]\d)(?![\w/-])(?:,?\s+~?(\d{1,2}):(\d{2})\s*([ap]m)\b)?/i;
const ISSUE = /\b(?:kiln#|GH #|kiln PR #)(\d{1,5})\b/g;
const WHERE = [
  ['github', /\bkiln#\d+|\bGH #\d+|\bGitHub\b|github\.com|\bPR #\d+|\bRyrinsRealm\/|\bissuecomment\b/i],
  ['discord', /#(?:general|mod-dev|support|suggestions|claude|bug-reports|mod-requests|showcase|help)\b|discord\.com|\bDiscord\b/],
  ['nexus', /\bNexus(?: Mods)? \d{1,5}(?!\d)|nexusmods\.com/],
];
const INTERNAL = /^(?:work-[a-z0-9]{2,4}|Sol|Codex|support|owner|OWNER|gel-[a-z-]+|lane|study)$/;
const NOT_A_NAME = /^(?:from|same|native|our|the|a|an|terminal|BUG|IDEA|COSMETIC|study|via|see|and|or|also|today|e\.g\.|draft|comment|filed|answered|acked|asked|told|sent|report|PR|API|post|thread|issue|screenshot|his|her|their|not|no|yes)$/i;
const LOG_HEADING = /OWNER DECISIONS|OWNER PICKS|OWNER ORDERS?\b|Owner's answers/i;
const GROUPS = [[/^Waiting for the owner/i, 'waiting'], [/^Picked by the owner/i, 'picked'], [/^Done\b/i, 'done']];

const flat = (s) => s.replace(/\s+/g, ' ').trim();
const plainText = (s) => flat(s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\[([^\[\]]*)\]\((https?:[^)\s\[\]]+)\)/g, '$1'));
const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…`);

/** The tags at the start of a line ("**[A] [B]** rest" → { tags: ['A', 'B'], rest, openBold }). */
function leadingTags(line) {
  let s = line.trim(), openBold = false;
  const tags = [];
  for (;;) {
    const m = /^(\*\*)?\s*\[([^\]]*)\](?!\()\s*(\*\*)?\s*/.exec(s);
    if (!m) break;
    tags.push(flat(m[2]));
    if (m[1] && !m[3]) openBold = true;
    if (m[3] && openBold) openBold = false;
    else if (m[3] && !m[1]) openBold = false;
    s = s.slice(m[0].length);
  }
  return { tags, rest: s, openBold };
}

/** The earliest status word in `text` per `table`, or null. */
function earliest(text, table) {
  let best = null;
  for (const [key, re] of table) {
    re.lastIndex = 0;
    const m = re.exec(text);
    if (m && (!best || m.index < best.index)) best = { key, index: m.index };
  }
  return best;
}
function latest(text, table) {
  let best = null;
  for (const [key, re] of table) {
    re.lastIndex = 0;
    for (let m; (m = re.exec(text));) if (!best || m.index >= best.index) best = { key, index: m.index };
  }
  return best;
}
const tagStatus = (tag) => (LANE_CODE.test(tag) ? 'picked' : earliest(tag, WORDS)?.key || null);

/** A date in `s` as { date: 'YYYY-MM-DD', at: ms, text } with the year guessed from `ref` (the file's own time). */
function findDate(s, ref) {
  const m = DATE.exec(s || '');
  if (!m) return null;
  const refDate = new Date(ref);
  let year = Number(m[1]) || refDate.getUTCFullYear();
  const month = Number(m[2]), day = Number(m[3]);
  if (day < 1 || day > 31) return null;
  if (!m[1] && month > refDate.getUTCMonth() + 2) year -= 1;
  let hour = 12, minute = 0;
  if (m[4]) { hour = Number(m[4]) % 12 + (m[6].toLowerCase() === 'pm' ? 12 : 0); minute = Number(m[5]); }
  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  // the owner's clock: US Eastern, five hours behind UTC in November and December
  return { date, at: Date.UTC(year, month - 1, day, hour + 5, minute), timed: !!m[4] };
}

/** Who asked, from a "(Name, #channel id, date)" style parenthetical; null when the parenthetical isn't one. */
function personOf(paren) {
  const parts = paren.split(/[,;]/).map((p) => p.trim()).filter(Boolean);
  const marked = WHERE.some(([, re]) => re.test(paren)) || DATE.test(paren) || /\bvia\b/.test(paren);
  if (!marked) return null;
  // names come first: "(Name, #channel id, date)"; a leading date may come before them ("(12-02, Nyssara)")
  const cleaned = parts.map((part) => flat(part.replace(DATE, ' ').replace(/\bvia\b.*$/, '').replace(/\[[^\[\]]*\]\([^)\[\]]*\)/g, ' ').replace(/^~?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i, '')))
    .find(Boolean);
  if (!cleaned) return null;
  const first = cleaned.split(' ')[0];
  if (cleaned.split(' ').length > 2 && !/^[\w.-]+ #/.test(cleaned)) return null;
  if (!/^[A-Za-z][\w.-]{1,31}$/.test(first) || NOT_A_NAME.test(first) || WHERE.some(([, re]) => re.test(cleaned.split(' ').slice(0, 2).join(' ')) && re.test(first))) return null;
  return first === 'OWNER' ? 'owner' : first;
}

/** Where it was asked: { kind: github|discord|nexus|internal|'', label } from the text around the asker. */
function whereOf(text, who) {
  let best = null;
  for (const [kind, re] of WHERE) {
    const m = re.exec(text);
    if (m && (!best || m.index < best.index)) best = { kind, index: m.index, hit: m[0] };
  }
  if (!best) return who && INTERNAL.test(who) ? { kind: 'internal', label: 'Internal' } : { kind: '', label: '' };
  if (best.kind === 'github') {
    const issue = /\b(?:kiln#|GH #|PR #)(\d+)/.exec(text);
    return { kind: 'github', label: issue ? `GitHub #${issue[1]}` : 'GitHub' };
  }
  if (best.kind === 'discord') return { kind: 'discord', label: best.hit.startsWith('#') ? `Discord ${best.hit}` : 'Discord' };
  return { kind: 'nexus', label: best.hit.startsWith('Nexus') ? best.hit.replace(/^Nexus(?: Mods)?/, 'Nexus') : 'Nexus' };
}

/** A short title from free text: the first bold phrase, else the first clause. */
function titleOf(text) {
  const bold = /\*\*([^*]{4,}?)\*\*/.exec(text);
  if (bold && bold.index < 700 && !/^\[/.test(bold[1].trim())) return clip(plainText(bold[1]), 140);
  const plain = plainText(text).replace(/^\((.*)\)$/s, '$1');
  const cut = /^(.{20,}?)(?:[.;](?:\s|$)|:\s|\s\()/.exec(plain);
  return clip(cut ? cut[1] : plain, 140);
}

/** Lane and version for the chip, from the text that set the status. */
function detailOf(key, text) {
  const out = {};
  const code = LANE_CODE.exec(text);
  const lane = code ? code[1] : LANE.exec(text)?.[1];
  if (lane && key === 'picked') out.lane = lane;
  const kiln = KILN_VERSION.exec(text)?.[0];
  const product = PRODUCT_VERSION.exec(text);
  const version = kiln ? kiln.replace(/^0\.2\.0-/, '') : product ? `${product[1]} ${product[2]}` : key === 'done' ? ANY_VERSION.exec(text)?.[0] : '';
  if (version && (key === 'picked' || key === 'done')) out.version = version;
  return out;
}

/**
 * Parses the list. `modified` (ms) is the file's time, used to guess the year of "12-01" dates.
 * Returns { intro, entries: [{ id, line, section, title, who, where, date, at, status, statusLabel, lane, version, tags,
 * issues, text }], counts }, newest first.
 */
export function parseRequests(markdown, { modified = Date.now() } = {}) {
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
  const entries = [];
  const intro = [];
  let section = { kind: 'group', name: '', fallback: 'waiting' }, current = null, sectionCard = null, seenContent = false, fence = null;

  const open = (line, kind, firstLine, extra = {}) => {
    current = { line, kind, section: section.name, fallback: section.fallback, lines: [firstLine], ...extra };
    entries.push(current);
    return current;
  };
  // a line in a topic or log section that starts a request of its own
  const startsOwn = (text) => /^(?:\*\*)?\s*\[[^\]]*\](?!\()/.test(text) || (/^\(/.test(text) && DATE.test(text.slice(0, 24)) && /^\((?:\d{4}-)?\d{2}-\d{2}/.test(text));

  lines.forEach((raw, i) => {
    const n = i + 1;
    // Pasted examples belong to the current card, not to the document's headings or request bullets.
    const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(raw);
    if (fence) {
      current.lines.push(raw);
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      return;
    }
    if (marker) {
      if (current) current.lines.push(raw);
      else open(n, 'note', raw);
      fence = marker[1];
      return;
    }
    if (/^#\s/.test(raw)) return; // the document title
    const h = /^##\s+(.*)$/.exec(raw);
    if (h) {
      const name = h[1].trim();
      const group = GROUPS.find(([re]) => re.test(name));
      if (group) { section = { kind: 'group', name, fallback: group[1] }; current = null; sectionCard = null; return; }
      if (LOG_HEADING.test(name)) {
        section = { kind: 'log', name, fallback: 'other' };
        sectionCard = open(n, 'log', '', { heading: name });
        return;
      }
      section = { kind: 'topic', name, fallback: 'waiting' };
      sectionCard = open(n, 'topic', '', { heading: name });
      return;
    }
    if (!raw.trim()) { if (current) current.lines.push(''); return; }
    const bullet = /^- (.*)$/.exec(raw);
    const sub = /^\s+- (.*)$/.exec(raw);
    const indented = /^\s/.test(raw);
    if (section.kind === 'group') {
      if (!seenContent && !section.name && !bullet) { intro.push(raw.trim()); return; }
      seenContent = true;
      if (bullet) return void open(n, 'bullet', bullet[1]);
      if (sub && startsOwn(sub[1])) return void open(n, 'bullet', sub[1], { nested: true });
      if (indented && current) return void current.lines.push(raw.trim());
      // a plain paragraph: a note, unless it continues one
      if (current && current.kind === 'note' && entries.at(-1) === current && current.lines.at(-1) !== '') return void current.lines.push(raw.trim());
      return void open(n, 'note', raw.trim());
    }
    // topic and log sections
    const text = bullet ? bullet[1] : raw.trim();
    if (!indented && startsOwn(text)) return void open(n, 'bullet', text);
    if (sub && startsOwn(sub[1])) return void open(n, 'bullet', sub[1], { nested: true });
    if (indented && current) return void current.lines.push(raw.trim());
    // a plain line belongs to the section's own card
    current = sectionCard;
    sectionCard.lines.push(bullet ? `- ${text}` : text);
  });

  const seen = new Map();
  const out = entries.map((e) => build(e, modified)).filter(Boolean).map((e) => {
    const base = crypto.createHash('sha256').update(`${e.section}\n${e.firstLine}`).digest('base64url').slice(0, 10);
    const k = (seen.get(base) || 0) + 1;
    seen.set(base, k);
    const { firstLine, ...rest } = e;
    return { id: k > 1 ? `${base}-${k}` : base, ...rest };
  });
  out.sort((a, b) => (b.at ?? -Infinity) - (a.at ?? -Infinity) || b.line - a.line);
  const counts = Object.fromEntries(Object.keys(STATUSES).map((k) => [k, 0]));
  for (const e of out) counts[e.status]++;
  return { intro: flat(intro.join(' ')), entries: out, counts };
}

function build(e, modified) {
  const body = e.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  let tags = [], title = '', who = null, meta = '', dateInfo = null, statusText = '', key = null;
  if (e.kind === 'topic' || e.kind === 'log') {
    const lead = leadingTags(e.heading);
    tags = lead.tags;
    let rest = lead.rest;
    // a status written after the title: " — PICKED UP …", ": APPROVED by the owner …"
    const suffix = e.kind === 'topic' && /(?:\s+—\s+|:\s+)((?:PICKED|APPROVED|NEED OWNER|OWNER|DONE|CLOSED|DECLINED|DROPPED|\d+\.\d+ target|mod works around).*)$/.exec(rest);
    if (suffix) { tags = [...tags, suffix[1]]; rest = rest.slice(0, suffix.index); }
    const dated = /^((?:\d{4}-)?\d{2}-\d{2}(?:\s+~?\d{1,2}:\d{2}\s*(?:am|pm))?(?:\s+\([^)]*\))?):\s+/i.exec(rest);
    if (dated) { dateInfo = findDate(dated[1], modified); rest = rest.slice(dated[0].length); }
    const asked = /^(.+?) \(([^)]*)\):\s+(.+)$/.exec(rest);
    const issueFirst = /^(\S+) ((?:GH |kiln)#\d+):\s+(.+)$/.exec(rest);
    // "who (where): what", where who is one word ("HadToRegister item 4" too), an issue, or BUG/IDEA
    if (asked && (!/\s/.test(asked[1].replace(/ item \d+$/, '')) || /^(?:BUG|IDEA)\b/.test(asked[1]))) {
      const [, a, paren, t] = asked;
      meta = `${a} (${paren})`;
      if (/^(?:kiln#|GH #)\d+$/.test(a)) { who = personOf(`${paren}, GitHub`) || paren.split(',')[0].trim(); title = `${a}: ${t}`; }
      else if (/^(?:BUG|IDEA)\b/.test(a)) { who = personOf(`${paren}`); title = /^BUG/.test(a) ? `Bug: ${t}` : t; }
      else { [who, title] = [a.replace(/ (item \d+)$/, ''), / item \d+$/.test(a) ? `${a.split(' ').slice(1).join(' ')}: ${t}` : t]; }
      dateInfo ||= findDate(paren, modified);
    } else if (issueFirst) {
      [, who, , title] = issueFirst; meta = rest; title = `${issueFirst[2]}: ${title}`;
    } else {
      title = rest;
      const tail = /\s*\(([^()]*)\)\s*$/.exec(rest);
      if (tail && /[,;]/.test(tail[1])) { who = personOf(tail[1]); meta = tail[1]; if (who || DATE.test(tail[1])) title = rest.slice(0, tail.index); dateInfo ||= findDate(tail[1], modified); }
      else meta = rest;
    }
    title = e.kind === 'log' ? plainText(e.heading) : clip(plainText(title), 160) || plainText(e.heading);
    if (e.kind === 'log') key = 'other';
    else {
      const at = tags.findIndex((t) => tagStatus(t));
      key = at >= 0 ? tagStatus(tags[at]) : tags.length ? 'other' : null;
      statusText = at >= 0 ? tags[at] : tags.join(' · ');
    }
  } else if (e.kind === 'note') {
    title = titleOf(body);
    key = 'other';
    meta = body.slice(0, 300);
  } else {
    const first = e.lines.join(' ');
    const lead = leadingTags(first);
    tags = lead.tags;
    let rest = lead.rest;
    if (lead.openBold) rest = `**${rest}`;
    const restFlat = flat(rest);
    // "2026-11-28 · who (where) · area · what"
    const dots = /^(?:\*\*)?((?:\d{4}-)?\d{2}-\d{2}[^·]{0,24})·\s*([^·]+?)\s*·\s*(.+)$/.exec(restFlat);
    // "(12-01 12:29 am, who, #channel …) what" and "2026-11-30 9:40 pm (who, …): what"
    const paren = /^(?:((?:\d{4}-)?\d{2}-\d{2}[^(]{0,16})\s*)?\(([^)]*)\):?\s*(.*)$/.exec(restFlat);
    // "GitHub kiln#116 (Fuzen777): what"
    const issueFirst = /^(?:GitHub )?((?:kiln#|GH #)\d+) \(([A-Za-z][\w.-]{1,31})[^)]*\):\s*(.*)$/.exec(restFlat);
    if (issueFirst) {
      [, meta, who] = issueFirst;
      title = `${issueFirst[1]}: ${titleOf(issueFirst[3])}`;
    } else if (dots) {
      dateInfo = findDate(dots[1], modified);
      const whoPart = dots[2];
      who = /^[A-Za-z][\w.-]{1,31}/.exec(whoPart)?.[0] || null;
      if (who && NOT_A_NAME.test(who)) who = null;
      meta = whoPart;
      const parts = dots[3].split(/\s+·\s+/);
      const what = parts.find((p, i) => i === parts.length - 1 || (p.length > 30 && !/^\*\*(?:BUG|COSMETIC)\b[^*]*\*\*$/.test(p))) || dots[3];
      if (parts.length > 1) meta += ` · ${parts.slice(0, parts.indexOf(what)).join(' · ')}`;
      title = titleOf(what.replace(/^owner:\s*"[^"]*"\.?\s*/i, ''));
    } else if (paren && (paren[1] || DATE.test(paren[2]))) {
      dateInfo = findDate(paren[1] || paren[2], modified);
      meta = paren[2];
      const parts = paren[2].split(/[,;]/).map((p) => p.trim());
      who = parts.map((p) => flat(p.replace(DATE, ' '))).find((p) => /^[A-Za-z][\w.-]{1,31}$/.test(p) && !NOT_A_NAME.test(p)) || null;
      title = titleOf(paren[3] || restFlat);
      // "12-02 WindmillPunch (#suggestions 1577873189554491413): what"
      const named = paren[1] && /^\S+(?:\s+~?\d{1,2}:\d{2}\s*[ap]m)?\s+([A-Za-z][\w.-]{1,31})\s*$/i.exec(paren[1]);
      if (named && !NOT_A_NAME.test(named[1])) who = named[1];
    } else {
      title = titleOf(restFlat);
      // the first "(Name, #channel …)" or "kiln#168 (Enhok)" near the start
      const issueWho = /\b(?:kiln#|GH #)\d+ \(([A-Za-z][\w.-]{1,31})[,)]/.exec(restFlat.slice(0, 400));
      if (issueWho && !NOT_A_NAME.test(issueWho[1])) { who = issueWho[1]; meta = issueWho[0]; }
      else {
        for (const m of [...restFlat.slice(0, 500).matchAll(/\(((?:[^()]|\([^()]*\))*)\)/g)].slice(0, 3)) {
          const person = personOf(m[1]);
          if (person) { who = person; meta = m[1]; break; }
        }
      }
      dateInfo = findDate(meta, modified);
    }
    const at = tags.findIndex((t) => tagStatus(t));
    key = at >= 0 ? tagStatus(tags[at]) : tags.length ? 'other' : null;
    statusText = at >= 0 ? tags[at] : tags.join(' · ');
  }
  if (!key && e.kind !== 'log' && e.kind !== 'note') {
    const fromBody = latest(body, BODY_WORDS);
    if (fromBody) { key = fromBody.key; statusText ||= body.slice(fromBody.index, fromBody.index + 160); }
  }
  key ||= e.fallback || 'waiting';
  const fullText = e.kind === 'topic' || e.kind === 'log' ? `## ${e.heading}${body ? `\n${body}` : ''}` : body;
  dateInfo ||= findDate(flat(fullText.replace(/\[[^\[\]]*\](?!\()/g, ' ')), modified) || findDate(tags.join(' '), modified);
  const where = whereOf(`${meta} ${e.heading || ''}`, who).kind ? whereOf(`${meta} ${e.heading || ''}`, who) : whereOf(fullText.slice(0, 400), who);
  const issues = [...new Set([...fullText.matchAll(ISSUE)].map((m) => Number(m[1])))];
  const detail = detailOf(key, statusText || '');
  // a picked request's lane is often named further down ("PICKED UP 12-02 by work-2e: lane foreign-overlap-warn")
  if (key === 'picked' && !detail.lane) { const lane = LANE.exec(body)?.[1]; if (lane) detail.lane = lane; }
  return {
    firstLine: e.lines[0] || e.heading || '',
    line: e.line,
    section: e.section,
    kind: e.kind,
    title: title || clip(plainText(fullText), 140) || '(untitled)',
    who: who || '',
    where,
    date: dateInfo?.date || null,
    at: dateInfo ? dateInfo.at : null,
    status: key,
    statusLabel: STATUSES[key],
    ...detail,
    tags,
    issues,
    text: fullText,
  };
}

/** The list for HQ: parsed from STATS_DIR/requests/REQUESTS.md, kept until the file changes. */
export function requestList(statsDir) {
  let cache = null;
  return () => {
    if (!statsDir) return { error: 'This server has no statistics folder (STATS_DIR).', status: 404 };
    const file = path.join(statsDir, 'requests', 'REQUESTS.md');
    let st;
    try { st = statSync(file); } catch { return { error: 'The request list hasn’t been synced yet.', status: 404 }; }
    if (cache && cache.mtime === st.mtimeMs && cache.size === st.size) return cache.value;
    let meta = {};
    try { meta = JSON.parse(readFileSync(path.join(statsDir, 'requests', 'meta.json'), 'utf8')) || {}; } catch { /* older sync */ }
    const sourceModified = Number.isFinite(meta.sourceModified) ? meta.sourceModified * 1000 : st.mtimeMs;
    const parsed = parseRequests(readFileSync(file, 'utf8'), { modified: sourceModified });
    const value = { synced: new Date(st.mtimeMs).toISOString(), modified: new Date(sourceModified).toISOString(), ...parsed };
    cache = { mtime: st.mtimeMs, size: st.size, value };
    return value;
  };
}
