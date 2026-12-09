import { baseRegistryHeaders, ociErrorResponse } from '../errors.ts';
import { sha256Hex } from '../sha256.ts';
import {
  blobKey,
  manifestKey,
  normalizeKeyPrefix,
  repoMarkerKey,
  tagKey,
  tagPrefix,
} from '../storage.ts';
import type { Env, TagPointer } from '../types.ts';
import { isValidTag, parseContentLength, parseDigest, readBodyWithLimit } from '../validation.ts';

const MAX_MANIFEST_BYTES = 4 * 1024 * 1024; // 4 MiB
const EMPTY_JSON_MEDIA_TYPE = 'application/vnd.oci.empty.v1+json';
const EMPTY_JSON_DIGEST = 'sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a';

const IMAGE_MANIFEST_TYPES = new Set([
  'application/vnd.docker.distribution.manifest.v2+json',
  'application/vnd.oci.image.manifest.v1+json',
]);

const INDEX_MANIFEST_TYPES = new Set([
  'application/vnd.docker.distribution.manifest.list.v2+json',
  'application/vnd.oci.image.index.v1+json',
]);

const SUPPORTED_MANIFEST_TYPES = new Set([
  ...IMAGE_MANIFEST_TYPES,
  ...INDEX_MANIFEST_TYPES,
]);

const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

function normalizeMediaType(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.split(';')[0].trim().toLowerCase();
}

function headerMatchesEtag(headerValue: string | null, expectedEtag: string, expectedDigest: string): boolean {
  if (!headerValue) return false;
  const candidates = headerValue.split(',').map((part) => part.trim());
  for (const item of candidates) {
    if (item === '*' || item === expectedEtag || item === expectedDigest || item === `W/${expectedEtag}`) {
      return true;
    }
  }
  return false;
}

