// The page's figures against Glimmer for desktop: the numbers in figures.reference.json were written by its own code, for actors made up at random.
// GLIMMER_REFERENCE names a larger file of the same kind (gzip).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { around, held, joined, reaches, seenIn } from '../engine/box.ts';
import { Crew } from '../engine/crew.ts';
import { ARM, FOREARM, left, mount, Somebody, WRIST } from '../engine/figure.ts';
import { inside, turnOf } from '../engine/rig.ts';
import { groundNet } from '../engine/land.ts';
import { known, partOf, placeAt } from '../engine/rules.ts';
import { skinOf } from '../engine/skin.ts';
import { axes, dot, inverse, join, minus, turned } from '../engine/turn.ts';
import { clipsOf, listOf } from './figures.ts';
import * as moves from './moves.ts';
import { readProject } from './share.ts';
import { BODY_ROWS, SOCKETS, usualStage } from './staging.ts';
import { library, needsLibrary } from './testlib.mjs';

const more = process.env.GLIMMER_REFERENCE;
const reference = JSON.parse(more ? gunzipSync(fs.readFileSync(more)) : fs.readFileSync(new URL('figures.reference.json', import.meta.url), 'utf8'));
const off = (a, b) => Math.max(...a.map((v, k) => Math.abs(v - b[k])));
const near = (got, said, by, what) => assert.ok(off(got, said) <= by, `${what}: ${got} is not ${said}`);
/** ms: the desktop counts seconds of a movement with fewer digits than the page does. */
const MS = 0.01;

test('a figure stands as it does in Glimmer for desktop', () => {
  let most = 0, joints = 0;
  for (const [n, { end, actor, stands }] of reference.actors.entries()) {
    const one = new Somebody(actor, end, end === 'caster' ? 0 : 10.85);
    for (const { ms, joints: said, sockets } of stands) {
      const got = one.joints(ms);
      assert.equal(got.length, said.length);
      for (const [k, at] of said.entries()) {
        near(got[k][3], at, 1e-3, `actor ${n} at ${ms} ms, joint ${k}`);
        most = Math.max(most, off(got[k][3], at));
        joints++;
      }
      // Older desktop fixtures already contain the joint positions for the six new places.
      const expected = new Map(sockets);
      if (expected.has('right_hand') && !expected.has('hips')) {
        for (const [s, j] of Object.entries({ hips: 1, right_knee: 11, left_knee: 19, right_foot: 12, left_foot: 20 })) expected.set(s, said[j]);
        expected.set('left_arm', expected.get('left_hand'));
      }
      assert.deepEqual(SOCKETS.filter((s) => one.socket(s, got)), [...expected.keys()].sort((a, b) => SOCKETS.indexOf(a) - SOCKETS.indexOf(b)));
      for (const [s, at] of expected) near(one.socket(s, got), at, 1e-3, `actor ${n} at ${ms} ms, ${s}`);
    }
  }
  if (more) console.log(`# ${joints} joints, the furthest one is ${most} m away`);
});

test('a shield stays in front of the left arm without changing the sword hand', () => {
  const socket = mount('left_arm', true);
  for (const clip of clipsOf('plain:person')) {
    const actor = { model: 'plain:person', stance: 'plain:ready', scale: 1, moves: [moves.movement(clip.id, 10000)], holds: [['right_hand', 'plain:sword']] };
    const free = new Somebody(actor, 'caster', 0);
    const guard = new Somebody({ ...actor, holds: [...actor.holds, ['left_arm', 'plain:shield']] }, 'caster', 0);
    for (let k = 0; k <= Math.ceil(clip.seconds * 60); k++) {
      const ms = 10000 + k * 1000 / 60, pose = guard.joints(ms);
      assert.deepEqual(pose[WRIST], free.joints(ms)[WRIST]);
      const wrist = pose[socket.joint], grip = inside(wrist, socket.at);
      const back = inverse(join(turnOf(wrist[0], wrist[1], wrist[2]), socket.turn));
      // The wood starts 72 mm from the grip. Leave room for the flesh around each bone.
      for (const [bone, radius] of [[ARM, 0.078], [FOREARM, 0.054], [WRIST, 0.034]]) {
        const [x, y, z] = turned(back, minus(pose[left(bone)][3], grip));
        assert.ok(Math.hypot(y, z) > 0.32 + radius || x + 0.072 > radius, `${clip.id} tick ${k}, bone ${bone}: ${x},${y},${z}`);
      }
    }
  }
});

