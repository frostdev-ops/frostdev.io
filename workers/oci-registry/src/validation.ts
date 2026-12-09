import type { Env, ParsedRoute } from './types.ts';

export const REPO_NAME_RE =
  /^[a-z0-9]+(?:[._-][a-z0-9]+)*(?:\/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$/;
export const TAG_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
export const DIGEST_RE = /^sha256:([0-9a-f]{64})$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const MAX_REPO_NAME_LEN = 255;

export function extractRawPathname(requestUrl: string): string {
  const schemeIdx = requestUrl.indexOf('://');
  let start = 0;
  if (schemeIdx !== -1) {
    start = requestUrl.indexOf('/', schemeIdx + 3);
    if (start === -1) return '/';
  }
  let end = requestUrl.length;
  const queryIdx = requestUrl.indexOf('?', start);
  const hashIdx = requestUrl.indexOf('#', start);
  if (queryIdx !== -1) end = Math.min(end, queryIdx);
  if (hashIdx !== -1) end = Math.min(end, hashIdx);
  return requestUrl.slice(start, end) || '/';
}

export function hasUnsafeRawPath(rawPath: string): boolean {
  if (!rawPath.startsWith('/')) return true;
  if (
    rawPath.includes('\\') ||
    rawPath.includes('\0') ||
    /%00|%2e|%2f|%5c/i.test(rawPath)
  ) {
    return true;
  }
  const segments = rawPath.split('/');
  for (let i = 1; i < segments.length; i += 1) {
    const seg = segments[i];
    if (seg === '.' || seg === '..') {
      return true;
    }
    // Disallow empty segments except a single trailing slash.
    if (seg === '' && i !== segments.length - 1) {
      return true;
    }
  }
  return false;
}

export function isValidRepoName(name: string): boolean {
  return name.length > 0 && name.length <= MAX_REPO_NAME_LEN && REPO_NAME_RE.test(name);
}

export function isValidTag(tag: string): boolean {
  return TAG_RE.test(tag);
}

export function isValidUuid(uuid: string): boolean {
  return UUID_RE.test(uuid);
}

export function parseDigest(
  digest: string,
): { algo: 'sha256'; hex: string; full: string } | null {
  const m = DIGEST_RE.exec(digest);
  if (!m) return null;
  return { algo: 'sha256', hex: m[1], full: digest };
}

export function parseOciRoute(requestUrl: string): ParsedRoute {
  const rawPath = extractRawPathname(requestUrl);
  if (hasUnsafeRawPath(rawPath)) {
    return { kind: 'not-found' };
  }

  if (rawPath === '/v2/' || rawPath === '/v2') {
    return { kind: 'ping' };
  }
  if (rawPath === '/_registry/token') {
    return { kind: 'token' };
  }
  if (rawPath === '/_registry/cleanup') {
    return { kind: 'cleanup' };
  }
  if (!rawPath.startsWith('/v2/')) {
    return { kind: 'not-found' };
  }

  const tagsMatch = /^\/v2\/(.+)\/tags\/list$/.exec(rawPath);
  if (tagsMatch) {
    return { kind: 'tags-list', repo: tagsMatch[1] };
  }

  const manifestMatch = /^\/v2\/(.+)\/manifests\/([^/]+)$/.exec(rawPath);
  if (manifestMatch) {
    return { kind: 'manifest', repo: manifestMatch[1], reference: manifestMatch[2] };
  }

  const uploadStartMatch = /^\/v2\/(.+)\/blobs\/uploads\/?$/.exec(rawPath);
  if (uploadStartMatch) {
    return { kind: 'blob-upload-start', repo: uploadStartMatch[1] };
  }

  const uploadSessionMatch = /^\/v2\/(.+)\/blobs\/uploads\/([^/]+)$/.exec(rawPath);
  if (uploadSessionMatch) {
    return { kind: 'blob-upload-session', repo: uploadSessionMatch[1], uuid: uploadSessionMatch[2] };
  }

  const blobMatch = /^\/v2\/(.+)\/blobs\/([^/]+)$/.exec(rawPath);
  if (blobMatch && blobMatch[2] !== 'uploads') {
    return { kind: 'blob', repo: blobMatch[1], digest: blobMatch[2] };
  }

  return { kind: 'not-found' };
}

export function isRepoAllowed(repo: string, env: Env): boolean {
  if (!isValidRepoName(repo)) return false;
  const rawRules = env.ALLOWED_REPO_PREFIXES ?? env.ALLOWED_REPOS ?? 'kiln/';
  const rules = rawRules
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (rules.length === 0) return false;

  for (const rule of rules) {
    if (rule === '*') return true;
    if (rule.endsWith('/*')) {
      const prefix = rule.slice(0, -1); // keep trailing slash
      if (repo.startsWith(prefix)) return true;
    } else if (rule.endsWith('/')) {
      if (repo.startsWith(rule)) return true;
    } else if (repo === rule) {
      return true;
    }
  }
  return false;
}

export function parseContentLength(header: string): number | null {
  const trimmed = header.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

export async function readBodyWithLimit(
  stream: ReadableStream<Uint8Array> | null,
  maxBytes: number,
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false }> {
  if (!stream) {
    return { ok: true, bytes: new Uint8Array(0) };
  }
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes: out };
}

export function parseContentRange(
  header: string,
): { start: number; end: number } | null {
  const m = /^(?:bytes\s+)?(\d+)-(\d+)$/i.exec(header.trim());
  if (!m) return null;
  const start = Number(m[1]);
  const end = Number(m[2]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start) {
    return null;
  }
  return { start, end };
}

export function parseHttpByteRange(
  header: string,
  totalSize: number,
):
  | { kind: 'ok'; start: number; end: number }
  | { kind: 'unsatisfiable' }
  | { kind: 'ignore' } {
  const trimmed = header.trim();
  if (!/^bytes=/i.test(trimmed)) {
    return { kind: 'ignore' };
  }
  const spec = trimmed.slice(6).trim();
  // Multi-range requests are uncommon for OCI blobs; serve 200 full entity per RFC 9110.
  if (spec.includes(',')) {
    return { kind: 'ignore' };
  }
  const m = /^(\d*)-(\d*)$/.exec(spec);
  if (!m) {
    return { kind: 'unsatisfiable' };
  }
  const [, startStr, endStr] = m;
  if (startStr === '' && endStr === '') {
    return { kind: 'unsatisfiable' };
  }
  if (totalSize === 0) {
    return { kind: 'unsatisfiable' };
  }

  let start: number;
  let end: number;
  if (startStr === '') {
    const suffix = Number(endStr);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) {
      return { kind: 'unsatisfiable' };
    }
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else if (endStr === '') {
    start = Number(startStr);
    if (!Number.isSafeInteger(start) || start < 0 || start >= totalSize) {
      return { kind: 'unsatisfiable' };
    }
    end = totalSize - 1;
  } else {
    start = Number(startStr);
    const reqEnd = Number(endStr);
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(reqEnd) ||
      start < 0 ||
      reqEnd < start ||
      start >= totalSize
    ) {
      return { kind: 'unsatisfiable' };
    }
    end = Math.min(reqEnd, totalSize - 1);
  }

  return { kind: 'ok', start, end };
}
