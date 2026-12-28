// What the stage plays at this moment, and how its clock goes with the one of the rows. The whole project; or, one step deeper, one effect
// from its own beginning; or something from the shelf that is only looked at.
import type { Library, Project, Step } from '../types.ts';
import { effectNamed } from '../model/library.ts';
import { effectOf, openStep } from '../model/project.ts';
import { ENDS, withActor } from '../model/staging.ts';
import { dressed, holds, weaponOf, type GearType } from '../model/gear.ts';
import { listOfWords, momentKey, takesDamage } from '../model/moments.ts';
import { movement } from '../model/moves.ts';
import { prepare } from '../model/prepare.ts';
import { flightOf, spanOf, stepGlow } from './light.ts';
import type { Studio } from './state.ts';

export interface Scene {
  /** changes when another thing is on the stage, not when it is edited */
  key: string;
  project: Project;
  /** the project it is a part of, when it is not all of it */
  whole?: Project;
  step: string | null;
  layer: number | null;
  /** the second of the project at which the stage begins */
  origin: number;
  /** the second of the project at which the rows begin, and how fast their time goes */
  rows: number;
  pace: number;
}
export function sceneOf(studio: Studio): Scene {
  const { preview, opened, step, alone, part, library } = studio;
  let { project } = studio;
  if (preview) return { key: `look ${preview.name}`, project: lookedAt(project, preview.project), step: null, layer: null, origin: 0, rows: 0, pace: 1 };
  if (studio.trying && !opened && step) return { key: 'look group', project: studio.trying.project, step: null, layer: null, origin: 0, rows: 0, pace: 1 };
  if (studio.swing) {
    const stage = dressed(project), caster = stage.caster!, weapon = weaponOf(caster);
    const on = step?.on ?? project.steps.find((s) => s.on)?.on;
    const stance = on === 'offhand' ? 'plain:block' : on !== 'weapon' ? 'plain:walk'
      : weapon === 'staff' ? 'plain:cast' : weapon === 'bow' ? 'plain:draw' : weapon === 'heavy' ? 'plain:chop' : 'plain:swing';
    project = { ...project, stage: { ...stage, caster: { ...caster, model: 'plain:person', stance, moves: [] } } };
  }
  if (!step || !opened) return { key: 'all', project, step: step && alone === 'step' ? step.id : null, layer: null, origin: 0, rows: 0, pace: 1 };
  const at = step.at / 1000, pace = step.speed;
  if (alone === 'all') return { key: 'all', project, step: null, layer: null, origin: 0, rows: at, pace };
  let shown: Project = { ...project, steps: [{ ...step, at: 0, off: false }] };
  if (alone === 'part' && part === 'light') {
    // the stage knows layers, not the light alone: so all layers are switched off for it
    const { project: open, name } = openStep(shown, library, step.id), own = open.own[name];
    shown = { ...open, own: { ...open.own, [name]: { ...own, off: (own.block.particles ?? []).map((_, i) => i) } } };
  }
  return { key: `in ${step.id}`, project: shown, whole: project, step: step.id, layer: alone === 'part' && typeof part === 'number' ? part : null, origin: at, rows: at, pace };
}

export interface Rehearsal {
  project: Project;
  elapsed: number;
  last: number;
  until: number;
  cycle: number;
  previous: number;
}

