import type { OciErrorEntry } from './types.ts';

export const DOCKER_API_VERSION = 'registry/2.0';
export const DEFAULT_REALM = 'registry.frostdev.io';

function sanitizeHeaderParam(value: string | undefined, fallback: string): string {
  const cleaned = (value ?? fallback).replace(/["\r\n]/g, '').trim();
  return cleaned || fallback;
}

export function bearerChallengeHeader(requestUrl: string, realm?: string, scope?: string): string {
  let origin = `https://${DEFAULT_REALM}`;
  let host = DEFAULT_REALM;
  try {
    const parsed = new URL(requestUrl);
    origin = parsed.origin;
    host = parsed.host;
  } catch {
    // Fallback to default origin/host if requestUrl is malformed.
  }
  const service = sanitizeHeaderParam(realm || host, DEFAULT_REALM);
  const parts = [`realm="${origin}/_registry/token"`, `service="${service}"`];
  if (scope) {
    const cleanedScope = sanitizeHeaderParam(scope, '');
    if (cleanedScope) {
      parts.push(`scope="${cleanedScope}"`);
    }
  }
  return `Bearer ${parts.join(',')}`;
}

export function baseRegistryHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set('Docker-Distribution-Api-Version', DOCKER_API_VERSION);
  return headers;
}

export function ociErrorResponse(
  status: number,
  errors: OciErrorEntry[],
  options?: {
    method?: string;
    realm?: string;
    wwwAuthenticate?: string;
    headers?: HeadersInit;
  },
): Response {
  const headers = baseRegistryHeaders(options?.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (status === 401) {
    headers.set(
      'WWW-Authenticate',
      options?.wwwAuthenticate ?? `Basic realm="${sanitizeHeaderParam(options?.realm, DEFAULT_REALM)}"`,
    );
  }
  const bodyText = JSON.stringify({ errors });
  headers.set('Content-Length', String(new TextEncoder().encode(bodyText).byteLength));
  if (options?.method === 'HEAD') {
    return new Response(null, { status, headers });
  }
  return new Response(bodyText, { status, headers });
}

export function unauthorizedResponse(
  method: string,
  realm?: string,
  message = 'authentication required',
  wwwAuthenticate?: string,
): Response {
  return ociErrorResponse(
    401,
    [{ code: 'UNAUTHORIZED', message }],
    { method, realm, wwwAuthenticate },
  );
}
