import { sha256Hex } from '../src/sha256.ts';

export const R2_MIN_PART_SIZE = 5 * 1024 * 1024;

const knownLengthStreams = new WeakSet<ReadableStream<Uint8Array>>();

export class MockFixedLengthStream extends TransformStream<Uint8Array, Uint8Array> {
  constructor(expectedLength: number) {
    let written = 0;
    super({
      transform(chunk, controller) {
        written += chunk.byteLength;
        if (written > expectedLength) {
          throw new TypeError(`FixedLengthStream overflow: expected ${expectedLength}, got ${written}`);
        }
        controller.enqueue(chunk);
      },
      flush() {
        if (written !== expectedLength) {
          throw new TypeError(`FixedLengthStream underflow: expected ${expectedLength}, got ${written}`);
        }
      },
    });
    knownLengthStreams.add(this.readable);
  }
}

export function installFixedLengthStreamGlobal(): void {
  (globalThis as Record<string, unknown>).FixedLengthStream = MockFixedLengthStream;
}

interface StoredObject {
  key: string;
  data: Uint8Array;
  etag: string;
  uploaded: Date;
  httpMetadata: R2HTTPMetadata;
  customMetadata: Record<string, string>;
  sha256: Uint8Array;
}

interface MultipartSession {
  key: string;
  uploadId: string;
  httpMetadata: R2HTTPMetadata;
  customMetadata: Record<string, string>;
  parts: Map<number, { etag: string; data: Uint8Array }>;
  aborted: boolean;
  completed: boolean;
}

function toUint8ArraySyncOrThrow(
  value: ReadableStream | ArrayBuffer | ArrayBufferView | string | Blob | null,
): Promise<Uint8Array> | Uint8Array {
  if (value === null) return new Uint8Array(0);
  if (typeof value === 'string') return new TextEncoder().encode(value);
  if (value instanceof ArrayBuffer) return new Uint8Array(value.slice(0));
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
  }
  if (value instanceof Blob) {
    return value.arrayBuffer().then((buf) => new Uint8Array(buf));
  }
  throw new TypeError('Unsupported value type');
}

async function readAllBytes(
  value: ReadableStream | ArrayBuffer | ArrayBufferView | string | Blob | null,
  requireKnownLengthForStream: boolean,
): Promise<Uint8Array> {
  if (value instanceof ReadableStream) {
    if (requireKnownLengthForStream && !knownLengthStreams.has(value)) {
      throw new TypeError(
        'Provided readable stream must have a known length (request/response body or readable half of FixedLengthStream)',
      );
    }
    const reader = value.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      const arr = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
      chunks.push(arr);
      total += arr.byteLength;
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.byteLength;
    }
    return out;
  }
  return toUint8ArraySyncOrThrow(value);
}

function bytesToStream(data: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      // Split into small chunks to verify streaming consumers behave properly.
      const chunkSize = 64 * 1024;
      for (let off = 0; off < data.byteLength; off += chunkSize) {
        controller.enqueue(data.slice(off, Math.min(off + chunkSize, data.byteLength)));
      }
      controller.close();
    },
  });
}

function normalizeHashInput(input: ArrayBuffer | ArrayBufferView | string): string {
  if (typeof input === 'string') return input.toLowerCase();
  const view =
    input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  return Array.from(view, (b) => b.toString(16).padStart(2, '0')).join('');
}

export class InMemoryR2Bucket implements R2Bucket {
  private readonly objects = new Map<string, StoredObject>();
  private readonly multipartUploads = new Map<string, MultipartSession>();
  private clockMs = Date.now();
  private seq = 0;
  private readonly minPartSize: number;

  constructor(options?: { minPartSize?: number; nowMs?: number }) {
    this.minPartSize = options?.minPartSize ?? R2_MIN_PART_SIZE;
    if (options?.nowMs !== undefined) {
      this.clockMs = options.nowMs;
    }
  }

  setClock(ms: number): void {
    this.clockMs = ms;
  }

  advanceClock(ms: number): void {
    this.clockMs += ms;
  }

  rawKeys(): string[] {
    return Array.from(this.objects.keys()).sort();
  }

  activeMultipartCount(): number {
    let count = 0;
    for (const session of this.multipartUploads.values()) {
      if (!session.aborted && !session.completed) count += 1;
    }
    return count;
  }

  private toR2Object(stored: StoredObject): R2Object {
    const checksumBuffer = stored.sha256.buffer.slice(
      stored.sha256.byteOffset,
      stored.sha256.byteOffset + stored.sha256.byteLength,
    ) as ArrayBuffer;
    return {
      key: stored.key,
      version: stored.etag,
      size: stored.data.byteLength,
      etag: stored.etag,
      httpEtag: `"${stored.etag}"`,
      uploaded: new Date(stored.uploaded.getTime()),
      httpMetadata: { ...stored.httpMetadata },
      customMetadata: { ...stored.customMetadata },
      checksums: {
        sha256: checksumBuffer,
        toJSON: () => ({}),
      },
      storageClass: 'Standard',
      writeHttpMetadata(headers: Headers) {
        if (stored.httpMetadata.contentType) {
          headers.set('content-type', stored.httpMetadata.contentType);
        }
      },
    } as R2Object;
  }

