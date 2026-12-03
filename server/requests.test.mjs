// Kiln's request list parser (server/requests.mjs) on the shapes the hand-kept REQUESTS.md uses. Names, ids and channels
// here are invented: the real file stays on the owner's PC and HQ.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { parseRequests, requestList, STATUSES } from './requests.mjs';

const HOSTILE = '<img src=x onerror="alert(1)"></script><script>alert(2)</script>';
const LIST = `# Kiln request list

Owner, 2026-11-28: "all new requests go into a list".
One line per request.

- **[OWNER OK 12-02 · lanes chat-offline + chat-design · in 32.11]** **Better chat**: offline chat too.
## Waiting for the owner
- 12-02 Pebble (#suggestions 1000000000000000001): **shared progression between players** like another mod. ${HOSTILE}
- **[OWNER YES 12-02 ~7:45 pm (terminal)] Launcher warning for two mods hooking one function** (from a clash, #general 1000000000000000002). PICKED UP 12-02 by work-zz: lane overlap-warn, 32.12 train.
- **[DONE 12-02: merged 32.11 rel3211 · lane items-replaces · OWNER OK 12-02]** **Items received: exact "replaces" link** (from a review).
  - **[PICKED UP 12-02 · OWNER OK · in 32.11 · lane gem-slot-replace (work-zz)]** **Replace: allow gear with an empty gem slot** (work-zz follow-up).
- **[OWNER: send or not] Courtesy note to an author** (11-30 8:20 am; draft somewhere): not urgent.
- **Launcher: drop a whole modpack onto a server** (Quill, Nexus 301 123456789, 11-30 12:10 am; answered, no promise): he wants it.
- **Kiln?: the yellow 'new' dot never clears** (Quill, Nexus 438 123456790): check how the game stores it.
(Owner 11-29 8:25 pm via work-zz: Kiln 31.35 is the LAST dev.31 patch.)
- **[DONE in dev.32 (int3f, aaf24147) · ships next dev.32 release, API 0.2.33]** 2026-11-29 7:58 pm · Marlow (Living Legends #44) via work-yy · HoldAt: a held villager ends up
  back home mid-hold. More lines
  here.

## Picked by the owner (in a build)
- **[A4 map-color-162 · Kiln 31.32]** 2026-11-28 · cykel-x · kiln#162 · Map markers: let a mod choose the map pin colour (the game's 8 colours).
- **[A1 craft-free · Kiln 31.32]** 2026-11-28 · Nova (#general 1000000000000000003) · **BUG (regression since #132's linked crafting,
  d4756a4a)** · Creative free crafting still NEEDS the materials on hand.
- **[BLOCKED on reporter]** 2026-11-28 · Gotik · Holster Hotkey pad chords not firing.
- **[B10 emf-142 · later wave]** GitHub kiln#142 (matenx): kiln-emf's most-called functions first.
- (11-30, support, from a case) xhl-area-harvest: skip the reads. WAITING for the owner to pick.
- (11-30 4:11 pm, Pebble, #general) Keys tab: remember widths. COVERED by the 0.2.0-dev.32.2 UI redesign.

## Done
- **[CLOSED 11-30 not planned · owner: point people at another mod]** **kiln#165 (Dark-X): Gear Up settings** (11-29 3:46 am).
- **[ROUTING · owner 11-29 8:25 pm]** Kiln 31.35 is the LAST dev.31 patch.
- **[DONE: MFA 0.4.4 PUBLISHED 11-29 by work-yy] More Flame Altars crash at 26 altars** (Opa, G-host server, #support "Server" 1000000000000000004, 11-29 9:44 am).

## Owner's answers 2026-11-30 ~9:25 pm (direct terminal answers)
- PICKED: modpack onto a server · zones sphere.
- **[NEW, owner picks]** 2026-11-30 ~11:50 pm · work-yy (research) · Kiln's base protection does not cover a station's recipe select.

(12-01 12:29 am, Pebble, #general 1000000000000000005) Kiln menu > Settings: rows are too tall. PICKED by the owner 12-01 12:30 am -> work-zz, 32.3.
- OWNER 12-01 1:08 am: 32.3 ships when built.
- (12-01 3:34 am, bisdot, kiln PR #170) \`NoClip.SetQuietly(player, on)\`: switch noclip quietly. New public API member: OWNER decides.
- 12-01: a vanilla bug. DECIDED owner 11:25 am: leave it.
  - 12-01 ~8:15 pm owner: "later".

## 12-01 1:02 pm: ewabx (#bug-reports thread 1000000000000000006): keep playing modded when Steam updates the game
- His words: stay on the old version.
- (1:35 pm, his full text after an edit) The Skyrim way.
- Owner decides; nothing promised to him.

## 12-01 2:09 pm: kiln#174 (cykel-x): mods change the game's damage calculation: APPROVED by the owner 12-01; handed to work-qq
- Ask: a hook at the end of the damage computation.

## [DONE in 32.9: a sample, untested] 12-01 07:13 PM: kiln#175 real-player paid talent loadouts
- 32.9 patch reads the PlayerInput layout.

- (12-01, work-yy, from the ledger-recipes lane) Kiln content recipes: offer an unlock.

## 12-01 4:47 pm: HadToSay item 4 (launcher): accidental "All off"
- Sent to work-yy (standing go for UI asks).

## 12-01 7:19 pm: Ledger hitbox ~1 block taller than the model (Oryx, Nexus 438)
- Into Ledger 0.8.0; reply drafted.
- Update 12-02: hitbox fix shipped in Ledger 0.8.0; checked offline.

## [OWNER GO 12-01 11:31 pm: in 32.10] Launcher data-pack import from the website generator (Codex work)
- kiln://datapack/v1 links.
- **[OWNER OK 12-02 ~1:15 pm · patch train · sent to work-cc]** **Start "mods didn't start" notice shown twice** (HTX, #general 1000000000000000007, 32.10): keep the bottom-left one.

## UTL skill points ignored under Kiln's served knowledge table (12-02, Nyssa) — PICKED UP 12-03: lane served-knowledge-writes (32.14)
Nyssa: total 99. Waiting on her log.

## Greeneye row 10 leftovers (gel-rtt, 12-03) — NEED OWNER OK FOR REA (brief forbids REA)
Built some; not built the rest.

## 12-02 (answered 12-03 1:50 pm): Aqua-Fire GH #180: bigger editor for ShroudForge mod configs
Title only. Owner picks; launcher/UI lane.

## IDEA (owner, 12-03 11:05 am, #general 1000000000000000008): launch the game on the previous build
- Owner is looking into it himself; not routed.

## 12-03 ~2:05 pm OWNER PICKS (relayed by another session)
- 32.16: kiln#163 (cykel-x). Tell the owning mod.
  - Detect the game's delete.
- 32.17: kiln#181 (bisdot). Navigation override.

## A shape nobody planned
Something new, with **bold** and a [link](https://github.com/frostdev-ops/kiln/issues/9).
`;

