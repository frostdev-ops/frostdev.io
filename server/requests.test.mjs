// Kiln's request list parser (server/requests.mjs) on the shapes the hand-kept REQUESTS.md uses. Names, ids and channels
// here are invented: the real file stays on the owner's PC and HQ.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { applyDecisions, decisionTag, ownerStamp, parseRequests, requestList, STATUSES } from './requests.mjs';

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

// ---- decisions made in HQ: stable ids, the tags they write, and the edit itself ------------------------------------------
const DECIDE = `# Kiln request list

One line per request.

## Waiting for the owner
- 12-02 Pebble (#suggestions 1000000000000000001): **shared progression between players** like another mod.
- **[OWNER CALL] kiln#44 bisdot: standalone command browser** (comment 2026-11-30 5:04 am EST): a window of commands.
- **[OWNER CALL, morning]** **Jace's report, group C** (Jace #mod-dev 1000000000000000002): judgment calls.
  - a note below it
- **[PROPOSED · dev.32 (owner to pick) · NOTE 11-30 7:35 am: see the brief]** 2026-11-29 · work-yy · Kiln keeps a player's config.
- **[ROUTING · owner 11-29 8:25 pm]** Kiln 31.35 is the LAST dev.31 patch.
- **[LATER, MAYBE (owner 12-01 2:40 pm); no lane]** (12-01 10:32 am, Soma, #general 1000000000000000003) After a game update, show per mod whether it works.
- **[OWNER OK 12-02 · lane chat-offline]** **Better chat**: offline chat too.
- **[DONE 12-02: merged 32.11]** **Items received: exact "replaces" link** (from a review).
  - **[NEW, owner picks]** **Replace: allow gear with an empty gem slot** (work-zz follow-up).
- **[CLOSED 11-30 not planned]** **kiln#165 (Dark-X): Gear Up settings** (11-29 3:46 am).
(Owner 11-29 8:25 pm via work-zz: a note, not a request.)

## Owner's answers 2026-11-30 ~9:25 pm (direct terminal answers)
- PICKED: modpack onto a server.

## 12-01 1:02 pm: ewabx (#bug-reports thread 1000000000000000006): keep playing modded when Steam updates the game
- His words: stay on the old version.

## Greeneye row 10 leftovers (gel-rtt, 12-03) — NEED OWNER OK FOR REA (brief forbids REA)
Built some; not built the rest.

## Kindred Flame field asks (work-af, 12-03 ~11 am) — mod works around all; low urgency
- one ask
`;
const AT = Date.parse('2026-12-03T20:40:00Z'); // 3:40 pm Eastern
const decide = parseRequests(DECIDE, { modified: MODIFIED });
const card = (needle) => decide.entries.find((e) => e.text.includes(needle) || (e.kind === 'topic' && e.text.startsWith(`## ${needle}`))) || assert.fail(`no card ${needle}`);
const lineWith = (text, needle) => text.split('\n').find((l) => l.includes(needle));

test('ids name the entry, not its status, section or notes: retagging, moving and appending keep them', () => {
  const changed = DECIDE
    .replace('- **[OWNER CALL] kiln#44', '- **[OWNER GO 12-03 · lane cmd-browser] [was: OWNER CALL]** **kiln#44')
    .replace('- 12-02 Pebble', '- **[PICKED UP 12-03 · lane progression]** 12-02 Pebble')
    .replace('## 12-01 1:02 pm: ewabx (#bug-reports thread 1000000000000000006): keep playing modded when Steam updates the game',
      '## [DONE in 32.15] 12-01 1:02 pm: ewabx (#bug-reports thread 1000000000000000006): keep playing modded when Steam updates the game — PICKED UP 12-03: lane steam-old')
    .replace('  - a note below it', '  - a note below it\n  - and another, added later\n  more text on its own line');
  // the "Jace" request moved to another section
  const moved = changed.replace(/^- \*\*\[OWNER CALL, morning\]\*\*.*\n  - a note below it\n  - and another, added later\n  more text on its own line\n/m, '')
    .replace('## Owner\'s answers', `- **[OWNER CALL, morning]** **Jace's report, group C** (Jace #mod-dev 1000000000000000002): judgment calls.\n\n## Owner's answers`);
  assert.notEqual(moved, changed);
  const after = parseRequests(moved, { modified: MODIFIED }).entries;
  for (const needle of ['kiln#44 bisdot', 'shared progression', 'keep playing modded', "Jace's report"]) {
    const was = decide.entries.find((e) => e.text.includes(needle)), now = after.find((e) => e.text.includes(needle));
    assert.equal(now.id, was.id, needle);
  }
  assert.equal(after.find((e) => e.text.includes('kiln#44 bisdot')).status, 'picked');
  // new words are a new request
  assert.notEqual(parseRequests(DECIDE.replace('standalone command browser', 'standalone command finder'), { modified: MODIFIED }).entries.find((e) => e.text.includes('kiln#44')).id, card('kiln#44').id);
  // entries named alike: -2 in file order, still unique
  const twice = parseRequests('## Waiting for the owner\n- **[OWNER CALL]** same words\n- same words\n', { modified: MODIFIED }).entries.sort((a, b) => a.line - b.line);
  assert.deepEqual(twice.map((e) => e.id.length), [10, 12]);
  assert.equal(twice[1].id, `${twice[0].id}-2`);
});

