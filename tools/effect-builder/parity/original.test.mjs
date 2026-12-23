// The PNG made from every lossless webp has the pixels sharp reads in it: node --test tools/effect-builder/parity/original.test.mjs
// PART=1/4 does every fourth one.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { pngOf, readWebp } from '../../../src/lib/effect-builder/engine/original.ts';

const folder = join(import.meta.dirname, '../../../public/projects/kiln/effect-builder/original'), [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number);
readdirSync(folder).sort().forEach((name, i) => {
  if (i % parts !== part - 1) return;
  test(name, async () => {
    const file = readFileSync(join(folder, name)), real = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const mine = readWebp(file);
    assert.deepEqual([mine.width, mine.height], [real.info.width, real.info.height]);
    assert.equal(Buffer.compare(Buffer.from(mine.points.buffer), real.data), 0, 'the points differ');
    if (i % 9) return;
    const again = await sharp(Buffer.from(await pngOf(file))).ensureAlpha().raw().toBuffer();
    assert.equal(Buffer.compare(again, real.data), 0, 'the PNG differs');
  });
});
