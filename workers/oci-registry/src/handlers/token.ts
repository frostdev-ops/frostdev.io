import { signBearerToken, verifyAuthorization, verifyStaticCredentials } from '../auth.ts';
import { baseRegistryHeaders, ociErrorResponse, unauthorizedResponse } from '../errors.ts';
import type { Env } from '../types.ts';
import {
  isRepoAllowed,
  isValidRepoName,
  parseContentLength,
  readBodyWithLimit,
} from '../validation.ts';

const MAX_TOKEN_FORM_BYTES = 64 * 1024;
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

function parseScopeList(rawValues: string[]): string[] {
  const scopes: string[] = [];
  for (const val of rawValues) {
    for (const part of val.split(/\s+/)) {
      if (part.length > 0) {
        scopes.push(part);
      }
    }
  }
  return scopes;
}

function extractPullOnlyRepos(scopes: string[], env: Env): string[] | null {
  if (scopes.length === 0) {
    return null;
  }
  const repos = new Set<string>();
  for (const scope of scopes) {
    const match = /^repository:([^:]+):([a-z,]+)$/.exec(scope);
    if (!match) {
      return null;
    }
    const repo = match[1];
    const actionsRaw = match[2];
    if (!isValidRepoName(repo) || !isRepoAllowed(repo, env)) {
      return null;
    }
    const actions = actionsRaw.split(',').filter(Boolean);
    if (actions.length === 0 || !actions.every((action) => action === 'pull')) {
      return null;
    }
    repos.add(repo);
  }
  return Array.from(repos);
}

function tokenSuccessResponse(issued: { token: string; expiresIn: number; issuedAt: string }): Response {
  return Response.json(
    {
      token: issued.token,
      access_token: issued.token,
      expires_in: issued.expiresIn,
      issued_at: issued.issuedAt,
    },
    {
      status: 200,
      headers: baseRegistryHeaders({
        'Cache-Control': 'no-store',
        Pragma: 'no-cache',
      }),
    },
  );
}

export async function handleTokenRequest(request: Request, env: Env): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed on token endpoint` }],
      { method, headers: { Allow: 'GET, POST' } },
    );
  }

  const url = new URL(request.url);
  const authHeader = request.headers.get('Authorization');

  if (method === 'POST') {
    const contentLengthHeader = request.headers.get('Content-Length');
    if (contentLengthHeader !== null) {
      const declared = parseContentLength(contentLengthHeader);
      if (declared === null || declared > MAX_TOKEN_FORM_BYTES) {
        return ociErrorResponse(400, [{ code: 'SIZE_INVALID', message: 'invalid token request size' }]);
      }
    }

    const bodyResult = await readBodyWithLimit(request.body, MAX_TOKEN_FORM_BYTES);
    if (!bodyResult.ok) {
      return ociErrorResponse(400, [{ code: 'SIZE_INVALID', message: 'token request body too large' }]);
    }

    let formText: string;
    try {
      formText = utf8Decoder.decode(bodyResult.bytes);
    } catch {
      return ociErrorResponse(400, [{ code: 'UNSUPPORTED', message: 'invalid UTF-8 form body' }]);
    }

    const form = new URLSearchParams(formText);
    if (authHeader !== null) {
      const valid = await verifyAuthorization(authHeader, env);
      if (!valid) {
        return unauthorizedResponse(method, env.REGISTRY_REALM, 'invalid credentials');
      }
      return tokenSuccessResponse(await signBearerToken('push', env));
    }

    const grantType = form.get('grant_type');
    if (grantType === 'password') {
      const username = form.get('username');
      const password = form.get('password') ?? '';
      const valid = await verifyStaticCredentials(username, password, env);
      if (!valid) {
        return unauthorizedResponse(method, env.REGISTRY_REALM, 'invalid credentials');
      }
      return tokenSuccessResponse(await signBearerToken('push', env));
    }

    return unauthorizedResponse(method, env.REGISTRY_REALM, 'authentication required');
  }

  if (authHeader !== null) {
    const valid = await verifyAuthorization(authHeader, env);
    if (!valid) {
      return unauthorizedResponse(method, env.REGISTRY_REALM, 'invalid credentials');
    }
    return tokenSuccessResponse(await signBearerToken('push', env));
  }

  const scopes = parseScopeList(url.searchParams.getAll('scope'));
  const pullRepos = extractPullOnlyRepos(scopes, env);
  if (!pullRepos) {
    return unauthorizedResponse(method, env.REGISTRY_REALM, 'authentication required');
  }

  return tokenSuccessResponse(await signBearerToken('pull', env, pullRepos));
}
