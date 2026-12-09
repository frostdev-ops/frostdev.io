import { beforeAll, describe, expect, it } from 'vitest';
import { verifyAuthorization } from '../src/auth.ts';
import worker, { handleRequest } from '../src/index.ts';
import { ResumableSha256, sha256Hex } from '../src/sha256.ts';
import type { Env } from '../src/types.ts';
import { hasUnsafeRawPath, parseOciRoute } from '../src/validation.ts';
import { InMemoryR2Bucket, installFixedLengthStreamGlobal } from './mock-r2.ts';

const TEST_TOKEN = 'kiln-test-push-secret-token-42:with:colon';
const BASE_URL = 'https://registry.frostdev.io';

beforeAll(() => {
  installFixedLengthStreamGlobal();
});

function createTestEnv(overrides?: Partial<Env>): { env: Env; bucket: InMemoryR2Bucket } {
  const bucket = new InMemoryR2Bucket();
  const env: Env = {
    REGISTRY_BUCKET: bucket,
    REGISTRY_PUSH_TOKEN: TEST_TOKEN,
    R2_PUBLIC_BASE_URL: '',
    R2_KEY_PREFIX: '',
    ALLOWED_REPO_PREFIXES: 'kiln/',
    REGISTRY_REALM: 'registry.frostdev.io',
    ...overrides,
  };
  return { env, bucket };
}

function basicAuth(user: string, token: string): string {
  const bytes = new TextEncoder().encode(`${user}:${token}`);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `Basic ${btoa(bin)}`;
}

function bearerAuth(token: string): string {
  return `Bearer ${token}`;
}

function deterministicBytes(length: number, seed = 17): Uint8Array {
  const out = new Uint8Array(length);
  let x = seed >>> 0;
  for (let i = 0; i < length; i += 1) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    out[i] = (x >>> 24) & 0xff;
  }
  return out;
}

async function req(
  env: Env,
  method: string,
  path: string,
  options?: {
    headers?: Record<string, string>;
    body?: Uint8Array | string | ReadableStream<Uint8Array> | null;
  },
): Promise<Response> {
  const init: RequestInit & { duplex?: string } = {
    method,
    headers: options?.headers,
  };
  if (options?.body !== undefined && options.body !== null) {
    if (options.body instanceof Uint8Array) {
      init.body = options.body.buffer.slice(
        options.body.byteOffset,
        options.body.byteOffset + options.body.byteLength,
      ) as ArrayBuffer;
    } else if (options.body instanceof ReadableStream) {
      init.body = options.body;
      init.duplex = 'half';
    } else {
      init.body = options.body;
    }
  }
  return handleRequest(new Request(`${BASE_URL}${path}`, init), env);
}

async function pushBlobMonolithic(
  env: Env,
  repo: string,
  data: Uint8Array,
  auth = bearerAuth(TEST_TOKEN),
): Promise<{ digest: string; size: number }> {
  const digest = `sha256:${await sha256Hex(data)}`;
  const res = await req(env, 'POST', `/v2/${repo}/blobs/uploads/?digest=${digest}`, {
    headers: { Authorization: auth, 'Content-Length': String(data.byteLength) },
    body: data,
  });
  expect(res.status).toBe(201);
  return { digest, size: data.byteLength };
}

describe('ResumableSha256', () => {
  it('matches NIST test vectors and WebCrypto across arbitrary split points', async () => {
    const empty = new ResumableSha256();
    expect(empty.digestHex()).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );

    const abc = new ResumableSha256();
    abc.update(new TextEncoder().encode('ab'));
    const snap = JSON.parse(JSON.stringify(abc.snapshot()));
    const restored = new ResumableSha256(snap);
    restored.update(new TextEncoder().encode('c'));
    expect(restored.digestHex()).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );

    // 130 KB randomized payload split at prime boundaries around 64-byte blocks
    const payload = deterministicBytes(130 * 1024 + 37, 99);
    const expected = await sha256Hex(payload);
    let hasher = new ResumableSha256();
    const cuts = [1, 63, 64, 65, 127, 5000, 65537];
    let offset = 0;
    let cutIdx = 0;
    while (offset < payload.byteLength) {
      const len = cuts[cutIdx % cuts.length];
      cutIdx += 1;
      hasher.update(payload.subarray(offset, Math.min(offset + len, payload.byteLength)));
      offset += len;
      hasher = new ResumableSha256(JSON.parse(JSON.stringify(hasher.snapshot())));
    }
    expect(hasher.digestHex()).toBe(expected);
    // Repeated digestHex() calls remain idempotent
    expect(hasher.digestHex()).toBe(expected);
  });

  it('matches WebCrypto and Node crypto across 55/56/63/64/65-byte boundaries and >512 MiB bit-length math', async () => {
    for (const size of [0, 1, 55, 56, 63, 64, 65, 127, 128, 129]) {
      const data = deterministicBytes(size, size + 31);
      const expected = await sha256Hex(data);

      const single = new ResumableSha256();
      single.update(data);
      expect(single.digestHex()).toBe(expected);

      // Snapshot and restore mid-stream around block boundaries
      const split = Math.min(size, Math.max(1, Math.floor(size / 2)));
      const part1 = new ResumableSha256();
      part1.update(data.subarray(0, split));
      const resumed = new ResumableSha256(JSON.parse(JSON.stringify(part1.snapshot())));
      resumed.update(data.subarray(split));
      expect(resumed.digestHex()).toBe(expected);
    }

    // Exercise > 512 MiB (2^32 bits overflow boundary) without allocating 512 MiB in RAM.
    // Expected digest verified against OpenSSL/Node crypto SHA-256 over the identical 520 MiB + 5 byte stream.
    const chunk = deterministicBytes(64 * 1024, 5150);
    const totalChunks = 8320; // 8320 * 64 KiB = 520 MiB > 512 MiB
    const hasher = new ResumableSha256();
    for (let i = 0; i < totalChunks; i += 1) {
      hasher.update(chunk);
    }
    hasher.update(new Uint8Array([1, 2, 3, 4, 5]));

    const snapRestored = new ResumableSha256(JSON.parse(JSON.stringify(hasher.snapshot())));
    expect(snapRestored.digestHex()).toBe(
      '133d77af2981883152a3a3e8430de221f3e1a08a9682a22283a8f9dc370a9caf',
    );
  });
});