const MODIFIED = Date.parse('2026-12-03T19:00:00Z');
const parsed = parseRequests(LIST, { modified: MODIFIED });
const at = (line) => parsed.entries.find((e) => e.line === line) || assert.fail(`no entry at line ${line}`);
const lineOf = (needle) => LIST.split('\n').findIndex((l) => l.includes(needle)) + 1;
const of = (needle) => at(lineOf(needle));

test('every request becomes one entry; nothing is dropped; the intro is kept apart', () => {
  assert.equal(parsed.intro, 'Owner, 2026-11-28: "all new requests go into a list". One line per request.');
  // every line that starts an entry: top-level bullets of the group sections, the [TAG] sub-bullet, the note paragraph,
  // the topic and log headings and the lines in them that start with a [TAG] or "(<date>"
  const starts = ['Better chat', '12-02 Pebble', 'Launcher warning', 'Items received: exact', 'Replace: allow gear', 'Courtesy note',
    'drop a whole modpack', "yellow 'new' dot", '(Owner 11-29', 'HoldAt: a held', 'Map markers: let', 'A1 craft-free', 'BLOCKED on',
    'B10 emf-142', '(11-30, support', '(11-30 4:11 pm', 'kiln#165 (Dark-X)', 'ROUTING', 'MFA 0.4.4', "## Owner's answers", 'NEW, owner picks',
    '(12-01 12:29 am', '(12-01 3:34 am', '## 12-01 1:02 pm', '## 12-01 2:09 pm', '## [DONE in 32.9', '(12-01, work-yy', '## 12-01 4:47 pm',
    '## 12-01 7:19 pm', '## [OWNER GO', 'Start "mods didn', '## UTL skill', '## Greeneye', '## 12-02 (answered', '## IDEA', '## 12-03 ~2:05 pm',
    '## A shape nobody'];
  assert.deepEqual(parsed.entries.map((e) => e.line).sort((a, b) => a - b), starts.map(lineOf).sort((a, b) => a - b));
  const total = Object.values(parsed.counts).reduce((a, b) => a + b, 0);
  assert.equal(total, starts.length);
  for (const key of Object.keys(STATUSES)) assert.ok(parsed.counts[key] > 0, `some ${key}`);
  // every non-blank line of the file (but the title and intro) is in exactly one entry's text
  const texts = parsed.entries.map((e) => e.text).join('\n');
  for (const line of LIST.split('\n').slice(5).filter((l) => l.trim() && !/^## (?:Waiting|Picked|Done)/.test(l))) {
    assert.ok(texts.includes(line.trim().replace(/^- /, '')), line);
  }
});

test('status: tags first (earliest word wins), then clear phrases in the text, then the section', () => {
  const expect = {
    'Better chat': ['picked', { lane: 'chat-offline', version: '32.11' }],
    '12-02 Pebble': ['waiting', {}],
    'Launcher warning': ['picked', { lane: 'overlap-warn' }],
    'Items received: exact': ['done', { version: '32.11' }],
    'Replace: allow gear': ['picked', { lane: 'gem-slot-replace', version: '32.11' }],
    'Courtesy note': ['waiting', {}],
    'drop a whole modpack': ['waiting', {}],
    '(Owner 11-29': ['other', {}],
    'HoldAt: a held': ['done', { version: 'dev.32' }],
    'Map markers: let': ['picked', { lane: 'map-color-162', version: '31.32' }],
    'BLOCKED on': ['picked', {}],
    'B10 emf-142': ['picked', { lane: 'emf-142' }],
    '(11-30, support': ['waiting', {}],
    '(11-30 4:11 pm': ['done', {}],
    'kiln#165 (Dark-X)': ['declined', {}],
    'ROUTING': ['other', {}],
    'MFA 0.4.4': ['done', { version: 'MFA 0.4.4' }],
    "## Owner's answers": ['other', {}],
    'NEW, owner picks': ['waiting', {}],
    '(12-01 12:29 am': ['picked', { version: '32.3' }],
    '(12-01 3:34 am': ['waiting', {}],
    '## 12-01 1:02 pm': ['waiting', {}],
    '## 12-01 2:09 pm': ['picked', {}],
    '## [DONE in 32.9': ['done', { version: '32.9' }],
    '(12-01, work-yy': ['waiting', {}],
    '## 12-01 4:47 pm': ['picked', {}],
    '## 12-01 7:19 pm': ['done', {}],
    '## [OWNER GO': ['picked', { version: '32.10' }],
    'Start "mods didn': ['picked', {}],
    '## UTL skill': ['picked', { lane: 'served-knowledge-writes', version: '32.14' }],
    '## Greeneye': ['waiting', {}],
    '## 12-02 (answered': ['waiting', {}],
    '## IDEA': ['waiting', {}],
    '## 12-03 ~2:05 pm': ['other', {}],
    '## A shape nobody': ['waiting', {}],
  };
  for (const [needle, [status, detail]] of Object.entries(expect)) {
    const e = of(needle);
    assert.equal(e.status, status, needle);
    assert.equal(e.statusLabel, STATUSES[status]);
    for (const [k, v] of Object.entries(detail)) assert.equal(e[k], v, `${needle} ${k}`);
  }
});

test('who, where, date, title and issues come from the common shapes', () => {
  const expect = {
    '12-02 Pebble': { who: 'Pebble', where: 'Discord #suggestions', date: '2026-12-02', title: 'shared progression between players' },
    'drop a whole modpack': { who: 'Quill', where: 'Nexus 301', date: '2026-11-30', title: 'Launcher: drop a whole modpack onto a server' },
    "yellow 'new' dot": { who: 'Quill', where: 'Nexus 438', date: null },
    'HoldAt: a held': { who: 'Marlow', date: '2026-11-29', title: 'HoldAt: a held villager ends up back home mid-hold' },
    'Map markers: let': { who: 'cykel-x', where: 'GitHub #162', title: 'Map markers: let a mod choose the map pin colour' },
    'A1 craft-free': { who: 'Nova', where: 'Discord #general', title: 'Creative free crafting still NEEDS the materials on hand' },
    'B10 emf-142': { who: 'matenx', where: 'GitHub #142', title: "kiln#142: kiln-emf's most-called functions first" },
    '(11-30, support': { who: 'support', where: 'Internal', date: '2026-11-30' },
    'kiln#165 (Dark-X)': { who: 'Dark-X', where: 'GitHub #165', title: 'kiln#165 (Dark-X): Gear Up settings' },
    'MFA 0.4.4': { who: 'Opa', where: 'Discord #support', title: 'More Flame Altars crash at 26 altars' },
    '(12-01 3:34 am': { who: 'bisdot', where: 'GitHub #170', title: 'NoClip.SetQuietly(player, on)' },
    '## 12-01 1:02 pm': { who: 'ewabx', where: 'Discord #bug-reports', date: '2026-12-01', title: 'keep playing modded when Steam updates the game' },
    '## 12-01 2:09 pm': { who: 'cykel-x', where: 'GitHub #174', title: "kiln#174: mods change the game's damage calculation" },
    '## 12-01 4:47 pm': { who: 'HadToSay', title: 'item 4: accidental "All off"' },
    '## 12-01 7:19 pm': { who: 'Oryx', where: 'Nexus 438', title: 'Ledger hitbox ~1 block taller than the model' },
    '## UTL skill': { who: 'Nyssa', date: '2026-12-02', title: "UTL skill points ignored under Kiln's served knowledge table" },
    '## 12-02 (answered': { who: 'Aqua-Fire', where: 'GitHub #180', date: '2026-12-02', title: 'GH #180: bigger editor for ShroudForge mod configs' },
    '## IDEA': { who: 'owner', where: 'Discord #general', date: '2026-12-03', title: 'launch the game on the previous build' },
  };
  for (const [needle, want] of Object.entries(expect)) {
    const e = of(needle);
    for (const [k, v] of Object.entries(want)) assert.equal(k === 'where' ? e.where.label : e[k], v, `${needle} ${k}`);
  }
  assert.deepEqual(of('## 12-03 ~2:05 pm').issues, [163, 181]);
  assert.deepEqual(of('B10 emf-142').issues, [142]);
  // a time sorts within its day; years come from the file's own time
  assert.equal(of('(12-01 12:29 am').at, Date.UTC(2026, 11, 1, 5, 29));
  assert.equal(parseRequests('## Waiting for the owner\n- (12-30, Pebble, #general) late in the year', { modified: Date.parse('2027-01-02T12:00:00Z') }).entries[0].date, '2026-12-30');
  // "rows 9-12" and "16-21" are not dates
  assert.equal(parseRequests('## Waiting for the owner\n- rows 1-3, 9-12, 16-21 of a report', { modified: MODIFIED }).entries[0].date, null);
});

test('newest first, undated last; ids are stable and unique; text is kept as written', () => {
  const dated = parsed.entries.filter((e) => e.at !== null);
  for (let i = 1; i < dated.length; i++) assert.ok(dated[i - 1].at >= dated[i].at, `${dated[i - 1].line} before ${dated[i].line}`);
  assert.ok(parsed.entries.findIndex((e) => e.at === null) > parsed.entries.findLastIndex((e) => e.at !== null));
  assert.equal(new Set(parsed.entries.map((e) => e.id)).size, parsed.entries.length);
  assert.deepEqual(parseRequests(LIST, { modified: MODIFIED }).entries.map((e) => e.id), parsed.entries.map((e) => e.id));
  assert.ok(of('12-02 Pebble').text.includes(HOSTILE), 'player text is data: kept as written, shown as text by the page');
  assert.ok(of('HoldAt: a held').text.endsWith('here.'));
  assert.match(of("## Owner's answers").text, /PICKED: modpack onto a server[\s\S]*OWNER 12-01 1:08 am[\s\S]*12-01: a vanilla bug[\s\S]*owner: "later"/);
  assert.ok(!of("## Owner's answers").text.includes('NoClip'), 'a request inside a log section is its own entry');
  const empty = parseRequests('', { modified: MODIFIED });
  assert.deepEqual(empty.entries, []);
  assert.equal(parseRequests('\r\n## Done\r\n- **[DONE]** a\r\n', {}).entries[0].status, 'done');
});

test('requestList reads STATS_DIR/requests, reports when it is missing, and parses again only when the file changes', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'requests-test-'));
  assert.equal(requestList('')().status, 404);
  const read = requestList(dir);
  assert.deepEqual(read(), { error: 'The request list hasn’t been synced yet.', status: 404 });
  mkdirSync(path.join(dir, 'requests'));
  const file = path.join(dir, 'requests', 'REQUESTS.md');
  writeFileSync(file, '## Waiting for the owner\n- one\n');
  writeFileSync(path.join(dir, 'requests', 'meta.json'), JSON.stringify({ sourceModified: 1796300000 }));
  utimesSync(file, 1796300600, 1796300600);
  const first = read();
  assert.equal(first.entries.length, 1);
  assert.equal(first.synced, new Date(1796300600e3).toISOString());
  assert.equal(first.modified, new Date(1796300000e3).toISOString());
  assert.equal(read(), first, 'unchanged file: the same answer');
  writeFileSync(file, '## Waiting for the owner\n- one\n- two\n');
  utimesSync(file, 1796300700, 1796300700);
  assert.equal(read().entries.length, 2);
});