test('its movements lie on the time line as they do there', () => {
  for (const [n, { actor, until, spans, gaps, marks }] of reference.actors.entries()) {
    const list = listOf(actor), all = moves.spansOf(actor.moves ?? [], list), what = `actor ${n}`;
    assert.deepEqual(all.map((s) => [s.move.id, s.row, s.next?.id ?? null]), spans.map((s) => [s[0], s[1], s[7]]), what);
    for (const [k, s] of all.entries()) near([s.from, s.to, s.fadeIn, s.fadeOut, s.until], spans[k].slice(2, 7), MS, what);
    near([moves.endOf(actor, list)], [until], MS, what);
    for (const [r, row] of BODY_ROWS.entries()) {
      const free = moves.gapsOf(all, row, 5000);
      assert.equal(free.length, gaps[r].length, what);
      if (free.length) near(free.flat(), gaps[r].flat(), MS, what);
    }
    for (const [id, said] of marks) {
      const m = actor.moves.find((x) => x.id === id), got = moves.marksOf(m, list(m.clip));
      assert.deepEqual(got.map((x) => x.name), said.map((x) => x[1]), what);
      if (got.length) near(got.map((x) => x.at), said.map((x) => x[0]), MS, what);
    }
  }
});

test('editing its movements keeps together what it keeps together there', () => {
  const lies = (actor) => (actor.moves ?? []).map((m) => [m.id, m.at, m.for]);
  const same = (got, said, what) => {
    assert.deepEqual(got.map((m) => m[0]), said.map((m) => m[0]), what);
    for (const [k, [id, at, lasts]] of got.entries()) near([at, lasts ?? -1], [said[k][1], said[k][2] ?? -1], MS, `${what}, ${id}`);
  };
  for (const [n, { actor, edits }] of reference.actors.entries()) {
    const list = listOf(actor);
    for (const e of edits) {
      const what = `actor ${n}, ${e.id}`;
      assert.deepEqual([...moves.followersOf(actor.moves, e.id, list)].sort(), [...e.along].sort(), what);
      same(lies(moves.editMove(actor, e.id, list, { for: e.long })), e.longer, `${what} made ${e.long} ms long`);
      same(lies(moves.shiftMove(actor, e.id, e.by)), e.moved, `${what} moved by ${e.by} ms`);
      same(lies(moves.takeMove(actor, e.id, list)), e.taken, `${what} taken away`);
    }
  }
});

test('effects go along with two who move as they do there', needsLibrary, () => {
  const lib = known(library);
  let most = 0;
  for (const [n, { distance, caster, target, step, places }] of reference.plays.entries()) {
    const { project } = readProject(library, { format: 1, name: 't', steps: [step] });
    const crew = new Crew({ ...usualStage(), caster, target, distance }), [part] = crew.give([partOf(project.steps[0], project, lib)], 'somebody');
    for (const [t, position, rotation, scale] of places) {
      const got = placeAt(part, t), what = `play ${n} (${step.use}) after ${t} s`;
      near(got.position, position, 2e-3, what);
      // a turn and its opposite are the same turn
      assert.ok(Math.min(off(got.rotation, rotation), off(got.rotation, rotation.map((v) => -v))) < 1e-3, `${what}: turned ${got.rotation}, not ${rotation}`);
      near([got.scale], [scale], 1e-6, what);
      most = Math.max(most, off(got.position, position));
    }
  }
  if (more) console.log(`# the furthest play is ${most} m away`);
});