describe('/v2/ version endpoint and authentication', () => {
  it('returns 401 Bearer challenge on unauthenticated GET and HEAD /v2/ while allowing anonymous pulls', async () => {
    const { env } = createTestEnv();
    const getRes = await req(env, 'GET', '/v2/');
    expect(getRes.status).toBe(401);
    expect(getRes.headers.get('Docker-Distribution-Api-Version')).toBe('registry/2.0');
    expect(getRes.headers.get('WWW-Authenticate')).toBe(
      'Bearer realm="https://registry.frostdev.io/_registry/token",service="registry.frostdev.io"',
    );
    const body = (await getRes.json()) as { errors: Array<{ code: string }> };
    expect(body.errors[0].code).toBe('UNAUTHORIZED');

    const headRes = await req(env, 'HEAD', '/v2/');
    expect(headRes.status).toBe(401);
    expect(headRes.headers.get('Docker-Distribution-Api-Version')).toBe('registry/2.0');
    expect(headRes.headers.get('WWW-Authenticate')).toBe(
      'Bearer realm="https://registry.frostdev.io/_registry/token",service="registry.frostdev.io"',
    );
    expect(await headRes.text()).toBe('');
  });

  it('validates Basic (docker login), Bearer token exchange, OAuth POST, and pull-only scope isolation', async () => {
    const { env } = createTestEnv();

    // Valid Basic auth including password containing ':'
    const okBasic = await req(env, 'GET', '/v2/', {
      headers: { Authorization: basicAuth('kiln', TEST_TOKEN) },
    });
    expect(okBasic.status).toBe(200);
    expect(await okBasic.text()).toBe('{}');

    // Valid static Bearer auth
    const okBearer = await req(env, 'HEAD', '/v2/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(okBearer.status).toBe(200);
    expect(await okBearer.text()).toBe('');

    // Token endpoint rejects invalid credentials and empty-scope unauthenticated probes (docker login wrong pass)
    const badLoginToken = await req(
      env,
      'GET',
      '/_registry/token?service=registry.frostdev.io&offline_token=true',
      { headers: { Authorization: basicAuth('kiln', 'wrong-token') } },
    );
    expect(badLoginToken.status).toBe(401);

    const noAuthNoScope = await req(
      env,
      'GET',
      '/_registry/token?service=registry.frostdev.io&offline_token=true',
    );
    expect(noAuthNoScope.status).toBe(401);

    const noAuthPushScope = await req(
      env,
      'GET',
      '/_registry/token?service=registry.frostdev.io&scope=repository:kiln/server:pull,push',
    );
    expect(noAuthPushScope.status).toBe(401);

    const noAuthDisallowedRepo = await req(
      env,
      'GET',
      '/_registry/token?service=registry.frostdev.io&scope=repository:other/repo:pull',
    );
    expect(noAuthDisallowedRepo.status).toBe(401);

    // Valid docker login flow: GET /_registry/token with Basic auth -> Bearer token -> GET /v2/ -> 200
    const loginTokenRes = await req(
      env,
      'GET',
      '/_registry/token?account=kiln&client_id=docker&offline_token=true&service=registry.frostdev.io',
      { headers: { Authorization: basicAuth('kiln', TEST_TOKEN) } },
    );
    expect(loginTokenRes.status).toBe(200);
    const loginPayload = (await loginTokenRes.json()) as {
      token: string;
      access_token: string;
      expires_in: number;
    };
    expect(loginPayload.token).toMatch(/^foci1p\./);
    expect(loginPayload.access_token).toBe(loginPayload.token);
    expect(loginPayload.expires_in).toBe(3600);

    const pingWithIssued = await req(env, 'GET', '/v2/', {
      headers: { Authorization: bearerAuth(loginPayload.token) },
    });
    expect(pingWithIssued.status).toBe(200);

    // OAuth2 POST /_registry/token grant_type=password (used by containerd)
    const oauthPostBad = await req(env, 'POST', '/_registry/token', {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=password&username=kiln&password=wrong&service=registry.frostdev.io',
    });
    expect(oauthPostBad.status).toBe(401);

    const oauthPostOk = await req(env, 'POST', '/_registry/token', {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'password',
        username: 'kiln',
        password: TEST_TOKEN,
        service: 'registry.frostdev.io',
        scope: 'repository:kiln/server:pull,push',
      }).toString(),
    });
    expect(oauthPostOk.status).toBe(200);
    const oauthPayload = (await oauthPostOk.json()) as { access_token: string };
    expect(oauthPayload.access_token).toMatch(/^foci1p\./);

    // Anonymous pull-only token from /_registry/token works for GET /v2/ and GET repo, NEVER for writes
    const anonPullTokenRes = await req(
      env,
      'GET',
      '/_registry/token?service=registry.frostdev.io&scope=repository:kiln/server:pull',
    );
    expect(anonPullTokenRes.status).toBe(200);
    const anonPullPayload = (await anonPullTokenRes.json()) as { token: string };
    expect(anonPullPayload.token).toMatch(/^foci1r\./);

    expect(
      (await req(env, 'GET', '/v2/', { headers: { Authorization: bearerAuth(anonPullPayload.token) } })).status,
    ).toBe(200);
    expect(
      (
        await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
          headers: { Authorization: bearerAuth(anonPullPayload.token) },
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await req(env, 'POST', '/_registry/cleanup', {
          headers: { Authorization: bearerAuth(anonPullPayload.token) },
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await req(env, 'GET', '/v2/kiln/other/tags/list', {
          headers: { Authorization: bearerAuth(anonPullPayload.token) },
        })
      ).status,
    ).toBe(401);

    // Tampered Bearer token rejected
    const tampered = `${loginPayload.token.slice(0, -1)}${loginPayload.token.endsWith('a') ? 'b' : 'a'}`;
    expect((await req(env, 'GET', '/v2/', { headers: { Authorization: bearerAuth(tampered) } })).status).toBe(401);

    // Invalid credentials on /v2/ return 401 + Bearer WWW-Authenticate
    for (const badAuth of [
      basicAuth('kiln', 'wrong-token'),
      bearerAuth('wrong-token'),
      'Basic not-valid-base64!!!',
      'Basic ' + btoa('nousercolon'),
      'Digest foo="bar"',
    ]) {
      const res = await req(env, 'GET', '/v2/', { headers: { Authorization: badAuth } });
      expect(res.status).toBe(401);
      expect(res.headers.get('WWW-Authenticate')).toBe(
        'Bearer realm="https://registry.frostdev.io/_registry/token",service="registry.frostdev.io"',
      );
      expect(res.headers.get('Docker-Distribution-Api-Version')).toBe('registry/2.0');
      const body = (await res.json()) as { errors: Array<{ code: string }> };
      expect(body.errors[0].code).toBe('UNAUTHORIZED');
    }

    // Unauthenticated write returns 401 with repo-scoped Bearer challenge
    const unauthPost = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/');
    expect(unauthPost.status).toBe(401);
    expect(unauthPost.headers.get('WWW-Authenticate')).toBe(
      'Bearer realm="https://registry.frostdev.io/_registry/token",service="registry.frostdev.io",scope="repository:kiln/server:pull,push"',
    );

    // Optional REGISTRY_PUSH_USER enforcement
    const { env: userRestrictedEnv } = createTestEnv({ REGISTRY_PUSH_USER: 'kiln-ci' });
    const wrongUser = await req(userRestrictedEnv, 'GET', '/v2/', {
      headers: { Authorization: basicAuth('kiln', TEST_TOKEN) },
    });
    expect(wrongUser.status).toBe(401);
    const rightUser = await req(userRestrictedEnv, 'GET', '/v2/', {
      headers: { Authorization: basicAuth('kiln-ci', TEST_TOKEN) },
    });
    expect(rightUser.status).toBe(200);

    // Missing REGISTRY_PUSH_TOKEN fails closed for writes while anonymous pull token still works
    const { env: noSecretEnv } = createTestEnv({ REGISTRY_PUSH_TOKEN: '' });
    const failClosed = await req(noSecretEnv, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth('') },
    });
    expect(failClosed.status).toBe(401);
    const noSecretPullToken = await req(
      noSecretEnv,
      'GET',
      '/_registry/token?service=registry.frostdev.io&scope=repository:kiln/server:pull',
    );
    expect(noSecretPullToken.status).toBe(200);
  });
});

