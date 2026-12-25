// Unpacking what comes from anybody. A few hundred bytes can stand for gigabytes, and what a file says of its own size need not be true: so it is
// unpacked in small pieces, and it stops as soon as there is more than is wanted.
import { Inflate, strFromU8 } from 'fflate';

/** 1 byte is 1032 at most: a piece gives no more than 16 MB before one looks again. */
const PIECE = 1 << 14;
/** what may lie behind the end without anybody minding: a checksum, or a few bytes some program left there */
const REST = 1 << 16;

/** The bytes of a deflate stream. Throws "too big" when it holds (much) more than `most`, whatever it said before. */
export function inflated(data: Uint8Array, most: number): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [];
  let length = 0, at = 0;
  const inflate = new Inflate((part) => {
    if (part.length) parts.push(part);
    length += part.length;
  });
  while (at < data.length && length <= most) {
    const to = Math.min(at + PIECE, data.length);
    inflate.push(data.subarray(at, to), to === data.length);
    at = to;
  }
  if (length > most + REST || (length > most && data.length - at > REST)) throw new Error('too big');
  const all = new Uint8Array(Math.min(length, most));
  let to = 0;
  for (const part of parts) {
    all.set(part.subarray(0, most - to), to);
    if ((to += part.length) >= most) break;
  }
  return all;
}

/** The files of a zip that are asked for, by their names. most: how many bytes one may have (0: it is not wanted), and all together. */
export function unzipped(zip: Uint8Array, most: (name: string) => number, together: number): Map<string, Uint8Array<ArrayBuffer>> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length), out = new Map<string, Uint8Array<ArrayBuffer>>();
  // the list of its files is at the end, before a remark of up to 64 KB
  let end = zip.length - 22;
  while (end >= 0 && end > zip.length - 22 - 65536 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error('no zip');
  let left = together;
  for (let n = view.getUint16(end + 10, true), at = view.getUint32(end + 16, true); n > 0; n--) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('damaged');
    const how = view.getUint16(at + 10, true), packed = view.getUint32(at + 20, true), says = view.getUint32(at + 24, true), long = view.getUint16(at + 28, true);
    const name = strFromU8(zip.subarray(at + 46, at + 46 + long)), room = out.has(name) ? 0 : most(name);
    if (room > 0) {
      if (says > Math.min(room, left)) throw new Error('too big');
      const place = view.getUint32(at + 42, true), from = place + 30 + view.getUint16(place + 26, true) + view.getUint16(place + 28, true), data = zip.subarray(from, from + packed);
      if (data.length < packed || (how !== 0 && how !== 8)) throw new Error('damaged');
      const file = how ? inflated(data, says) : new Uint8Array(data);
      if (file.length !== says) throw new Error('damaged');
      left -= file.length;
      out.set(name, file);
    }
    at += 46 + long + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return out;
}