function isForeignLayerDescriptor(layerObj: Record<string, unknown>): boolean {
  const layerMediaType =
    typeof layerObj.mediaType === 'string' ? normalizeMediaType(layerObj.mediaType) : '';
  const isForeignType =
    layerMediaType.startsWith('application/vnd.oci.image.layer.nondistributable.') ||
    layerMediaType.startsWith('application/vnd.docker.image.rootfs.foreign.');
  if (!isForeignType) {
    return false;
  }
  return (
    Array.isArray(layerObj.urls) &&
    layerObj.urls.length > 0 &&
    layerObj.urls.every((entry) => typeof entry === 'string' && /^https?:\/\//i.test(entry))
  );
}

type ValidatedManifest =
  | {
      kind: 'image';
      mediaType: string;
      blobDigests: Array<{ full: string; hex: string }>;
      autoEmptyConfigHex?: string;
    }
  | { kind: 'index'; mediaType: string; childDigests: Array<{ full: string; hex: string }> };

function validateManifestJson(
  rawBytes: Uint8Array,
  contentTypeHeader: string | null,
): { ok: true; value: ValidatedManifest } | { ok: false; response: Response } {
  let text: string;
  try {
    text = utf8Decoder.decode(rawBytes);
  } catch {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest is not valid UTF-8' }]),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest is not valid JSON' }]),
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest must be a JSON object' }]),
    };
  }

  const doc = parsed as Record<string, unknown>;
  if (doc.schemaVersion !== 2) {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'unsupported manifest schemaVersion' }]),
    };
  }

  const headerType = normalizeMediaType(contentTypeHeader);
  const bodyType = typeof doc.mediaType === 'string' ? normalizeMediaType(doc.mediaType) : '';

  let mediaType = '';
  if (headerType && headerType !== 'application/json' && headerType !== 'application/octet-stream') {
    if (!SUPPORTED_MANIFEST_TYPES.has(headerType)) {
      return {
        ok: false,
        response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: `unsupported manifest mediaType: ${headerType}` }]),
      };
    }
    if (bodyType && bodyType !== headerType) {
      return {
        ok: false,
        response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest mediaType header does not match body' }]),
      };
    }
    mediaType = headerType;
  } else if (bodyType && SUPPORTED_MANIFEST_TYPES.has(bodyType)) {
    mediaType = bodyType;
  } else {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'missing or unsupported manifest mediaType' }]),
    };
  }

  if (INDEX_MANIFEST_TYPES.has(mediaType)) {
    if (!Array.isArray(doc.manifests)) {
      return {
        ok: false,
        response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest list/index requires manifests array' }]),
      };
    }
    const seen = new Set<string>();
    const childDigests: Array<{ full: string; hex: string }> = [];
    for (const item of doc.manifests) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) {
        return {
          ok: false,
          response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'invalid child manifest entry' }]),
        };
      }
      const digestVal = (item as Record<string, unknown>).digest;
      if (typeof digestVal !== 'string') {
        return {
          ok: false,
          response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'child manifest missing digest' }]),
        };
      }
      const parsedDigest = parseDigest(digestVal);
      if (!parsedDigest) {
        return {
          ok: false,
          response: ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: `invalid child manifest digest: ${digestVal}` }]),
        };
      }
      if (!seen.has(parsedDigest.full)) {
        seen.add(parsedDigest.full);
        childDigests.push({ full: parsedDigest.full, hex: parsedDigest.hex });
      }
    }
    return { ok: true, value: { kind: 'index', mediaType, childDigests } };
  }

  // Image manifest (Docker v2 schema 2 or OCI v1)
  if (typeof doc.config !== 'object' || doc.config === null || Array.isArray(doc.config)) {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'image manifest missing config descriptor' }]),
    };
  }
  const configObj = doc.config as Record<string, unknown>;
  const configDigestRaw = configObj.digest;
  if (typeof configDigestRaw !== 'string') {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'config descriptor missing digest' }]),
    };
  }
  const configDigest = parseDigest(configDigestRaw);
  if (!configDigest) {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: `invalid config digest: ${configDigestRaw}` }]),
    };
  }

  const configMediaType =
    typeof configObj.mediaType === 'string' ? normalizeMediaType(configObj.mediaType) : '';
  const autoEmptyConfigHex =
    configMediaType === EMPTY_JSON_MEDIA_TYPE &&
    configDigest.full === EMPTY_JSON_DIGEST &&
    configObj.size === 2
      ? configDigest.hex
      : undefined;

  if (!Array.isArray(doc.layers)) {
    return {
      ok: false,
      response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'image manifest missing layers array' }]),
    };
  }

  const seen = new Set<string>(autoEmptyConfigHex ? [] : [configDigest.full]);
  const blobDigests: Array<{ full: string; hex: string }> = autoEmptyConfigHex
    ? []
    : [{ full: configDigest.full, hex: configDigest.hex }];

  for (const layer of doc.layers) {
    if (typeof layer !== 'object' || layer === null || Array.isArray(layer)) {
      return {
        ok: false,
        response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'invalid layer descriptor' }]),
      };
    }
    const layerObj = layer as Record<string, unknown>;
    const layerDigestRaw = layerObj.digest;
    if (typeof layerDigestRaw !== 'string') {
      return {
        ok: false,
        response: ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'layer descriptor missing digest' }]),
      };
    }
    const layerDigest = parseDigest(layerDigestRaw);
    if (!layerDigest) {
      return {
        ok: false,
        response: ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: `invalid layer digest: ${layerDigestRaw}` }]),
      };
    }
    if (isForeignLayerDescriptor(layerObj)) {
      continue;
    }
    if (!seen.has(layerDigest.full)) {
      seen.add(layerDigest.full);
      blobDigests.push({ full: layerDigest.full, hex: layerDigest.hex });
    }
  }

  return { ok: true, value: { kind: 'image', mediaType, blobDigests, autoEmptyConfigHex } };
}

function parseManifestReference(
  reference: string,
): { kind: 'digest'; hex: string; full: string } | { kind: 'tag'; tag: string } | { kind: 'invalid'; error: Response } {
  if (reference.includes(':')) {
    const parsed = parseDigest(reference);
    if (!parsed) {
      return {
        kind: 'invalid',
        error: ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: 'invalid manifest digest reference' }]),
      };
    }
    return { kind: 'digest', hex: parsed.hex, full: parsed.full };
  }
  if (!isValidTag(reference)) {
    return {
      kind: 'invalid',
      error: ociErrorResponse(400, [{ code: 'TAG_INVALID', message: 'invalid manifest tag reference' }]),
    };
  }
  return { kind: 'tag', tag: reference };
}

