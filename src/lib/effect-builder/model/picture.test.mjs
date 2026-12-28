import assert from 'node:assert/strict';
import test from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { writePng } from '../engine/original.ts';
import * as m from './index.ts';

// ---- files made by hand ---------------------------------------------------------------------------------------------------
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
const chunk = (type, data) => {
  const body = Buffer.from([...ascii(type), ...data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
const PASSES = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];
/** samples(x, y): the values of the point at (x, y), as many as the color type has, each below 2^depth. */
function pngOf(width, height, color, depth, samples, { palette, trns, interlace = false } = {}) {
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[color];
  const rows = [];
  for (const [x0, y0, dx, dy] of interlace ? PASSES : [[0, 0, 1, 1]]) {
    const w = Math.ceil((width - x0) / dx), h = Math.ceil((height - y0) / dy);
    if (w <= 0 || h <= 0) continue;
    for (let row = 0; row < h; row++) {
      const bytes = new Array(Math.ceil((w * channels * depth) / 8)).fill(0);
      let bit = 0;
      for (let col = 0; col < w; col++) {
        for (const v of samples(x0 + col * dx, y0 + row * dy)) {
          if (depth === 16) { bytes[bit >> 3] = v >> 8; bytes[(bit >> 3) + 1] = v & 255; }
          else bytes[bit >> 3] |= v << (8 - depth - (bit % 8));
          bit += depth;
        }
      }
      rows.push(0, ...bytes);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([depth, color, 0, 0, interlace ? 1 : 0], 8);
  return new Uint8Array(Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', [...head]),
    ...(palette ? [chunk('PLTE', palette.flat())] : []), ...(trns ? [chunk('tRNS', trns)] : []),
    chunk('IDAT', [...deflateSync(Buffer.from(rows))]), chunk('IEND', []),
  ]));
}

/** frames: {points: palette numbers, delay, disposal, at: [x, y, w, h]}. Codes are never let grow, so no table is needed. */
function gifOf(width, height, colors, frames, { see = -1 } = {}) {
  const word = (n) => [n & 255, n >> 8];
  const out = [...ascii('GIF89a'), ...word(width), ...word(height), 0x80 | 1, 0, 0, ...colors.flat()];
  for (const { points, delay = 10, disposal = 1, at = [0, 0, width, height] } of frames) {
    out.push(0x21, 0xf9, 4, (disposal << 2) | (see >= 0 ? 1 : 0), ...word(delay), see >= 0 ? see : 0, 0);
    out.push(0x2c, ...word(at[0]), ...word(at[1]), ...word(at[2]), ...word(at[3]), 0, 2);
    const codes = [];
    points.forEach((p, i) => { if (i % 2 === 0) codes.push(4); codes.push(p); });
    codes.push(5);
    let bits = 0, have = 0;
    const packed = [];
    for (const c of codes) {
      bits |= c << have;
      have += 3;
      while (have >= 8) { packed.push(bits & 255); bits >>= 8; have -= 8; }
    }
    if (have) packed.push(bits & 255);
    out.push(packed.length, ...packed, 0);
  }
  out.push(0x3b);
  return new Uint8Array(out);
}

// ---- pictures to work with ------------------------------------------------------------------------------------------------
const raw = (width, height, at) => {
  const out = m.blank(width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out.data.set(at(x, y), (y * width + x) * 4);
  return out;
};
const pointOf = (p, x, y) => [...p.data.subarray((y * p.width + x) * 4, (y * p.width + x) * 4 + 4)];
const power = (n) => n > 0 && (n & (n - 1)) === 0;
const dot = (size, r = size / 3, color = [255, 200, 100]) => raw(size, size, (x, y) => (Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) <= r ? [...color, 255] : [0, 0, 0, 0]));
const choices = (more = {}) => ({ grid: null, background: 'keep', trim: false, white: false, blend: 'alpha', size: 1024, fit: 'pad', fps: null, ...more });

// ---- PNG and GIF ----------------------------------------------------------------------------------------------------------
test('a PNG of every kind is read as straight alpha, interlaced or not', () => {
  const palette = [[10, 20, 30], [200, 100, 50], [0, 0, 0], [255, 255, 255]];
  for (const interlace of [false, true]) {
    const rgba = m.readPng(pngOf(9, 7, 6, 8, (x, y) => [x * 20, y * 30, 7, x === 0 ? 0 : 200], { interlace }));
    assert.deepEqual([rgba.width, rgba.height], [9, 7]);
    assert.deepEqual(pointOf(rgba, 0, 3), [0, 90, 7, 0]);
    assert.deepEqual(pointOf(rgba, 8, 6), [160, 180, 7, 200]);
    const rgb = m.readPng(pngOf(5, 5, 2, 8, (x, y) => [x, y, 9], { trns: [0, 2, 0, 3, 0, 9], interlace }));
    assert.deepEqual(pointOf(rgb, 1, 1), [1, 1, 9, 255]);
    assert.equal(pointOf(rgb, 2, 3)[3], 0);
    const indexed = m.readPng(pngOf(4, 4, 3, 2, (x) => [x], { palette, trns: [128, 255], interlace }));
    assert.deepEqual(pointOf(indexed, 0, 0), [10, 20, 30, 128]);
    assert.deepEqual(pointOf(indexed, 3, 3), [255, 255, 255, 255]);
    const gray = m.readPng(pngOf(8, 8, 0, 1, (x) => [x % 2], { interlace }));
    assert.deepEqual([pointOf(gray, 0, 0)[0], pointOf(gray, 1, 0)[0]], [0, 255]);
    const deep = m.readPng(pngOf(3, 3, 4, 16, () => [0x8000, 0x4000], { interlace }));
    assert.deepEqual(pointOf(deep, 2, 2), [128, 128, 128, 64]);
  }
});

test('a PNG that is written and read again has the same points, the colors under see-through ones too', async () => {
  const picture = raw(16, 8, (x, y) => [x * 16, y * 32, 99, (x + y) % 3 === 0 ? 0 : 255 - x]);
  const png = await writePng(16, 8, new Uint8Array(picture.data.buffer));
  assert.deepEqual(m.pngSize(png), { width: 16, height: 8 });
  assert.deepEqual([...m.readPng(png).data], [...picture.data]);
});

test('a PNG that is damaged, too large or no PNG is refused', () => {
  const good = pngOf(8, 8, 6, 8, () => [1, 2, 3, 4]);
  assert.throws(() => m.readPng(good.subarray(0, good.length - 30)));
  assert.throws(() => m.readPng(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9])));
  assert.throws(() => m.readPng(pngOf(64, 64, 6, 8, () => [0, 0, 0, 0]), 32));
  const huge = good.slice();
  new DataView(huge.buffer).setUint32(16, 100000);
  assert.throws(() => m.readPng(huge));
});

