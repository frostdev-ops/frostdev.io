#!/usr/bin/env node
// Generates Kiln's release notes data for https://frostdev.io/kiln/announcements from Kiln's Markdown release notes.
//
//   # Sync every release note from a Kiln checkout (merges into existing history, preserving pre-dev.21 notes):
//   node scripts/kiln-release-notes.mjs --notes-dir <kiln>/docs/kiln/release-notes
//
//   # Upsert a single finished release folder (reads <folder>/RELEASE-NOTES.md and README.txt Built date):
//   node scripts/kiln-release-notes.mjs --release-folder <kiln-version-folder> [--released YYYY-MM-DD]
//
//   # Upsert a single Markdown file:
//   node scripts/kiln-release-notes.mjs --file <path.md> --version <version> [--date YYYY-MM-DD]
//
// Outputs:
//   - src/data/kilnReleaseNotes.json         Compact index of every release, sorted newest first.
//   - src/data/kiln-release-notes/<series>.json  Full structured sections per series (loaded by detail pages and on demand).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const GITHUB_RELEASES = 'https://github.com/frostdev-ops/kiln/releases/tag/';
const SITE_ROOT = fileURLToPath(new URL('..', import.meta.url));
const DEFAULT_INDEX_OUT = join(SITE_ROOT, 'src/data/kilnReleaseNotes.json');
const DEFAULT_SERIES_DIR = join(SITE_ROOT, 'src/data/kiln-release-notes');
const DEFAULT_ROADMAP = join(SITE_ROOT, 'src/data/kilnRoadmap.json');
const DEFAULT_RELEASE = join(SITE_ROOT, 'src/data/kilnRelease.json');
const DEFAULT_WIKI_DIR = join(SITE_ROOT, 'src/content/kiln-wiki');

const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)(?:-dev\.(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-beta\.(\d+))?)?$/;

export class ReleaseNotesError extends Error {}

export function parseVersion(version) {
  const m = VERSION_RE.exec(String(version || '').trim());
  if (!m) throw new ReleaseNotesError(`Not a supported Kiln version: "${version}"`);
  const [, major, minor, patch, devMajor, devMinor, devHotfix, beta] = m;
  const isDev = devMajor !== undefined;
  return {
    raw: m[0],
    major: Number(major),
    minor: Number(minor),
    patch: Number(patch),
    isDev,
    devMajor: isDev ? Number(devMajor) : null,
    devMinor: devMinor !== undefined ? Number(devMinor) : null,
    devHotfix: devHotfix !== undefined ? Number(devHotfix) : null,
    beta: beta !== undefined ? Number(beta) : null,
  };
}

/** Descending comparator: newest Kiln release first. */
export function compareVersionsDesc(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (pa.major !== pb.major) return pb.major - pa.major;
  if (pa.minor !== pb.minor) return pb.minor - pa.minor;
  if (pa.patch !== pb.patch) return pb.patch - pa.patch;
  // Stable release sorts above dev prereleases of the same X.Y.Z.
  if (pa.isDev !== pb.isDev) return pa.isDev ? 1 : -1;
  if (pa.isDev && pb.isDev) {
    if (pa.devMajor !== pb.devMajor) return pb.devMajor - pa.devMajor;
    const am = pa.devMinor ?? -1;
    const bm = pb.devMinor ?? -1;
    if (am !== bm) return bm - am;
    const ah = pa.devHotfix ?? -1;
    const bh = pb.devHotfix ?? -1;
    if (ah !== bh) return bh - ah;
    // Non-beta sorts above beta of the same version.
    if ((pa.beta === null) !== (pb.beta === null)) return pa.beta === null ? -1 : 1;
    if (pa.beta !== null && pb.beta !== null && pa.beta !== pb.beta) return pb.beta - pa.beta;
  }
  return 0;
}

/** Short display version matching src/lib/kilnRoadmap.ts (e.g. "dev.33.9", "1.0.0"). */
export function versionShort(version) {
  const p = parseVersion(version);
  if (!p.isDev) return p.raw;
  return p.raw.slice(`${p.major}.${p.minor}.${p.patch}-`.length);
}

/** Anchor/URL slug matching src/lib/kilnRoadmap.ts and tools/release/roadmap.py (e.g. "dev-33-9"). */
export function versionId(version) {
  return versionShort(version).replaceAll('.', '-');
}

