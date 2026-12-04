// Crucible's Blueprint pages (src/scripts/crucible/blueprints.ts, blueprint.ts): the pure parts of what they say and
// read, kept here so node --test can check them (src/lib/crucibleBlueprints.test.mjs, npm run test:crucible).
// Blueprints are builds saved with Kiln Shaper; players read "blueprint" and "Crucible code", never the file format's
// name. The API contract is the Crucible repository's Blueprints API (kiln-wave shaper out/m9c/API.md).

export const BLUEPRINTS = '/kiln/crucible/blueprints';
export const BLUEPRINTS_API = '/kiln/crucible/api/v1/blueprints';
/** The tags a blueprint may have (the API's list answer repeats them as `tags`). */
export const BP_TAGS = ['house', 'castle', 'tower', 'village', 'garden', 'bridge', 'dungeon', 'decoration', 'terrain', 'other'] as const;
export const BP_SORTS = [['top', 'Top this month'], ['new', 'Newest'], ['downloads', 'Most downloaded']] as const;
/** The sort menu's choice for a search with words and no sort: Crucible ranks the best matches first. Never sent, never
 *  in an address. */
export const BP_BEST = ['best', 'Best match'] as const;
/** What the sort menu shows: the search's sort, else Best match with words, else Top this month. */
export const bpSortShown = (s: { q?: string; sort?: string }) =>
  s.sort && BP_SORTS.some(([v]) => v === s.sort) ? s.sort : s.q ? 'best' : 'top';
/** The sort a search sends for what the menu shows: none for Best match (Crucible's order with words) or for Top
 *  without words (its default); Top with words is a choice, so it is sent. */
export const bpSortSent = (shown: string, q: string) => (shown === 'best' || (shown === 'top' && !q) ? '' : shown);
export const BP_MAX_FILE = 8 << 20;
export const BP_MAX_PICTURE = 512 << 10;

/** A blueprint's page. */
export const blueprintPath = (code: string) => `${BLUEPRINTS}/${encodeURIComponent(code)}`;

/** Size in metres from the size in cells (half a metre each): "6 × 5 × 6 m". */
export function sizeText(size: readonly number[] | null | undefined) {
  if (!size || size.length !== 3) return '';
  const m = (n: number) => String(Math.round(n * 5) / 10);
  return `${size.map(m).join(' × ')} m`;
}

/** Upvotes, comments and reports work on any blueprint one can open, link-only ones too (as for packs). A hidden one
 *  (reports, HQ) or a taken-down one has none, even for its owner (only the owner sees `state`). */
export const bpCommunity = (b: { visibility?: string; state?: string }) => b.state !== 'hidden' && b.state !== 'removed';

/** Crucible's refusal in plain words: its newer ones (under review, account full, busy) in ours, the rest in its own. */
export function bpErrorText(e: { status: number; code: string; message: string }) {
  if (e.code === 'under-review') return "It can't be listed for everyone while the Kiln team looks at reports about it.";
  if (e.code === 'quota') return 'Your Crucible space is full (20 GB). Remove builds you no longer share to make room.';
  if (e.code === 'slow-down') return 'Crucible is busy taking other builds. Try again in a minute.';
  return e.message;
}

/** A Blueprints address's search as the page uses it: unknown sorts and tags are left out (never a failed load),
 *  tags at most 8 and once each, words at most 200 characters. */
export function bpCleanState(raw: Partial<Record<(typeof BP_FILTER_KEYS)[number], string>>): BlueprintState {
  const tags = [...new Set((raw.tags ?? '').split(',').map((t) => t.trim().toLowerCase()))]
    .filter((t) => (BP_TAGS as readonly string[]).includes(t)).slice(0, 8);
  const sort = raw.sort ?? '';
  return { q: (raw.q ?? '').trim().slice(0, 200), tags: tags.join(','), sort: BP_SORTS.some(([v]) => v === sort) ? sort : '' };
}

/** The code in a blueprint page's address (/kiln/crucible/blueprints/<code>), or null (also for an address that
 *  can't be decoded). */
export function codeFromPath(pathname: string): string | null {
  const m = /^\/kiln\/crucible\/blueprints\/([^/]{8,40})\/?$/.exec(pathname);
  if (!m) return null;
  let raw: string;
  try { raw = decodeURIComponent(m[1]); } catch { return null; }
  const found = parseAnyCode(raw);
  return found?.kind === 'blueprint' ? found.code : null;
}

export const tagLabel = (tag: string) => (tag ? tag[0].toUpperCase() + tag.slice(1) : tag);

/** Who can see a blueprint, from its owner's view (`state`, or `visibility`). */
export function visibilityText(state: string | null | undefined) {
  if (state === 'public') return 'Listed on Crucible';
  if (state === 'hidden') return 'Hidden while the Kiln team looks at reports';
  if (state === 'removed') return 'Taken down by the Kiln team. Its code no longer works';
  return 'Only people with the code';
}

/** Report reasons (Crucible's; "malware" reads as unsafe for a build). */
export const BP_REPORT_REASONS = [
  ['malware', 'It is unsafe or harmful'],
  ['stolen', "It copies someone's build without permission"],
  ['broken', "It is broken or won't load"],
  ['offensive', 'It is offensive'],
  ['other', 'Something else'],
] as const;

