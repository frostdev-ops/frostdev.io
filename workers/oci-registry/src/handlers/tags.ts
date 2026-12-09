import { baseRegistryHeaders, ociErrorResponse } from '../errors.ts';
import {
  normalizeKeyPrefix,
  repoMarkerKey,
  tagPrefix,
} from '../storage.ts';
import type { Env } from '../types.ts';
import { isValidTag } from '../validation.ts';

async function repositoryExists(bucket: R2Bucket, prefix: string, repo: string): Promise<boolean> {
  if ((await bucket.head(repoMarkerKey(prefix, repo))) !== null) {
    return true;
  }
  const [tagsSample, manifestsSample] = await Promise.all([
    bucket.list({ prefix: tagPrefix(prefix, repo), limit: 1 }),
    bucket.list({ prefix: `${prefix}manifests/${repo}/`, limit: 1 }),
  ]);
  return tagsSample.objects.length > 0 || manifestsSample.objects.length > 0;
}

export async function handleTagsListRequest(
  request: Request,
  env: Env,
  repo: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed on tags list` }],
      { method, headers: { Allow: 'GET, HEAD' } },
    );
  }

  const url = new URL(request.url);
  const nParam = url.searchParams.get('n');
  let limit: number | null = null;
  if (nParam !== null) {
    if (!/^\d+$/.test(nParam)) {
      return ociErrorResponse(400, [{ code: 'TAG_INVALID', message: 'invalid pagination parameter n' }], { method });
    }
    const parsedN = Number(nParam);
    if (!Number.isSafeInteger(parsedN) || parsedN < 0) {
      return ociErrorResponse(400, [{ code: 'TAG_INVALID', message: 'invalid pagination parameter n' }], { method });
    }
    limit = parsedN;
  }

  const lastParam = url.searchParams.get('last');
  if (lastParam !== null && lastParam !== '' && !isValidTag(lastParam)) {
    return ociErrorResponse(400, [{ code: 'TAG_INVALID', message: 'invalid pagination parameter last' }], { method });
  }

  const bucket = env.REGISTRY_BUCKET;
  const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);

  const exists = await repositoryExists(bucket, prefix, repo);
  if (!exists) {
    return ociErrorResponse(404, [{ code: 'NAME_UNKNOWN', message: 'repository name not known to registry' }], { method });
  }

  if (limit === 0) {
    const bodyText = JSON.stringify({ name: repo, tags: [] });
    const headers = baseRegistryHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': String(new TextEncoder().encode(bodyText).byteLength),
    });
    return method === 'HEAD'
      ? new Response(null, { status: 200, headers })
      : new Response(bodyText, { status: 200, headers });
  }

  const tPrefix = tagPrefix(prefix, repo);
  const startAfter = lastParam ? `${tPrefix}${lastParam}` : undefined;
  const collectedTags: string[] = [];
  let cursor: string | undefined;
  let hasMore = false;

  while (true) {
    const remainingNeeded = limit === null ? 1000 : Math.min(1000, limit + 1 - collectedTags.length);
    const listed = await bucket.list({
      prefix: tPrefix,
      limit: remainingNeeded,
      ...(cursor ? { cursor } : startAfter ? { startAfter } : {}),
    });

    for (const obj of listed.objects) {
      const tag = obj.key.slice(tPrefix.length);
      if (tag) {
        collectedTags.push(tag);
      }
      if (limit !== null && collectedTags.length > limit) {
        hasMore = true;
        break;
      }
    }

    if (hasMore || !listed.truncated || !listed.cursor) {
      break;
    }
    cursor = listed.cursor;
  }

  const pageTags = limit !== null ? collectedTags.slice(0, limit) : collectedTags;
  const headers = baseRegistryHeaders({
    'Content-Type': 'application/json; charset=utf-8',
  });
  if (hasMore && pageTags.length > 0 && limit !== null) {
    const lastReturned = pageTags[pageTags.length - 1];
    headers.set('Link', `</v2/${repo}/tags/list?n=${limit}&last=${encodeURIComponent(lastReturned)}>; rel="next"`);
  }

  const bodyText = JSON.stringify({ name: repo, tags: pageTags });
  headers.set('Content-Length', String(new TextEncoder().encode(bodyText).byteLength));

  if (method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }
  return new Response(bodyText, { status: 200, headers });
}