test('ordinary topic words do not override explicit decisions or imply completion', () => {
  for (const heading of ['Make dropped items glow', 'Fixed camera mode', 'Change priority of map markers']) {
    const result = parseRequests(`## ${heading}\nOwner decides.`, { modified: MODIFIED });
    assert.equal(result.entries[0].status, 'waiting', heading);
  }
  const unknown = parseRequests('## [ROUTING] Fixed camera mode\nOwner decides.', { modified: MODIFIED });
  assert.equal(unknown.entries[0].status, 'other');
});

test('release details come from the winning decision, not a preceding release', () => {
  for (const markdown of ['- Retarget from 32.11; shipped in 32.12', '## Camera change\nRetarget from 32.11; shipped in 32.12']) {
    const entry = parseRequests(markdown, { modified: MODIFIED }).entries[0];
    assert.equal(entry.status, 'done');
    assert.equal(entry.version, '32.12');
  }
});

test('fenced markdown and configuration examples stay in their request with every line intact', () => {
  for (const fence of ['```', '~~~~']) {
    const example = `${fence}markdown\n# private example comment\n## Done\n- sample bullet\n~~~\n${fence}`;
    const markdown = `## Example request\nOwner decides.\n${example}\n\n## Second request\nOwner decides.`;
    const result = parseRequests(markdown, { modified: MODIFIED });
    assert.equal(result.entries.length, 2);
    const first = result.entries.find((e) => e.title === 'Example request');
    assert.ok(first.text.includes(example));
    assert.equal(first.status, 'waiting');
  }
  assert.doesNotThrow(() => parseRequests('## Empty\n\n## Waiting for the owner\n## Done\n'));
  assert.doesNotThrow(() => parseRequests('## Unclosed fence\n```\n## Done\n# comment'));
});

test('large text and malformed brackets parse and tokenize without blocking the server or UI', () => {
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { readFileSync } from 'node:fs';
    import vm from 'node:vm';
    import { parseRequests } from ${JSON.stringify(new URL('./requests.mjs', import.meta.url).href)};
    const token = readFileSync(new URL(${JSON.stringify(new URL('./admin/requests.js', import.meta.url).href)}), 'utf8').match(/const TOKEN = [^\\n]+/)[0];
    for (const text of ['['.repeat(128000), '[link](https://'.repeat(8192), 'x'.repeat(1 << 20)]) {
      const result = parseRequests('## Waiting for the owner\\r\\n- ' + text);
      if (result.entries.length !== 1 || !result.entries[0].text.includes(text)) process.exit(1);
      vm.runInNewContext(token + '\\n[...text.matchAll(TOKEN)]', { text }, { timeout: 1000 });
    }
  `], { encoding: 'utf8', timeout: 3000 });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
});