  private toR2ObjectBody(stored: StoredObject, slice: Uint8Array, range?: R2Range): R2ObjectBody {
    const base = this.toR2Object(stored);
    return {
      ...base,
      range,
      body: bytesToStream(slice),
      bodyUsed: false,
      async arrayBuffer() {
        return slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength) as ArrayBuffer;
      },
      async bytes() {
        return slice.slice();
      },
      async text() {
        return new TextDecoder().decode(slice);
      },
      async json<T = unknown>() {
        return JSON.parse(new TextDecoder().decode(slice)) as T;
      },
      async blob() {
        return new Blob([slice.slice()]);
      },
    } as R2ObjectBody;
  }

  async head(key: string): Promise<R2Object | null> {
    const stored = this.objects.get(key);
    return stored ? this.toR2Object(stored) : null;
  }

  async get(key: string, options?: R2GetOptions): Promise<R2ObjectBody | null> {
    const stored = this.objects.get(key);
    if (!stored) return null;

    let slice = stored.data;
    let range: R2Range | undefined;
    if (options?.range) {
      const r = options.range as { offset?: number; length?: number; suffix?: number };
      if (typeof r.suffix === 'number') {
        const start = Math.max(0, stored.data.byteLength - r.suffix);
        slice = stored.data.subarray(start);
        range = { offset: start, length: slice.byteLength };
      } else {
        const offset = r.offset ?? 0;
        const length = r.length ?? stored.data.byteLength - offset;
        if (offset < 0 || offset >= stored.data.byteLength && stored.data.byteLength > 0) {
          throw new Error('Range not satisfiable (10039)');
        }
        slice = stored.data.subarray(offset, Math.min(stored.data.byteLength, offset + length));
        range = { offset, length: slice.byteLength };
      }
    }
    return this.toR2ObjectBody(stored, slice, range);
  }

  async put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string | Blob | null,
    options: R2PutOptions & { onlyIf: R2Conditional | Headers },
  ): Promise<R2Object | null>;
  async put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string | Blob | null,
    options?: R2PutOptions,
  ): Promise<R2Object>;
  async put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string | Blob | null,
    options?: R2PutOptions,
  ): Promise<R2Object | null> {
    const data = await readAllBytes(value, true);

    if (options?.onlyIf && !(options.onlyIf instanceof Headers)) {
      const existing = this.objects.get(key);
      if (options.onlyIf.etagMatches !== undefined) {
        if (!existing || existing.etag !== options.onlyIf.etagMatches) {
          return null;
        }
      }
      if (options.onlyIf.etagDoesNotMatch !== undefined) {
        if (existing && existing.etag === options.onlyIf.etagDoesNotMatch) {
          return null;
        }
      }
    }

    const hex = await sha256Hex(data);
    if (options?.sha256 !== undefined) {
      const expectedHex = normalizeHashInput(options.sha256);
      if (expectedHex !== hex) {
        throw new Error(`R2 checksum mismatch for key ${key}: expected ${expectedHex}, got ${hex}`);
      }
    }

    const sha256Bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i += 1) {
      sha256Bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }

    const httpMetadata =
      options?.httpMetadata && !(options.httpMetadata instanceof Headers)
        ? { ...options.httpMetadata }
        : {};
    const stored: StoredObject = {
      key,
      data,
      etag: `${hex.slice(0, 16)}-${++this.seq}`,
      uploaded: new Date(this.clockMs),
      httpMetadata,
      customMetadata: { ...(options?.customMetadata ?? {}) },
      sha256: sha256Bytes,
    };
    this.objects.set(key, stored);
    return this.toR2Object(stored);
  }

  async delete(keys: string | string[]): Promise<void> {
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) {
      this.objects.delete(k);
    }
  }

  async list(options?: R2ListOptions): Promise<R2Objects> {
    const prefix = options?.prefix ?? '';
    const startAfter = options?.startAfter;
    const limit = Math.min(options?.limit ?? 1000, 1000);
    const cursorOffset = options?.cursor ? Number(options.cursor) : 0;

    let keys = Array.from(this.objects.keys())
      .filter((k) => k.startsWith(prefix))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

    if (startAfter !== undefined && !options?.cursor) {
      keys = keys.filter((k) => k > startAfter);
    }

    const slice = keys.slice(cursorOffset, cursorOffset + limit);
    const truncated = cursorOffset + slice.length < keys.length;
    const objects = slice.map((k) => this.toR2Object(this.objects.get(k)!));

    return {
      objects,
      truncated,
      ...(truncated ? { cursor: String(cursorOffset + slice.length) } : {}),
      delimitedPrefixes: [],
    } as R2Objects;
  }

  async createMultipartUpload(key: string, options?: R2MultipartOptions): Promise<R2MultipartUpload> {
    const uploadId = `mpu-${++this.seq}-${crypto.randomUUID()}`;
    const httpMetadata =
      options?.httpMetadata && !(options.httpMetadata instanceof Headers)
        ? { ...options.httpMetadata }
        : {};
    const session: MultipartSession = {
      key,
      uploadId,
      httpMetadata,
      customMetadata: { ...(options?.customMetadata ?? {}) },
      parts: new Map(),
      aborted: false,
      completed: false,
    };
    this.multipartUploads.set(uploadId, session);
    return this.makeMultipartHandle(session);
  }

  resumeMultipartUpload(key: string, uploadId: string): R2MultipartUpload {
    const session = this.multipartUploads.get(uploadId);
    if (!session || session.key !== key) {
      // Real R2 returns a lazy handle and fails on uploadPart/complete/abort.
      return {
        key,
        uploadId,
        uploadPart: async () => {
          throw new Error(`NoSuchUpload: ${uploadId}`);
        },
        abort: async () => {
          throw new Error(`NoSuchUpload: ${uploadId}`);
        },
        complete: async () => {
          throw new Error(`NoSuchUpload: ${uploadId}`);
        },
      };
    }
    return this.makeMultipartHandle(session);
  }

  private makeMultipartHandle(session: MultipartSession): R2MultipartUpload {
    return {
      key: session.key,
      uploadId: session.uploadId,
      uploadPart: async (partNumber, value) => {
        if (session.aborted || session.completed) {
          throw new Error(`NoSuchUpload: ${session.uploadId}`);
        }
        if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
          throw new Error(`Invalid partNumber: ${partNumber}`);
        }
        const data = await readAllBytes(value, true);
        const etag = `part-${partNumber}-${++this.seq}`;
        session.parts.set(partNumber, { etag, data });
        return { partNumber, etag };
      },
      abort: async () => {
        if (session.aborted || session.completed) {
          throw new Error(`NoSuchUpload: ${session.uploadId}`);
        }
        session.aborted = true;
        session.parts.clear();
      },
      complete: async (uploadedParts) => {
        if (session.aborted || session.completed) {
          throw new Error(`NoSuchUpload: ${session.uploadId}`);
        }
        if (uploadedParts.length === 0) {
          throw new Error('MalformedXML: multipart upload requires at least one part');
        }
        const sorted = [...uploadedParts].sort((a, b) => a.partNumber - b.partNumber);
        const partBuffers: Uint8Array[] = [];
        for (let i = 0; i < sorted.length; i += 1) {
          const item = sorted[i];
          if (i > 0 && item.partNumber === sorted[i - 1].partNumber) {
            throw new Error(`InvalidPartOrder: duplicate partNumber ${item.partNumber}`);
          }
          const storedPart = session.parts.get(item.partNumber);
          if (!storedPart || storedPart.etag !== item.etag) {
            throw new Error(`InvalidPart: missing or mismatched etag for part ${item.partNumber}`);
          }
          partBuffers.push(storedPart.data);
        }

        // Enforce strict Cloudflare R2 multipart rules:
        // Every non-trailing part must be >= 5 MiB, all non-trailing parts must have exact same size,
        // and the trailing part must be > 0 and <= non-trailing part size.
        if (partBuffers.some((p) => p.byteLength === 0)) {
          throw new Error('EntityTooSmall: multipart parts cannot be 0 bytes');
        }
        if (partBuffers.length > 1) {
          const expectedNonTrailingSize = partBuffers[0].byteLength;
          if (expectedNonTrailingSize < this.minPartSize) {
            throw new Error(
              `EntityTooSmall: non-trailing part size ${expectedNonTrailingSize} is below R2 minimum ${this.minPartSize}`,
            );
          }
          for (let i = 1; i < partBuffers.length - 1; i += 1) {
            if (partBuffers[i].byteLength !== expectedNonTrailingSize) {
              throw new Error(
                `InvalidPart: All non-trailing parts must have the same length (${expectedNonTrailingSize} != ${partBuffers[i].byteLength})`,
              );
            }
          }
          const trailingSize = partBuffers[partBuffers.length - 1].byteLength;
          if (trailingSize > expectedNonTrailingSize) {
            throw new Error(
              `InvalidPart: trailing part (${trailingSize}) exceeds non-trailing part size (${expectedNonTrailingSize})`,
            );
          }
        }

        const totalBytes = partBuffers.reduce((sum, p) => sum + p.byteLength, 0);
        const combined = new Uint8Array(totalBytes);
        let offset = 0;
        for (const p of partBuffers) {
          combined.set(p, offset);
          offset += p.byteLength;
        }

        const hex = await sha256Hex(combined);
        const sha256Bytes = new Uint8Array(32);
        for (let i = 0; i < 32; i += 1) {
          sha256Bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
        }

        session.completed = true;
        session.parts.clear();

        const stored: StoredObject = {
          key: session.key,
          data: combined,
          etag: `${hex.slice(0, 16)}-${++this.seq}`,
          uploaded: new Date(this.clockMs),
          httpMetadata: session.httpMetadata,
          customMetadata: session.customMetadata,
          sha256: sha256Bytes,
        };
        this.objects.set(session.key, stored);
        return this.toR2Object(stored);
      },
    };
  }
}
