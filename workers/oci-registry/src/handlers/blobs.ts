import { baseRegistryHeaders, ociErrorResponse } from '../errors.ts';
import { blobKey, normalizeKeyPrefix } from '../storage.ts';
import type { Env } from '../types.ts';
import { parseDigest, parseHttpByteRange } from '../validation.ts';

export async function handleBlobRequest(
  request: Request,
  env: Env,
  _repo: string,
  digest: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed on blob` }],
      { method, headers: { Allow: 'GET, HEAD' } },
    );
  }

  const parsed = parseDigest(digest);
  if (!parsed) {
    return ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: 'invalid blob digest' }], { method });
  }

  const bucket = env.REGISTRY_BUCKET;
  const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);
  const key = blobKey(prefix, parsed.hex);

  const etag = `"${parsed.full}"`;
  const commonHeaders = {
    'Content-Type': 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Docker-Content-Digest': parsed.full,
    ETag: etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
  };

  const publicBaseUrl = (env.R2_PUBLIC_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const rangeHeader = request.headers.get('Range');

  if (method === 'HEAD' || publicBaseUrl || rangeHeader) {
    const headObj = await bucket.head(key);
    if (!headObj) {
      return ociErrorResponse(404, [{ code: 'BLOB_UNKNOWN', message: 'blob unknown to registry' }], { method });
    }

    if (method === 'HEAD') {
      return new Response(null, {
        status: 200,
        headers: baseRegistryHeaders({
          ...commonHeaders,
          'Content-Length': String(headObj.size),
        }),
      });
    }

    if (publicBaseUrl) {
      return new Response(null, {
        status: 307,
        headers: baseRegistryHeaders({
          Location: `${publicBaseUrl}/${key}`,
          'Docker-Content-Digest': parsed.full,
          'Cache-Control': 'public, max-age=31536000, immutable',
        }),
      });
    }

    if (rangeHeader) {
      const parsedRange = parseHttpByteRange(rangeHeader, headObj.size);
      if (parsedRange.kind === 'unsatisfiable') {
        return ociErrorResponse(
          416,
          [{ code: 'RANGE_NOT_SATISFIABLE', message: 'requested range not satisfiable' }],
          { headers: { 'Content-Range': `bytes */${headObj.size}` } },
        );
      }
      if (parsedRange.kind === 'ok') {
        const length = parsedRange.end - parsedRange.start + 1;
        const rangedObj = await bucket.get(key, {
          range: { offset: parsedRange.start, length },
        });
        if (!rangedObj) {
          return ociErrorResponse(404, [{ code: 'BLOB_UNKNOWN', message: 'blob unknown to registry' }]);
        }
        return new Response(rangedObj.body, {
          status: 206,
          headers: baseRegistryHeaders({
            ...commonHeaders,
            'Content-Length': String(length),
            'Content-Range': `bytes ${parsedRange.start}-${parsedRange.end}/${headObj.size}`,
          }),
        });
      }
    }
  }

  const obj = await bucket.get(key);
  if (!obj) {
    return ociErrorResponse(404, [{ code: 'BLOB_UNKNOWN', message: 'blob unknown to registry' }]);
  }

  return new Response(obj.body, {
    status: 200,
    headers: baseRegistryHeaders({
      ...commonHeaders,
      'Content-Length': String(obj.size),
    }),
  });
}