test('a small file that stands for gigabytes is stopped early', () => {
  // the work it takes, not the clock: on a busy machine the clock counts the waiting too
  const few = (run) => { const start = process.cpuUsage(); run(); const used = process.cpuUsage(start); return (used.user + used.system) / 1000; };
  // 300 MB of nothing behind the header of a picture of 8 by 8
  const good = pngOf(8, 8, 6, 8, () => [1, 2, 3, 4]), bomb = deflateSync(new Uint8Array(300 << 20)), end = good.length - 12;
  const at = good.findIndex((_, i) => String.fromCharCode(...good.subarray(i, i + 4)) === 'IDAT') - 4;
  const packed = new Uint8Array(Buffer.concat([good.subarray(0, at), chunk('IDAT', bomb), good.subarray(end)]));
  assert.ok(few(() => assert.throws(() => m.readPng(packed), /too big/)) < 1500);
  assert.equal(m.soundPng(packed), false);
  assert.equal(m.soundPng(good), true);
  // a few bytes too many are no harm
  const loose = deflateSync(Buffer.concat([Buffer.alloc(8 * 33), Buffer.alloc(500)]));
  assert.equal(m.readPng(new Uint8Array(Buffer.concat([good.subarray(0, at), chunk('IDAT', loose), good.subarray(end)]))).width, 8);

  // a GIF of one point, whose frames say they are 4096 by 4096
  const frame = { points: new Array(3000).fill(1), at: [0, 0, 4096, 4096] };
  const gif = gifOf(1, 1, [[0, 0, 0], [255, 0, 0], [0, 0, 0], [0, 0, 0]], [{ points: [1] }]);
  const large = gifOf(1, 1, [[0, 0, 0], [255, 0, 0], [0, 0, 0], [0, 0, 0]], [{ points: [1] }, { points: new Array(300).fill(1), at: frame.at }]);
  const body = large.subarray(gif.length - 1, large.length - 1), many = new Uint8Array(Buffer.concat([gif.subarray(0, -1), ...new Array(500).fill(body), Buffer.from([0x3b])]));
  let read;
  assert.ok(few(() => (read = m.readGif(many))) < 1500);
  assert.ok(read.cut && read.frames.length < 6, `${read.frames.length} frames`);
});