export function isPatchVersion(version) {
  const p = parseVersion(version);
  if (p.isDev) return p.devMinor !== null;
  return p.patch > 0;
}

export function isBetaVersion(version) {
  return parseVersion(version).beta !== null;
}

export function seriesInfo(version) {
  const p = parseVersion(version);
  if (!p.isDev) {
    return { id: `v${p.major}-${p.minor}`, label: `${p.major}.${p.minor}` };
  }
  if (p.devMajor >= 29) {
    return { id: `dev-${p.devMajor}`, label: `dev.${p.devMajor}` };
  }
  if (p.devMajor >= 21) {
    return { id: 'dev-21-28', label: 'dev.21–28' };
  }
  return { id: 'dev-10-20', label: 'dev.10–20' };
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

const SECTION_KINDS = [
  [/^players?(?:\s+and\s+server\s+(?:owners|operators|admins))?$/, 'players'],
  [/^(?:the\s+launcher|creative\s+mode|highlights|changes|overview|what'?s\s+new|mods\s+of\s+other\s+loaders)$/, 'players'],
  [/^server\s+(?:owners|operators|admins)$/, 'servers'],
  [/^(?:mod\s+authors?(?:\s+notes)?|modders(?:\s+and\s+server\s+(?:admins|owners))?|mod\s+developers|translators)$/, 'authors'],
  [/^(?:fixes|fixed|bug\s+fixes|changed|github\s+issue\b.*)$/, 'fixed'],
  [/^(?:not\s+yet\s+(?:seen|tried|verified)\b.*|on,\s+not\s+yet\s+confirmed\b.*|client\s+checklist)$/, 'pending'],
  [/^(?:known\s+(?:issues|limits)|breaking\s+and\s+behaviour\s+changes)$/, 'known'],
];

export function classifySection(title) {
  const clean = String(title || '').toLowerCase().replace(/^for\s+/, '').trim();
  for (const [re, kind] of SECTION_KINDS) {
    if (re.test(clean)) return kind;
  }
  return 'other';
}

export function loadWikiSlugs(wikiDir = DEFAULT_WIKI_DIR) {
  if (!existsSync(wikiDir)) return new Set();
  return new Set(
    readdirSync(wikiDir)
      .filter((name) => name.endsWith('.md'))
      .map((name) => name.slice(0, -3)),
  );
}

/**
 * Rewrites relative markdown links inside Kiln release notes so frostdev.io never emits broken relative links
 * or repository-internal paths:
 *   - Sibling release notes (0.2.0-dev.X.Y.md) -> /kiln/announcements/dev-X-Y
 *   - Relative doc links whose slug matches a published Kiln wiki page -> /kiln/wiki/<slug>
 *   - Other repo-relative links (../services/..., ../../re/...) -> plain readable text (or inline code for filenames)
 *   - Public https:// and /kiln/... links stay intact.
 */
export function normalizeMarkdownLinks(text, wikiSlugs = new Set()) {
  if (!text) return '';
  // Preserve inline code spans verbatim so we never alter markdown-like syntax inside backticks.
  const codeSpans = [];
  const masked = text.replace(/`[^`]+`/g, (match) => {
    const idx = codeSpans.push(match) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  const rewritten = masked.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label, rawTarget) => {
    const target = rawTarget.trim();
    if (/^https:\/\//.test(target) || target.startsWith('/')) {
      return `[${label}](${target})`;
    }
    const sibling = /^(?:\.\/)?(\d+\.\d+\.\d+(?:-dev\.\d+(?:\.\d+){0,2}(?:-beta\.\d+)?)?)\.md(?:#([A-Za-z0-9._-]+))?$/.exec(target);
    if (sibling) {
      try {
        const id = versionId(sibling[1]);
        const frag = sibling[2] ? `#${slugify(sibling[2])}` : '';
        return `[${label}](/kiln/announcements/${id}${frag})`;
      } catch {
        return label;
      }
    }
    if (target.startsWith('#')) {
      return `[${label}](#${slugify(target.slice(1))})`;
    }
    const mdTarget = /^(?:\.\.\/)+([^#?]+)\.md(?:#([A-Za-z0-9._-]+))?$/.exec(target);
    if (mdTarget) {
      const base = basename(mdTarget[1]);
      if (wikiSlugs.has(base)) {
        const frag = mdTarget[2] ? `#${slugify(mdTarget[2])}` : '';
        return `[${label}](/kiln/wiki/${base}${frag})`;
      }
    }
    // Unmapped repo-relative link: keep readable label without emitting a dead link.
    if (/\.md$/i.test(label) || /^[a-z0-9_-]+\/[a-z0-9_./-]+$/i.test(label)) {
      return `\`${label}\``;
    }
    return label;
  });

  return rewritten.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx) => codeSpans[Number(idx)] ?? '');
}

