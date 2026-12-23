// Block files as people read them, in the library's own style: one layer on a line, its shader on the next.
import type { Effect } from '../types.ts';
import { isObject } from './values.ts';

/** JSON on one line, with a space after every ":" and ",". */
export function inline(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
  if (isObject(value)) return `{${Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => `${JSON.stringify(k)}: ${inline(v)}`).join(', ')}}`;
  return JSON.stringify(value);
}

/** On one line when it fits, else one entry to a line. */
export function pretty(value: unknown, indent = '', most = 110): string {
  const line = inline(value);
  if (indent.length + line.length <= most || (!Array.isArray(value) && !isObject(value))) return line;
  const next = indent + '  ';
  if (Array.isArray(value)) return `[\n${value.map((v) => next + pretty(v, next, most)).join(',\n')}\n${indent}]`;
  return `{\n${Object.entries(value).map(([k, v]) => `${next}${JSON.stringify(k)}: ${pretty(v, next, most)}`).join(',\n')}\n${indent}}`;
}

function effectText(effect: Effect, indent: string): string {
  const next = indent + '  ';
  const parts = Object.entries(effect).map(([key, value]) => {
    if (key !== 'particles') return `${next}"${key}": ${inline(value)}`;
    const layers = effect.particles!.map(({ shader, ...rest }) => {
      const line = inline(rest);
      return shader ? `${next}  ${line.slice(0, -1)},\n${next}    "shader": ${inline(shader)}}` : `${next}  ${line}`;
    });
    return `${next}"particles": [\n${layers.join(',\n')}\n${next}]`;
  });
  return `{\n${parts.join(',\n')}\n${indent}}`;
}

export const SCHEMA = 'https://raw.githubusercontent.com/frostdev-ops/kiln/main/schema/kiln-blocks.schema.json';

/** A whole block file: the effects, and what else a mod puts beside them. */
export function blockFile(effects: Record<string, Effect>, comment: string, more: Record<string, unknown> = {}): string {
  const vfx = Object.entries(effects).map(([name, effect]) => `    ${JSON.stringify(name)}: ${effectText(effect, '    ')}`);
  const rest = Object.entries(more).map(([key, value]) => `,\n  ${JSON.stringify(key)}: ${pretty(value, '  ')}`);
  return `{\n  "$schema": "${SCHEMA}",\n  "format": 1,\n  // ${comment.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')}\n  "vfx": {\n${vfx.join(',\n')}\n  }${rest.join('')}\n}\n`;
}