describe('Push flows (monolithic, single-PATCH, multi-PATCH R2 multipart, cross-repo mount)', () => {
  it('supports monolithic POST upload including empty 0-byte blob and rejects digest mismatch', async () => {
    const { env, bucket } = createTestEnv();

    // Empty blob
    const emptyBytes = new Uint8Array(0);
    const emptyRes = await pushBlobMonolithic(env, 'kiln/server', emptyBytes, basicAuth('kiln', TEST_TOKEN));
    expect(emptyRes.digest).toBe(
      'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );

    // Mismatched digest on POST
    const data = new TextEncoder().encode('hello kiln');
    const wrongDigest = `sha256:${'0'.repeat(64)}`;
    const badRes = await req(env, 'POST', `/v2/kiln/server/blobs/uploads/?digest=${wrongDigest}`, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: data,
    });
    expect(badRes.status).toBe(400);
    const badBody = (await badRes.json()) as { errors: Array<{ code: string }> };
    expect(badBody.errors[0].code).toBe('DIGEST_INVALID');
    expect(await bucket.head(`blobs/sha256/${'0'.repeat(64)}`)).toBeNull();
    expect(bucket.rawKeys().filter((k) => k.startsWith('uploads/'))).toEqual([]);
  });

  it('supports two-step POST + single PATCH + empty PUT and GET upload status', async () => {
    const { env, bucket } = createTestEnv();
    const layer = deterministicBytes(1024 * 600, 123);
    const digest = `sha256:${await sha256Hex(layer)}`;

    const startRes = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: basicAuth('kiln', TEST_TOKEN) },
    });
    expect(startRes.status).toBe(202);
    const location = startRes.headers.get('Location')!;
    const uuid = startRes.headers.get('Docker-Upload-UUID')!;
    expect(location).toBe(`/v2/kiln/server/blobs/uploads/${uuid}`);
    expect(startRes.headers.get('Range')).toBe('0-0');

    const patchRes = await req(env, 'PATCH', location, {
      headers: {
        Authorization: basicAuth('kiln', TEST_TOKEN),
        'Content-Type': 'application/octet-stream',
        'Content-Range': `0-${layer.byteLength - 1}`,
      },
      body: layer,
    });
    expect(patchRes.status).toBe(202);
    expect(patchRes.headers.get('Range')).toBe(`0-${layer.byteLength - 1}`);

    const statusRes = await req(env, 'GET', location, {
      headers: { Authorization: basicAuth('kiln', TEST_TOKEN) },
    });
    expect(statusRes.status).toBe(204);
    expect(statusRes.headers.get('Range')).toBe(`0-${layer.byteLength - 1}`);

    const putRes = await req(env, 'PUT', `${location}?digest=${digest}`, {
      headers: { Authorization: basicAuth('kiln', TEST_TOKEN) },
    });
    expect(putRes.status).toBe(201);
    expect(putRes.headers.get('Docker-Content-Digest')).toBe(digest);
    expect(putRes.headers.get('Location')).toBe(`/v2/kiln/server/blobs/${digest}`);

    const stored = await bucket.get(`blobs/sha256/${digest.slice(7)}`);
    expect(stored).not.toBeNull();
    expect(new Uint8Array(await stored!.arrayBuffer())).toEqual(layer);
    expect(bucket.rawKeys().filter((k) => k.startsWith('uploads/'))).toEqual([]);
  });

  it('coalesces small uneven PATCH chunks into uniform 8 MiB R2 multipart parts (>17 MiB blob)', async () => {
    const { env, bucket } = createTestEnv();
    // 17.7 MiB spans 2 full 8 MiB R2 parts + 1.7 MiB trailing part (< 5 MiB)
    const totalSize = Math.floor(17.7 * 1024 * 1024);
    const bigBlob = deterministicBytes(totalSize, 777);
    const expectedDigest = `sha256:${await sha256Hex(bigBlob)}`;

    const startRes = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(startRes.status).toBe(202);
    const location = startRes.headers.get('Location')!;

    // Push uneven chunk sizes: 1.5 MiB, 4.2 MiB, 9.7 MiB, and put final 2.3 MiB on PUT!
    const splitPoints = [
      Math.floor(1.5 * 1024 * 1024),
      Math.floor(5.7 * 1024 * 1024),
      Math.floor(15.4 * 1024 * 1024),
    ];

    let offset = 0;
    for (const nextEnd of splitPoints) {
      const chunk = bigBlob.subarray(offset, nextEnd);
      const patchRes = await req(env, 'PATCH', location, {
        headers: {
          Authorization: bearerAuth(TEST_TOKEN),
          'Content-Range': `${offset}-${nextEnd - 1}`,
          'Content-Length': String(chunk.byteLength),
        },
        body: chunk,
      });
      expect(patchRes.status).toBe(202);
      expect(patchRes.headers.get('Range')).toBe(`0-${nextEnd - 1}`);
      offset = nextEnd;
    }

    // Out-of-order Content-Range must be rejected with 416
    const badOffset = await req(env, 'PATCH', location, {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Range': `0-100`,
      },
      body: new Uint8Array(101),
    });
    expect(badOffset.status).toBe(416);

    // Final trailing bytes in PUT
    const finalChunk = bigBlob.subarray(offset);
    const putRes = await req(env, 'PUT', `${location}?digest=${expectedDigest}`, {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Range': `${offset}-${totalSize - 1}`,
        'Content-Length': String(finalChunk.byteLength),
      },
      body: finalChunk,
    });
    expect(putRes.status).toBe(201);
    expect(putRes.headers.get('Docker-Content-Digest')).toBe(expectedDigest);

    const stored = await bucket.get(`blobs/sha256/${expectedDigest.slice(7)}`);
    expect(stored).not.toBeNull();
    expect(stored!.size).toBe(totalSize);
    expect(new Uint8Array(await stored!.arrayBuffer())).toEqual(bigBlob);
    expect(bucket.activeMultipartCount()).toBe(0);
    expect(bucket.rawKeys().filter((k) => k.startsWith('uploads/'))).toEqual([]);
  });

  it('aborts R2 multipart upload and cleans up staging on chunked digest mismatch', async () => {
    const { env, bucket } = createTestEnv();
    const blob = deterministicBytes(9 * 1024 * 1024, 55); // > 8 MiB triggers multipart

    const startRes = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    const location = startRes.headers.get('Location')!;

    const patchRes = await req(env, 'PATCH', location, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: blob,
    });
    expect(patchRes.status).toBe(202);
    expect(bucket.activeMultipartCount()).toBe(1);

    const wrongDigest = `sha256:${'f'.repeat(64)}`;
    const putRes = await req(env, 'PUT', `${location}?digest=${wrongDigest}`, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(putRes.status).toBe(400);
    const err = (await putRes.json()) as { errors: Array<{ code: string }> };
    expect(err.errors[0].code).toBe('DIGEST_INVALID');
    expect(bucket.activeMultipartCount()).toBe(0);
    expect(bucket.rawKeys().filter((k) => k.startsWith('uploads/'))).toEqual([]);
  });

  it('supports DELETE upload cancellation and cross-repository blob mount', async () => {
    const { env, bucket } = createTestEnv();
    const layer = deterministicBytes(9 * 1024 * 1024, 33);
    const { digest } = await pushBlobMonolithic(env, 'kiln/server', layer);

    // Cross-repo mount hit -> 201 immediately
    const mountHit = await req(
      env,
      'POST',
      `/v2/kiln/server-dev/blobs/uploads/?mount=${digest}&from=kiln/server`,
      { headers: { Authorization: bearerAuth(TEST_TOKEN) } },
    );
    expect(mountHit.status).toBe(201);
    expect(mountHit.headers.get('Docker-Content-Digest')).toBe(digest);
    expect(mountHit.headers.get('Location')).toBe(`/v2/kiln/server-dev/blobs/${digest}`);

    // Cross-repo mount miss -> falls back to 202 upload session
    const missingDigest = `sha256:${'a'.repeat(64)}`;
    const mountMiss = await req(
      env,
      'POST',
      `/v2/kiln/server-dev/blobs/uploads/?mount=${missingDigest}&from=kiln/server`,
      { headers: { Authorization: bearerAuth(TEST_TOKEN) } },
    );
    expect(mountMiss.status).toBe(202);
    const missLocation = mountMiss.headers.get('Location')!;

    // Upload 8.5 MiB then DELETE to cancel
    await req(env, 'PATCH', missLocation, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: deterministicBytes(8.5 * 1024 * 1024, 11),
    });
    expect(bucket.activeMultipartCount()).toBe(1);

    const delRes = await req(env, 'DELETE', missLocation, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(delRes.status).toBe(204);
    expect(bucket.activeMultipartCount()).toBe(0);
    expect(bucket.rawKeys().filter((k) => k.startsWith('uploads/'))).toEqual([]);
  });
});

