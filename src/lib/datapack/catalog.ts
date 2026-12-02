import { catalogSection, isObject, recommendedFields, type Category, type Field } from './content.ts';

export interface Entry {
  key: string;
  name?: string;
  id?: string;
  guid?: string;
  variant?: string;
  displayName: string;
  kind?: string;
  art?: string;
  named?: boolean;
  tier?: number;
  workshopName?: string;
  dropSources?: string[];
  maxStack?: number;
  outputs?: { item: string; count: number }[];
}
export interface Catalog {
  sections: Map<string, Entry[]>;
  fields: Map<string, Field[]>;
  label: string;
  build?: string;
  source?: 'public';
  count: number;
  local: boolean;
}

const documentedExamples: Record<string, [string, string][]> = {
  items: [
    ['Material_T1_Wood_Logs', 'Wood Logs'], ['Material_T1_Twigs', 'Twigs'],
    ['Material_T1_Metal_Scraps', 'Metal Scraps'], ['Weapon_T1_1H_SwordEpic_01', 'Bronze Sword'],
  ],
  recipes: [['Ammo_Arrow_T1_Flint', 'Flint Arrow'], ['Tool_basic_FishingRod_T0_PK', 'Fishing Rod']],
  loot: [['Material_T1_Wood_Logs', 'Wood Logs']],
  templates: [['Enemy_Vukah_Melee', 'Vukah Melee']],
  perks: [['Perk_Damage_Ice', 'Ice Damage']],
};

export const examples: Catalog = {
  sections: new Map(Object.entries(documentedExamples).map(([section, rows]) =>
    [section, rows.map(([name, displayName]) => ({ key: name, name, displayName }))])),
  fields: new Map(),
  label: 'Kiln wiki examples',
  count: 0,
  local: false,
};

const str = (value: unknown) => typeof value === 'string' && value ? value : undefined;

const assetApi = 'https://assets.kiln.nexus/v1';
const publicIndex = '/projects/kiln/datapack-index.json';

export function readableName(value: string): string {
  return value.replace(/^_?(?:DEPRECATED_)/i, '').replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_+/g, ' ').replace(/\s+/g, ' ').trim() || value;
}

const sourceGroup = (template: string) => {
  if (/^(?:base_)?(?:lootcontainer|lootpickup)_enemy_|^enemy_/i.test(template)) return 'Enemy drops';
  if (/^(?:base_)?(?:lootchest|lootcontainer_prop|trashheap)|chest/i.test(template)) return 'Chests & containers';
  if (/^(?:base_)?scatter_loot_|^(?:z?_)?t\d+_plant_|^plant_/i.test(template)) return 'Plants & gathering';
  if (/^lootpickup_/i.test(template)) return 'Pickups';
  return 'Other sources';
};

export function dropTemplateName(template: string): string {
  return readableName(template.replace(/^(?:base_)?(?:(?:lootcontainer|lootpickup)_enemy_|lootchest_(?:random_)?|lootcontainer_prop_|lootpickup_|scatter_loot_)/i, '')
    .replace(/([a-z])(\d)/gi, '$1 $2'))
    .replace(/\b[a-z]/g, char => char.toUpperCase());
}

export function dropGroup(sources: string[] | undefined): string {
  if (!sources) return 'Source data unavailable';
  if (!sources.length) return 'No linked template';
  const groups = new Set(sources.map(sourceGroup));
  return groups.size === 1 ? sourceGroup(sources[0]) : 'Mixed sources';
}

export function applyPublicNames(input: unknown, names: unknown): Catalog {
  if (!isObject(input) || !isObject(input.sections)) throw new Error('The game catalog is unavailable.');
  const labels = isObject(names) && names.format === 1 && isObject(names.names) &&
    isObject(input.game) && input.game.build === names.build ? names.names : {};
  for (const [section, lookup] of [['items', 'items'], ['templates', 'creatures'], ['skills', 'skills']] as const) {
    for (const row of Array.isArray(input.sections[section]) ? input.sections[section] : []) {
      if (!isObject(row) || typeof row.name !== 'string') continue;
      const key = section === 'templates' ? row.name : String(Number(row.id));
      const names = labels[lookup];
      const name = isObject(names) ? str(names[key]) : undefined;
      if (name) row.displayName = name;
    }
  }
  const catalog = readCatalog(input);
  for (const rows of catalog.sections.values()) {
    for (const row of rows) {
      if (row.displayName === row.key || row.displayName === row.name) row.displayName = readableName(row.displayName);
    }
  }
  return { ...catalog, source: 'public', local: false, label: 'Enshrouded game catalog' };
}