test('decisions: the HQ tags read as their status; only requests waiting, put off or unknown can be decided', () => {
  const read = (line) => parseRequests(`## Waiting for the owner\n${line}\n`, { modified: MODIFIED }).entries[0];
  assert.equal(decisionTag('approve', AT), 'OWNER GO via HQ 12-03 3:40 pm');
  assert.equal(decisionTag('decline', AT), 'DECLINED via HQ 12-03 3:40 pm');
  assert.equal(decisionTag('later', AT), 'LATER via HQ 12-03 3:40 pm');
  for (const [tag, status, later] of [['OWNER GO via HQ 12-03 3:40 pm', 'picked', false], ['DECLINED via HQ 12-03 3:40 pm', 'declined', false], ['LATER via HQ 12-03 3:40 pm', 'declined', true]]) {
    for (const md of [`- **[${tag}]** a request`, `- **[${tag}]** **[was: OWNER CALL, morning]** a request`]) {
      const e = read(md);
      assert.equal(e.status, status, md); assert.equal(e.later, later, md); assert.equal(e.decidable, later, md);
    }
    const heading = parseRequests(`## [${tag}] 12-03 9:12 am: Hadley (#general): a tracker\n`, { modified: MODIFIED }).entries[0];
    assert.equal(heading.status, status); assert.equal(heading.later, later);
  }
  // Eastern time, standard and daylight, midnight and noon
  assert.equal(ownerStamp(Date.parse('2026-12-04T05:05:00Z')), '12-04 12:05 am');
  assert.equal(ownerStamp(Date.parse('2026-07-04T16:00:00Z')), '07-04 12:00 pm');
  const decidable = Object.fromEntries(decide.entries.map((e) => [e.title, e.decidable]));
  assert.deepEqual(Object.entries({
    'shared progression between players': true, 'kiln#44 bisdot: standalone command browser': true, "Jace's report, group C": true,
    'Replace: allow gear with an empty gem slot': true, 'Better chat': false, 'Items received: exact "replaces" link': false,
    'kiln#165 (Dark-X): Gear Up settings': false, 'keep playing modded when Steam updates the game': true, 'Greeneye row 10 leftovers': true,
    'Kindred Flame field asks': true,
  }).filter(([title, want]) => decidable[title] !== want), []);
  assert.equal(card('LATER, MAYBE').later, true); assert.equal(card('LATER, MAYBE').decidable, true);
  assert.equal(card('ROUTING').status, 'other'); assert.equal(card('ROUTING').decidable, true);
  assert.equal(card('(Owner 11-29').kind, 'note'); assert.equal(card('(Owner 11-29').decidable, false, 'a note is not a request');
  assert.equal(decide.entries.find((e) => e.kind === 'log').decidable, false, 'nor is a decision log');
});