describe('Manifests, indexes, anonymous pulls, redirects, and Range streaming', () => {
  it('supports OCI manifest, Docker v2 manifest, manifest index, and anonymous pulls with redirect + Range fallback', async () => {
    const { env } = createTestEnv({ R2_PUBLIC_BASE_URL: 'https://dl.frostdev.io', R2_KEY_PREFIX: 'oci' });

    const configBytes = new TextEncoder().encode(JSON.stringify({ architecture: 'amd64', os: 'linux' }));
    const layerBytes = deterministicBytes(2048, 404);
    const config = await pushBlobMonolithic(env, 'kiln/server', configBytes);
    const layer = await pushBlobMonolithic(env, 'kiln/server', layerBytes);

    // OCI manifest pushed by digest (child of index)
    const ociManifestObj = {
      schemaVersion: 2,
      mediaType: 'application/vnd.oci.image.manifest.v1+json',
      config: { mediaType: 'application/vnd.oci.image.config.v1+json', size: config.size, digest: config.digest },
      layers: [{ mediaType: 'application/vnd.oci.image.layer.v1.tar+gzip', size: layer.size, digest: layer.digest }],
    };
    const ociManifestBytes = new TextEncoder().encode(JSON.stringify(ociManifestObj, null, 2));
    const ociDigest = `sha256:${await sha256Hex(ociManifestBytes)}`;

    const putChild = await req(env, 'PUT', `/v2/kiln/server/manifests/${ociDigest}`, {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
      },
      body: ociManifestBytes,
    });
    expect(putChild.status).toBe(201);
    expect(putChild.headers.get('Docker-Content-Digest')).toBe(ociDigest);

    // Docker v2 schema 2 manifest pushed by tag
    const dockerManifestObj = {
      schemaVersion: 2,
      mediaType: 'application/vnd.docker.distribution.manifest.v2+json',
      config: { mediaType: 'application/vnd.docker.container.image.v1+json', size: config.size, digest: config.digest },
      layers: [{ mediaType: 'application/vnd.docker.image.rootfs.diff.tar.gzip', size: layer.size, digest: layer.digest }],
    };
    const dockerManifestBytes = new TextEncoder().encode(JSON.stringify(dockerManifestObj));
    const dockerDigest = `sha256:${await sha256Hex(dockerManifestBytes)}`;

    const putTag = await req(env, 'PUT', '/v2/kiln/server/manifests/0.2.0-dev.32.34', {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.docker.distribution.manifest.v2+json',
      },
      body: dockerManifestBytes,
    });
    expect(putTag.status).toBe(201);
    expect(putTag.headers.get('Docker-Content-Digest')).toBe(dockerDigest);

    // OCI Image Index pushed to :latest referencing child manifest
    const indexBytes = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.oci.image.index.v1+json',
        manifests: [
          {
            mediaType: 'application/vnd.oci.image.manifest.v1+json',
            size: ociManifestBytes.byteLength,
            digest: ociDigest,
            platform: { architecture: 'amd64', os: 'linux' },
          },
        ],
      }),
    );
    const indexDigest = `sha256:${await sha256Hex(indexBytes)}`;
    const putIndex = await req(env, 'PUT', '/v2/kiln/server/manifests/latest', {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.oci.image.index.v1+json',
      },
      body: indexBytes,
    });
    expect(putIndex.status).toBe(201);
    expect(putIndex.headers.get('Docker-Content-Digest')).toBe(indexDigest);

    // Anonymous manifest pull by tag (short max-age=60)
    const getTag = await req(env, 'GET', '/v2/kiln/server/manifests/latest');
    expect(getTag.status).toBe(200);
    expect(getTag.headers.get('Content-Type')).toBe('application/vnd.oci.image.index.v1+json');
    expect(getTag.headers.get('Docker-Content-Digest')).toBe(indexDigest);
    expect(getTag.headers.get('ETag')).toBe(`"${indexDigest}"`);
    expect(getTag.headers.get('Cache-Control')).toBe('public, max-age=60');
    expect(new Uint8Array(await getTag.arrayBuffer())).toEqual(indexBytes);

    // Conditional 304 Not Modified
    const notMod = await req(env, 'GET', '/v2/kiln/server/manifests/latest', {
      headers: { 'If-None-Match': `"${indexDigest}"` },
    });
    expect(notMod.status).toBe(304);

    // Anonymous manifest HEAD & digest pull (immutable cache)
    const headTag = await req(env, 'HEAD', '/v2/kiln/server/manifests/0.2.0-dev.32.34');
    expect(headTag.status).toBe(200);
    expect(headTag.headers.get('Content-Length')).toBe(String(dockerManifestBytes.byteLength));
    expect(await headTag.text()).toBe('');

    const getByDigest = await req(env, 'GET', `/v2/kiln/server/manifests/${ociDigest}`);
    expect(getByDigest.status).toBe(200);
    expect(getByDigest.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');

    // Blob HEAD returns 200 directly even when R2_PUBLIC_BASE_URL is set
    const blobHead = await req(env, 'HEAD', `/v2/kiln/server/blobs/${layer.digest}`);
    expect(blobHead.status).toBe(200);
    expect(blobHead.headers.get('Content-Length')).toBe(String(layer.size));
    expect(blobHead.headers.get('Docker-Content-Digest')).toBe(layer.digest);
    expect(blobHead.headers.get('Content-Type')).toBe('application/octet-stream');

    // Blob GET returns 307 Temporary Redirect to R2 public URL
    const blobRedirect = await req(env, 'GET', `/v2/kiln/server/blobs/${layer.digest}`);
    expect(blobRedirect.status).toBe(307);
    expect(blobRedirect.headers.get('Location')).toBe(
      `https://dl.frostdev.io/oci/blobs/sha256/${layer.digest.slice(7)}`,
    );
    expect(blobRedirect.headers.get('Docker-Content-Digest')).toBe(layer.digest);

    // Direct stream fallback (when R2_PUBLIC_BASE_URL is empty) + HTTP Range 206 + 416
    const streamEnv: Env = { ...env, R2_PUBLIC_BASE_URL: '' };
    const fullStream = await req(streamEnv, 'GET', `/v2/kiln/server/blobs/${layer.digest}`);
    expect(fullStream.status).toBe(200);
    expect(fullStream.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(new Uint8Array(await fullStream.arrayBuffer())).toEqual(layerBytes);

    const partial = await req(streamEnv, 'GET', `/v2/kiln/server/blobs/${layer.digest}`, {
      headers: { Range: 'bytes=100-199' },
    });
    expect(partial.status).toBe(206);
    expect(partial.headers.get('Content-Range')).toBe(`bytes 100-199/${layerBytes.byteLength}`);
    expect(partial.headers.get('Content-Length')).toBe('100');
    expect(new Uint8Array(await partial.arrayBuffer())).toEqual(layerBytes.subarray(100, 200));

    const suffix = await req(streamEnv, 'GET', `/v2/kiln/server/blobs/${layer.digest}`, {
      headers: { Range: 'bytes=-32' },
    });
    expect(suffix.status).toBe(206);
    expect(suffix.headers.get('Content-Range')).toBe(
      `bytes ${layerBytes.byteLength - 32}-${layerBytes.byteLength - 1}/${layerBytes.byteLength}`,
    );
    expect(new Uint8Array(await suffix.arrayBuffer())).toEqual(layerBytes.subarray(layerBytes.byteLength - 32));

    const badRange = await req(streamEnv, 'GET', `/v2/kiln/server/blobs/${layer.digest}`, {
      headers: { Range: 'bytes=999999-1000000' },
    });
    expect(badRange.status).toBe(416);
    expect(badRange.headers.get('Content-Range')).toBe(`bytes */${layerBytes.byteLength}`);
  });

  it('rejects manifest referencing missing blobs/children and manifest digest mismatch', async () => {
    const { env } = createTestEnv();
    const configBytes = new TextEncoder().encode('{}');
    const config = await pushBlobMonolithic(env, 'kiln/server', configBytes);
    const missingLayer = `sha256:${'b'.repeat(64)}`;

    const badManifest = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.oci.image.manifest.v1+json',
        config: { mediaType: 'application/vnd.oci.image.config.v1+json', size: config.size, digest: config.digest },
        layers: [{ mediaType: 'application/vnd.oci.image.layer.v1.tar+gzip', size: 10, digest: missingLayer }],
      }),
    );

    const resMissing = await req(env, 'PUT', '/v2/kiln/server/manifests/latest', {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
      },
      body: badManifest,
    });
    expect(resMissing.status).toBe(400);
    const bodyMissing = (await resMissing.json()) as { errors: Array<{ code: string }> };
    expect(bodyMissing.errors[0].code).toBe('MANIFEST_BLOB_UNKNOWN');

    // Missing child manifest in manifest list -> 400 MANIFEST_BLOB_UNKNOWN
    const listBytes = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.docker.distribution.manifest.list.v2+json',
        manifests: [{ digest: `sha256:${'c'.repeat(64)}`, size: 500 }],
      }),
    );
    const resListMissing = await req(env, 'PUT', '/v2/kiln/server/manifests/latest', {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.docker.distribution.manifest.list.v2+json',
      },
      body: listBytes,
    });
    expect(resListMissing.status).toBe(400);
    expect(((await resListMissing.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
      'MANIFEST_BLOB_UNKNOWN',
    );

    // Digest reference mismatch on PUT manifest
    const goodManifest = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.oci.image.manifest.v1+json',
        config: { mediaType: 'application/vnd.oci.image.config.v1+json', size: config.size, digest: config.digest },
        layers: [],
      }),
    );
    const wrongRef = `sha256:${'d'.repeat(64)}`;
    const mismatchRes = await req(env, 'PUT', `/v2/kiln/server/manifests/${wrongRef}`, {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
      },
      body: goodManifest,
    });
    expect(mismatchRes.status).toBe(400);
    expect(((await mismatchRes.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
      'DIGEST_INVALID',
    );
  });
});

