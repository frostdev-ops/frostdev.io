// Glimmer's downloads: what a release file must look like, and the addresses made from it. The page at /kiln/glimmer uses it while it is built
// (src/data/glimmer-release.json) and in the browser (NEWEST), scripts/glimmer-release.mjs before a deploy.

export type System = 'windows' | 'linux';
export interface GlimmerFile { system: System; name: string; bytes: number; sha256: string }
export interface GlimmerRelease { version: string; date: string; files: GlimmerFile[] }

export const DOWNLOADS = 'https://glimmer-dl.frostdev.io';
/** Address of a file like glimmer-release.json. When it is set, the page asks it once and shows that version if it is newer. Empty: no request. */
export const NEWEST = '';

export const fileAddress = (version: string, name: string): string => `${DOWNLOADS}/${encodeURIComponent(version)}/${encodeURIComponent(name)}`;
export const sumsAddress = (version: string): string => fileAddress(version, 'SHA256SUMS');
/** As the rest of the site writes sizes: 1 MB = 1024 × 1024 bytes. */
export const megabytes = (bytes: number): string => `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`;
export const packed = (name: string): string => (name.endsWith('-setup.exe') ? 'setup' : name.endsWith('.AppImage') ? 'AppImage' : 'file');
export const dayOf = (date: string): string => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const VERSION = /^\d{1,6}\.\d{1,6}\.\d{1,6}$/, DATE = /^\d{4}-\d{2}-\d{2}$/, NAME = /^[A-Za-z0-9._-]{1,120}$/, SHA = /^[0-9a-f]{64}$/i;
export function older(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] < y[i];
}

/** The release when everything in it fits, else null. Links are never read from it. */
export function readRelease(value: unknown, atLeast = '0.0.0'): GlimmerRelease | null {
  if (typeof value !== 'object' || value === null) return null;
  const { version, date, files } = value as Record<string, unknown>;
  if (typeof version !== 'string' || !VERSION.test(version) || older(version, atLeast)) return null;
  if (typeof date !== 'string' || !DATE.test(date) || Number.isNaN(Date.parse(date))) return null;
  if (!Array.isArray(files) || files.length !== 2) return null;
  const read = (system: System): GlimmerFile | null => {
    const [file, second] = files.filter((f) => f?.system === system);
    if (!file || second) return null;
    const { name, bytes, sha256 } = file;
    if (typeof name !== 'string' || !NAME.test(name) || ![`${version}-${system}.`, `${version}-${system}-`].some((n) => name.includes(n))) return null;
    if (!Number.isSafeInteger(bytes) || bytes <= 0 || typeof sha256 !== 'string' || !SHA.test(sha256)) return null;
    return { system, name, bytes, sha256: sha256.toLowerCase() };
  };
  const windows = read('windows'), linux = read('linux');
  return windows && linux ? { version, date, files: [windows, linux] } : null;
}

/** Asks the address once. Null when there is none, on any error, when the answer takes too long, does not fit or is not newer than `shown`. */
export async function newestRelease(shown: string, address = NEWEST, ask: typeof fetch = fetch, patience = 3000): Promise<GlimmerRelease | null> {
  if (!address) return null;
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => { timer = setTimeout(() => { stop.abort(); done(null); }, patience); });
  const answer = (async () => {
    const r = await ask(address, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache' });
    if (!r.ok) return null;
    const text = await r.text();
    const release = text.length > 10_000 ? null : readRelease(JSON.parse(text), shown);
    return release && release.version !== shown ? release : null;
  })().catch(() => null);
  try { return await Promise.race([answer, late]); } finally { clearTimeout(timer); }
}