test('an animated PNG is noticed wherever it says so', () => {
  const still = pngOf(8, 4, 6, 8, () => [0, 0, 0, 0]), put = (...parts) => new Uint8Array(Buffer.concat([still.subarray(0, 33), ...parts, still.subarray(33)]));
  assert.equal(m.pictureHead(put(chunk('iCCP', new Uint8Array(3000)), chunk('acTL', new Uint8Array(8)))).moving, true);
  assert.equal(m.pictureHead(put(chunk('tEXt', ascii('acTL')))).moving, false);
});

test('a GIF gives its frames whole, with what stays from the one before', () => {
  const colors = [[0, 0, 0], [255, 0, 0], [0, 255, 0], [0, 0, 255]];
  const gif = m.readGif(gifOf(4, 4, colors, [
    { points: new Array(16).fill(1), delay: 5 },
    { points: [2, 0, 0, 2], at: [1, 1, 2, 2], delay: 20 },
    { points: new Array(16).fill(0), delay: 10 },
  ], { see: 0 }));
  assert.deepEqual([gif.width, gif.height, gif.frames.length, gif.delays, gif.cut], [4, 4, 3, [5, 20, 10], false]);
  assert.deepEqual(pointOf(gif.frames[0], 0, 0), [255, 0, 0, 255]);
  assert.deepEqual(pointOf(gif.frames[1], 1, 1), [0, 255, 0, 255]);
  assert.deepEqual(pointOf(gif.frames[1], 2, 1), [255, 0, 0, 255]);
  assert.throws(() => m.readGif(gifOf(4, 4, colors, [{ points: new Array(16).fill(1) }]).subarray(0, 8)));
  assert.throws(() => m.readGif(gifOf(5000, 1, colors, [{ points: [1] }])));
  assert.equal(m.readGif(gifOf(2, 2, colors, new Array(9).fill({ points: [1, 1, 1, 1] })), 4096, 4).cut, true);
});

test('the size of a picture file is read from its header', () => {
  assert.deepEqual(m.pictureHead(pngOf(8, 4, 6, 8, () => [0, 0, 0, 0])), { kind: 'png', width: 8, height: 4, moving: false });
  const gif = m.pictureHead(gifOf(6, 3, [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], [{ points: new Array(18).fill(1) }]));
  assert.deepEqual([gif.kind, gif.width, gif.height], ['gif', 6, 3]);
  assert.equal(m.pictureHead(new Uint8Array(40)), null);
});

// ---- making it fit ------------------------------------------------------------------------------------------------------
test('black or white behind a picture can be taken away', () => {
  const light = raw(2, 1, (x) => (x ? [200, 100, 0, 255] : [0, 0, 0, 255]));
  const added = m.removeBackground(light, 'black');
  assert.equal(pointOf(added, 0, 0)[3], 0);
  const [r, g, , a] = pointOf(added, 1, 0);
  // added light: the color times how much of it there is comes out as it was, but for the noise that is cut
  assert.ok(Math.abs((r * a) / 255 - 199) <= 2 && Math.abs((g * a) / 255 - 100) <= 2, `${r} ${g} ${a}`);
  const ink = m.removeBackground(raw(2, 1, (x) => (x ? [0, 0, 0, 255] : [255, 255, 255, 255])), 'white');
  assert.deepEqual([pointOf(ink, 0, 0)[3], pointOf(ink, 1, 0)], [0, [0, 0, 0, 255]]);
});

test('a picture gets sides that are powers of two and is never stretched', () => {
  for (const [width, height] of [[100, 40], [513, 700], [31, 31], [3000, 90], [1, 1]]) {
    const source = { name: 'x', frames: [raw(width, height, () => [255, 255, 255, 255])] };
    for (const fit of ['pad', 'scale']) {
      const made = m.makePicture(source, choices({ fit }));
      assert.ok(power(made.picture.width) && power(made.picture.height), `${width}x${height} ${fit}`);
      assert.ok(made.picture.width >= 4 && made.picture.width <= 1024 && made.picture.height >= 4 && made.picture.height <= 1024);
      const box = m.seenIn([made.picture]);
      assert.ok(Math.abs(box[2] / box[3] - width / height) <= (width / height) * 0.1 + 1 / box[3], `${width}x${height} ${fit}: ${box}`);
    }
  }
});

