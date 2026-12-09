import type { OciErrorEntry } from './types.ts';

export const DOCKER_API_VERSION = 'registry/2.0';
export const DEFAULT_REALM = 'registry.frostdev.io';

function sanitizeRealm(realm: string | undefined): string {
  const cleaned = (realm ?? DEFAULT_REALM).replace(/["\r\n]/g, '').trim();
  return cleaned || DEFAULT_REALM;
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
    headers?: HeadersInit;
  },
): Response {
  const headers = baseRegistryHeaders(options?.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (status === 401) {
    headers.set('WWW-Authenticate', `Basic realm="${sanitizeRealm(options?.realm)}"`);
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
): Response {
  return ociErrorResponse(
    401,
    [{ code: 'UNAUTHORIZED', message }],
    { method, realm },
  );
}