describe('Tags pagination, deletion, security validation, and orphan upload cleanup', () => {
  it('paginates /v2/<name>/tags/list with n and last', async () => {
    const { env } = createTestEnv();
    const cfg = await pushBlobMonolithic(env, 'kiln/server', new TextEncoder().encode('{}'));
    const manifestBytes = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.oci.image.manifest.v1+json',
        config: { mediaType: 'application/vnd.oci.image.config.v1+json', size: cfg.size, digest: cfg.digest },
        layers: [],
      }),
    );

    for (const tag of ['gamma', 'alpha', 'epsilon', 'beta', 'delta']) {
      const put = await req(env, 'PUT', `/v2/kiln/server/manifests/${tag}`, {
        headers: {
          Authorization: bearerAuth(TEST_TOKEN),
          'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
        },
        body: manifestBytes,
      });
      expect(put.status).toBe(201);
    }

    const p1 = await req(env, 'GET', '/v2/kiln/server/tags/list?n=2');
    expect(p1.status).toBe(200);
    expect(await p1.json()).toEqual({ name: 'kiln/server', tags: ['alpha', 'beta'] });
    expect(p1.headers.get('Link')).toBe('</v2/kiln/server/tags/list?n=2&last=beta>; rel="next"');

    const next1 = p1.headers.get('Link')!.match(/^<([^>]+)>/)![1];
    const p2 = await req(env, 'GET', next1);
    expect(p2.status).toBe(200);
    expect(await p2.json()).toEqual({ name: 'kiln/server', tags: ['delta', 'epsilon'] });
    expect(p2.headers.get('Link')).toBe('</v2/kiln/server/tags/list?n=2&last=epsilon>; rel="next"');

    const next2 = p2.headers.get('Link')!.match(/^<([^>]+)>/)![1];
    const p3 = await req(env, 'GET', next2);
    expect(p3.status).toBe(200);
    expect(await p3.json()).toEqual({ name: 'kiln/server', tags: ['gamma'] });
    expect(p3.headers.get('Link')).toBeNull();

    const zeroPage = await req(env, 'GET', '/v2/kiln/server/tags/list?n=0');
    expect(zeroPage.status).toBe(200);
    expect(await zeroPage.json()).toEqual({ name: 'kiln/server', tags: [] });
    expect(zeroPage.headers.get('Link')).toBeNull();
  });

  it('supports DELETE by tag and DELETE by digest', async () => {
    const { env } = createTestEnv();
    const cfg = await pushBlobMonolithic(env, 'kiln/server', new TextEncoder().encode('{}'));
    const manifestBytes = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.oci.image.manifest.v1+json',
        config: { mediaType: 'application/vnd.oci.image.config.v1+json', size: cfg.size, digest: cfg.digest },
        layers: [],
      }),
    );
    const digest = `sha256:${await sha256Hex(manifestBytes)}`;

    for (const tag of ['v1', 'latest']) {
      await req(env, 'PUT', `/v2/kiln/server/manifests/${tag}`, {
        headers: {
          Authorization: bearerAuth(TEST_TOKEN),
          'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
        },
        body: manifestBytes,
      });
    }

    // Delete tag v1 -> latest and digest still exist
    const delTag = await req(env, 'DELETE', '/v2/kiln/server/manifests/v1', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(delTag.status).toBe(202);
    expect((await req(env, 'GET', '/v2/kiln/server/manifests/v1')).status).toBe(404);
    expect((await req(env, 'GET', '/v2/kiln/server/manifests/latest')).status).toBe(200);

    // Delete manifest by digest -> also deletes dangling tag latest
    const delDigest = await req(env, 'DELETE', `/v2/kiln/server/manifests/${digest}`, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(delDigest.status).toBe(202);
    expect((await req(env, 'GET', `/v2/kiln/server/manifests/${digest}`)).status).toBe(404);
    expect((await req(env, 'GET', '/v2/kiln/server/manifests/latest')).status).toBe(404);

    const tagsAfter = await req(env, 'GET', '/v2/kiln/server/tags/list');
    expect(tagsAfter.status).toBe(200);
    expect(await tagsAfter.json()).toEqual({ name: 'kiln/server', tags: [] });
  });

  it('rejects path traversal, invalid identifiers, and non-allowlisted repos', async () => {
    const { env } = createTestEnv({ ALLOWED_REPO_PREFIXES: undefined, ALLOWED_REPOS: 'kiln/*,custom/app' });

    // Direct raw-path checks catch unnormalized dot-segments before WHATWG URL normalization
    expect(hasUnsafeRawPath('/v2/kiln/../secret/manifests/latest')).toBe(true);
    expect(hasUnsafeRawPath('/v2/kiln/%2e%2e/secret/manifests/latest')).toBe(true);
    expect(hasUnsafeRawPath('/v2/kiln/./server/manifests/latest')).toBe(true);
    expect(hasUnsafeRawPath('/v2/kiln\\server/manifests/latest')).toBe(true);
    expect(parseOciRoute('https://registry.frostdev.io/v2/kiln/../secret/manifests/latest')).toEqual({
      kind: 'not-found',
    });

    // When new Request(...) normalizes ../%2e%2e in WHATWG URL, allowlist still rejects it (404 NAME_UNKNOWN)
    expect((await req(env, 'GET', '/v2/kiln/../secret/manifests/latest')).status).toBe(404);
    expect((await req(env, 'GET', '/v2/kiln/%2e%2e/secret/manifests/latest')).status).toBe(404);

    // Percent-encoded slash and null-byte paths survive Request normalization and return 400
    for (const unsafePath of [
      '/v2/kiln%2f..%2fevil/manifests/latest',
      '/v2/kiln/server/blobs/..%2fetc%2fpasswd',
      '/v2/kiln/server/manifests/latest%00',
    ]) {
      const r = await req(env, 'GET', unsafePath);
      expect(r.status).toBe(400);
    }

    // Invalid repo names
    for (const badRepo of ['Kiln/Server', 'kiln//server', '-kiln/server', 'kiln/server-']) {
      const r = await req(env, 'GET', `/v2/${badRepo}/manifests/latest`);
      expect(r.status).toBe(400);
      expect(((await r.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe('NAME_INVALID');
    }

    // Non-allowlisted repos rejected for both anonymous reads and authenticated writes
    for (const forbiddenRepo of ['library/alpine', 'kiln', 'kiln2/server', 'other/kiln/server']) {
      const readRes = await req(env, 'GET', `/v2/${forbiddenRepo}/manifests/latest`);
      expect(readRes.status).toBe(404);
      expect(((await readRes.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
        'NAME_UNKNOWN',
      );

      const writeRes = await req(env, 'POST', `/v2/${forbiddenRepo}/blobs/uploads/`, {
        headers: { Authorization: bearerAuth(TEST_TOKEN) },
      });
      expect(writeRes.status).toBe(404);
      expect(((await writeRes.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
        'NAME_UNKNOWN',
      );
    }

    // Exact ALLOWED_REPOS entry works while prefix mismatch is rejected
    const customAllowed = await req(env, 'POST', '/v2/custom/app/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(customAllowed.status).toBe(202);

    // Invalid tag and invalid digest
    const badTag = await req(env, 'GET', '/v2/kiln/server/manifests/-invalid-tag');
    expect(badTag.status).toBe(400);
    const badDigest = await req(env, 'GET', '/v2/kiln/server/blobs/md5:1234');
    expect(badDigest.status).toBe(400);

    // Unknown allowlisted repo returns 404 NAME_UNKNOWN on tags/list and invalid query params return 400
    const unknownTags = await req(env, 'GET', '/v2/kiln/nonexistent/tags/list');
    expect(unknownTags.status).toBe(404);
    expect(((await unknownTags.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
      'NAME_UNKNOWN',
    );
    const badN = await req(env, 'GET', '/v2/kiln/server/tags/list?n=-5');
    expect(badN.status).toBe(400);
    const badLast = await req(env, 'GET', '/v2/kiln/server/tags/list?last=-bad');
    expect(badLast.status).toBe(400);
  });

  it('supports two-step POST then monolithic PUT upload and native subtle.timingSafeEqual hook', async () => {
    const { env, bucket } = createTestEnv({ R2_PUBLIC_BASE_URL: 'https://registry-blobs.frostdev.io/' });
    const data = deterministicBytes(512 * 1024, 909);
    const digest = `sha256:${await sha256Hex(data)}`;

    const startRes = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(startRes.status).toBe(202);
    const location = startRes.headers.get('Location')!;

    const putRes = await req(env, 'PUT', `${location}?digest=${digest}`, {
      headers: { Authorization: bearerAuth(TEST_TOKEN), 'Content-Length': String(data.byteLength) },
      body: data,
    });
    expect(putRes.status).toBe(201);
    expect(await bucket.head(`blobs/sha256/${digest.slice(7)}`)).not.toBeNull();

    // Redirect strips trailing slash from R2_PUBLIC_BASE_URL
    const redir = await req(env, 'GET', `/v2/kiln/server/blobs/${digest}`);
    expect(redir.status).toBe(307);
    expect(redir.headers.get('Location')).toBe(
      `https://registry-blobs.frostdev.io/blobs/sha256/${digest.slice(7)}`,
    );

    // Verify Workers subtle.timingSafeEqual branch is invoked when present
    let called = false;
    const subtle = crypto.subtle as SubtleCrypto & {
      timingSafeEqual?: (a: ArrayBufferView, b: ArrayBufferView) => boolean;
    };
    const origTimingSafeEqual = subtle.timingSafeEqual;
    subtle.timingSafeEqual = (a, b) => {
      called = true;
      const va = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
      const vb = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
      if (va.length !== vb.length) return false;
      let diff = 0;
      for (let i = 0; i < va.length; i += 1) diff |= va[i] ^ vb[i];
      return diff === 0;
    };
    try {
      expect(await verifyAuthorization(bearerAuth(TEST_TOKEN), env)).toBe(true);
      expect(called).toBe(true);
      expect(await verifyAuthorization(bearerAuth('wrong'), env)).toBe(false);
    } finally {
      if (origTimingSafeEqual) subtle.timingSafeEqual = origTimingSafeEqual;
      else delete subtle.timingSafeEqual;
    }
  });

  it('cleans up abandoned upload sessions and aborts multipart uploads older than 24 hours', async () => {
    const t0 = Date.UTC(2026, 11, 1, 12, 0, 0);
    const { env, bucket } = createTestEnv();
    bucket.setClock(t0);

    // Abandoned large upload (> 8 MiB -> active multipart upload)
    const oldStart = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    const oldLoc = oldStart.headers.get('Location')!;
    await req(env, 'PATCH', oldLoc, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: deterministicBytes(8.5 * 1024 * 1024, 9),
    });
    // Patch timestamp in stored state.json to match t0 (Date.now() inside handler used wall time)
    const oldUuid = oldStart.headers.get('Docker-Upload-UUID')!;
    const oldStateObj = await bucket.get(`uploads/${oldUuid}/state.json`);
    const oldSession = (await oldStateObj!.json()) as { updatedAt: string; createdAt: string };
    oldSession.updatedAt = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    oldSession.createdAt = oldSession.updatedAt;
    await bucket.put(`uploads/${oldUuid}/state.json`, JSON.stringify(oldSession));

    // Fresh upload (< 24h) should NOT be cleaned up
    const freshStart = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    const freshUuid = freshStart.headers.get('Docker-Upload-UUID')!;
    const freshLoc = freshStart.headers.get('Location')!;
    await req(env, 'PATCH', freshLoc, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: new Uint8Array(1024),
    });

    expect(bucket.activeMultipartCount()).toBe(1);

    // Unauthenticated cleanup route rejected
    const unauthCleanup = await req(env, 'POST', '/_registry/cleanup');
    expect(unauthCleanup.status).toBe(401);

    // Trigger scheduled cron handler
    const waitUntilPromises: Promise<unknown>[] = [];
    await worker.scheduled(
      { scheduledTime: Date.now(), cron: '0 */6 * * *', noRetry() {} } as ScheduledController,
      env,
      { waitUntil(p: Promise<unknown>) { waitUntilPromises.push(p); }, passThroughOnException() {} } as ExecutionContext,
    );
    await Promise.all(waitUntilPromises);

    expect(bucket.activeMultipartCount()).toBe(0);
    expect(await bucket.head(`uploads/${oldUuid}/state.json`)).toBeNull();
    expect(await bucket.head(`uploads/${oldUuid}/tail`)).toBeNull();
    expect(await bucket.head(`uploads/${oldUuid}/tail-1`)).toBeNull();
    expect(await bucket.head(`uploads/${freshUuid}/state.json`)).not.toBeNull();

    // Verify authenticated cleanup endpoint also works cleanly
    const cleanupRes = await req(env, 'POST', '/_registry/cleanup?maxAgeHours=24', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(cleanupRes.status).toBe(200);
    expect(await cleanupRes.json()).toEqual({
      scanned: 1,
      cleaned: 0,
      abortedMultipart: 0,
      deletedObjects: 0,
      errors: 0,
    });
  });

  it('supports streaming PATCH without Content-Range and aborts leaked multipart on PATCH size/race errors', async () => {
    const { env, bucket } = createTestEnv();
    const totalSize = Math.floor(17.2 * 1024 * 1024);
    const bigLayer = deterministicBytes(totalSize, 4242);
    const digest = `sha256:${await sha256Hex(bigLayer)}`;

    const startRes = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(startRes.status).toBe(202);
    const loc = startRes.headers.get('Location')!;

    // Stream 17.2 MiB in 64 KiB ReadableStream chunks WITHOUT Content-Range or Content-Length
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const chunkLen = 64 * 1024;
        for (let off = 0; off < bigLayer.byteLength; off += chunkLen) {
          controller.enqueue(bigLayer.subarray(off, Math.min(off + chunkLen, bigLayer.byteLength)));
        }
        controller.close();
      },
    });
    const patchRes = await req(env, 'PATCH', loc, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: stream,
    });
    expect(patchRes.status).toBe(202);
    expect(patchRes.headers.get('Range')).toBe(`0-${totalSize - 1}`);

    const putRes = await req(env, 'PUT', `${loc}?digest=${digest}`, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(putRes.status).toBe(201);
    expect(new Uint8Array(await (await bucket.get(`blobs/sha256/${digest.slice(7)}`))!.arrayBuffer())).toEqual(
      bigLayer,
    );

    // Failed PATCH (> 8 MiB triggering multipart, then short of declared Content-Length) must abort its new multipart
    const failStart = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    const failLoc = failStart.headers.get('Location')!;
    const nineMb = deterministicBytes(9 * 1024 * 1024, 7);
    const truncatedPatch = await req(env, 'PATCH', failLoc, {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Length': String(10 * 1024 * 1024),
      },
      body: nineMb,
    });
    expect(truncatedPatch.status).toBe(400);
    expect(((await truncatedPatch.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
      'SIZE_INVALID',
    );
    expect(bucket.activeMultipartCount()).toBe(0);

    // Concurrent PATCH race: simulate 416 ETag conflict and verify winner's versioned tail stays intact
    const raceStart = await req(env, 'POST', '/v2/kiln/server/blobs/uploads/', {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    const raceLoc = raceStart.headers.get('Location')!;
    const raceUuid = raceStart.headers.get('Docker-Upload-UUID')!;
    const partA = deterministicBytes(5000, 1);
    const partB = deterministicBytes(5000, 2);

    // First chunk commits tail-1
    expect(
      (
        await req(env, 'PATCH', raceLoc, {
          headers: { Authorization: bearerAuth(TEST_TOKEN) },
          body: partA,
        })
      ).status,
    ).toBe(202);

    // Force an ETag conflict deterministically after loadUploadSession reads ETag and mid-multipart PATCH
    const stateKey = `uploads/${raceUuid}/state.json`;
    const slowChunk = deterministicBytes(9 * 1024 * 1024, 3);
    const origCreateMultipart = bucket.createMultipartUpload.bind(bucket);
    bucket.createMultipartUpload = async (key, options) => {
      const cur = await bucket.get(stateKey);
      await bucket.put(stateKey, await cur!.text(), {
        httpMetadata: { contentType: 'application/json' },
      });
      bucket.createMultipartUpload = origCreateMultipart;
      return origCreateMultipart(key, options);
    };
    const conflictPatch = await req(env, 'PATCH', raceLoc, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
      body: slowChunk,
    });
    expect(conflictPatch.status).toBe(416);
    expect(bucket.activeMultipartCount()).toBe(0);

    // Winner can still append partB and finalize cleanly without tail corruption
    expect(
      (
        await req(env, 'PATCH', raceLoc, {
          headers: { Authorization: bearerAuth(TEST_TOKEN) },
          body: partB,
        })
      ).status,
    ).toBe(202);
    const combined = new Uint8Array(partA.byteLength + partB.byteLength);
    combined.set(partA, 0);
    combined.set(partB, partA.byteLength);
    const combinedDigest = `sha256:${await sha256Hex(combined)}`;
    const finishRace = await req(env, 'PUT', `${raceLoc}?digest=${combinedDigest}`, {
      headers: { Authorization: bearerAuth(TEST_TOKEN) },
    });
    expect(finishRace.status).toBe(201);
  });

  it('caps streaming manifest PUT at 4 MiB, handles OCI empty config + foreign layers, and rejects uppercase hex digests', async () => {
    const { env } = createTestEnv();

    // Streaming manifest > 4 MiB without Content-Length must abort early with 400 MANIFEST_INVALID
    let sent = 0;
    const oversizedLimit = 4 * 1024 * 1024 + 65536;
    const hugeStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent >= oversizedLimit) {
          controller.close();
          return;
        }
        const chunk = new Uint8Array(64 * 1024).fill(0x20);
        sent += chunk.byteLength;
        controller.enqueue(chunk);
      },
    });
    const hugePut = await req(env, 'PUT', '/v2/kiln/server/manifests/oversized', {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
      },
      body: hugeStream,
    });
    expect(hugePut.status).toBe(400);
    expect(((await hugePut.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
      'MANIFEST_INVALID',
    );

    // Uppercase hex digest rejected
    const upperRes = await req(env, 'GET', `/v2/kiln/server/blobs/sha256:${'A'.repeat(64)}`);
    expect(upperRes.status).toBe(400);
    expect(((await upperRes.json()) as { errors: Array<{ code: string }> }).errors[0].code).toBe(
      'DIGEST_INVALID',
    );

    // OCI 1.1 empty config (without pre-upload) + foreign/nondistributable layer with urls
    const emptyCfgDigest = 'sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a';
    const foreignDigest = `sha256:${'e'.repeat(64)}`;
    const ociArtifact = new TextEncoder().encode(
      JSON.stringify({
        schemaVersion: 2,
        mediaType: 'application/vnd.oci.image.manifest.v1+json',
        artifactType: 'application/vnd.kiln.test.v1',
        config: {
          mediaType: 'application/vnd.oci.empty.v1+json',
          digest: emptyCfgDigest,
          size: 2,
          data: 'e30=',
        },
        layers: [
          {
            mediaType: 'application/vnd.oci.image.layer.nondistributable.v1.tar+gzip',
            digest: foreignDigest,
            size: 1234,
            urls: ['https://cdn.example.com/foreign.tar.gz'],
          },
        ],
      }),
    );
    const putArtifact = await req(env, 'PUT', '/v2/kiln/server/manifests/artifact', {
      headers: {
        Authorization: bearerAuth(TEST_TOKEN),
        'Content-Type': 'application/vnd.oci.image.manifest.v1+json',
      },
      body: ociArtifact,
    });
    expect(putArtifact.status).toBe(201);

    // Auto-materialized empty config is also fetchable via /blobs/
    const getEmptyCfg = await req(env, 'GET', `/v2/kiln/server/blobs/${emptyCfgDigest}`);
    expect(getEmptyCfg.status).toBe(200);
    expect(await getEmptyCfg.text()).toBe('{}');

    // Exact ALLOWED_REPO_PREFIXES matching vs empty allowlist fail-closed
    const { env: exactEnv } = createTestEnv({ ALLOWED_REPO_PREFIXES: 'kiln/server' });
    expect(
      (
        await req(exactEnv, 'POST', '/v2/kiln/server/blobs/uploads/', {
          headers: { Authorization: bearerAuth(TEST_TOKEN) },
        })
      ).status,
    ).toBe(202);
    expect(
      (
        await req(exactEnv, 'POST', '/v2/kiln/server/sub/blobs/uploads/', {
          headers: { Authorization: bearerAuth(TEST_TOKEN) },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await req(exactEnv, 'POST', '/v2/kiln/server2/blobs/uploads/', {
          headers: { Authorization: bearerAuth(TEST_TOKEN) },
        })
      ).status,
    ).toBe(404);

    const { env: emptyAllowEnv } = createTestEnv({ ALLOWED_REPO_PREFIXES: '' });
    expect((await req(emptyAllowEnv, 'GET', '/v2/kiln/server/manifests/latest')).status).toBe(404);
  });
});
