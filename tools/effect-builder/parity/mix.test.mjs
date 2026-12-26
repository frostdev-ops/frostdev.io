// When a sprite counts as large, as the game tells them apart (engine/box.ts). What the stage then makes of the two groups: e2e/effect-mix.spec.ts.
//
//   node --test tools/effect-builder/parity/mix.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { large } from '../../../src/lib/effect-builder/engine/box.ts';

// a 16:9 picture that takes in 60 degrees from bottom to top
const UP = 1 / Math.tan(Math.PI / 6), ACROSS = UP / (16 / 9);
const is = (side, x, y, z, across = ACROSS) => large(x, y, z, side, across, UP);
/** The side from which on a square ahead is large. */
function edge(x, y, z, across = ACROSS) {
  let lo = 0, hi = 3 * z;
  for (let i = 0; i < 60; i++) { const side = (lo + hi) / 2; if (is(side, x, y, z, across)) hi = side; else lo = side; }
  return hi;
}
/** How much of the picture a round ball takes up one way, told by the angles of the two lines from the eye that touch it. */
function span(c, z, side, lens) {
  const way = Math.atan2(c, z), half = Math.asin((side * Math.SQRT1_2) / Math.hypot(c, z)), on = (a) => Math.min(Math.max(Math.tan(a) * lens * 0.5 + 0.5, 0), 1);
  return on(way + half) - on(way - half);
}

test('in the middle a square turns large at 0.3515 of its distance: the wide way decides', () => {
  for (const z of [2, 10, 40]) assert.ok(Math.abs(edge(0, 0, z) / z - 0.3515) < 0.0001, `${edge(0, 0, z) / z}`);
  // the high way alone would be
  assert.ok(Math.abs(edge(0, 0, 10, UP) / 10 - 0.2020) < 0.0001);
});

test('toward the edge it happens earlier, and by both ways', () => {
  for (const [x, y] of [[6, 0], [-6, 0], [0, 3.5], [6, 3.5], [-4, -2]]) {
    const side = edge(x, y, 10), fills = [span(x, 10, side, ACROSS), span(y, 10, side, UP)];
    // both ways fill a quarter, one of them just so
    assert.ok(fills.every((f) => f > 0.2499) && Math.abs(Math.min(...fills) - 0.25) < 0.0001, `${x} ${y}: ${fills}`);
    // the wide way decides: to the side it comes earlier, higher up it stays (the way up alone would ask for less anyway)
    if (x) assert.ok(side < edge(0, 0, 10) - 0.01, `${x} ${y}: ${side}`);
    else assert.ok(Math.abs(side - edge(0, 0, 10)) < 0.0001, `${x} ${y}: ${side}`);
  }
  // where the way up decides (a picture half as wide as high), it comes earlier toward the top
  assert.ok(edge(0, 3.5, 10, 2 * UP) < edge(0, 0, 10, 2 * UP) - 0.01);
});

test('what is half outside the picture is measured by what is left of it', () => {
  // its middle on the right edge: as large as one in the middle it is not
  const x = 10 / ACROSS;
  assert.ok(is(4, 0, 0, 10));
  assert.ok(!is(4, x, 0, 10));
  assert.ok(!is(4, 3 * x, 0, 10), 'all outside');
});

test('round the eye and at the eye all is large', () => {
  // inside the ball, behind the eye, right before it
  assert.ok(is(20, 0, 0, 6) && is(20, 9, -4, 6) && is(1, 0, 0, -3) && is(0.2, 0, 0, 0.15) && is(0.01, 40, 0, 0.05));
  // and a small one just clear of that is measured like any other
  assert.ok(!is(0.01, 0, 0, 0.11) && !is(0, 0, 0, 1));
});