test('applyDecisions changes only the entry\'s first line: the new tag first, its waiting tag replaced, the rest kept', () => {
  const ds = [
    ['shared progression', 'approve'], ['kiln#44 bisdot', 'later'], ["Jace's report", 'approve'], ['NOTE 11-30', 'decline'], ['ROUTING', 'approve'],
    ['LATER, MAYBE', 'approve'], ['Replace: allow gear', 'decline'], ['keep playing modded', 'approve'], ['Greeneye', 'later'], ['Kindred Flame', 'decline'],
  ].map(([needle, decision], i) => ({ seq: i + 1, card: card(needle).id, decision, at: AT }));
  const { text, results } = applyDecisions(DECIDE, ds, { modified: MODIFIED });
  assert.deepEqual(results.map((r) => r.outcome), ds.map(() => 'applied'));
  const want = {
    'shared progression': '- **[OWNER GO via HQ 12-03 3:40 pm]** 12-02 Pebble (#suggestions 1000000000000000001): **shared progression between players** like another mod.',
    // the tag opened a bold run that went on into the title: the title stays bold
    'kiln#44 bisdot': '- **[LATER via HQ 12-03 3:40 pm]** **kiln#44 bisdot: standalone command browser** (comment 2026-11-30 5:04 am EST): a window of commands.',
    // a waiting tag that says more than its status is kept, marked as what it was
    "Jace's report": "- **[OWNER GO via HQ 12-03 3:40 pm]** **[was: OWNER CALL, morning]** **Jace's report, group C** (Jace #mod-dev 1000000000000000002): judgment calls.",
    'NOTE 11-30': "- **[DECLINED via HQ 12-03 3:40 pm]** **[was: PROPOSED · dev.32 (owner to pick) · NOTE 11-30 7:35 am: see the brief]** 2026-11-29 · work-yy · Kiln keeps a player's config.",
    // a tag with no status stays as it is
    ROUTING: '- **[OWNER GO via HQ 12-03 3:40 pm]** **[ROUTING · owner 11-29 8:25 pm]** Kiln 31.35 is the LAST dev.31 patch.',
    'LATER, MAYBE': '- **[OWNER GO via HQ 12-03 3:40 pm]** **[was: LATER, MAYBE (owner 12-01 2:40 pm); no lane]** (12-01 10:32 am, Soma, #general 1000000000000000003) After a game update, show per mod whether it works.',
    'Replace: allow gear': '  - **[DECLINED via HQ 12-03 3:40 pm]** **Replace: allow gear with an empty gem slot** (work-zz follow-up).',
    // headings write tags plain, as the file does; a status suffix stays
    'keep playing modded': '## [OWNER GO via HQ 12-03 3:40 pm] 12-01 1:02 pm: ewabx (#bug-reports thread 1000000000000000006): keep playing modded when Steam updates the game',
    Greeneye: '## [LATER via HQ 12-03 3:40 pm] Greeneye row 10 leftovers (gel-rtt, 12-03) — NEED OWNER OK FOR REA (brief forbids REA)',
    'Kindred Flame': '## [DECLINED via HQ 12-03 3:40 pm] Kindred Flame field asks (work-af, 12-03 ~11 am) — mod works around all; low urgency',
  };
  for (const [needle, line] of Object.entries(want)) assert.equal(lineWith(text, needle), line, needle);
  const a = DECIDE.split('\n'), b = text.split('\n');
  assert.equal(b.length, a.length);
  assert.deepEqual(a.map((l, i) => (l === b[i] ? null : i + 1)).filter(Boolean), results.map((r) => r.line).sort((x, y) => x - y), 'nothing but the decided lines');
  const after = parseRequests(text, { modified: MODIFIED });
  assert.deepEqual(after.entries.map((e) => e.id).sort(), decide.entries.map((e) => e.id).sort(), 'every id is kept');
  const status = (needle) => after.entries.find((e) => e.id === card(needle).id);
  assert.equal(status('shared progression').status, 'picked'); assert.equal(status('NOTE 11-30').status, 'declined');
  assert.equal(status('kiln#44 bisdot').later, true); assert.equal(status('keep playing modded').status, 'picked');
  assert.equal(status('Greeneye').later, true); assert.equal(status('Kindred Flame').status, 'declined');
  assert.match(status("Jace's report").text, /a note below it/);
  // again: each is already there, nothing changes
  const again = applyDecisions(text, ds, { modified: MODIFIED });
  assert.equal(again.text, text); assert.deepEqual(again.results.map((r) => r.outcome), ds.map(() => 'already'));
  // a later decision on a card put off from HQ replaces that tag, with no "was" for it
  const relater = applyDecisions(text, [{ seq: 50, card: card('kiln#44 bisdot').id, decision: 'approve', at: AT + 86400e3 }], { modified: MODIFIED });
  assert.equal(lineWith(relater.text, 'kiln#44 bisdot'), '- **[OWNER GO via HQ 12-04 3:40 pm]** **kiln#44 bisdot: standalone command browser** (comment 2026-11-30 5:04 am EST): a window of commands.');
  const reagain = applyDecisions(relater.text, [{ seq: 51, card: card("Jace's report").id, decision: 'decline', at: AT }], { modified: MODIFIED });
  assert.equal(reagain.results[0].outcome, 'not-open', 'an approved card is not open any more');
});

test('applyDecisions reports what it cannot place and never guesses', () => {
  const one = (d) => applyDecisions(DECIDE, [{ seq: 7, at: AT, ...d }], { modified: MODIFIED });
  for (const [d, outcome] of [
    [{ card: 'AAAAAAAAAA', decision: 'approve' }, 'not-found'],
    [{ card: card('Better chat').id, decision: 'approve' }, 'not-open'],
    [{ card: card('Gear Up settings').id, decision: 'later' }, 'not-open'],
    [{ card: card('(Owner 11-29').id, decision: 'approve' }, 'not-open'],
    [{ card: card('shared progression').id, decision: 'remove' }, 'not-found'],
  ]) {
    const out = one(d);
    assert.equal(out.results[0].outcome, outcome, JSON.stringify(d));
    assert.equal(out.text, DECIDE, 'untouched');
  }
  // the entry was edited (its words changed) since HQ's copy: not found, not matched to something close
  const edited = DECIDE.replace('shared progression between players', 'shared progression between all players');
  const out = applyDecisions(edited, [{ seq: 8, card: card('shared progression').id, decision: 'approve', at: AT }], { modified: MODIFIED });
  assert.equal(out.results[0].outcome, 'not-found'); assert.equal(out.text, edited);
  // CRLF files keep their line ends; a lone CR (which the parser reads as a line break) is refused
  const crlf = DECIDE.replace(/\n/g, '\r\n');
  const done = applyDecisions(crlf, [{ seq: 9, card: card('shared progression').id, decision: 'approve', at: AT }], { modified: MODIFIED });
  assert.equal(done.results[0].outcome, 'applied');
  assert.equal(done.text, crlf.replace('- 12-02 Pebble', '- **[OWNER GO via HQ 12-03 3:40 pm]** 12-02 Pebble'));
  const lone = applyDecisions(DECIDE.replace('One line per request.', 'One line\rper request.'), [{ seq: 10, card: card('shared progression').id, decision: 'approve', at: AT }], { modified: MODIFIED });
  assert.equal(lone.results[0].outcome, 'unexpected');
});

