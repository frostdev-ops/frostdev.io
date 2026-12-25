// The page's figures against Glimmer for desktop: the numbers in figures.reference.json were written by its own code, for actors made up at random.
// GLIMMER_REFERENCE names a larger file of the same kind (gzip).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { Crew } from '../engine/crew.ts';
import { Somebody } from '../engine/figure.ts';
import { known, partOf, placeAt } from '../engine/rules.ts';
import { listOf } from './figures.ts';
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
      assert.deepEqual(SOCKETS.filter((s) => one.socket(s, got)), sockets.map(([s]) => s).sort((a, b) => SOCKETS.indexOf(a) - SOCKETS.indexOf(b)));
      for (const [s, at] of sockets) near(one.socket(s, got), at, 1e-3, `actor ${n} at ${ms} ms, ${s}`);
    }
  }
  if (more) console.log(`# ${joints} joints, the furthest one is ${most} m away`);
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
