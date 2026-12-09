import { baseRegistryHeaders, ociErrorResponse } from '../errors.ts';
import { hexToBytes } from '../sha256.ts';
import {
  UploadValidationError,
  appendBytesToUploadSession,
  blobKey,
  cleanupUploadSession,
  commitVerifiedUploadToBlob,
  createInitialUploadSession,
  loadUploadSession,
  normalizeKeyPrefix,
  resolvePartSize,
  saveUploadSession,
} from '../storage.ts';
import type { Env } from '../types.ts';
import {
  isRepoAllowed,
  isValidUuid,
  parseContentLength,
  parseContentRange,
  parseDigest,
} from '../validation.ts';

function rangeHeaderForBytesReceived(bytesReceived: number): string {
  return bytesReceived <= 0 ? '0-0' : `0-${bytesReceived - 1}`;
}

export async function handleUploadStartRequest(
  request: Request,
  env: Env,
  repo: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method !== 'POST') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed on blob upload initiation` }],
      { method, headers: { Allow: 'POST' } },
    );
  }

  const bucket = env.REGISTRY_BUCKET;
  const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);
  const url = new URL(request.url);

  // Cross-repository blob mount: POST /v2/<name>/blobs/uploads/?mount=<digest>&from=<other>
  const mountDigestRaw = url.searchParams.get('mount');
  if (mountDigestRaw !== null) {
    const parsedMount = parseDigest(mountDigestRaw);
    const fromRepo = url.searchParams.get('from');
    const sourceAllowed = fromRepo === null || fromRepo === '' || isRepoAllowed(fromRepo, env);
    if (parsedMount && sourceAllowed) {
      const existing = await bucket.head(blobKey(prefix, parsedMount.hex));
      if (existing) {
        return new Response(null, {
          status: 201,
          headers: baseRegistryHeaders({
            Location: `/v2/${repo}/blobs/${parsedMount.full}`,
            'Docker-Content-Digest': parsedMount.full,
            'Content-Length': '0',
          }),
        });
      }
    }
    // Per OCI spec, fall back to creating a standard upload session when mount target is missing.
  }

  // Monolithic single-request upload: POST /v2/<name>/blobs/uploads/?digest=sha256:...
  const digestRaw = url.searchParams.get('digest');
  if (digestRaw !== null && mountDigestRaw === null) {
    const parsedDigest = parseDigest(digestRaw);
    if (!parsedDigest) {
      return ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: 'invalid upload digest query parameter' }]);
    }

    const contentLengthHeader = request.headers.get('Content-Length');
    let expectedLength: number | null = null;
    if (contentLengthHeader !== null) {
      expectedLength = parseContentLength(contentLengthHeader);
      if (expectedLength === null) {
        return ociErrorResponse(400, [{ code: 'SIZE_INVALID', message: 'invalid Content-Length header' }]);
      }
    }

    const partSize = resolvePartSize(env);
    const ephemeralUuid = crypto.randomUUID().toLowerCase();
    const session = createInitialUploadSession(ephemeralUuid, repo, prefix, partSize);

    try {
      const appendResult = await appendBytesToUploadSession(bucket, prefix, session, request.body, {
        expectedLength,
        finalize: true,
      });

      if (appendResult.finalDigestHex !== parsedDigest.hex) {
        await cleanupUploadSession(bucket, prefix, session);
        return ociErrorResponse(400, [
          {
            code: 'DIGEST_INVALID',
            message: 'uploaded blob digest does not match expected digest',
            detail: { expected: parsedDigest.full, actual: `sha256:${appendResult.finalDigestHex}` },
          },
        ]);
      }

      const digestBytes = appendResult.finalDigestBytes ?? hexToBytes(parsedDigest.hex);
      await commitVerifiedUploadToBlob(bucket, prefix, session, appendResult, parsedDigest.hex, digestBytes, {
        deleteSessionObjects: false,
      });

      return new Response(null, {
        status: 201,
        headers: baseRegistryHeaders({
          Location: `/v2/${repo}/blobs/${parsedDigest.full}`,
          'Docker-Content-Digest': parsedDigest.full,
          'Content-Length': '0',
        }),
      });
    } catch (err) {
      await cleanupUploadSession(bucket, prefix, session);
      if (err instanceof UploadValidationError) {
        return ociErrorResponse(err.status, [{ code: err.code, message: err.message }]);
      }
      throw err;
    }
  }

  // Initiate chunked/resumable upload session
  const uuid = crypto.randomUUID().toLowerCase();
  const partSize = resolvePartSize(env);
  const session = createInitialUploadSession(uuid, repo, prefix, partSize);
  await saveUploadSession(bucket, prefix, session);

  return new Response(null, {
    status: 202,
    headers: baseRegistryHeaders({
      Location: `/v2/${repo}/blobs/uploads/${uuid}`,
      'Docker-Upload-UUID': uuid,
      Range: '0-0',
      'Content-Length': '0',
    }),
  });
}

export async function handleUploadSessionRequest(
  request: Request,
  env: Env,
  repo: string,
  uuid: string,
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (!isValidUuid(uuid)) {
    return ociErrorResponse(404, [{ code: 'BLOB_UPLOAD_UNKNOWN', message: 'blob upload unknown' }], { method });
  }

  const bucket = env.REGISTRY_BUCKET;
  const prefix = normalizeKeyPrefix(env.R2_KEY_PREFIX);
  const loaded = await loadUploadSession(bucket, prefix, uuid);
  if (!loaded || loaded.session.repo !== repo) {
    return ociErrorResponse(404, [{ code: 'BLOB_UPLOAD_UNKNOWN', message: 'blob upload unknown' }], { method });
  }

  const { session, etag } = loaded;
  const sessionLocation = `/v2/${repo}/blobs/uploads/${uuid}`;

  if (method === 'GET') {
    return new Response(null, {
      status: 204,
      headers: baseRegistryHeaders({
        Location: sessionLocation,
        'Docker-Upload-UUID': uuid,
        Range: rangeHeaderForBytesReceived(session.bytesReceived),
        'Content-Length': '0',
      }),
    });
  }

  if (method === 'DELETE') {
    await cleanupUploadSession(bucket, prefix, session);
    return new Response(null, {
      status: 204,
      headers: baseRegistryHeaders({ 'Content-Length': '0' }),
    });
  }

  if (method !== 'PATCH' && method !== 'PUT') {
    return ociErrorResponse(
      405,
      [{ code: 'UNSUPPORTED', message: `method ${method} not allowed on upload session` }],
      { method, headers: { Allow: 'GET, PATCH, PUT, DELETE' } },
    );
  }

  const contentLengthHeader = request.headers.get('Content-Length');
  let declaredLen: number | null = null;
  if (contentLengthHeader !== null) {
    declaredLen = parseContentLength(contentLengthHeader);
    if (declaredLen === null) {
      return ociErrorResponse(400, [{ code: 'SIZE_INVALID', message: 'invalid Content-Length header' }]);
    }
  }

  let expectedChunkLength: number | null = declaredLen;
  const contentRangeHeader = request.headers.get('Content-Range');
  if (contentRangeHeader !== null) {
    const parsedRange = parseContentRange(contentRangeHeader);
    if (!parsedRange) {
      return ociErrorResponse(
        416,
        [{ code: 'RANGE_NOT_SATISFIABLE', message: 'invalid Content-Range header' }],
        {
          headers: {
            Location: sessionLocation,
            'Docker-Upload-UUID': uuid,
            Range: rangeHeaderForBytesReceived(session.bytesReceived),
          },
        },
      );
    }
    if (parsedRange.start !== session.bytesReceived) {
      return ociErrorResponse(
        416,
        [
          {
            code: 'RANGE_NOT_SATISFIABLE',
            message: 'upload Content-Range offset does not match current byte offset',
            detail: { expectedStart: session.bytesReceived, receivedStart: parsedRange.start },
          },
        ],
        {
          headers: {
            Location: sessionLocation,
            'Docker-Upload-UUID': uuid,
            Range: rangeHeaderForBytesReceived(session.bytesReceived),
          },
        },
      );
    }
    expectedChunkLength = parsedRange.end - parsedRange.start + 1;

    if (declaredLen !== null && declaredLen !== expectedChunkLength) {
      return ociErrorResponse(400, [
        { code: 'SIZE_INVALID', message: 'Content-Length does not match Content-Range length' },
      ]);
    }
  }

  if (method === 'PATCH') {
    let appendResult;
    try {
      appendResult = await appendBytesToUploadSession(bucket, prefix, session, request.body, {
        expectedLength: expectedChunkLength,
        finalize: false,
      });
    } catch (err) {
      if (err instanceof UploadValidationError) {
        return ociErrorResponse(err.status, [{ code: err.code, message: err.message }]);
      }
      throw err;
    }

    const saved = await saveUploadSession(bucket, prefix, session, etag);
    if (!saved) {
      if (appendResult.createdMultipartUploadId) {
        await bucket
          .resumeMultipartUpload(session.stagingKey, appendResult.createdMultipartUploadId)
          .abort()
          .catch(() => {});
      }
      if (appendResult.writtenTailKey) {
        await bucket.delete(appendResult.writtenTailKey).catch(() => {});
      }
      return ociErrorResponse(416, [
        { code: 'RANGE_NOT_SATISFIABLE', message: 'concurrent upload chunk conflict' },
      ]);
    }

    if (appendResult.previousTailKey) {
      await bucket.delete(appendResult.previousTailKey).catch(() => {});
    }

    return new Response(null, {
      status: 202,
      headers: baseRegistryHeaders({
        Location: sessionLocation,
        'Docker-Upload-UUID': uuid,
        Range: rangeHeaderForBytesReceived(session.bytesReceived),
        'Content-Length': '0',
      }),
    });
  }

  // PUT: finalize upload and verify SHA-256 digest
  const url = new URL(request.url);
  const digestParam = url.searchParams.get('digest');
  const parsedDigest = digestParam ? parseDigest(digestParam) : null;
  if (!parsedDigest) {
    return ociErrorResponse(400, [{ code: 'DIGEST_INVALID', message: 'missing or invalid digest parameter' }]);
  }

  try {
    const appendResult = await appendBytesToUploadSession(bucket, prefix, session, request.body, {
      expectedLength: expectedChunkLength,
      finalize: true,
    });

    if (appendResult.finalDigestHex !== parsedDigest.hex) {
      await cleanupUploadSession(bucket, prefix, session);
      return ociErrorResponse(400, [
        {
          code: 'DIGEST_INVALID',
          message: 'uploaded blob digest does not match expected digest',
          detail: { expected: parsedDigest.full, actual: `sha256:${appendResult.finalDigestHex}` },
        },
      ]);
    }

    const digestBytes = appendResult.finalDigestBytes ?? hexToBytes(parsedDigest.hex);
    await commitVerifiedUploadToBlob(bucket, prefix, session, appendResult, parsedDigest.hex, digestBytes);

    return new Response(null, {
      status: 201,
      headers: baseRegistryHeaders({
        Location: `/v2/${repo}/blobs/${parsedDigest.full}`,
        'Docker-Content-Digest': parsedDigest.full,
        'Content-Length': '0',
      }),
    });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return ociErrorResponse(err.status, [{ code: err.code, message: err.message }]);
    }
    await cleanupUploadSession(bucket, prefix, session);
    throw err;
  }
}
