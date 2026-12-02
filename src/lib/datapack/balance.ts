import schema from './schema/balance.registry.json' with { type: 'json' };
import type { Field, Json } from './content.ts';

type SchemaField = {
  type: string;
  ops?: string;
  min?: number;
  max?: number;
  fixedLength?: number;
  doc?: string;
  fields?: Record<string, SchemaField>;
  of?: SchemaField;
};

export interface BalanceField extends Field {
  label: string;
  group: string;
  kind: 'int' | 'float' | 'bool';
  description: string;
  min?: number;
  max?: number;
}

const titles: Record<string, string> = {
  skillPointsPerLevel: 'Skill points per level-up',
  'skillPoints.shroudRoot': 'Skill points per Shroud Root',
  'skillPoints.elixirWell': 'Skill points per Elixir Well',
  levelCap: 'Player level cap',
  xpPerLevel: 'Experience per level',
  xpCurve: 'Experience curve',
  fogResistance: 'Shroud time',
  altarsPerFlameLevel: 'Flame altars per level',
  waterSourcesPerFlameLevel: 'Water sources per Flame level',
};
const words = (key: string) => titles[key] ?? (key[0].toUpperCase() + key.slice(1)).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
const progression = new Set(['levelCap', 'skillPoints', 'skillPointsPerLevel', 'xpPerLevel', 'xpCurve']);
const baseBuilding = new Set(['altarsPerFlameLevel', 'waterSourcesPerFlameLevel', 'fogResistance']);

function flatten(fields: Record<string, SchemaField>, prefix = '', group = ''): BalanceField[] {
  const result: BalanceField[] = [];
  for (const [key, row] of Object.entries(fields)) {
    const path = prefix ? prefix + '.' + key : key;
    const label = titles[path] ?? path.split('.').map(words).join(' · ');
    const area = group || (progression.has(key) ? 'Player progression' : baseBuilding.has(key) ? 'Flame & bases' : key === 'fishing' ? 'Fishing' : 'Equipment');
    if (row.type === 'struct' && row.fields) {
      result.push(...flatten(row.fields, path, area));
    } else if (['number', 'set'].includes(row.ops ?? '') && (row.type === 'int' || row.type === 'float' || row.type === 'bool')) {
      result.push({ path, label, group: area, kind: row.type, min: row.min, max: row.max, description: row.doc ?? '' });
    } else if (row.ops === 'indexed' && row.fixedLength && row.of?.type === 'int') {
      for (let i = 0; i < row.fixedLength; i++) {
        result.push({ path: path + '[' + i + ']', label: label + ' · level ' + (i + 1), group: area, kind: 'int',
          min: row.of.min, max: row.of.max, description: row.doc ?? '' });
      }
    }
  }
  return result;
}

const first = ['skillPoints.shroudRoot', 'skillPoints.elixirWell', 'skillPointsPerLevel', 'levelCap'];
export const balanceFields = flatten(schema.fields);
balanceFields.sort((a, b) => (first.indexOf(b.path) < 0 ? -1 : first.length - first.indexOf(b.path)) -
  (first.indexOf(a.path) < 0 ? -1 : first.length - first.indexOf(a.path)));
export const balanceFieldFor = (path: string) => balanceFields.find(row => row.path === path);

export function balanceValueError(field: BalanceField, value: Json): string | undefined {
  if (field.kind === 'bool') return typeof value === 'boolean' ? undefined : 'Choose On or Off.';
  if (typeof value !== 'number') return 'Enter a number.';
  if (field.kind === 'int' && !Number.isInteger(value)) return 'Enter a whole number.';
  if (field.min !== undefined && value < field.min || field.max !== undefined && value > field.max) {
    return `Enter a value from ${field.min} to ${field.max}.`;
  }
}
