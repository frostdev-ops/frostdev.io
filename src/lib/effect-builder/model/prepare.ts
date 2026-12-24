// The steps of a project as both exports start from them: what is switched on, resolved.
import type { Effect, LayerKeys, Library, LibraryEffect, Project, Step, Where } from '../types.ts';
import { checkEffect, lengthOf, spawns, type Problem } from './block.ts';
import { countOf } from './advice.ts';
import { bareColor, effectNamed, isLine, METRES } from './library.ts';
import { effectOf, type Used } from './project.ts';
export { lengthOf };

/** How fast something that flies goes when a step does not say. */
export const FLY = 20;

export interface Prepared {
  step: Step;
  used: Used;
  /** the library's entry it is, or was made from */
  info: LibraryEffect | undefined;
  where: Where;
  /** the layers that are switched on and draw something, as Kiln accepts them */
  block: Effect;
  /** their names, and their keyframes (null: none), in the same order */
  names: string[];
  keys: (LayerKeys | null)[];
  /** the color it is seen in */
  worn: string;
  count: number;
  /** how long it lasts; Infinity until it is stopped */
  seconds: number;
  line: boolean;
}

/** The layers that are on and start sprites, and the light, checked. */
export function exported(used: Used): { block: Effect; names: string[]; keys: (LayerKeys | null)[]; problems: Problem[] } {
  const rows = (used.block.particles ?? []).flatMap((layer, i) => (!used.off.includes(i) && spawns(layer) ? [{ layer, name: used.names[i] ?? `layer-${i + 1}`, keys: used.keys[i] ?? null }] : []));
  const on = { ...used.block, ...(used.block.particles ? { particles: rows.map((r) => r.layer) } : {}) };
  const { effect, problems, from } = checkEffect(on);
  if (effect.particles && !effect.particles.length) delete effect.particles;
  return { block: effect, names: from.map((i) => rows[i].name), keys: from.map((i) => rows[i].keys), problems: problems.filter((p) => p.level === 'warn') };
}

export function prepare(library: Library, project: Project): { steps: Prepared[]; problems: Problem[] } {
  const steps: Prepared[] = [];
  const problems: Problem[] = [];
  for (const step of project.steps) {
    if (step.off) continue;
    const used = effectOf(project, library, step.use);
    if (!used) {
      problems.push({ level: 'error', step: step.id, message: `There is no effect "${step.use}".` });
      continue;
    }
    const { block, names, keys, problems: found } = exported(used);
    if (!block.particles && !block.light) {
      problems.push({ level: 'warn', step: step.id, message: `"${step.use}" has nothing to draw, so it is left out.` });
      continue;
    }
    for (const p of found) problems.push({ ...p, step: step.id, message: `"${step.use}": ${p.message}` });
    const info = used.from === null ? undefined : effectNamed(library, used.from);
    steps.push({
      step,
      used,
      info,
      where: used.where,
      block,
      names,
      keys,
      worn: step.tint ?? bareColor(library, used.fire),
      count: countOf(library, used, step),
      seconds: !used.own && info ? (info.seconds === 0 ? Infinity : info.seconds) : lengthOf(block),
      line: isLine(used.where),
    });
  }
  return { steps, problems };
}

/** Seconds something takes to fly the usual way. */
export const flight = (step: Step): number => METRES / (step.fly ?? FLY);
