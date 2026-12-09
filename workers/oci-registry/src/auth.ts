import type { Env } from './types.ts';

type WorkersSubtleCrypto = SubtleCrypto & {
  timingSafeEqual?: (a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView) => boolean;
};

const encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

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

export async function verifyAuthorization(
  authorizationHeader: string | null,
  env: Env,
): Promise<boolean> {
  const expectedToken = env.REGISTRY_PUSH_TOKEN;
  if (!expectedToken || expectedToken.length === 0) {
    return false;
  }
  if (!authorizationHeader) {
    return false;
  }

  const spaceIdx = authorizationHeader.indexOf(' ');
  if (spaceIdx <= 0) {
    return false;
  }
  const scheme = authorizationHeader.slice(0, spaceIdx).toLowerCase();
  const credentials = authorizationHeader.slice(spaceIdx + 1).trim();
  if (!credentials) {
    return false;
  }

  if (scheme === 'bearer') {
    if (/\s/.test(credentials)) {
      return false;
    }
    return constantTimeEqualStrings(expectedToken, credentials);
  }

  if (scheme === 'basic') {
    const decoded = decodeBase64Utf8Strict(credentials);
    if (decoded === null) {
      return false;
    }
    const colonIdx = decoded.indexOf(':');
    if (colonIdx === -1) {
      return false;
    }
    const username = decoded.slice(0, colonIdx);
    const password = decoded.slice(colonIdx + 1);
    const expectedUser = env.REGISTRY_PUSH_USER;
    if (expectedUser && expectedUser.length > 0) {
      const [userOk, passOk] = await Promise.all([
        constantTimeEqualStrings(expectedUser, username),
        constantTimeEqualStrings(expectedToken, password),
      ]);
      return userOk && passOk;
    }
    return constantTimeEqualStrings(expectedToken, password);
  }

  return false;
}