test('without a choice a picture fills its square, and small ones keep their points', () => {
  const made = (width, height = width, empty = 0) => {
    const source = { name: 'x', frames: [raw(width + 2 * empty, height + 2 * empty, (x, y) => (x >= empty && y >= empty && x < width + empty && y < height + empty ? [255, 200, 100, 255] : [0, 0, 0, 0]))] };
    const start = m.defaultChoices(source), out = m.makePicture(source, start), [, , w, h] = m.seenIn([out.picture]);
    return { fit: out.fit, side: out.picture.width, fills: Math.max(w, h) / out.picture.width };
  };
  assert.deepEqual(made(300), { fit: 'scale', side: 256, fills: 1 });
  assert.deepEqual(made(400), { fit: 'scale', side: 512, fills: 1 });
  assert.deepEqual(made(260, 100), { fit: 'scale', side: 256, fills: 1 });
  // what is left once the empty edge is cut off counts, not how large the file is
  assert.deepEqual(made(300, 300, 106), { fit: 'scale', side: 256, fills: 1 });
  assert.deepEqual(made(256), { fit: 'pad', side: 256, fills: 1 });
  assert.equal(made(250).fit, 'pad');
  assert.deepEqual([made(48).fit, made(48).side], ['pad', 64]);
  const wide = { name: 'x', frames: [raw(300, 300, () => [9, 9, 9, 255])] };
  assert.ok(m.makePicture(wide, m.defaultChoices(wide)).notes.some((n) => /fills its square/.test(n.message)));
  assert.ok(m.makePicture({ name: 'x', frames: [raw(1500, 1500, () => [9, 9, 9, 255])] }, { ...m.defaultChoices(wide), size: 256 }).notes.some((n) => /fit 256 points/.test(n.message)));
});

test('frames are trimmed together and every cell of the grid is filled', () => {
  const frames = [0, 1, 2, 3, 4].map((i) => raw(64, 64, (x, y) => (x >= 20 + i && x < 36 + i && y >= 24 && y < 40 ? [255, i * 40, 0, 255] : [0, 0, 0, 0])));
  const made = m.makePicture({ name: 'walk', frames, fps: 10 }, choices({ trim: true, fps: 10 }));
  assert.ok(power(made.frames.columns) && power(made.frames.rows));
  const cells = made.frames.columns * made.frames.rows;
  assert.equal(cells, 8);
  assert.equal(made.frames.fps, 16);
  assert.equal(made.used, 5);
  const each = m.cutSheet(made.picture, made.frames);
  assert.equal(each.length, cells);
  for (const cell of each) assert.ok(m.seenIn([cell]), 'no cell is empty');
  // cut to what any frame shows: 20 points wide with the step to the right in it
  assert.deepEqual([each[0].width, each[0].height], [32, 32]);
});

test('what is wide or high keeps its shape in square cells, because a sprite is a square', () => {
  const full = (w, h) => raw(w, h, () => [200, 100, 50, 255]);
  for (const [w, h] of [[256, 64], [64, 256], [300, 90], [2000, 30], [3, 40]]) {
    for (const count of [1, 2, 5]) {
      const made = m.makePicture({ name: 'blade', frames: new Array(count).fill(full(w, h)) }, choices({ size: 512 }));
      const cells = made.frames ? m.cutSheet(made.picture, made.frames) : [made.picture];
      for (const cell of cells) {
        assert.equal(cell.width, cell.height, `${count} of ${w} by ${h}`);
        const [left, top, wide, high] = m.seenIn([cell]);
        assert.ok(Math.abs(wide - Math.max(1, w * made.scale)) <= 1 && Math.abs(high - Math.max(1, h * made.scale)) <= 1, `${wide} by ${high}`);
        assert.ok(Math.abs(cell.width - wide - 2 * left) <= 1 && Math.abs(cell.height - high - 2 * top) <= 1, 'in the middle');
      }
    }
  }
});

