import type { Sha256StateSnapshot } from './types.ts';

const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const INITIAL_H = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return btoa(out);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function compressBlocks(
  h: Int32Array,
  w: Int32Array,
  data: Uint8Array,
  offset: number,
  blockCount: number,
): void {
  let h0 = h[0];
  let h1 = h[1];
  let h2 = h[2];
  let h3 = h[3];
  let h4 = h[4];
  let h5 = h[5];
  let h6 = h[6];
  let h7 = h[7];

  for (let b = 0; b < blockCount; b += 1) {
    const base = offset + b * 64;
    for (let i = 0; i < 16; i += 1) {
      const j = base + (i << 2);
      w[i] = (data[j] << 24) | (data[j + 1] << 16) | (data[j + 2] << 8) | data[j + 3];
    }
    for (let i = 16; i < 64; i += 1) {
      const x = w[i - 2];
      const y = w[i - 15];
      const s1 = ((x >>> 17) | (x << 15)) ^ ((x >>> 19) | (x << 13)) ^ (x >>> 10);
      const s0 = ((y >>> 7) | (y << 25)) ^ ((y >>> 18) | (y << 14)) ^ (y >>> 3);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = h0;
    let bv = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let hv = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (hv + S1 + ch + K[i] + w[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & bv) ^ (a & c) ^ (bv & c);
      const t2 = (S0 + maj) | 0;

      hv = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = bv;
      bv = a;
      a = (t1 + t2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + bv) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + hv) | 0;
  }

  h[0] = h0;
  h[1] = h1;
  h[2] = h2;
  h[3] = h3;
  h[4] = h4;
  h[5] = h5;
  h[6] = h6;
  h[7] = h7;
}

export class ResumableSha256 {
  private readonly h: Int32Array;
  private readonly buf: Uint8Array;
  private readonly w: Int32Array;
  private bufLen: number;
  private totalBytes: number;

  constructor(snapshot?: Sha256StateSnapshot) {
    this.w = new Int32Array(64);
    this.buf = new Uint8Array(64);
    if (snapshot) {
      if (!Array.isArray(snapshot.h) || snapshot.h.length !== 8) {
        throw new Error('Invalid SHA-256 snapshot state');
      }
      this.h = new Int32Array(8);
      for (let i = 0; i < 8; i += 1) {
        this.h[i] = snapshot.h[i] | 0;
      }
      const decoded = base64ToBytes(snapshot.buf);
      if (decoded.length >= 64) {
        throw new Error('Invalid SHA-256 snapshot buffer length');
      }
      this.buf.set(decoded);
      this.bufLen = decoded.length;
      if (!Number.isSafeInteger(snapshot.totalBytes) || snapshot.totalBytes < 0) {
        throw new Error('Invalid SHA-256 snapshot totalBytes');
      }
      this.totalBytes = snapshot.totalBytes;
    } else {
      this.h = new Int32Array(INITIAL_H);
      this.bufLen = 0;
      this.totalBytes = 0;
    }
  }

  update(chunk: Uint8Array): void {
    if (chunk.byteLength === 0) return;
    this.totalBytes += chunk.byteLength;
    let offset = 0;

    if (this.bufLen > 0) {
      const needed = 64 - this.bufLen;
      if (chunk.byteLength < needed) {
        this.buf.set(chunk, this.bufLen);
        this.bufLen += chunk.byteLength;
        return;
      }
      this.buf.set(chunk.subarray(0, needed), this.bufLen);
      compressBlocks(this.h, this.w, this.buf, 0, 1);
      this.bufLen = 0;
      offset = needed;
    }

    const remaining = chunk.byteLength - offset;
    const fullBlocks = remaining >>> 6;
    if (fullBlocks > 0) {
      compressBlocks(this.h, this.w, chunk, offset, fullBlocks);
      offset += fullBlocks << 6;
    }

    const tailLen = chunk.byteLength - offset;
    if (tailLen > 0) {
      this.buf.set(chunk.subarray(offset), 0);
      this.bufLen = tailLen;
    }
  }

  snapshot(): Sha256StateSnapshot {
    const hOut: number[] = new Array(8);
    for (let i = 0; i < 8; i += 1) {
      hOut[i] = this.h[i] >>> 0;
    }
    return {
      h: hOut,
      buf: bytesToBase64(this.buf.subarray(0, this.bufLen)),
      totalBytes: this.totalBytes,
    };
  }

  digestBytes(): Uint8Array {
    const hCopy = new Int32Array(this.h);
    const wCopy = new Int32Array(64);
    const padLen = this.bufLen < 56 ? 64 : 128;
    const padded = new Uint8Array(padLen);
    padded.set(this.buf.subarray(0, this.bufLen), 0);
    padded[this.bufLen] = 0x80;

    // 64-bit big-endian bit length avoids 32-bit shift overflow above 512 MiB.
    const totalBits = BigInt(this.totalBytes) * 8n;
    const highBits = Number((totalBits >> 32n) & 0xffffffffn);
    const lowBits = Number(totalBits & 0xffffffffn);
    const lenPos = padLen - 8;
    padded[lenPos] = (highBits >>> 24) & 0xff;
    padded[lenPos + 1] = (highBits >>> 16) & 0xff;
    padded[lenPos + 2] = (highBits >>> 8) & 0xff;
    padded[lenPos + 3] = highBits & 0xff;
    padded[lenPos + 4] = (lowBits >>> 24) & 0xff;
    padded[lenPos + 5] = (lowBits >>> 16) & 0xff;
    padded[lenPos + 6] = (lowBits >>> 8) & 0xff;
    padded[lenPos + 7] = lowBits & 0xff;

    compressBlocks(hCopy, wCopy, padded, 0, padLen >>> 6);

    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i += 1) {
      const word = hCopy[i] >>> 0;
      const pos = i << 2;
      out[pos] = (word >>> 24) & 0xff;
      out[pos + 1] = (word >>> 16) & 0xff;
      out[pos + 2] = (word >>> 8) & 0xff;
      out[pos + 3] = word & 0xff;
    }
    return out;
  }

  digestHex(): string {
    return bytesToHex(this.digestBytes());
  }
}

export function createSha256InitialState(): Sha256StateSnapshot {
  return new ResumableSha256().snapshot();
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const buf =
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength &&
    bytes.buffer instanceof ArrayBuffer
      ? bytes.buffer
      : bytes.slice().buffer;
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return bytesToHex(new Uint8Array(digest));
}