test('LOG_HEADING only matches genuine log digests and never hijacks bracket-tagged request cards', () => {
  const md = `# Kiln request list

## Owner's answers 2026-11-30 ~9:25 pm (direct terminal answers)
- PICKED: one item.

## 12-01 2:40 pm: OWNER DECISIONS (terminal)
- Decided two items.

## 12-03 ~2:05 pm OWNER PICKS (relayed by another session)
- 32.16: kiln#163 (tester).

## 12-09 3:00 PM ET: OWNER ORDERS (terminal)
- Ship the hotfix.

## [QUEUED · owner picks · 12-08 9:09 PM ET] Launcher GitHub update check (Oryx, Nexus 301 #1000001)
- Update check skips .kiln archives.

## [IDEA 12-06 4:57 PM · Mod Alpha (Nexus 400) · owner picks] Cross-base linking
- Reach across bases.

## [OWNER PICKS · idea · after the pause] 12-04 ~10:15 pm: Fluid options
- Material behaviour patch first.

## [OWNER PICKS 12-07 ~2:15 pm -> work-ac] kiln#205 security hardening
- Template clear and package source mapping.

## [CLOSED 12-04 6:10 pm: not our bug] [was BUG · owner picks a lane] Wheel scroll clash
- Confirmed outside Kiln.
`;
  const res = parseRequests(md, { modified: Date.parse('2026-12-09T17:00:00Z') });
  const byTitle = (needle) => res.entries.find((e) => e.title.includes(needle)) || assert.fail(`missing ${needle}`);
  for (const logNeedle of ["Owner's answers", 'OWNER DECISIONS', 'OWNER PICKS (relayed', 'OWNER ORDERS']) {
    const e = byTitle(logNeedle);
    assert.equal(e.kind, 'log', logNeedle);
    assert.equal(e.status, 'other', logNeedle);
    assert.equal(e.decidable, false, logNeedle);
  }
  for (const [needle, status, decidable] of [
    ['Launcher GitHub update check', 'waiting', true],
    ['Cross-base linking', 'waiting', true],
    ['Fluid options', 'waiting', true],
    ['kiln#205 security hardening', 'picked', false],
    ['Wheel scroll clash', 'declined', false],
  ]) {
    const e = byTitle(needle);
    assert.equal(e.kind, 'topic', needle);
    assert.equal(e.status, status, needle);
    assert.equal(e.decidable, decidable, needle);
  }
});