export async function loadPublicCatalog(): Promise<Catalog> {
  const response = await fetch(publicIndex, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('The game catalog could not be loaded.');
  const index: unknown = await response.json();
  const build = isObject(index) && isObject(index.game) && typeof index.game.build === 'string' && /^\d{1,12}$/.test(index.game.build)
    ? index.game.build : undefined;
  if (!build) throw new Error('The game catalog has no data build.');
  try {
    const response = await fetch(`${assetApi}/names/${build}/en-us.json`, { credentials: 'omit', signal: AbortSignal.timeout(4500) });
    if (response.ok) return applyPublicNames(index, await response.json());
  } catch {
    // The public index still supports browsing and exports when the name service is unavailable.
  }
  return applyPublicNames(index, undefined);
}

export function readCatalog(input: unknown): Catalog {
  if (!isObject(input) || input.format !== 1 || input.kind !== 'kiln.catalog' || !isObject(input.sections) || !isObject(input.game)) {
    throw new Error('Choose the client.json or server.json made by kiln catalog build.');
  }
  const sections = new Map<string, Entry[]>();
  // Only index sections the workspace can use.
  const names = new Set([...Object.keys(recommendedFields).map(key => catalogSection(key as Category)), 'workshops', 'itemCategories']);
  for (const section of names) {
    const source = input.sections[section];
    if (!Array.isArray(source)) continue;
    const entries: Entry[] = [];
    for (const row of source) {
      if (!isObject(row)) continue;
      const name = str(row.name);
      const id = str(row.id);
      const guid = str(row.guid);
      const key = section === 'drops' ? guid ?? id ?? name : section === 'arsenals' ? guid ?? name ?? id : name ?? id ?? guid;
      if (!key) continue;
      const outputs = Array.isArray(row.outputs) ? row.outputs.flatMap(output =>
        isObject(output) && typeof output.item === 'string' && typeof output.count === 'number'
          ? [{ item: output.item, count: output.count }] : []) : undefined;
      const dropSources = section === 'drops' && Array.isArray(row.namedBy)
        ? row.namedBy.filter((value): value is string => typeof value === 'string' && value.trim() !== '') : undefined;
      const arsenalTemplates = section === 'arsenals' && Array.isArray(row.templates)
        ? row.templates.filter((value): value is string => typeof value === 'string' && value.trim() !== '') : undefined;
      const arsenalTemplate = arsenalTemplates?.find(value => /^Enemy_/i.test(value)) ?? arsenalTemplates?.[0];
      const label = section === 'drops'
        ? str(row.displayName) ?? (dropSources?.length ? dropTemplateName(dropSources[0]) : 'Table ' + key.slice(0, 8))
        : str(row.displayName) ?? (arsenalTemplate ? readableName(arsenalTemplate.replace(/^(?:Base_)?Enemy_/i, '')) : key);
      entries.push({
        key, name, id, guid, outputs,
        displayName: label,
        dropSources,
        named: Boolean(str(row.displayName) ?? arsenalTemplate),
        kind: section === 'drops' ? dropGroup(dropSources) : section === 'arsenals' ? arsenalTemplate ? 'Creature attacks' : 'No linked creature' : str(row.kind),
        tier: typeof row.tier === 'number' ? row.tier : undefined,
        workshopName: str(row.workshopName),
        maxStack: typeof row.maxStack === 'number' ? row.maxStack : undefined,
      });
    }
    const keyCounts = new Map<string, number>();
    for (const row of entries) {
      const key = row.key.toLowerCase();
      keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
    }
    for (const row of entries) {
      const identity = row.guid ?? row.id;
      if (identity && (keyCounts.get(row.key.toLowerCase()) ?? 0) > 1) {
        row.key = identity;
        row.variant = row.id ?? identity;
      }
    }
    sections.set(section, entries);
  }
  const build = str(input.game.kfcVersion)?.split('|')[0] ?? str(input.game.svn) ?? str(input.game.build);
  const artBuild = build && /^\d{1,12}$/.test(build) ? build : 'latest';
  for (const [section, kind, size] of [['items', 'items', 96], ['templates', 'creatures', 128]] as const) {
    for (const entry of sections.get(section) ?? []) {
      if (entry.name && /^(?!.*\.\.)[A-Za-z0-9_][A-Za-z0-9_.-]{0,159}$/.test(entry.name)) {
        entry.art = `${assetApi}/${kind}/${artBuild}/${entry.name}${size === 96 ? '' : '@128'}.webp`;
      }
    }
  }
  const items = new Map(sections.get('items')?.flatMap(entry => [entry.name, entry.id, entry.guid].filter(Boolean)
    .map(key => [key!.toLowerCase(), entry] as const)));
  for (const section of ['recipes', 'loot']) {
    for (const entry of sections.get(section) ?? []) {
      const item = items.get((entry.outputs?.[0]?.item ?? entry.key).toLowerCase());
      if (item) {
        entry.art ??= item.art;
        entry.kind ??= item.kind;
        if (!entry.named) {
          entry.displayName = item.displayName;
          entry.named = item.named;
        }
      }
    }
  }
  const fields = new Map<string, Field[]>();
  if (isObject(input.fields)) {
    for (const [section, rows] of Object.entries(input.fields)) {
      if (!names.has(section) || !Array.isArray(rows)) continue;
      fields.set(section, rows.flatMap(row => {
        if (!isObject(row) || typeof row.path !== 'string') return [];
        return [{ path: row.path, kind: str(row.kind) ?? '', writable: row.writable !== false,
          enum: Array.isArray(row.enum) ? row.enum.filter((value): value is string => typeof value === 'string') : undefined }];
      }));
    }
  }
  const count = Array.from(sections.values()).reduce((sum, entries) => sum + entries.length, 0);
  if (!count) throw new Error('This catalog contains no entries the generator can use.');
  const side = input.game.side === 'server' ? 'Server' : 'Client';
  return { sections, fields, local: true, count, build, label: build ? `${side} catalog · build ${build}` : `${side} catalog` };
}

export function usePublicDropSources(catalog: Catalog, reference: Catalog): Catalog {
  if (!catalog.build || catalog.build !== reference.build) return catalog;
  const publicDrops = new Map(reference.sections.get('drops')?.map(entry => [entry.key.toLowerCase(), entry]));
  const entries = catalog.sections.get('drops');
  if (!entries?.length) return catalog;
  const sections = new Map(catalog.sections);
  sections.set('drops', entries.map(entry => {
    if (entry.dropSources !== undefined) return entry;
    const match = publicDrops.get(entry.key.toLowerCase());
    return match?.dropSources !== undefined
      ? { ...entry, dropSources: match.dropSources, displayName: match.displayName, kind: match.kind }
      : entry;
  }));
  return { ...catalog, sections };
}

export function fieldsFor(catalog: Catalog, category: Category): Field[] {
  const section = catalogSection(category);
  const actual = catalog.fields.get(section) ?? [];
  const merged = new Map(actual.map(field => [field.path, field]));
  for (const field of recommendedFields[category]) {
    const current = merged.get(field.path);
    merged.set(field.path, { ...field, ...current });
  }
  return Array.from(merged.values(), field => field);
}

function entryKeys(entry: Entry): string[] {
  return [entry.key, entry.name, entry.id, entry.guid].filter((part): part is string => Boolean(part)).map(part => part.toLowerCase());
}

export function searchEntries(catalog: Catalog, section: string, query: string, limit = 8): Entry[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const needle = tokens.join(' ');
  const ranked: { entry: Entry; score: number }[] = [];
  for (const entry of catalog.sections.get(section) ?? []) {
    const label = entry.displayName.toLowerCase();
    const keys = entryKeys(entry).join(' ');
    const text = label + ' ' + keys;
    if (!tokens.every(token => text.includes(token))) continue;
    const score = label === needle || entry.key.toLowerCase() === needle ? 0
      : label.startsWith(needle) ? 1 : keys.startsWith(needle) ? 2 : 3;
    ranked.push({ entry, score });
  }
  ranked.sort((a, b) => a.score - b.score || a.entry.displayName.localeCompare(b.entry.displayName));
  return ranked.slice(0, limit).map(({ entry }) => entry);
}

export function matchingEntries(catalog: Catalog, section: string, selector: string): Entry[] {
  const entries = catalog.sections.get(section) ?? [];
  let value = selector.trim().toLowerCase();
  if (value.startsWith('item:') && section === 'skills') return [];
  if (/^\d+$/.test(value)) {
    const id = Number(value);
    if (id >= 0 && id <= 0xffffffff) value = '0x' + id.toString(16);
  }
  if (/^0x[\da-f]{1,8}$/.test(value)) {
    const id = Number(value);
    return entries.filter(entry => entry.id && Number(entry.id) === id);
  }
  if (!/[*?]/.test(value)) return entries.filter(entry => entryKeys(entry).includes(value));
  if (value === '*') return entries;
  // The two wildcard tokens are the only special characters. Match in linear space without a user-defined regex.
  return entries.filter(entry => glob(section === 'drops' ? entry.guid ?? entry.key : entry.name ?? entry.key, value));
}

function glob(input: string, pattern: string): boolean {
  const text = input.toLowerCase();
  let at = 0, next = 0, star = -1, resume = 0;
  while (at < text.length) {
    if (pattern[next] === '?' || pattern[next] === text[at]) {
      at++;
      next++;
    } else if (pattern[next] === '*') {
      star = next++;
      resume = at;
    } else if (star >= 0) {
      at = ++resume;
      next = star + 1;
    } else {
      return false;
    }
  }
  while (pattern[next] === '*') next++;
  return next === pattern.length;
}

export function numericResult(base: number, value: unknown): number | undefined {
  if (typeof value === 'number') return value;
  if (!isObject(value) || value.reset === true) return;
  if (typeof value.set === 'number') return value.set;
  const numberOr = (key: string, fallback: number) => typeof value[key] === 'number' ? value[key] : fallback;
  const scaled = base * numberOr('mul', 1) + numberOr('add', 0);
  let result = Math.min(numberOr('max', Infinity), Math.max(numberOr('min', -Infinity), scaled));
  if (value.raiseOnly === true) result = Math.max(base, result);
  if (value.lowerOnly === true) result = Math.min(base, result);
  if (Number.isFinite(result)) return result;
}
