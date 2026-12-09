import { verifyAuthorization, verifyReadAuthorization } from './auth.ts';
import {
  baseRegistryHeaders,
  bearerChallengeHeader,
  ociErrorResponse,
  unauthorizedResponse,
} from './errors.ts';
import { handleBlobRequest } from './handlers/blobs.ts';
import { handleManifestRequest } from './handlers/manifests.ts';
import { handleTagsListRequest } from './handlers/tags.ts';
import { handleTokenRequest } from './handlers/token.ts';
import { handleUploadSessionRequest, handleUploadStartRequest } from './handlers/uploads.ts';
import { cleanupAbandonedUploads, normalizeKeyPrefix } from './storage.ts';
import type { Env } from './types.ts';
import {
  extractRawPathname,
  hasUnsafeRawPath,
  isRepoAllowed,
  isValidRepoName,
  parseOciRoute,
} from './validation.ts';

const DEFAULT_CLEANUP_MAX_AGE_HOURS = 24;
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function handlePing(request: Request, env: Env): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed` }],
      { method, headers: { Allow: 'GET, HEAD' } },
    );
  }

  const authHeader = request.headers.get('Authorization');
  const challenge = bearerChallengeHeader(request.url, env.REGISTRY_REALM);
  if (authHeader === null) {
    return unauthorizedResponse(method, env.REGISTRY_REALM, 'authentication required', challenge);
  }

  const valid = await verifyReadAuthorization(authHeader, env);
  if (!valid) {
    return unauthorizedResponse(method, env.REGISTRY_REALM, 'invalid credentials', challenge);
  }

  const headers = baseRegistryHeaders({
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': '2',
  });
  return method === 'HEAD'
    ? new Response(null, { status: 200, headers })
    : new Response('{}', { status: 200, headers });
}

async function handleCleanupRoute(request: Request, env: Env): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'POST') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed` }],
      { method, headers: { Allow: 'POST' } },
    );
  }

  const authOk = await verifyAuthorization(request.headers.get('Authorization'), env);
  if (!authOk) {
    return unauthorizedResponse(
      method,
      env.REGISTRY_REALM,
      'authentication required',
      bearerChallengeHeader(request.url, env.REGISTRY_REALM),
    );
  }

  const url = new URL(request.url);
  const hoursRaw = url.searchParams.get('maxAgeHours');
  let maxAgeHours = DEFAULT_CLEANUP_MAX_AGE_HOURS;
  if (hoursRaw !== null) {
    const parsed = Number(hoursRaw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return ociErrorResponse(400, [{ code: 'UNSUPPORTED', message: 'invalid maxAgeHours' }]);
    }
    maxAgeHours = parsed;
  }

  const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);
  const result = await cleanupAbandonedUploads(
    env.REGISTRY_BUCKET,
    prefix,
    maxAgeHours * 60 * 60 * 1000,
    Date.now(),
  );
  return Response.json(result, {
    status: 200,
    headers: baseRegistryHeaders(),
  });
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const method = request.method.toUpperCase();
  const rawPath = extractRawPathname(request.url);
  if ((rawPath.startsWith('/v2') || rawPath.startsWith('/_registry')) && hasUnsafeRawPath(rawPath)) {
    return ociErrorResponse(
      400,
      [{ code: 'NAME_INVALID', message: 'invalid or unsafe request path' }],
      { method },
    );
  }

  const route = parseOciRoute(request.url);

  if (route.kind === 'ping') {
    return handlePing(request, env);
  }
  if (route.kind === 'token') {
    return handleTokenRequest(request, env);
  }
  if (route.kind === 'cleanup') {
    return handleCleanupRoute(request, env);
  }
  if (route.kind === 'not-found') {
    return ociErrorResponse(
      404,
      [{ code: 'UNSUPPORTED', message: 'endpoint not found' }],
      { method },
    );
  }

  const repoValidAndAllowed = isValidRepoName(route.repo) && isRepoAllowed(route.repo, env);
  const authHeader = request.headers.get('Authorization');
  if (WRITE_METHODS.has(method)) {
    const valid = await verifyAuthorization(authHeader, env);
    if (!valid) {
      const scope = repoValidAndAllowed ? `repository:${route.repo}:pull,push` : undefined;
      return unauthorizedResponse(
        method,
        env.REGISTRY_REALM,
        'authentication required',
        bearerChallengeHeader(request.url, env.REGISTRY_REALM, scope),
      );
    }
  } else if (authHeader !== null) {
    const valid = await verifyReadAuthorization(authHeader, env, route.repo);
    if (!valid) {
      const scope = repoValidAndAllowed ? `repository:${route.repo}:pull` : undefined;
      return unauthorizedResponse(
        method,
        env.REGISTRY_REALM,
        'invalid credentials',
        bearerChallengeHeader(request.url, env.REGISTRY_REALM, scope),
      );
    }
  }

  if (!isValidRepoName(route.repo)) {
    return ociErrorResponse(
      400,
      [{ code: 'NAME_INVALID', message: 'invalid repository name' }],
      { method },
    );
  }

  if (!isRepoAllowed(route.repo, env)) {
    return ociErrorResponse(
      404,
      [{ code: 'NAME_UNKNOWN', message: 'repository name not known to registry' }],
      { method },
    );
  }

  switch (route.kind) {
    case 'tags-list':
      return handleTagsListRequest(request, env, route.repo);
    case 'manifest':
      return handleManifestRequest(request, env, route.repo, route.reference);
    case 'blob-upload-start':
      return handleUploadStartRequest(request, env, route.repo);
    case 'blob-upload-session':
      return handleUploadSessionRequest(request, env, route.repo, route.uuid);
    case 'blob':
      return handleBlobRequest(request, env, route.repo, route.digest);
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    try {
      return await handleRequest(request, env);
    } catch {
      return ociErrorResponse(
        500,
        [{ code: 'INTERNAL_ERROR', message: 'internal registry error' }],
        { method: request.method.toUpperCase() },
      );
    }
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);
    const maxAgeMs = DEFAULT_CLEANUP_MAX_AGE_HOURS * 60 * 60 * 1000;
    ctx.waitUntil(cleanupAbandonedUploads(env.REGISTRY_BUCKET, prefix, maxAgeMs, Date.now()));
  },
};
