import type { Env } from './types.ts';

type WorkersSubtleCrypto = SubtleCrypto & {
  timingSafeEqual?: (a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView) => boolean;
};

const encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

const PUSH_TOKEN_PREFIX = 'foci1p';
const PULL_TOKEN_PREFIX = 'foci1r';
export const DEFAULT_TOKEN_TTL_SECONDS = 3600;

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  const subtle = crypto.subtle as WorkersSubtleCrypto;
  if (typeof subtle.timingSafeEqual === 'function') {
    return subtle.timingSafeEqual(a, b);
  }
  let diff = 0;
  for (let i = 0; i < a.byteLength; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function constantTimeEqualStrings(expected: string, candidate: string): Promise<boolean> {
  // Ephemeral random HMAC-SHA-256 key normalizes both inputs to fixed 32-byte MACs
  // before constant-time comparison, preventing length and prefix timing leaks.
  const ephemeralKeyMaterial = new Uint8Array(32);
  crypto.getRandomValues(ephemeralKeyMaterial);
  const key = await crypto.subtle.importKey(
    'raw',
    ephemeralKeyMaterial,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const [macExpected, macCandidate] = await Promise.all([
    crypto.subtle.sign('HMAC', key, encoder.encode(expected)),
    crypto.subtle.sign('HMAC', key, encoder.encode(candidate)),
  ]);
  return timingSafeEqualBytes(new Uint8Array(macExpected), new Uint8Array(macCandidate));
}

function decodeBase64Utf8Strict(b64: string): string | null {
  if (!b64 || b64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    return null;
  }
  let binary: string;
  try {
    binary = atob(b64);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  try {
    return utf8Decoder.decode(bytes);
  } catch {
    return null;
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64u: string): Uint8Array | null {
  if (!b64u || !/^[A-Za-z0-9_-]+$/.test(b64u)) {
    return null;
  }
  const padLen = (4 - (b64u.length % 4)) % 4;
  if (padLen === 3) {
    return null;
  }
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  let binary: string;
  try {
    binary = atob(b64);
  } catch {
    return null;
  }
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importRoleSigningKey(role: 'push' | 'pull', secret: string): Promise<CryptoKey> {
  const material = encoder.encode(`frostdev-oci-v1:${role}:${secret}`);
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

export async function verifyStaticCredentials(
  username: string | null,
  password: string,
  env: Env,
): Promise<boolean> {
  const expectedToken = env.REGISTRY_PUSH_TOKEN;
  if (!expectedToken || expectedToken.length === 0) {
    return false;
  }
  const expectedUser = env.REGISTRY_PUSH_USER;
  if (expectedUser && expectedUser.length > 0) {
    if (username === null) {
      return false;
    }
    const [userOk, passOk] = await Promise.all([
      constantTimeEqualStrings(expectedUser, username),
      constantTimeEqualStrings(expectedToken, password),
    ]);
    return userOk && passOk;
  }
  return constantTimeEqualStrings(expectedToken, password);
}

export async function signBearerToken(
  role: 'push' | 'pull',
  env: Env,
  repos?: string[],
  ttlSeconds = DEFAULT_TOKEN_TTL_SECONDS,
): Promise<{ token: string; expiresIn: number; issuedAt: string }> {
  const pushSecret = env.REGISTRY_PUSH_TOKEN ?? '';
  if (role === 'push' && pushSecret.length === 0) {
    throw new Error('Cannot issue push token without REGISTRY_PUSH_TOKEN');
  }

  const nowMs = Date.now();
  const iat = Math.floor(nowMs / 1000);
  const exp = iat + ttlSeconds;
  const payload =
    role === 'push'
      ? { v: 1, r: 'push' as const, iat, exp }
      : { v: 1, r: 'pull' as const, repos: repos ?? [], iat, exp };

  const prefix = role === 'push' ? PUSH_TOKEN_PREFIX : PULL_TOKEN_PREFIX;
  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const unsigned = `${prefix}.${payloadB64}`;
  const keySecret = role === 'push' ? pushSecret : pushSecret || 'public-pull-only';
  const key = await importRoleSigningKey(role, keySecret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(unsigned)));

  return {
    token: `${unsigned}.${bytesToBase64Url(sig)}`,
    expiresIn: ttlSeconds,
    issuedAt: new Date(nowMs).toISOString(),
  };
}

async function verifySignedBearerToken(
  token: string,
  env: Env,
  options: { allowPull: boolean; repo?: string },
): Promise<'push' | 'pull' | null> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const [prefix, payloadB64, sigB64] = parts;
  let role: 'push' | 'pull';
  if (prefix === PUSH_TOKEN_PREFIX) {
    role = 'push';
  } else if (options.allowPull && prefix === PULL_TOKEN_PREFIX) {
    role = 'pull';
  } else {
    return null;
  }

  const pushSecret = env.REGISTRY_PUSH_TOKEN ?? '';
  if (role === 'push' && pushSecret.length === 0) {
    return null;
  }

  const providedSig = base64UrlToBytes(sigB64);
  if (!providedSig || providedSig.byteLength !== 32) {
    return null;
  }

  const keySecret = role === 'push' ? pushSecret : pushSecret || 'public-pull-only';
  const key = await importRoleSigningKey(role, keySecret);
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(`${prefix}.${payloadB64}`)),
  );
  if (!timingSafeEqualBytes(expectedSig, providedSig)) {
    return null;
  }

  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!payloadBytes) {
    return null;
  }
  let parsed: { v?: unknown; r?: unknown; exp?: unknown; repos?: unknown };
  try {
    parsed = JSON.parse(utf8Decoder.decode(payloadBytes)) as typeof parsed;
  } catch {
    return null;
  }

  if (parsed.v !== 1 || parsed.r !== role) {
    return null;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof parsed.exp !== 'number' || !Number.isFinite(parsed.exp) || parsed.exp <= nowSec) {
    return null;
  }

  if (role === 'pull') {
    if (!Array.isArray(parsed.repos) || !parsed.repos.every((entry) => typeof entry === 'string')) {
      return null;
    }
    if (options.repo && !parsed.repos.includes(options.repo)) {
      return null;
    }
  }

  return role;
}

function parseAuthorizationHeader(
  authorizationHeader: string | null,
): { scheme: string; credentials: string } | null {
  if (!authorizationHeader) {
    return null;
  }
  const spaceIdx = authorizationHeader.indexOf(' ');
  if (spaceIdx <= 0) {
    return null;
  }
  const scheme = authorizationHeader.slice(0, spaceIdx).toLowerCase();
  const credentials = authorizationHeader.slice(spaceIdx + 1).trim();
  if (!credentials) {
    return null;
  }
  return { scheme, credentials };
}

export async function verifyAuthorization(
  authorizationHeader: string | null,
  env: Env,
): Promise<boolean> {
  const expectedToken = env.REGISTRY_PUSH_TOKEN;
  if (!expectedToken || expectedToken.length === 0) {
    return false;
  }
  const parsed = parseAuthorizationHeader(authorizationHeader);
  if (!parsed) {
    return false;
  }

  if (parsed.scheme === 'bearer') {
    if (/\s/.test(parsed.credentials)) {
      return false;
    }
    if (parsed.credentials.startsWith(`${PULL_TOKEN_PREFIX}.`)) {
      return false;
    }
    if (parsed.credentials.startsWith(`${PUSH_TOKEN_PREFIX}.`)) {
      return (await verifySignedBearerToken(parsed.credentials, env, { allowPull: false })) === 'push';
    }
    return constantTimeEqualStrings(expectedToken, parsed.credentials);
  }

  if (parsed.scheme === 'basic') {
    const decoded = decodeBase64Utf8Strict(parsed.credentials);
    if (decoded === null) {
      return false;
    }
    const colonIdx = decoded.indexOf(':');
    if (colonIdx === -1) {
      return false;
    }
    const username = decoded.slice(0, colonIdx);
    const password = decoded.slice(colonIdx + 1);
    return verifyStaticCredentials(username, password, env);
  }

  return false;
}

export async function verifyReadAuthorization(
  authorizationHeader: string | null,
  env: Env,
  repo?: string,
): Promise<boolean> {
  if (await verifyAuthorization(authorizationHeader, env)) {
    return true;
  }
  const parsed = parseAuthorizationHeader(authorizationHeader);
  if (!parsed || parsed.scheme !== 'bearer' || /\s/.test(parsed.credentials)) {
    return false;
  }
  if (!parsed.credentials.startsWith(`${PULL_TOKEN_PREFIX}.`)) {
    return false;
  }
  return (await verifySignedBearerToken(parsed.credentials, env, { allowPull: true, repo })) === 'pull';
}