/** Strips markdown inline syntax to produce plain readable text for summaries/meta descriptions. */
export function stripMarkdown(text) {
  return String(text || '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits a bullet string into an optional bold lead-in title, extracted PR/issue tags, and body text.
 * Examples:
 *   "**Two-way skill tree bridges ([#323](https://...)).** Kiln provides..."
 *   -> { lead: "Two-way skill tree bridges", tags: [{ label: "#323", href: "https://..." }], body: "Kiln provides..." }
 */
export function splitBullet(rawText) {
  const text = rawText.trim();
  const match = /^\*\*([\s\S]+?)\*\*\s*([\s\S]*)$/.exec(text);
  if (!match) {
    return { body: text };
  }
  let lead = match[1].trim();
  let body = match[2].trim();
  // If the bold span is tiny (e.g. a single UI label like "**Change parts** on the Runtime page...")
  // followed immediately by lowercase continuation without terminal punctuation inside the bold,
  // keep it as a plain bullet unless it clearly ends a clause or carries punctuation.
  const endsSentence = /[.!?:;]$/.test(lead);
  const startsLower = /^[a-z,;(]/.test(body);
  if (!endsSentence && startsLower && body.length > 0 && lead.split(/\s+/).length <= 4 && !lead.includes('(')) {
    return { body: text };
  }
  // Remove leading colon/dash separator on body (e.g. "**Foo**: bar" -> lead "Foo", body "bar").
  if (/^[:—–-]\s+/.test(body)) {
    body = body.replace(/^[:—–-]\s+/, '');
  }
  // Extract trailing issue/PR parentheticals like "([#323](https://...))" or "(#317, #318)" from the lead-in.
  const tags = [];
  const cleanLead = lead
    .replace(/\s*\(((?:[^()]|\([^()]*\))*#\d+(?:[^()]|\([^()]*\))*)\)\s*([.!?:;]?)$/, (_full, inside, punct) => {
      const linkMatches = [...inside.matchAll(/\[((?:PR\s+)?#\d+)\]\((https:\/\/[^)\s]+)\)/gi)];
      if (linkMatches.length) {
        for (const lm of linkMatches) tags.push({ label: lm[1].replace(/^PR\s+/i, 'PR '), href: lm[2] });
      } else {
        for (const bare of inside.matchAll(/(?:PR\s+)?#\d+/gi)) {
          tags.push({ label: bare[0].replace(/^PR\s+/i, 'PR ') });
        }
      }
      return punct || '';
    })
    .replace(/[.!?:;]+$/, '')
    .trim();

  const item = { lead: cleanLead || lead.replace(/[.!?:;]+$/, '').trim(), body };
  if (tags.length) item.tags = tags;
  return item;
}

function extractApiInfo(md) {
  // Look for explicit Mod API / Kiln.Api version mentions in the notes.
  const m = /\b(?:Mod\s+API|Kiln\.Api)\s+(\d+\.\d+\.\d+)\b([^\n.]*)/i.exec(md);
  if (!m) return { apiVersion: null, apiUnchanged: false };
  const apiVersion = m[1];
  const rest = m[2] || '';
  const apiUnchanged = /\b(?:unchanged|stays?\s+on|same\s+as|no\s+public\s+api)\b/i.test(rest);
  return { apiVersion, apiUnchanged };
}

function parseListItems(lines, wikiSlugs) {
  const items = [];
  let current = null;
  for (const entry of lines) {
    if (entry.indent >= 2 && current) {
      const subText = normalizeMarkdownLinks(entry.text, wikiSlugs);
      const subItem = splitBullet(subText);
      if (!current.children) current.children = [];
      current.children.push(subItem);
    } else {
      const normText = normalizeMarkdownLinks(entry.text, wikiSlugs);
      current = splitBullet(normText);
      items.push(current);
    }
  }
  return items;
}

/** Parses one Kiln release notes Markdown document into structured data. */
export function parseReleaseNotesMarkdown(md, { version, date = null, roadmapEntry = null, wikiSlugs = new Set() } = {}) {
  parseVersion(version);
  const id = versionId(version);
  const short = versionShort(version);
  const series = seriesInfo(version);
  const patch = isPatchVersion(version);
  const beta = isBetaVersion(version);

  const normalized = String(md || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  let h1 = null;
  const leadParagraphs = [];
  const leadBullets = [];
  const sections = [];

  let currentSection = null;
  let paraBuf = [];
  let listBuf = [];
  let codeFence = null;
  let codeLang = '';
  let codeBuf = [];

  const usedIds = new Set();
  const uniqueId = (base) => {
    let candidate = slugify(base);
    let n = 2;
    while (usedIds.has(candidate)) {
      candidate = `${slugify(base)}-${n++}`;
    }
    usedIds.add(candidate);
    return candidate;
  };

  const flushPara = () => {
    if (!paraBuf.length) return;
    const joined = normalizeMarkdownLinks(paraBuf.join(' ').trim(), wikiSlugs);
    paraBuf = [];
    if (!joined) return;
    if (currentSection) {
      currentSection.blocks.push({ type: 'paragraph', text: joined });
    } else {
      leadParagraphs.push(joined);
    }
  };

  const flushList = () => {
    if (!listBuf.length) return;
    const parsed = parseListItems(listBuf, wikiSlugs);
    listBuf = [];
    if (currentSection) {
      currentSection.blocks.push({ type: 'list', items: parsed });
    } else {
      leadBullets.push(...parsed);
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (codeFence) {
      if (fenceMatch && fenceMatch[1][0] === codeFence[0] && fenceMatch[1].length >= codeFence.length && !fenceMatch[2].trim()) {
        const block = { type: 'code', lang: codeLang, code: codeBuf.join('\n') };
        if (currentSection) currentSection.blocks.push(block);
        else {
          currentSection = { id: uniqueId('highlights'), kind: 'players', title: 'Highlights', blocks: [block] };
          sections.push(currentSection);
        }
        codeFence = null;
        codeLang = '';
        codeBuf = [];
      } else {
        codeBuf.push(rawLine);
      }
      continue;
    }
    if (fenceMatch) {
      flushPara();
      flushList();
      codeFence = fenceMatch[1];
      codeLang = fenceMatch[2].trim();
      codeBuf = [];
      continue;
    }

    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }

    const headingMatch = /^ {0,3}(#{1,6})\s+(.+?)(?:\s+#+)?$/.exec(line);
    if (headingMatch) {
      flushPara();
      flushList();
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      if (level === 1 && h1 === null) {
        h1 = headingText;
      } else if (level <= 2) {
        currentSection = {
          id: uniqueId(headingText),
          kind: classifySection(headingText),
          title: headingText,
          blocks: [],
        };
        sections.push(currentSection);
      } else {
        if (!currentSection) {
          currentSection = { id: uniqueId('highlights'), kind: 'players', title: 'Highlights', blocks: [] };
          sections.push(currentSection);
        }
        currentSection.blocks.push({
          type: 'subheading',
          id: uniqueId(`${currentSection.id}-${headingText}`),
          text: normalizeMarkdownLinks(headingText, wikiSlugs),
        });
      }
      continue;
    }

    const bulletMatch = /^( *)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
    if (bulletMatch) {
      flushPara();
      listBuf.push({ indent: bulletMatch[1].length, text: bulletMatch[2].trim() });
      continue;
    }

    if (listBuf.length && /^\s+\S/.test(line)) {
      listBuf[listBuf.length - 1].text += ` ${line.trim()}`;
      continue;
    }

    flushList();
    paraBuf.push(line.trim());
  }
  flushPara();
  flushList();

  // Early releases (like dev.10) list bullets directly under H1 without an H2 heading.
  if (leadBullets.length) {
    sections.unshift({
      id: uniqueId('changes'),
      kind: 'players',
      title: 'Changes',
      blocks: [{ type: 'list', items: leadBullets }],
    });
  }

  // Filter out empty sections (if a heading had nothing under it).
  const cleanSections = sections.filter((s) => s.blocks.length > 0);
  const { apiVersion, apiUnchanged } = extractApiInfo(normalized);

  // Compute summary text, highlights, and change counts.
  const summaryParagraphs = leadParagraphs.length
    ? leadParagraphs
    : roadmapEntry?.summary
      ? [roadmapEntry.summary]
      : [];

  const summaryPlain = stripMarkdown(summaryParagraphs[0] || '');

  const primarySections = cleanSections.filter((s) => !['pending', 'known', 'other'].includes(s.kind));
  const countSource = primarySections.length ? primarySections : cleanSections;
  let changeCount = 0;
  const highlights = [];
  for (const sec of countSource) {
    for (const block of sec.blocks) {
      if (block.type !== 'list') continue;
      changeCount += block.items.length;
      for (const item of block.items) {
        if (highlights.length >= 4) continue;
        const candidate = stripMarkdown(item.lead || item.body);
        if (!candidate) continue;
        // Skip generic boilerplate bullets in archive preview chips.
        if (/^(?:how to get it|mods built for this release|mod api \d)/i.test(candidate)) continue;
        const shortChip = candidate.length > 96 ? `${candidate.slice(0, 93).trimEnd()}…` : candidate;
        highlights.push(shortChip);
      }
    }
  }

  const title = roadmapEntry?.title || (h1 && h1 !== `Kiln ${version}` ? h1 : `Kiln ${version}`);
  const sectionKinds = [...new Set(cleanSections.map((s) => s.kind))];

  const index = {
    version,
    id,
    short,
    series: series.id,
    seriesLabel: series.label,
    patch,
    ...(beta ? { beta: true } : {}),
    date: date || roadmapEntry?.date || null,
    title,
    summary: summaryPlain,
    ...(apiVersion ? { apiVersion, apiUnchanged } : {}),
    changeCount,
    sectionKinds,
    highlights,
    githubUrl: `${GITHUB_RELEASES}v${version}`,
  };

  const detail = {
    ...index,
    lead: summaryParagraphs,
    sections: cleanSections,
  };

  return { index, detail };
}

function loadRoadmapMap(roadmapPath = DEFAULT_ROADMAP) {
  const map = new Map();
  if (!existsSync(roadmapPath)) return map;
  const data = JSON.parse(readFileSync(roadmapPath, 'utf8'));
  for (const r of [...(data.released || []), ...(data.upcoming || [])]) {
    if (r?.version) map.set(r.version, r);
  }
  return map;
}

function loadCurrentReleaseDate(releasePath = DEFAULT_RELEASE) {
  if (!existsSync(releasePath)) return null;
  try {
    const data = JSON.parse(readFileSync(releasePath, 'utf8'));
    return data?.version && data?.released ? { version: data.version, date: data.released } : null;
  } catch {
    return null;
  }
}

function readExistingStore(indexPath, seriesDir) {
  const details = new Map();
  if (!existsSync(indexPath)) return details;
  const idx = JSON.parse(readFileSync(indexPath, 'utf8'));
  const loadedSeries = new Map();
  for (const entry of idx.releases || []) {
    if (!loadedSeries.has(entry.series)) {
      const file = join(seriesDir, `${entry.series}.json`);
      loadedSeries.set(entry.series, existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { releases: {} });
    }
    const detail = loadedSeries.get(entry.series)?.releases?.[entry.id];
    if (detail) details.set(entry.version, { index: entry, detail });
  }
  return details;
}

function writeIfChanged(path, content) {
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return false;
  writeFileSync(path, content);
  return true;
}

function writeStore(entriesMap, indexPath, seriesDir) {
  const sorted = [...entriesMap.values()].sort((a, b) => compareVersionsDesc(a.index.version, b.index.version));
  if (!sorted.length) throw new ReleaseNotesError('No release notes to write.');

  // Build ordered series summary (newest series first).
  const seriesOrder = [];
  const seriesBuckets = new Map();
  for (const item of sorted) {
    const { series, seriesLabel, id, version, date } = item.index;
    if (!seriesBuckets.has(series)) {
      const bucket = {
        id: series,
        label: seriesLabel,
        count: 0,
        latest: version,
        latestId: id,
        latestDate: date,
        oldest: version,
        oldestDate: date,
        releases: {},
      };
      seriesBuckets.set(series, bucket);
      seriesOrder.push(bucket);
    }
    const bucket = seriesBuckets.get(series);
    bucket.count += 1;
    bucket.oldest = version;
    bucket.oldestDate = date;
    bucket.releases[id] = item.detail;
  }

  mkdirSync(seriesDir, { recursive: true });
  const changedFiles = [];

  const indexDoc = {
    latestVersion: sorted[0].index.version,
    latestId: sorted[0].index.id,
    totalCount: sorted.length,
    series: seriesOrder.map(({ releases: _r, ...meta }) => meta),
    releases: sorted.map((item) => item.index),
  };
  const indexText = `${JSON.stringify(indexDoc, null, 2)}\n`;
  if (writeIfChanged(indexPath, indexText)) changedFiles.push(indexPath);

  for (const bucket of seriesOrder) {
    const file = join(seriesDir, `${bucket.id}.json`);
    const payload = {
      series: bucket.id,
      label: bucket.label,
      count: bucket.count,
      releases: bucket.releases,
    };
    const text = `${JSON.stringify(payload, null, 2)}\n`;
    if (writeIfChanged(file, text)) changedFiles.push(file);
  }

  return { count: sorted.length, seriesCount: seriesOrder.length, latestVersion: sorted[0].index.version, changedFiles };
}

function readDateFromFolder(folder, explicitDate) {
  if (explicitDate) return explicitDate;
  const readme = join(folder, 'README.txt');
  if (existsSync(readme)) {
    const m = /\bBuilt (\d{4}-\d{2}-\d{2})/.exec(readFileSync(readme, 'utf8'));
    if (m) return m[1];
  }
  return new Date().toISOString().slice(0, 10);
}

/** Programmatic helper called by scripts/kiln-release-data.mjs when updating the site for a release. */
export function upsertReleaseNotesFromFolder(
  folder,
  {
    version,
    released,
    indexOut = DEFAULT_INDEX_OUT,
    seriesDir = DEFAULT_SERIES_DIR,
    roadmapPath = DEFAULT_ROADMAP,
    wikiDir = DEFAULT_WIKI_DIR,
  } = {},
) {
  const root = resolve(folder);
  const notesFile = join(root, 'RELEASE-NOTES.md');
  if (!existsSync(notesFile)) return null;
  const resolvedVersion = version || /^kiln-(\d.*)$/.exec(basename(root))?.[1];
  if (!resolvedVersion) throw new ReleaseNotesError(`Cannot infer Kiln version from folder ${root}; pass --version.`);
  if (isBetaVersion(resolvedVersion)) return null;

  const roadmapMap = loadRoadmapMap(roadmapPath);
  const wikiSlugs = loadWikiSlugs(wikiDir);
  const existing = readExistingStore(indexOut, seriesDir);
  const date = readDateFromFolder(root, released);
  const md = readFileSync(notesFile, 'utf8');
  const parsed = parseReleaseNotesMarkdown(md, {
    version: resolvedVersion,
    date,
    roadmapEntry: roadmapMap.get(resolvedVersion) || null,
    wikiSlugs,
  });
  existing.set(resolvedVersion, parsed);
  return writeStore(existing, indexOut, seriesDir);
}

/** Syncs all *.md release notes from one or more directories, merging with existing history unless replace=true. */
export function syncReleaseNotesDirs(
  dirs,
  {
    includeBeta = false,
    replace = false,
    indexOut = DEFAULT_INDEX_OUT,
    seriesDir = DEFAULT_SERIES_DIR,
    roadmapPath = DEFAULT_ROADMAP,
    releasePath = DEFAULT_RELEASE,
    wikiDir = DEFAULT_WIKI_DIR,
  } = {},
) {
  const roadmapMap = loadRoadmapMap(roadmapPath);
  const currentRel = loadCurrentReleaseDate(releasePath);
  const wikiSlugs = loadWikiSlugs(wikiDir);
  const store = replace ? new Map() : readExistingStore(indexOut, seriesDir);

  let imported = 0;
  for (const dir of dirs) {
    const abs = resolve(dir);
    if (!existsSync(abs)) throw new ReleaseNotesError(`Notes directory does not exist: ${abs}`);
    for (const file of readdirSync(abs).sort()) {
      if (!file.endsWith('.md')) continue;
      const version = file.slice(0, -3);
      if (!VERSION_RE.test(version)) continue;
      if (!includeBeta && isBetaVersion(version)) continue;
      const md = readFileSync(join(abs, file), 'utf8');
      const roadmapEntry = roadmapMap.get(version) || null;
      const prev = store.get(version)?.index;
      const date = roadmapEntry?.date || (currentRel?.version === version ? currentRel.date : null) || prev?.date || null;
      const parsed = parseReleaseNotesMarkdown(md, { version, date, roadmapEntry, wikiSlugs });
      store.set(version, parsed);
      imported += 1;
    }
  }
  const result = writeStore(store, indexOut, seriesDir);
  return { ...result, imported };
}

function usage() {
  return [
    'Usage:',
    '  node scripts/kiln-release-notes.mjs --notes-dir <dir> [--notes-dir <dir2>] [--replace] [--include-beta]',
    '  node scripts/kiln-release-notes.mjs --release-folder <dir> [--version <ver>] [--released YYYY-MM-DD]',
    '  node scripts/kiln-release-notes.mjs --file <path.md> --version <ver> [--date YYYY-MM-DD]',
    'Optional paths: [--index-out <json>] [--series-dir <dir>] [--roadmap <json>]',
  ].join('\n');
}

function main(argv) {
  const notesDirs = [];
  let releaseFolder = null;
  let singleFile = null;
  let version = null;
  let date = null;
  let includeBeta = false;
  let replace = false;
  let indexOut = DEFAULT_INDEX_OUT;
  let seriesDir = DEFAULT_SERIES_DIR;
  let roadmapPath = DEFAULT_ROADMAP;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new ReleaseNotesError(`${arg} needs a value.\n${usage()}`);
      return argv[++i];
    };
    if (arg === '--notes-dir') notesDirs.push(next());
    else if (arg === '--release-folder') releaseFolder = next();
    else if (arg === '--file') singleFile = next();
    else if (arg === '--version') version = next();
    else if (arg === '--date' || arg === '--released') date = next();
    else if (arg === '--include-beta') includeBeta = true;
    else if (arg === '--replace') replace = true;
    else if (arg === '--index-out') indexOut = resolve(next());
    else if (arg === '--series-dir') seriesDir = resolve(next());
    else if (arg === '--roadmap') roadmapPath = resolve(next());
    else if (arg === '--help' || arg === '-h') {
      console.log(usage());
      return;
    } else {
      throw new ReleaseNotesError(`Unknown argument: ${arg}\n${usage()}`);
    }
  }

  if (releaseFolder) {
    const res = upsertReleaseNotesFromFolder(releaseFolder, { version, released: date, indexOut, seriesDir, roadmapPath });
    if (!res) {
      console.log('kiln-release-notes: skipped (no RELEASE-NOTES.md or beta version)');
      return;
    }
    console.log(`kiln-release-notes: upserted ${version || basename(releaseFolder)} (${res.count} total releases, ${res.changedFiles.length} file(s) changed)`);
    return;
  }

  if (singleFile) {
    if (!version) throw new ReleaseNotesError('--file requires --version.');
    const roadmapMap = loadRoadmapMap(roadmapPath);
    const wikiSlugs = loadWikiSlugs();
    const existing = readExistingStore(indexOut, seriesDir);
    const md = readFileSync(resolve(singleFile), 'utf8');
    const roadmapEntry = roadmapMap.get(version) || null;
    const resolvedDate = date || roadmapEntry?.date || existing.get(version)?.index?.date || new Date().toISOString().slice(0, 10);
    const parsed = parseReleaseNotesMarkdown(md, { version, date: resolvedDate, roadmapEntry, wikiSlugs });
    existing.set(version, parsed);
    const res = writeStore(existing, indexOut, seriesDir);
    console.log(`kiln-release-notes: upserted ${version} (${res.count} total releases, ${res.changedFiles.length} file(s) changed)`);
    return;
  }

  if (notesDirs.length) {
    const res = syncReleaseNotesDirs(notesDirs, { includeBeta, replace, indexOut, seriesDir, roadmapPath });
    console.log(
      `kiln-release-notes: imported ${res.imported} files -> ${res.count} releases across ${res.seriesCount} series (latest ${res.latestVersion}; ${res.changedFiles.length} file(s) updated)`,
    );
    return;
  }

  throw new ReleaseNotesError(usage());
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof ReleaseNotesError ? `kiln-release-notes: ${error.message}` : error);
    process.exit(1);
  }
}