// ---- codes ---------------------------------------------------------------------------------------------------------
const PACK_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const BP_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A code from "Got a code?": a pack code (H7QK-3MZP) or a blueprint code (KS-7H2K-9M3P). Any case, spaces and
 *  dashes anywhere; ASCII only, so no look-alike letter can stand in for one. */
export function parseAnyCode(raw: string | null | undefined): { kind: 'pack' | 'blueprint'; code: string } | null {
  const s = String(raw ?? '');
  if (!/^[\x20-\x7e]*$/.test(s)) return null;
  const c = s.toUpperCase().replace(/[\s-]/g, '');
  const ok = (body: string, alphabet: string) => [...body].every((ch) => alphabet.includes(ch));
  if (c.length === 10 && c.startsWith('KS') && ok(c.slice(2), BP_ALPHABET)) return { kind: 'blueprint', code: `KS-${c.slice(2, 6)}-${c.slice(6)}` };
  if (c.length === 8 && ok(c, PACK_ALPHABET)) return { kind: 'pack', code: `${c.slice(0, 4)}-${c.slice(4)}` };
  return null;
}

// ---- browse --------------------------------------------------------------------------------------------------------
export const BP_FILTER_KEYS = ['q', 'tags', 'sort'] as const;
export type BlueprintState = Record<(typeof BP_FILTER_KEYS)[number], string>;

/** True when the search narrows the list (words or tags; the sort doesn't count). */
export const bpNarrowed = (s: Partial<BlueprintState>) => Boolean(s.q || s.tags);

/** "matching “tower”, tagged castle, tower" */
export function bpDescribe(s: Partial<BlueprintState>) {
  const bits: string[] = [];
  if (s.q) bits.push(`matching “${s.q}”`);
  if (s.tags) bits.push(`tagged ${s.tags.split(',').filter(Boolean).join(', ')}`);
  return bits.join(', ');
}

/** The line above the results: "3 blueprints matching “hut”", "24+ blueprints". */
export function bpCountLine(n: number, more: boolean, s: Partial<BlueprintState>) {
  if (!n) return 'No blueprints found.';
  return `${n}${more ? '+' : ''} blueprint${n === 1 && !more ? '' : 's'} ${bpDescribe(s)}`.trim();
}

/** The empty list: nothing listed yet, or nothing that matches. */
export function bpEmpty(s: Partial<BlueprintState>): { kind: 'none' | 'nomatch'; title: string; text: string } {
  return bpNarrowed(s)
    ? { kind: 'nomatch', title: 'No blueprints match', text: 'Try other words or fewer tags.' }
    : { kind: 'none', title: 'No blueprints listed yet', text: 'Be the first: share a build from Kiln Shaper, then list it here for everyone.' };
}

// ---- sharing from the website -------------------------------------------------------------------------------------
export interface FileFacts { name: string; tags: string[]; size: number[] | null; picture: Uint8Array | null }

const MAGIC = [0x4b, 0x53, 0x43, 0x48, 0x45, 0x4d, 0x0d, 0x0a]; // "KSCHEM\r\n"
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** What the form can fill in from a saved build: its name, tags, size and the picture Shaper saved in it. Crucible
 *  checks the whole file again; this only reads the header, and says in plain words when the file isn't a build. */
export function readBlueprintFile(bytes: Uint8Array): FileFacts | { problem: string } {
  const notOne = { problem: "That file isn't a saved Kiln Shaper build. Choose a .kschem file from Shaper's blueprints folder." };
  if (bytes.length < 20 || MAGIC.some((b, i) => bytes[i] !== b)) return notOne;
  if (bytes.length > BP_MAX_FILE) return { problem: 'That build is bigger than 8 MB, which is the most Crucible takes.' };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(8, true) !== 1) return { problem: "That build was saved by a newer Kiln Shaper than Crucible takes yet." };
  const len = view.getUint32(12, true);
  if (len < 2 || len > 2 << 20 || 16 + len > bytes.length) return notOne;
  let head: Record<string, unknown>;
  try { head = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(16, 16 + len))); } catch { return notOne; }
  if (!head || typeof head !== 'object' || head.format !== 'kiln.schematic') return notOne;
  const shaper = (head.shaper && typeof head.shaper === 'object' ? head.shaper : {}) as Record<string, unknown>;
  const allowed = new Set<string>(BP_TAGS);
  const tags = Array.isArray(shaper.tags) ? [...new Set(shaper.tags.filter((t): t is string => typeof t === 'string' && allowed.has(t)))].slice(0, 8) : [];
  const size = Array.isArray(head.size) && head.size.length === 3 && head.size.every((n) => Number.isInteger(n) && n > 0) ? head.size as number[] : null;
  let picture: Uint8Array | null = null;
  if (typeof shaper.thumbnailPng === 'string' && shaper.thumbnailPng.length <= Math.ceil(BP_MAX_PICTURE / 3) * 4) {
    try {
      const p = Uint8Array.from(atob(shaper.thumbnailPng), (ch) => ch.charCodeAt(0));
      if (p.length <= BP_MAX_PICTURE && PNG.every((b, i) => p[i] === b)) picture = p;
    } catch { /* no picture */ }
  }
  const name = typeof head.name === 'string' ? head.name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 100) : '';
  return { name, tags, size, picture };
}

/** True when the bytes start like a PNG (Crucible checks the rest). */
export const isPng = (bytes: Uint8Array) => bytes.length > 8 && PNG.every((b, i) => bytes[i] === b);

/** Standard padded base64, as the upload wants it (not a data URL). */
export function toBase64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
