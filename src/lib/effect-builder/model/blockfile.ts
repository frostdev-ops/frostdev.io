// A blocks/*.json that somebody has: its effects become effects of one's own. Comments are allowed, as Kiln reads them.
import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import type { Library, OwnEffect, Project, Where } from '../types.ts';
import { checkEffect, type Problem } from './block.ts';
import { freeEffectName, layerNames, pictureOf } from './project.ts';
import { MAX_FILE, WHERES } from './share.ts';
import { isObject, same } from './values.ts';

const MOST = 64;

const looksLikeEffect = (v: unknown): boolean => isObject(v) && (v.particles !== undefined || v.light !== undefined);

/** The effects of a file: a block file, only its "vfx" part, or one effect by itself. */
function effectsOf(value: unknown): [string, unknown][] {
  if (!isObject(value)) return [];
  if (isObject(value.vfx)) return Object.entries(value.vfx);
  if (looksLikeEffect(value)) return [['my-effect', value]];
  return Object.entries(value).filter(([, v]) => looksLikeEffect(v));
}

export function readBlockFile(library: Library, project: Project, text: string): { project: Project; names: string[]; problems: Problem[] } {
  const problems: Problem[] = [];
  const names: string[] = [];
  const say = (level: Problem['level'], message: string) => void (problems.length < 100 && problems.push({ level, message }));
  if (text.length > MAX_FILE) {
    say('error', 'This file is too big.');
    return { project, names, problems };
  }
  let value: unknown;
  try {
    const errors: ParseError[] = [];
    value = parse(text, errors, { allowTrailingComma: true });
    if (errors.length) {
      const line = text.slice(0, errors[0].offset).split('\n').length;
      say('error', `The file is not readable: line ${line}, ${printParseErrorCode(errors[0].error).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()}.`);
      return { project, names, problems };
    }
  } catch {
    say('error', 'The file is not readable.');
    return { project, names, problems };
  }

  const effects = effectsOf(value);
  if (!effects.length) say('error', 'There is no effect in this file. A block file has them below "vfx".');
  if (effects.length > MOST) say('warn', `Only the first ${MOST} effects are read.`);
  for (const [key, block] of effects.slice(0, MOST)) {
    const name = freeEffectName(project, library, key);
    const { effect, problems: found, models } = checkEffect(block);
    for (const p of found) say(p.level === 'error' ? 'warn' : p.level, `"${name}": ${p.message}`);
    const from = library.effects.find((e) => same(e.block, effect));
    const first = key.split('-')[0] as Where;
    const own: OwnEffect = {
      from: from?.name ?? null,
      where: from?.where ?? (WHERES.includes(first) ? first : 'hit'),
      fire: from?.fire ?? false,
      block: effect,
      names: layerNames(effect),
    };
    if (models.length) {
      own.off = models;
      say('warn', `"${name}": ${models.length === 1 ? 'a layer draws' : `${models.length} layers draw`} a model of the game, which this page cannot show. It is switched off.`);
    }
    for (const [i, layer] of (effect.particles ?? []).entries())
      for (const file of [layer.texture, layer.shader?.file])
        if (file && !Object.hasOwn(library.files, file) && !pictureOf(project, file)) say('warn', `"${name}", layer ${i + 1}: the library has no "${file}". The layer stays; add that file to your mod yourself.`);
    project = { ...project, own: { ...project.own, [name]: own } };
    names.push(name);
  }
  return { project, names, problems };
}
