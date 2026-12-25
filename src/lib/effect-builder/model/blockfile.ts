// A blocks/*.json that somebody has: its effects become effects of one's own. Comments are allowed, as Kiln reads them.
import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import type { Library, OwnEffect, Project, Where } from '../types.ts';
import { checkEffect, type Problem } from './block.ts';
import { freeEffectName, layerNames, pictureOf } from './project.ts';
import { MAX_FILE, MOST_OWN, WHERES } from './share.ts';
import { isObject, same } from './values.ts';

const looksLikeEffect = (v: unknown): boolean => isObject(v) && (v.particles !== undefined || v.light !== undefined);

/** The effects of a file: a block file, only its "vfx" part, or one effect by itself. */
export function effectsOf(value: unknown): [string, unknown][] {
  if (!isObject(value)) return [];
  if (isObject(value.vfx)) return Object.entries(value.vfx);
  if (looksLikeEffect(value)) return [['my-effect', value]];
  return Object.entries(value).filter(([, v]) => looksLikeEffect(v));
}

/** What a file says (comments and commas at the end of a list are allowed), or which line of it cannot be read. */
export function readJson(text: string): { value: unknown } | { why: string } {
  try {
    const errors: ParseError[] = [], value: unknown = parse(text, errors, { allowTrailingComma: true });
    if (!errors.length) return { value };
    const line = text.slice(0, errors[0].offset).split('\n').length;
    return { why: `The file is not readable: line ${line}, ${printParseErrorCode(errors[0].error).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()}.` };
  } catch {
    return { why: 'The file is not readable.' };
  }
}

type Say = (level: Problem['level'], message: string) => void;
/** What is said of a layer whose picture or motion is not there. */
export const missingFile = (effect: string, layer: number, file: string): string => `"${effect}", layer ${layer + 1}: the library has no "${file}". The layer stays; add that file to your mod yourself.`;
/** The effect of one's own a block makes, with what had to be said about it (an error of the block is a warning here: the rest is read). */
export function ownFrom(library: Library, project: Project, name: string, key: string, block: unknown, say: Say): OwnEffect {
  const { effect, problems: found, models } = checkEffect(block);
  for (const p of found) say(p.level === 'error' ? 'warn' : p.level, `"${name}": ${p.message}`);
  const from = library.effects.find((e) => same(e.block, effect)), first = key.split('-')[0] as Where;
  const own: OwnEffect = { from: from?.name ?? null, where: from?.where ?? (WHERES.includes(first) ? first : 'hit'), fire: from?.fire ?? false, block: effect, names: layerNames(effect) };
  if (models.length) {
    own.off = models;
    say('warn', `"${name}": ${models.length === 1 ? 'a layer draws' : `${models.length} layers draw`} a model of the game, which this page cannot show. It is switched off.`);
  }
  for (const [i, layer] of (effect.particles ?? []).entries())
    for (const file of [layer.texture, layer.shader?.file])
      if (file && !Object.hasOwn(library.files, file) && !pictureOf(project, file)) say('warn', missingFile(name, i, file));
  return own;
}

export function readBlockFile(library: Library, project: Project, text: string): { project: Project; names: string[]; problems: Problem[] } {
  const problems: Problem[] = [], names: string[] = [];
  const say: Say = (level, message) => void (problems.length < 100 && problems.push({ level, message }));
  if (text.length > MAX_FILE) {
    say('error', 'This file is too big.');
    return { project, names, problems };
  }
  const read = readJson(text);
  if ('why' in read) {
    say('error', read.why);
    return { project, names, problems };
  }
  const effects = effectsOf(read.value);
  if (!effects.length) say('error', 'There is no effect in this file. A block file has them below "vfx".');
  // as many as the project still has room for
  const most = Math.max(MOST_OWN - Object.keys(project.own).length, 0);
  if (effects.length > most) say('warn', `Only the first ${most} effects are read.`);
  for (const [key, block] of effects.slice(0, most)) {
    const name = freeEffectName(project, library, key);
    project = { ...project, own: { ...project.own, [name]: ownFrom(library, project, name, key, block, say) } };
    names.push(name);
  }
  return { project, names, problems };
}