test('a sheet keeps its frames in order and drops the empty end', () => {
  const sheet = raw(128, 64, (x, y) => {
    const cell = Math.floor(x / 32) + Math.floor(y / 32) * 4;
    return cell < 6 && Math.hypot((x % 32) - 16, (y % 32) - 16) < 10 ? [cell * 40, 100, 100, 255] : [0, 0, 0, 0];
  });
  const made = m.makePicture({ name: 's', frames: [sheet] }, choices({ grid: { columns: 4, rows: 2 } }));
  assert.equal(made.used, 6);
  const cells = m.cutSheet(made.picture, made.frames);
  assert.deepEqual(cells.map((c) => pointOf(c, c.width >> 1, c.height >> 1)[0]).filter((v, i, all) => i === 0 || v !== all[i - 1]), [0, 40, 80, 120, 160, 200]);
  assert.ok(made.notes.some((n) => /shown twice/.test(n.message)));
});

test('more frames than a picture holds are thinned evenly', () => {
  const made = m.makePicture({ name: 'long', frames: new Array(400).fill(dot(8)) }, choices({ size: 2048, fps: 40 }));
  assert.equal(made.used, m.PICTURE_LIMITS.frames);
  assert.ok(made.picture.width <= 2048 && made.picture.height <= 2048);
  assert.ok(made.notes.some((n) => n.level === 'warn' && /256 frames/.test(n.message)));
});

test('what was added around a frame has the color of its edge, not black', () => {
  const made = m.makePicture({ name: 'x', frames: [raw(20, 20, (x, y) => (x > 4 && x < 15 && y > 4 && y < 15 ? [200, 50, 20, 255] : [0, 0, 0, 0]))] }, choices());
  assert.deepEqual(pointOf(made.picture, 0, 0), [200, 50, 20, 0]);
});

test('a sheet is guessed from the gaps in it, a single shape is not one', () => {
  const sheet = raw(256, 128, (x, y) => (Math.hypot((x % 64) - 32, (y % 64) - 32) < 22 ? [255, 255, 255, 255] : [0, 0, 0, 0]));
  assert.deepEqual(m.guessSheet(sheet), { columns: 4, rows: 2 });
  assert.equal(m.guessSheet(dot(128)), null);
  assert.equal(m.guessSheet(raw(192, 32, () => [9, 9, 9, 255])), null);
  const onBlack = raw(128, 64, (x, y) => (Math.hypot((x % 64) - 32, y - 32) < 20 ? [255, 180, 60, 255] : [0, 0, 0, 255]));
  assert.deepEqual(m.guessSheet(onBlack), { columns: 2, rows: 1 });
  assert.equal(m.defaultChoices({ name: 'x', frames: [onBlack] }).background, 'black');
  assert.equal(m.defaultChoices({ name: 'x', frames: [onBlack] }).blend, 'additive');
});

test('a file that says its grid is believed when the picture divides that way', () => {
  const full = raw(256, 128, () => [90, 90, 90, 255]), of = (name, frames = [full]) => ({ name, frames });
  for (const [name, grid, called] of [
    ['flames_4x2', { columns: 4, rows: 2 }, 'flames'],
    ['Big Smoke 8X4 loop', { columns: 8, rows: 4 }, 'Big Smoke loop'],
    ['4x2', { columns: 4, rows: 2 }, '4x2'],
    ['flames_3x2', null, 'flames_3x2'],
    ['icon_32x32', null, 'icon_32x32'],
    ['icon_256x128', null, 'icon_256x128'],
    ['one_1x1', null, 'one_1x1'],
  ]) {
    assert.deepEqual(m.defaultChoices(of(name)).grid, grid, name);
    assert.equal(m.calledOf(of(name)), called);
  }
  assert.equal(m.defaultChoices(of('walk_4x2', [full, full])).grid, null);
});

test('what a picture costs in the game is counted as Kiln counts it', () => {
  assert.equal(m.memoryOf({ width: 256, height: 256 }), 2 * 65536);
  assert.equal(m.memoryOf({ width: 2048, height: 2048 }), 86 * 65536);
  assert.equal(m.memoryOf({ width: 4, height: 4 }), 65536);
});

test('a made picture goes into the project and comes out with the same points', async () => {
  const made = m.makePicture({ name: 'dot', frames: [dot(32)] }, choices());
  const picture = await m.encodePicture(made);
  assert.deepEqual([picture.width, picture.height, picture.blend], [made.picture.width, made.picture.height, 'alpha']);
  assert.deepEqual([...m.decodePicture(picture).data], [...made.picture.data]);
});
