import { ResumableSha256, createSha256InitialState } from './sha256.ts';
import type { CleanupResult, Env, OciErrorCode, UploadSession } from './types.ts';

export const DEFAULT_PART_SIZE = 8 * 1024 * 1024; // 8 MiB
export const MIN_R2_PART_SIZE = 5 * 1024 * 1024; // R2 requires non-trailing parts >= 5 MiB
export const MAX_WORKER_PART_SIZE = 16 * 1024 * 1024; // Keep well under 128 MiB Worker memory
const MAX_SINGLE_PUT_BYTES = 4 * 1024 * 1024 * 1024; // 4 GiB (R2 single put max is 5 GiB)

declare const FixedLengthStream:
  | (new (expectedLength: number) => TransformStream<Uint8Array, Uint8Array>)
  | undefined;

export class UploadValidationError extends Error {
  readonly status: number;
  readonly code: OciErrorCode;

  constructor(status: number, code: OciErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function normalizeKeyPrefix(raw: string | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/^\/+/, '');
  if (!cleaned) return '';
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

export function resolvePartSize(env: Env): number {
  const raw = env.UPLOAD_PART_SIZE_BYTES?.trim();
  if (!raw) return DEFAULT_PART_SIZE;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < MIN_R2_PART_SIZE || parsed > MAX_WORKER_PART_SIZE) {
    return DEFAULT_PART_SIZE;
  }
  return parsed;
}

export function blobKey(prefix: string, hex: string): string {
  return `${prefix}blobs/sha256/${hex}`;
}

export function manifestKey(prefix: string, repo: string, hex: string): string {
  return `${prefix}manifests/${repo}/sha256/${hex}`;
}

export function tagPrefix(prefix: string, repo: string): string {
  return `${prefix}tags/${repo}/`;
}

export function tagKey(prefix: string, repo: string, tag: string): string {
  return `${prefix}tags/${repo}/${tag}`;
}

export function repoMarkerKey(prefix: string, repo: string): string {
  return `${prefix}repos/${repo}`;
}

export function uploadPrefix(prefix: string): string {
  return `${prefix}uploads/`;
}

export function uploadStateKey(prefix: string, uuid: string): string {
  return `${prefix}uploads/${uuid}/state.json`;
}

export function uploadTailKey(prefix: string, uuid: string, tailSeq = 0): string {
  return tailSeq > 0 ? `${prefix}uploads/${uuid}/tail-${tailSeq}` : `${prefix}uploads/${uuid}/tail`;
}

export function uploadDataKey(prefix: string, uuid: string): string {
  return `${prefix}uploads/${uuid}/data`;
}

export function createInitialUploadSession(
  uuid: string,
  repo: string,
  prefix: string,
  partSize: number,
  nowIso = new Date().toISOString(),
): UploadSession {
  return {
    uuid,
    repo,
    createdAt: nowIso,
    updatedAt: nowIso,
    bytesReceived: 0,
    partSize,
    multipartUploadId: null,
    stagingKey: uploadDataKey(prefix, uuid),
    parts: [],
    tailSize: 0,
    tailSeq: 0,
    sha256State: createSha256InitialState(),
  };
}

export async function loadUploadSession(
  bucket: R2Bucket,
  prefix: string,
  uuid: string,
): Promise<{ session: UploadSession; etag: string } | null> {
  const obj = await bucket.get(uploadStateKey(prefix, uuid));
  if (!obj) return null;
  try {
    const parsed = (await obj.json()) as UploadSession;
    if (!parsed || typeof parsed.uuid !== 'string' || typeof parsed.repo !== 'string') {
      return null;
    }
    return { session: parsed, etag: obj.etag };
  } catch {
    return null;
  }
}

export async function saveUploadSession(
  bucket: R2Bucket,
  prefix: string,
  session: UploadSession,
  expectedEtag?: string,
): Promise<boolean> {
  const options: R2PutOptions = {
    httpMetadata: { contentType: 'application/json' },
    ...(expectedEtag ? { onlyIf: { etagMatches: expectedEtag } } : {}),
  };
  const result = await bucket.put(
    uploadStateKey(prefix, session.uuid),
    JSON.stringify(session),
    options,
  );
  return result !== null;
}

export async function cleanupUploadSession(
  bucket: R2Bucket,
  prefix: string,
  session: UploadSession,
): Promise<void> {
  if (session.multipartUploadId) {
    try {
      await bucket.resumeMultipartUpload(session.stagingKey, session.multipartUploadId).abort();
    } catch {
      // Ignore abort errors when upload already completed or expired.
    }
    session.multipartUploadId = null;
  }
  const sessionPrefix = `${prefix}uploads/${session.uuid}/`;
  const keys = new Set<string>([
    uploadTailKey(prefix, session.uuid, session.tailSeq ?? 0),
    session.stagingKey,
    uploadStateKey(prefix, session.uuid),
  ]);
  let cursor: string | undefined;
  while (true) {
    const listed = await bucket.list({ prefix: sessionPrefix, cursor });
    for (const obj of listed.objects) {
      keys.add(obj.key);
    }
    if (!listed.truncated || !listed.cursor) break;
    cursor = listed.cursor;
  }
  await bucket.delete(Array.from(keys));
}

export interface AppendUploadResult {
  chunkBytesReceived: number;
  tailBytes: Uint8Array | null;
  finalDigestHex: string | null;
  finalDigestBytes: Uint8Array | null;
  hadTailObject: boolean;
  previousTailKey: string | null;
  writtenTailKey: string | null;
  createdMultipartUploadId: string | null;
}

export async function appendBytesToUploadSession(
  bucket: R2Bucket,
  prefix: string,
  session: UploadSession,
  stream: ReadableStream<Uint8Array> | null,
  options: {
    expectedLength: number | null;
    finalize: boolean;
  },
): Promise<AppendUploadResult> {
  const hasher = new ResumableSha256(session.sha256State);
  const partBuffer = new Uint8Array(session.partSize);
  let bufPos = 0;
  let hadTailObject = false;
  let previousTailKey: string | null = null;
  let writtenTailKey: string | null = null;
  let createdMultipartUploadId: string | null = null;

  if (session.tailSize > 0) {
    const currentTailKey = uploadTailKey(prefix, session.uuid, session.tailSeq ?? 0);
    const tailObj = await bucket.get(currentTailKey);
    if (!tailObj) {
      throw new UploadValidationError(404, 'BLOB_UPLOAD_UNKNOWN', 'upload session tail missing');
    }
    const existingTail = new Uint8Array(await tailObj.arrayBuffer());
    if (existingTail.byteLength !== session.tailSize || existingTail.byteLength >= session.partSize) {
      throw new UploadValidationError(400, 'BLOB_UPLOAD_INVALID', 'upload session tail corrupted');
    }
    partBuffer.set(existingTail, 0);
    bufPos = existingTail.byteLength;
    hadTailObject = true;
    previousTailKey = currentTailKey;
  }

  let multipart: R2MultipartUpload | null = session.multipartUploadId
    ? bucket.resumeMultipartUpload(session.stagingKey, session.multipartUploadId)
    : null;

  const flushFullPart = async (): Promise<void> => {
    if (!multipart) {
      multipart = await bucket.createMultipartUpload(session.stagingKey, {
        httpMetadata: { contentType: 'application/octet-stream' },
      });
      session.multipartUploadId = multipart.uploadId;
      createdMultipartUploadId = multipart.uploadId;
    }
    const partNumber = session.parts.length + 1;
    const payload = partBuffer.slice();
    const uploaded = await multipart.uploadPart(partNumber, payload);
    session.parts.push({
      partNumber,
      etag: uploaded.etag,
      size: payload.byteLength,
    });
    bufPos = 0;
  };

  let chunkBytesReceived = 0;
  try {
    if (stream !== null) {
      const reader = stream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value || value.byteLength === 0) continue;

          chunkBytesReceived += value.byteLength;
          if (options.expectedLength !== null && chunkBytesReceived > options.expectedLength) {
            await reader.cancel().catch(() => {});
            throw new UploadValidationError(400, 'SIZE_INVALID', 'chunk exceeds Content-Range length');
          }

          hasher.update(value);

          let srcOffset = 0;
          while (srcOffset < value.byteLength) {
            const space = session.partSize - bufPos;
            const take = Math.min(space, value.byteLength - srcOffset);
            partBuffer.set(value.subarray(srcOffset, srcOffset + take), bufPos);
            bufPos += take;
            srcOffset += take;
            if (bufPos === session.partSize) {
              await flushFullPart();
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    }

    if (options.expectedLength !== null && chunkBytesReceived !== options.expectedLength) {
      throw new UploadValidationError(400, 'SIZE_INVALID', 'chunk shorter than Content-Range length');
    }

    session.bytesReceived += chunkBytesReceived;
    session.sha256State = hasher.snapshot();
    session.updatedAt = new Date().toISOString();

    if (!options.finalize) {
      if (bufPos > 0) {
        const nextTailSeq = (session.tailSeq ?? 0) + 1;
        const nextTailKey = uploadTailKey(prefix, session.uuid, nextTailSeq);
        await bucket.put(nextTailKey, partBuffer.slice(0, bufPos), {
          httpMetadata: { contentType: 'application/octet-stream' },
        });
        writtenTailKey = nextTailKey;
        session.tailSeq = nextTailSeq;
        session.tailSize = bufPos;
      } else {
        session.tailSize = 0;
      }
      return {
        chunkBytesReceived,
        tailBytes: null,
        finalDigestHex: null,
        finalDigestBytes: null,
        hadTailObject,
        previousTailKey,
        writtenTailKey,
        createdMultipartUploadId,
      };
    }

    return {
      chunkBytesReceived,
      tailBytes: partBuffer.slice(0, bufPos),
      finalDigestHex: hasher.digestHex(),
      finalDigestBytes: hasher.digestBytes(),
      hadTailObject,
      previousTailKey,
      writtenTailKey,
      createdMultipartUploadId,
    };
  } catch (err) {
    if (createdMultipartUploadId) {
      try {
        await bucket.resumeMultipartUpload(session.stagingKey, createdMultipartUploadId).abort();
      } catch {
        // Ignore cleanup errors during error propagation.
      }
      session.multipartUploadId = null;
    }
    if (writtenTailKey) {
      await bucket.delete(writtenTailKey).catch(() => {});
    }
    throw err;
  }
}

async function copyStreamViaMultipart(
  bucket: R2Bucket,
  source: ReadableStream<Uint8Array>,
  destinationKey: string,
  partSize: number,
): Promise<void> {
  const multipart = await bucket.createMultipartUpload(destinationKey, {
    httpMetadata: { contentType: 'application/octet-stream' },
  });
  const partBuffer = new Uint8Array(partSize);
  let bufPos = 0;
  const parts: R2UploadedPart[] = [];

  try {
    const reader = source.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        let srcOffset = 0;
        while (srcOffset < value.byteLength) {
          const space = partSize - bufPos;
          const take = Math.min(space, value.byteLength - srcOffset);
          partBuffer.set(value.subarray(srcOffset, srcOffset + take), bufPos);
          bufPos += take;
          srcOffset += take;
          if (bufPos === partSize) {
            const partNumber = parts.length + 1;
            const uploaded = await multipart.uploadPart(partNumber, partBuffer.slice());
            parts.push(uploaded);
            bufPos = 0;
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    if (bufPos > 0) {
      const partNumber = parts.length + 1;
      const uploaded = await multipart.uploadPart(partNumber, partBuffer.slice(0, bufPos));
      parts.push(uploaded);
    }
    await multipart.complete(parts);
  } catch (err) {
    try {
      await multipart.abort();
    } catch {
      // Ignore abort errors during failure recovery.
    }
    throw err;
  }
}

export async function copyStagedBlobToFinal(
  bucket: R2Bucket,
  stagingKey: string,
  finalKey: string,
  expectedSha256Bytes: Uint8Array,
  partSize: number,
): Promise<void> {
  const staged = await bucket.get(stagingKey);
  if (!staged) {
    throw new Error(`Missing staged upload object: ${stagingKey}`);
  }

  if (staged.size === 0) {
    await bucket.put(finalKey, new Uint8Array(0), {
      httpMetadata: { contentType: 'application/octet-stream' },
      sha256: expectedSha256Bytes,
    });
    return;
  }

  if (staged.size <= MAX_SINGLE_PUT_BYTES && typeof FixedLengthStream === 'function') {
    const fls = new FixedLengthStream(staged.size);
    const pipePromise = staged.body.pipeTo(fls.writable);
    pipePromise.catch(() => {});
    try {
      await bucket.put(finalKey, fls.readable, {
        httpMetadata: { contentType: 'application/octet-stream' },
        sha256: expectedSha256Bytes,
      });
    } catch (err) {
      await fls.readable.cancel(err).catch(() => {});
      await staged.body.cancel(err).catch(() => {});
      throw err;
    }
    await pipePromise;
    return;
  }

  if (staged.size <= partSize) {
    const bytes = new Uint8Array(await staged.arrayBuffer());
    await bucket.put(finalKey, bytes, {
      httpMetadata: { contentType: 'application/octet-stream' },
      sha256: expectedSha256Bytes,
    });
    return;
  }

  await copyStreamViaMultipart(bucket, staged.body, finalKey, partSize);
}

export async function commitVerifiedUploadToBlob(
  bucket: R2Bucket,
  prefix: string,
  session: UploadSession,
  appendResult: AppendUploadResult,
  expectedHex: string,
  expectedDigestBytes: Uint8Array,
  options?: { deleteSessionObjects?: boolean },
): Promise<void> {
  const finalKey = blobKey(prefix, expectedHex);
  const existing = await bucket.head(finalKey);
  const deleteSession = options?.deleteSessionObjects ?? true;

  if (existing) {
    if (deleteSession || session.multipartUploadId || appendResult.hadTailObject) {
      await cleanupUploadSession(bucket, prefix, session);
    }
    return;
  }

  const tailBytes = appendResult.tailBytes ?? new Uint8Array(0);
  if (session.multipartUploadId === null) {
    await bucket.put(finalKey, tailBytes, {
      httpMetadata: { contentType: 'application/octet-stream' },
      sha256: expectedDigestBytes,
    });
    if (deleteSession) {
      const toDelete = [uploadStateKey(prefix, session.uuid)];
      if (appendResult.previousTailKey) {
        toDelete.push(appendResult.previousTailKey);
      }
      await bucket.delete(toDelete);
    }
    return;
  }

  const multipart = bucket.resumeMultipartUpload(session.stagingKey, session.multipartUploadId);
  if (tailBytes.byteLength > 0) {
    const partNumber = session.parts.length + 1;
    const uploaded = await multipart.uploadPart(partNumber, tailBytes);
    session.parts.push({
      partNumber,
      etag: uploaded.etag,
      size: tailBytes.byteLength,
    });
  }

  await multipart.complete(session.parts);
  session.multipartUploadId = null;

  try {
    await copyStagedBlobToFinal(
      bucket,
      session.stagingKey,
      finalKey,
      expectedDigestBytes,
      session.partSize,
    );
  } finally {
    const toDelete = [session.stagingKey];
    if (appendResult.previousTailKey) {
      toDelete.push(appendResult.previousTailKey);
    }
    if (deleteSession) {
      toDelete.push(uploadStateKey(prefix, session.uuid));
    }
    await bucket.delete(toDelete);
  }
}

export async function cleanupAbandonedUploads(
  bucket: R2Bucket,
  prefix: string,
  maxAgeMs: number,
  nowMs = Date.now(),
): Promise<CleanupResult> {
  const rootPrefix = uploadPrefix(prefix);
  const allObjects: R2Object[] = [];
  let cursor: string | undefined;

  while (true) {
    const listed = await bucket.list({ prefix: rootPrefix, cursor });
    allObjects.push(...listed.objects);
    if (!listed.truncated || !listed.cursor) break;
    cursor = listed.cursor;
  }

  const byUuid = new Map<string, { stateObj?: R2Object; otherKeys: string[] }>();
  for (const obj of allObjects) {
    const rest = obj.key.slice(rootPrefix.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx <= 0) continue;
    const uuid = rest.slice(0, slashIdx);
    const entry = byUuid.get(uuid) ?? { otherKeys: [] };
    if (rest.endsWith('/state.json')) {
      entry.stateObj = obj;
    } else {
      entry.otherKeys.push(obj.key);
    }
    byUuid.set(uuid, entry);
  }

  const result: CleanupResult = {
    scanned: byUuid.size,
    cleaned: 0,
    abortedMultipart: 0,
    deletedObjects: 0,
    errors: 0,
  };

  for (const entry of byUuid.values()) {
    try {
      if (entry.stateObj) {
        const loaded = await bucket.get(entry.stateObj.key);
        let session: UploadSession | null = null;
        if (loaded) {
          try {
            session = (await loaded.json()) as UploadSession;
          } catch {
            session = null;
          }
        }
        const timestampMs =
          (session && (Date.parse(session.updatedAt) || Date.parse(session.createdAt))) ||
          entry.stateObj.uploaded.getTime();
        if (nowMs - timestampMs <= maxAgeMs) {
          continue;
        }
        if (session?.multipartUploadId) {
          try {
            await bucket
              .resumeMultipartUpload(session.stagingKey, session.multipartUploadId)
              .abort();
            result.abortedMultipart += 1;
          } catch {
            // Multipart upload may already be expired or aborted.
          }
        }
        const keysToDelete = [entry.stateObj.key, ...entry.otherKeys];
        await bucket.delete(keysToDelete);
        result.deletedObjects += keysToDelete.length;
        result.cleaned += 1;
      } else if (entry.otherKeys.length > 0) {
        // Check orphan tail/data objects without a state.json.
        const staleOrphans: string[] = [];
        for (const key of entry.otherKeys) {
          const obj = allObjects.find((item) => item.key === key);
          if (obj && nowMs - obj.uploaded.getTime() > maxAgeMs) {
            staleOrphans.push(key);
          }
        }
        if (staleOrphans.length > 0) {
          await bucket.delete(staleOrphans);
          result.deletedObjects += staleOrphans.length;
          result.cleaned += 1;
        }
      }
    } catch {
      result.errors += 1;
    }
  }

  return result;
}