/** Start only the exported rows of this group. All the timing and movement edits live in this copy. */
export function rehearse(library: Library, project: Project, step: Step, kind: GearType, active?: Rehearsal | null): Rehearsal | string {
  const key = momentKey(step), m = step.moment ?? {};
  const group = prepare(library, project).steps.map((p) => p.step).filter((s) => momentKey(s) === key);
  if (!group.some((s) => s.id === step.id)) return 'Choose a step with a visible effect to try it.';
  const start = Math.min(...group.map((s) => s.at));
  let steps = group.map((s) => ({ ...s, at: s.at - start }));
  const last = Math.max(0.05, ...steps.map((s) => spanOf(library, project, s).ends));
  const repeat = !m.when || !!m.for || !!m.until;
  const again = repeat && active?.project.steps.some((s) => s.id === step.id) ? active : null;
  const elapsed = again?.elapsed ?? 0;
  if (again && (elapsed - again.last) * 1000 < (m.cooldown ?? (takesDamage(m) ? 200 : 0))) return 'Wait for the cooldown before trying again.';
  const end = m.for ? elapsed + m.for / 1000 : repeat ? Infinity : Number.isFinite(last) ? last : 3;
  const until = Number.isFinite(end) && (m.for || last === Infinity) ? end + 0.18 : end;
  if (until > end) steps = steps.filter((s) => s.at < end * 1000).map((s) => spanOf(library, project, s).ends <= end ? s
    : { ...s, for: Math.round(until * 1000 - s.at), out: 180 });
  const stage = { ...dressed({ ...project, steps }) };
  const word = listOfWords(m.when)[0] ?? listOfWords(m.while)[0] ?? 'worn';
  const glide = word === 'gliding' || word === 'gliding-start' || (word === 'worn' && kind === 'glider');
  const clips = new Map([['hit', 'hit'], ['strike', 'swing'], ['kill', 'swing'], ['jump', 'jump'], ['airborne-start', 'jump'],
    ['land', 'land'], ['airborne-end', 'land'], ['blocking', 'block'], ['blocking-start', 'block'], ['blocked', 'block'], ['parry', 'block'], ['sprinting', 'walk'], ['sprinting-start', 'walk']]);
  const clip = clips.get(word);
  if (stage.caster) {
    const caster = { ...stage.caster };
    if (glide && !caster.holds.some(([s]) => s === 'glider')) caster.holds = [...caster.holds, ...holds('glider')];
    if (word === 'gliding-end' || listOfWords(m.while).includes('not gliding')) {
      caster.holds = caster.holds.filter(([s]) => s !== 'glider');
      if (caster.stance === 'plain:glide') caster.stance = 'plain:stand';
    }
    if (glide || clip === 'walk') caster.stance = glide ? 'plain:glide' : 'plain:walk';
    caster.moves = clip && clip !== 'walk' ? [{ ...movement('plain:' + clip, 0), in: 0, travel: false }] : [];
    stage.caster = caster;
  }
  return { project: { ...project, steps, stage }, elapsed, last: elapsed, until, cycle: repeat ? last : Infinity, previous: again?.previous ?? 0 };
}

/** Something that is only looked at stands on the stage of the project, where everybody just stands. */
function lookedAt({ stage }: Project, preview: Project): Project {
  return ENDS.reduce((p, end) => withActor(p, end, ({ moves: _, ...a }) => a), stage ? { ...preview, stage } : preview);
}

/** The moment at which there is the most to see, in seconds. */
export function bestMoment(library: Library, project: Project, only: string | null = null): number {
  const steps = project.steps.filter((s) => !s.off && (only === null || s.id === only));
  // the library knows it for its own effects
  if (steps.length === 1) {
    const flies = flightOf(steps[0]), { best } = effectNamed(library, steps[0].use) ?? {};
    if (flies !== null) return steps[0].at / 1000 + flies / 2;
    if (best) return steps[0].at / 1000 + best / steps[0].speed;
  }
  const spans = steps.map((s) => spanOf(library, project, s));
  const long = Math.max(0.5, ...spans.map((x) => (x.ends === Infinity ? x.from + 3 : x.ends)));
  const sum = new Float32Array(121);
  steps.forEach((step, i) => {
    const used = effectOf(project, library, step.use);
    if (!used) return;
    const { from, ends } = spans[i], wide = (ends === Infinity ? long : ends) - from, glow = stepGlow(used, step, wide);
    sum.forEach((_, k) => {
      const place = (((k / 120) * long - from) / Math.max(wide, 0.01)) * (glow.length - 1);
      if (place >= 0 && place <= glow.length - 1) sum[k] += glow[Math.round(place)];
    });
  });
  // when two fifths of all its light are out: at the first, brightest flash nothing has grown yet. And never in a dark gap between two effects
  const top = Math.max(...sum), all = sum.reduce((a, b) => a + b, 0);
  if (!all) return 0;
  let out = 0;
  const middle = sum.findIndex((v) => (out += v) >= all * 0.4);
  const bright = [...sum.keys()].filter((k) => k > 0 && sum[k] >= top * 0.3);
  return (bright.reduce((best, k) => (Math.abs(k - middle) < Math.abs(best - middle) ? k : best), bright[0] ?? middle) / 120) * long;
}