test('status classification handles Dec 6-9 tag formats, precedence, later/parked, triage filters, and body fallbacks', () => {
  const md = `# Kiln request list

## [NEW · 12-09 4:00 AM ET · GitHub frostdev-ops/kiln#236 (tester)] Full skill-tree control
- Waiting on owner pick for A vs B.

## [NEW · 12-09 9:18 AM ET · Nexus 301 #1000002 (tester)] Launcher: remember window position
- Queued for owner pick.

## [NEW · owner picks · work-49 (Shaper)] 12-04 2:47 pm: Full key rebinding
- Register in-mode keys.

## [IDEA · Busy Mod · work-76] Deposit into matching chests only
- No first-free-chest fallback.

## [IDEA · not released yet · not built yet] Negated words stay waiting
- Still needs a decision.

## [OWNER CHOICE · work-9b 12-04 3:21 am] Outdated-mod report note
- Option a or b.

## [OWNER ACTION? · AV false positive] Submit scanner false-positive report
- Needs owner sign-off.

## [12-09 · waiting on owner pick] Explicit waiting phrase in tag
- Details here.

## [12-09 · queued for owner pick] Explicit queued-for-owner-pick tag
- Details here.

## [NEW · routed to work-ac · player told Steam verify] Clean copy mismatch
- Already routed to a worker.

## [IN PROGRESS · 12-09 11:34 AM ET · owner / Spell Wheel] Client-side equip
- Lane running.

## [IN PROGRESS 12-06 ~10:50 am · work-40: Sol review+fix DONE · publish waits] Window key fix
- Waiting for release train.

## [TAKEN by work-0e (work-2d) · Shaper · awaiting details] Fill foundation trim
- Saved screenshots.

## [BUG CONFIRMED (obvious 5-line fix) · routed to 302def7e · 12-09 11:59 AM ET] Remove replaced versions fails
- Skip non-install sidecars.

## [BUG CONFIRMED · work-ac] Sidecar validation crash
- Assigned to worker.

## [OWNER ASK 12-06 9:19 PM · work-40 (site/HQ)] Crucible private packs visible in HQ
- Private packs tile.

## [BUILT for 32.25 · HTR CALL 12-06 4:28 PM · work-ac] Saves tab: label folder button
- Labelled in 11 locales.

## [QUEUED · OWNER GO 12-06 ~10:35 am · work-40 · Sol review DONE · publish waits] Alternative ingredients
- Follow station option.

## [RELEASED 0.2.0-dev.32.30 · 12-09 2:55 AM ET · PR kiln#232] Wrapped tooltips
- Fixed in 32.30.

## [RELEASED 0.2.0-dev.32.32 · 12-09 11:22 AM ET · PR kiln#239] Windowed cursor alignment
- Fixed in 32.32.

## [NEW · RELEASED 0.2.0-dev.32.30] Inline release beats NEW
- Done.

## [NEW · 12-09] [RELEASED 0.2.0-dev.32.32] Trailing release tag beats NEW
- Done.

## [IDEA · PUBLISHED 1.5.0] Shipped idea beats IDEA
- Done.

## [BUG · FIXED in 32.30] Fixed bug beats BUG
- Done.

## [RESOLVED 12-04 10:26 am: mod author's own code] Log label issue
- Resolved outside Kiln.

## [LATER: only if a second user asks; niche] Hide a mod from one profile
- Niche ask.

## [PARKED by owner 12-07 ~1:55 pm via work-ac: "no effort right now"] Slow startup pass
- Parked for now.

## [SUPPORT · awaiting report] Crash on Bazzite
- Waiting on owner pick text in body must not override tag.

## [REPORT · awaiting launcher.log · 12-08 9:57 PM ET] AppImage closes in gaming mode
- Asked for log.

## [REVIEWED · read-only · 12-08 6:30 PM ET] Mod security review
- Surfaced gap for future owner pick.

## [BUG · small · work-9b] Editor caps level at 50
- Normal bug flow.

## [BUG CONFIRMED · awaiting report] Unrouted confirmed bug
- Not assigned yet.

## [OWNER DECISION 12-06 ~12:55 pm (terminal): "nah it waits"] Recorded terminal decision
- Release waits.

## [SUPPORT · sending log later] Lowercase later in support tag
- Still awaiting log.

## Topic holding tagged bullets
- **[OWNER DECISION · 12-08 6:03 AM ET] Minimap canvas draw:** open design decision.
- [LATER] 12-08 5:47 AM ET, Pebble: Secret stair placement issue.
- [LATER, Somamint follow-up] 6:48 PM 12-07 Climbing report.
- [PARKED, slow starts] 6:40 PM 12-07 Startup timings.
- [TRIAGED · not Kiln · bridge unsupported] 4:56 PM 12-07 Chest refill report.
- [ANSWERED 6:14 PM, lookup on e3c13345] 5:55 PM 12-07 Clone component question.

## Untagged waiting on owner pick
Waiting on owner pick for option A vs B.

## Untagged queued for owner pick
Queued for owner pick on next pass.

## Untagged released in body
RELEASED in 0.2.0-dev.32.32.

## Untagged routed in body
Not routed to anyone yet; routed to work-ac.

## Untagged not routed in body
Not routed to anyone yet; waiting on owner pick.
`;
  const res = parseRequests(md, { modified: Date.parse('2026-12-09T17:00:00Z') });
  const find = (needle) => res.entries.find((e) => e.title.includes(needle) || e.text.includes(needle)) || assert.fail(`missing ${needle}`);
  const cases = [
    ['Full skill-tree control', 'waiting', false, true, undefined],
    ['remember window position', 'waiting', false, true, undefined],
    ['Full key rebinding', 'waiting', false, true, undefined],
    ['Deposit into matching chests', 'waiting', false, true, undefined],
    ['Negated words stay waiting', 'waiting', false, true, undefined],
    ['Outdated-mod report note', 'waiting', false, true, undefined],
    ['Submit scanner false-positive', 'waiting', false, true, undefined],
    ['Explicit waiting phrase in tag', 'waiting', false, true, undefined],
    ['Explicit queued-for-owner-pick tag', 'waiting', false, true, undefined],
    ['Minimap canvas draw', 'waiting', false, true, undefined],
    ['Clean copy mismatch', 'picked', false, false, undefined],
    ['Client-side equip', 'picked', false, false, undefined],
    ['Window key fix', 'picked', false, false, undefined],
    ['Fill foundation trim', 'picked', false, false, undefined],
    ['Remove replaced versions fails', 'picked', false, false, undefined],
    ['Sidecar validation crash', 'picked', false, false, undefined],
    ['Crucible private packs', 'picked', false, false, undefined],
    ['label folder button', 'picked', false, false, '32.25'],
    ['Alternative ingredients', 'picked', false, false, undefined],
    ['Wrapped tooltips', 'done', false, false, 'dev.32.30'],
    ['Windowed cursor alignment', 'done', false, false, 'dev.32.32'],
    ['Inline release beats NEW', 'done', false, false, 'dev.32.30'],
    ['Trailing release tag beats NEW', 'done', false, false, 'dev.32.32'],
    ['Shipped idea beats IDEA', 'done', false, false, '1.5.0'],
    ['Fixed bug beats BUG', 'done', false, false, '32.30'],
    ['Log label issue', 'done', false, false, undefined],
    ['Hide a mod from one profile', 'declined', true, true, undefined],
    ['Slow startup pass', 'declined', true, true, undefined],
    ['Secret stair placement issue', 'declined', true, true, undefined],
    ['Climbing report', 'declined', true, true, undefined],
    ['Startup timings', 'declined', true, true, undefined],
    ['Crash on Bazzite', 'other', false, true, undefined],
    ['AppImage closes in gaming mode', 'other', false, true, undefined],
    ['Mod security review', 'other', false, true, undefined],
    ['Editor caps level at 50', 'other', false, true, undefined],
    ['Unrouted confirmed bug', 'other', false, true, undefined],
    ['Recorded terminal decision', 'other', false, true, undefined],
    ['Lowercase later in support tag', 'other', false, true, undefined],
    ['Chest refill report', 'other', false, true, undefined],
    ['Clone component question', 'other', false, true, undefined],
    ['Untagged waiting on owner pick', 'waiting', false, true, undefined],
    ['Untagged queued for owner pick', 'waiting', false, true, undefined],
    ['Untagged released in body', 'done', false, false, 'dev.32.32'],
    ['Untagged routed in body', 'picked', false, false, undefined],
    ['Untagged not routed in body', 'waiting', false, true, undefined],
  ];
  for (const [needle, status, later, decidable, version] of cases) {
    const e = find(needle);
    assert.equal(e.status, status, `${needle} status`);
    assert.equal(e.later, later, `${needle} later`);
    assert.equal(e.decidable, decidable, `${needle} decidable`);
    if (version !== undefined) assert.equal(e.version, version, `${needle} version`);
  }
});