// where only figures moved, no more of the picture is drawn again than the part that holds them: nobody may stand out of it
test('the part of the picture that is drawn again holds the whole skin, in every pose and from everywhere', () => {
  const skins = new Map(), made = (body) => { const all = skinOf(body); for (;;) { const { done, value } = all.next(); if (done) return { ...value, far: reaches(body, value) }; } };
  const [width, height, near] = [1280, 720, 0.1], turned = (yaw, pitch) => { const [a, b, c, d] = [Math.sin(yaw / 2), Math.cos(yaw / 2), Math.sin(pitch / 2), Math.cos(pitch / 2)]; return [b * c, a * d, -a * c, b * d]; };
  let points = 0, parts = 0, share = 0;
  for (const [n, { end, actor, stands }] of reference.actors.entries()) {
    const one = new Somebody(actor, end, end === 'caster' ? 0 : 10.85), { rest } = one.body;
    if (!skins.has(one.body)) skins.set(one.body, made(one.body));
    const { position, joints: joint, weights, far } = skins.get(one.body);
    for (const [m, { ms }] of stands.entries()) {
      const joints = one.joints(ms), turn = turned(n * 1.7 + m * 0.9, ((n + m) % 7) * 0.2 - 0.3), [right, up, ahead] = axes(turn), away = one.scale * (1.5 + ((n * 5 + m) % 9)), middle = joints[1][3], fov = 20 + ((n * 13 + m) % 60);
      const eye = middle.map((v, k) => v - ahead[k] * away), lens = 1 / Math.tan((fov * Math.PI) / 360), [left, bottom, to, top] = around(held(joints, far), { eye, turn, fov }, near, width, height);
      share += ((to - left) * (top - bottom)) / (width * height);
      parts++;
      for (let v = n % 11; v < position.length / 3; v += 11) {
        const at = [0, 0, 0];
        for (let i = v * 4; i < v * 4 + 4; i++) {
          if (!weights[i]) continue;
          const [x, y, z, on] = joints[joint[i]], d = [0, 1, 2].map((k) => position[v * 3 + k] - rest[joint[i]][k]);
          for (let k = 0; k < 3; k++) at[k] += (weights[i] / 255) * (x[k] * d[0] + y[k] * d[1] + z[k] * d[2] + on[k]);
        }
        const d = minus(at, eye), deep = dot(d, ahead);
        if (deep < near) continue;
        const x = ((dot(d, right) * lens * (height / width)) / deep + 1) * 0.5 * width, y = ((dot(d, up) * lens) / deep + 1) * 0.5 * height;
        points++;
        if (x < 0 || y < 0 || x > width || y > height) continue;
        assert.ok(x > left && x < to && y > bottom && y < top, `actor ${n} at ${ms} ms: ${x}, ${y} is not in ${[left, bottom, to, top]}`);
      }
    }
  }
  assert.ok(points > 50_000 && share / parts < 0.8, `${points} points, ${share / parts} of the picture`);
});

// and there no more of the ground than its tiles that can be seen: a hole in it would be a piece of sky
test('the tiles of the ground that are drawn hold all of it that lies in a part of the picture', () => {
  const { points, index, tiles } = groundNet(), [width, height, near] = [1280, 720, 0.1], n = tiles.length;
  assert.equal(tiles.reduce((at, t) => (assert.equal(t.from, at), at + t.count), 0), index.length);
  let seed = 7, seen = 0, drawn = 0, rounds = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 60; round++) {
    const yaw = random() * 7, pitch = random() * 0.9 - 0.2, [a, b, c, d] = [Math.sin(yaw / 2), Math.cos(yaw / 2), Math.sin(pitch / 2), Math.cos(pitch / 2)], turn = [b * c, a * d, -a * c, b * d], [right, up, ahead] = axes(turn);
    const away = 1 + random() ** 3 * 80, fov = 20 + random() * 60, eye = [-ahead[0] * away, Math.max(1 - ahead[1] * away, 0.2), -ahead[2] * away], lens = 1 / Math.tan((fov * Math.PI) / 360);
    const [x, y] = [random() * width, random() * height].map(Math.floor), box = round % 5 ? [x, y, Math.min(x + 20 + Math.floor(random() * 500), width), Math.min(y + 20 + Math.floor(random() * 400), height)] : [0, 0, width, height], groups = seenIn(box, tiles, { eye, turn, fov }, near, width, height);
    if (round % 5) (drawn += groups.reduce((sum, g) => sum + g.count, 0) / index.length), rounds++;
    // the grid lies on the level of the stage everywhere
    for (const flat of [false, true])
      for (let k = (round * 3) % 21; k < index.length; k += 21) {
        const from = k - (k % 3), parts = [random(), random(), random()], sum = parts[0] + parts[1] + parts[2], at = [0, 1, 2].map((m) => (flat && m === 1 ? 0 : parts.reduce((v, p, i) => v + (p / sum) * points[index[from + i] * 6 + m], 0)));
        const to = minus(at, eye), deep = dot(to, ahead), px = ((dot(to, right) * lens * (height / width)) / deep + 1) * 0.5 * width, py = ((dot(to, up) * lens) / deep + 1) * 0.5 * height;
        if (deep < near || px < box[0] || px > box[2] || py < box[1] || py > box[3]) continue;
        seen++;
        assert.ok(groups.some((g) => from >= g.from && from < g.from + g.count), `round ${round}: ${at} is seen in ${box} and not drawn`);
      }
  }
  assert.ok(seen > 5_000 && drawn / rounds < 0.35, `${seen} points, ${drawn / rounds} of the ground on ${n} tiles`);
});
test('two parts of the picture become one where that is not more to draw', () => {
  assert.deepEqual(joined([[0, 0, 10, 10], [40, 0, 50, 10]]), [[0, 0, 10, 10], [40, 0, 50, 10]]);
  assert.deepEqual(joined([[0, 0, 10, 10], [2, 1, 12, 10]]), [[0, 0, 12, 10]]);
  assert.deepEqual(joined([[0, 0, 10, 10], [30, 0, 40, 10], [5, 0, 35, 10]]), [[0, 0, 40, 10]]);
});