export async function handleManifestRequest(
  request: Request,
  env: Env,
  repo: string,
  reference: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  const bucket = env.REGISTRY_BUCKET;
  const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);
  const parsedRef = parseManifestReference(reference);
  if (parsedRef.kind === 'invalid') {
    if (method === 'HEAD') {
      return new Response(null, { status: parsedRef.error.status, headers: parsedRef.error.headers });
    }
    return parsedRef.error;
  }

  if (method === 'GET' || method === 'HEAD') {
    let hex: string;
    const isDigestRef = parsedRef.kind === 'digest';
    if (parsedRef.kind === 'digest') {
      hex = parsedRef.hex;
    } else {
      const tagObj = await bucket.get(tagKey(prefix, repo, parsedRef.tag));
      if (!tagObj) {
        return ociErrorResponse(404, [{ code: 'MANIFEST_UNKNOWN', message: 'manifest unknown' }], { method });
      }
      let pointer: TagPointer;
      try {
        pointer = (await tagObj.json()) as TagPointer;
      } catch {
        return ociErrorResponse(404, [{ code: 'MANIFEST_UNKNOWN', message: 'manifest unknown' }], { method });
      }
      const parsedDigest = parseDigest(pointer.digest);
      if (!parsedDigest) {
        return ociErrorResponse(404, [{ code: 'MANIFEST_UNKNOWN', message: 'manifest unknown' }], { method });
      }
      hex = parsedDigest.hex;
    }

    const key = manifestKey(prefix, repo, hex);
    const obj = method === 'HEAD' ? await bucket.head(key) : await bucket.get(key);
    if (!obj) {
      return ociErrorResponse(404, [{ code: 'MANIFEST_UNKNOWN', message: 'manifest unknown' }], { method });
    }

    const digestFull = `sha256:${hex}`;
    const etag = `"${digestFull}"`;
    const mediaType =
      obj.customMetadata?.mediaType ||
      obj.httpMetadata?.contentType ||
      'application/vnd.oci.image.manifest.v1+json';
    const cacheControl = isDigestRef
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=60';

    const headers = baseRegistryHeaders({
      'Content-Type': mediaType,
      'Content-Length': String(obj.size),
      'Docker-Content-Digest': digestFull,
      ETag: etag,
      'Cache-Control': cacheControl,
    });

    if (headerMatchesEtag(request.headers.get('If-None-Match'), etag, digestFull)) {
      headers.delete('Content-Length');
      headers.delete('Content-Type');
      return new Response(null, { status: 304, headers });
    }

    if (method === 'HEAD') {
      return new Response(null, { status: 200, headers });
    }
    return new Response((obj as R2ObjectBody).body, { status: 200, headers });
  }

  if (method === 'PUT') {
    const contentLengthHeader = request.headers.get('Content-Length');
    let declaredLength: number | null = null;
    if (contentLengthHeader !== null) {
      declaredLength = parseContentLength(contentLengthHeader);
      if (declaredLength === null) {
        return ociErrorResponse(400, [{ code: 'SIZE_INVALID', message: 'invalid Content-Length header' }]);
      }
      if (declaredLength > MAX_MANIFEST_BYTES) {
        return ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest exceeds maximum size' }]);
      }
    }

    const bodyResult = await readBodyWithLimit(request.body, MAX_MANIFEST_BYTES);
    if (!bodyResult.ok) {
      return ociErrorResponse(400, [{ code: 'MANIFEST_INVALID', message: 'manifest exceeds maximum size' }]);
    }
    const rawBytes = bodyResult.bytes;
    if (declaredLength !== null && rawBytes.byteLength !== declaredLength) {
      return ociErrorResponse(400, [{ code: 'SIZE_INVALID', message: 'manifest body does not match Content-Length' }]);
    }

    const computedHex = await sha256Hex(rawBytes);
    const computedDigest = `sha256:${computedHex}`;

    if (parsedRef.kind === 'digest' && parsedRef.hex !== computedHex) {
      return ociErrorResponse(400, [
        {
          code: 'DIGEST_INVALID',
          message: 'provided digest does not match uploaded manifest',
          detail: { expected: parsedRef.full, actual: computedDigest },
        },
      ]);
    }

    const validated = validateManifestJson(rawBytes, request.headers.get('Content-Type'));
    if (!validated.ok) {
      return validated.response;
    }

    const manifest = validated.value;
    if (manifest.kind === 'image') {
      const checks = await Promise.all(
        manifest.blobDigests.map(async (item) => ({
          item,
          found: await bucket.head(blobKey(prefix, item.hex)),
        })),
      );
      const missing = checks.find((entry) => entry.found === null);
      if (missing) {
        return ociErrorResponse(400, [
          {
            code: 'MANIFEST_BLOB_UNKNOWN',
            message: 'blob unknown to registry',
            detail: { digest: missing.item.full },
          },
        ]);
      }
      if (manifest.autoEmptyConfigHex) {
        const emptyConfigKey = blobKey(prefix, manifest.autoEmptyConfigHex);
        if ((await bucket.head(emptyConfigKey)) === null) {
          await bucket.put(emptyConfigKey, new TextEncoder().encode('{}'), {
            httpMetadata: { contentType: 'application/octet-stream' },
          });
        }
      }
    } else {
      const checks = await Promise.all(
        manifest.childDigests.map(async (item) => ({
          item,
          found: await bucket.head(manifestKey(prefix, repo, item.hex)),
        })),
      );
      const missing = checks.find((entry) => entry.found === null);
      if (missing) {
        return ociErrorResponse(400, [
          {
            code: 'MANIFEST_BLOB_UNKNOWN',
            message: 'referenced child manifest unknown to registry',
            detail: { digest: missing.item.full },
          },
        ]);
      }
    }

    const nowIso = new Date().toISOString();
    await bucket.put(manifestKey(prefix, repo, computedHex), rawBytes, {
      httpMetadata: { contentType: manifest.mediaType },
      customMetadata: {
        mediaType: manifest.mediaType,
        digest: computedDigest,
        size: String(rawBytes.byteLength),
        repo,
        updatedAt: nowIso,
      },
    });

    const marker = repoMarkerKey(prefix, repo);
    if ((await bucket.head(marker)) === null) {
      await bucket.put(marker, '{}', { httpMetadata: { contentType: 'application/json' } });
    }

    if (parsedRef.kind === 'tag') {
      const pointer: TagPointer = {
        digest: computedDigest,
        mediaType: manifest.mediaType,
        size: rawBytes.byteLength,
        updatedAt: nowIso,
      };
      await bucket.put(tagKey(prefix, repo, parsedRef.tag), JSON.stringify(pointer), {
        httpMetadata: { contentType: 'application/json' },
      });
    }

    const headers = baseRegistryHeaders({
      Location: `/v2/${repo}/manifests/${computedDigest}`,
      'Docker-Content-Digest': computedDigest,
      'Content-Length': '0',
    });
    return new Response(null, { status: 201, headers });
  }

  if (method === 'DELETE') {
    if (parsedRef.kind === 'tag') {
      const key = tagKey(prefix, repo, parsedRef.tag);
      const existing = await bucket.head(key);
      if (!existing) {
        return ociErrorResponse(404, [{ code: 'MANIFEST_UNKNOWN', message: 'manifest unknown' }]);
      }
      await bucket.delete(key);
      return new Response(null, {
        status: 202,
        headers: baseRegistryHeaders({ 'Content-Length': '0' }),
      });
    }

    const mKey = manifestKey(prefix, repo, parsedRef.hex);
    const existing = await bucket.head(mKey);
    if (!existing) {
      return ociErrorResponse(404, [{ code: 'MANIFEST_UNKNOWN', message: 'manifest unknown' }]);
    }
    await bucket.delete(mKey);

    // Clean up any tags in this repository pointing to the deleted manifest digest.
    const tPrefix = tagPrefix(prefix, repo);
    const danglingTagKeys: string[] = [];
    let cursor: string | undefined;
    while (true) {
      const listed = await bucket.list({ prefix: tPrefix, cursor });
      for (const obj of listed.objects) {
        const tagBody = await bucket.get(obj.key);
        if (!tagBody) continue;
        try {
          const pointer = (await tagBody.json()) as TagPointer;
          if (pointer.digest === parsedRef.full) {
            danglingTagKeys.push(obj.key);
          }
        } catch {
          // Ignore malformed tag entry.
        }
      }
      if (!listed.truncated || !listed.cursor) break;
      cursor = listed.cursor;
    }
    if (danglingTagKeys.length > 0) {
      await bucket.delete(danglingTagKeys);
    }

    return new Response(null, {
      status: 202,
      headers: baseRegistryHeaders({
        'Docker-Content-Digest': parsedRef.full,
        'Content-Length': '0',
      }),
    });
  }

  return ociErrorResponse(
    405,
    [{ code: 'UNSUPPORTED', message: `method ${method} not allowed on manifest` }],
    { method, headers: { Allow: 'GET, HEAD, PUT, DELETE' } },
  );
}