test('applyDecisions round-trips cleanly across NEW, QUEUED owner picks, IDEA, OWNER PICKS, LATER, and PARKED formats', () => {
  const md = `# Kiln request list

## [NEW · 12-09 4:00 AM ET · GitHub frostdev-ops/kiln#236 (tester)] Full skill-tree control
- Waiting on owner pick.

## [QUEUED · owner picks · 12-08 9:09 PM ET] Launcher GitHub update check
- Skips .kiln archive hashing.

## [IDEA 12-06 4:57 PM · Mod Alpha (Nexus 400) · owner picks] Cross-base linking
- Reach across bases.

## [OWNER PICKS · idea · after the pause] 12-04 ~10:15 pm: Fluid options
- Material behaviour patch first.

## [RELEASED 0.2.0-dev.32.30 · 12-09 2:55 AM ET] Wrapped tooltips
- Shipped.

## [IN PROGRESS · 12-09 11:34 AM ET · owner] Client-side equip
- Lane running.

## [PARKED by owner 12-07 ~1:55 pm: "no effort right now"] Slow startup pass
- Parked.

## Open bullets
- **[OWNER DECISION · 12-08 6:03 AM ET] Minimap canvas draw:** open design choice.
- [LATER] 12-08 5:47 AM ET, Pebble: Secret stair placement issue.
`;
  const mod = Date.parse('2026-12-09T17:00:00Z');
  const t1 = Date.parse('2026-12-09T17:10:00Z');
  const t2 = Date.parse('2026-12-09T17:11:00Z');
  const t3 = Date.parse('2026-12-09T17:12:00Z');
  const initial = parseRequests(md, { modified: mod });
  const idOf = (needle) => (initial.entries.find((e) => e.text.includes(needle)) || assert.fail(`no ${needle}`)).id;

  const openNeedles = [
    'Full skill-tree control',
    'Launcher GitHub update check',
    'Cross-base linking',
    'Fluid options',
    'Slow startup pass',
    'Minimap canvas draw',
    'Secret stair placement issue',
  ];
  for (const needle of openNeedles) {
    const id = idOf(needle);
    for (const decision of ['approve', 'decline', 'later', 'custom']) {
      const d = decision === 'custom'
        ? { seq: 1, card: id, decision, at: t1, note: 'check DONE? later?' }
        : { seq: 1, card: id, decision, at: t1 };
      const out = applyDecisions(md, [d], { modified: mod });
      assert.equal(out.results[0].outcome, 'applied', `${needle} ${decision}`);
      const reparsed = parseRequests(out.text, { modified: mod }).entries.find((e) => e.id === id);
      assert.ok(reparsed, `${needle} ${decision} kept id`);
    }
    // multi-step: custom -> later -> approve preserves id and transitions cleanly
    const step1 = applyDecisions(md, [{ seq: 1, card: id, decision: 'custom', at: t1, note: 'follow up next week' }], { modified: mod });
    assert.equal(step1.results[0].outcome, 'applied', `${needle} step1 custom`);
    const step2 = applyDecisions(step1.text, [{ seq: 2, card: id, decision: 'later', at: t2 }], { modified: mod });
    assert.equal(step2.results[0].outcome, 'applied', `${needle} step2 later`);
    const step3 = applyDecisions(step2.text, [{ seq: 3, card: id, decision: 'approve', at: t3 }], { modified: mod });
    assert.equal(step3.results[0].outcome, 'applied', `${needle} step3 approve`);
    const finalEntry = parseRequests(step3.text, { modified: mod }).entries.find((e) => e.id === id);
    assert.equal(finalEntry.status, 'picked', `${needle} final picked`);
    assert.equal(finalEntry.later, false, `${needle} final not later`);
  }

  // bare [LATER] is stripped when decided, while richer tags stay as [was: ...]
  const laterApproved = applyDecisions(md, [{ seq: 1, card: idOf('Secret stair'), decision: 'approve', at: t1 }], { modified: mod });
  assert.match(laterApproved.text, /^- \*\*\[OWNER GO via HQ 12-09 12:10 pm\]\*\* 12-08 5:47 AM ET, Pebble: Secret stair/m);
  const newApproved = applyDecisions(md, [{ seq: 1, card: idOf('Full skill-tree'), decision: 'approve', at: t1 }], { modified: mod });
  assert.match(newApproved.text, /^## \[OWNER GO via HQ 12-09 12:10 pm\] \[was: NEW · 12-09 4:00 AM ET · GitHub frostdev-ops\/kiln#236 \(tester\)\] Full skill-tree control/m);
  const queuedApproved = applyDecisions(md, [{ seq: 1, card: idOf('Launcher GitHub'), decision: 'approve', at: t1 }], { modified: mod });
  assert.match(queuedApproved.text, /^## \[OWNER GO via HQ 12-09 12:10 pm\] \[was: QUEUED · owner picks · 12-08 9:09 PM ET\] Launcher GitHub update check/m);

  // RELEASED and IN PROGRESS entries refuse decisions (not-open) but still accept custom notes without changing status
  for (const [needle, keepStatus] of [['Wrapped tooltips', 'done'], ['Client-side equip', 'picked']]) {
    const id = idOf(needle);
    for (const decision of ['approve', 'decline', 'later']) {
      const refused = applyDecisions(md, [{ seq: 1, card: id, decision, at: t1 }], { modified: mod });
      assert.equal(refused.results[0].outcome, 'not-open', `${needle} ${decision}`);
      assert.equal(refused.text, md);
    }
    const noted = applyDecisions(md, [{ seq: 2, card: id, decision: 'custom', at: t1, note: 'verified live' }], { modified: mod });
    assert.equal(noted.results[0].outcome, 'applied', `${needle} custom`);
    assert.equal(parseRequests(noted.text, { modified: mod }).entries.find((e) => e.id === id).status, keepStatus);
  }
});

test('review regressions: negation variants, winning-match put-off check, BUG CONFIRMED negation, parallel QUEUED/OWNER PICKS phrases, WITHDRAWN, mid-tag LATER, and body PARKED', () => {
  const md = `# Kiln request list

## Untagged mixed-case not released
Not RELEASED yet.

## Untagged uppercase NOT RELEASED
NOT RELEASED.

## Untagged not yet released in body
Not yet RELEASED.

## Untagged parked in body
PARKED for now.

## Untagged parked then closed in body
PARKED earlier; CLOSED permanently.

## [DECLINED 12-09: parked idea] Permanent decline mentioning parked
- Not happening.

## [CLOSED 12-09: not now, maybe later] Permanent close mentioning later
- Closed.

## [WITHDRAWN 12-09: reporter may retry later] Permanent withdrawal mentioning later
- Reporter withdrew.

## [WITHDRAWN by reporter 10:58 · Shaper] Direct withdrawn tag
- Withdrew after retesting.

## [IDEA · LATER] Mid-tag uppercase LATER is put off
- Deferred to later.

## [IDEA · not yet released · not yet fixed · not yet built] Negated not-yet words stay waiting
- Still open.

## [NEW · not yet routed to work-ac] Negated not-yet routed stays waiting
- Not dispatched yet.

## [BUG CONFIRMED · not routed to work-ac] Negated routed confirmed bug stays other
- Waiting for a lane.

## [BUG CONFIRMED · not yet routed to work-ac] Negated not-yet routed confirmed bug stays other
- Waiting for a lane.

## [BUG CONFIRMED · not assigned to anyone] Negated assigned confirmed bug stays other
- Unassigned.

## [BUG CONFIRMED · not yet assigned to work-ac] Negated not-yet assigned confirmed bug stays other
- Unassigned.

## [BUG CONFIRMED · assigned to 302def7e] Assigned confirmed bug is picked
- Assigned.

## [QUEUED · owner to pick · 12-09] Queued with owner to pick waits
- Waiting.

## [QUEUED · waiting on owner pick · 12-09] Queued with waiting on owner pick waits
- Waiting.

## [QUEUED · waiting for the owner · 12-09] Queued with waiting for the owner waits
- Waiting.

## [OWNER PICKS · sent to work-ac] Owner picks sent to worker is picked
- Dispatched.

## [OWNER PICKS · handed to work-40] Owner picks handed to worker is picked
- Dispatched.

## [OWNER PICKS · PASSED to work-ac] Owner picks passed to worker is picked
- Dispatched.

## [QUEUED · owner picks · sent to work-ac] Queued owner picks sent to worker is picked
- Dispatched.

## [OWNER PICKS · not sent to work-ac] Negated dispatch on owner picks stays waiting
- Still waiting.

## [LATER via HQ 12-09 12:10 pm] [DECLINED 12-09: parked idea] Re-decided card keeps permanent secondary tag unwrapped
- Secondary tag is not a put-off tag.
`;
  const mod = Date.parse('2026-12-09T17:00:00Z');
  const at = Date.parse('2026-12-09T17:15:00Z');
  const res = parseRequests(md, { modified: mod });
  const find = (needle) => res.entries.find((e) => e.title.includes(needle) || e.text.includes(needle)) || assert.fail(`missing ${needle}`);
  const cases = [
    ['Untagged mixed-case not released', 'waiting', false, true],
    ['Untagged uppercase NOT RELEASED', 'waiting', false, true],
    ['Untagged not yet released in body', 'waiting', false, true],
    ['Untagged parked in body', 'declined', true, true],
    ['Untagged parked then closed in body', 'declined', false, false],
    ['Permanent decline mentioning parked', 'declined', false, false],
    ['Permanent close mentioning later', 'declined', false, false],
    ['Permanent withdrawal mentioning later', 'declined', false, false],
    ['Direct withdrawn tag', 'declined', false, false],
    ['Mid-tag uppercase LATER is put off', 'declined', true, true],
    ['Negated not-yet words stay waiting', 'waiting', false, true],
    ['Negated not-yet routed stays waiting', 'waiting', false, true],
    ['Negated routed confirmed bug stays other', 'other', false, true],
    ['Negated not-yet routed confirmed bug stays other', 'other', false, true],
    ['Negated assigned confirmed bug stays other', 'other', false, true],
    ['Negated not-yet assigned confirmed bug stays other', 'other', false, true],
    ['Assigned confirmed bug is picked', 'picked', false, false],
    ['Queued with owner to pick waits', 'waiting', false, true],
    ['Queued with waiting on owner pick waits', 'waiting', false, true],
    ['Queued with waiting for the owner waits', 'waiting', false, true],
    ['Owner picks sent to worker is picked', 'picked', false, false],
    ['Owner picks handed to worker is picked', 'picked', false, false],
    ['Owner picks passed to worker is picked', 'picked', false, false],
    ['Queued owner picks sent to worker is picked', 'picked', false, false],
    ['Negated dispatch on owner picks stays waiting', 'waiting', false, true],
  ];
  for (const [needle, status, later, decidable] of cases) {
    const e = find(needle);
    assert.equal(e.status, status, `${needle} status`);
    assert.equal(e.later, later, `${needle} later`);
    assert.equal(e.decidable, decidable, `${needle} decidable`);
  }

  // permanent declines mentioning parked/later refuse approve/later
  for (const needle of ['Permanent decline mentioning parked', 'Permanent close mentioning later', 'Permanent withdrawal mentioning later']) {
    const id = find(needle).id;
    for (const decision of ['approve', 'later']) {
      const out = applyDecisions(md, [{ seq: 1, card: id, decision, at }], { modified: mod });
      assert.equal(out.results[0].outcome, 'not-open', `${needle} ${decision}`);
      assert.equal(out.text, md);
    }
  }

  // retag checks PUT_OFF only against the winning status match, never wrapping permanent DECLINED tags in [was: ...]
  const redecided = applyDecisions(md, [{ seq: 2, card: find('Re-decided card keeps permanent secondary tag').id, decision: 'approve', at }], { modified: mod });
  assert.equal(redecided.results[0].outcome, 'applied');
  assert.match(redecided.text, /^## \[OWNER GO via HQ 12-09 12:15 pm\] \[DECLINED 12-09: parked idea\] Re-decided card keeps permanent secondary tag unwrapped$/m);

  // mid-tag [IDEA · LATER] and body-fallback PARKED round-trip cleanly through approve
  for (const needle of ['Mid-tag uppercase LATER is put off', 'Untagged parked in body']) {
    const id = find(needle).id;
    const out = applyDecisions(md, [{ seq: 3, card: id, decision: 'approve', at }], { modified: mod });
    assert.equal(out.results[0].outcome, 'applied', `${needle} approve`);
    const reparsed = parseRequests(out.text, { modified: mod }).entries.find((e) => e.id === id);
    assert.equal(reparsed.status, 'picked', `${needle} reparsed picked`);
    assert.equal(reparsed.later, false, `${needle} reparsed not later`);
  }
});
