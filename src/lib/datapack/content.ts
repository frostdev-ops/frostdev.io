export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type Pack = { [key: string]: Json };
export const isObject = (value: unknown): value is Pack => !!value && typeof value === 'object' && !Array.isArray(value);
export const formatJson = (value: Json) => JSON.stringify(value, null, 2) + '\n';

export const categories = {
  items: 'Items',
  recipes: 'Recipes',
  loot: 'Random loot',
  drops: 'Drop tables',
  gear: 'Gear stats',
  templates: 'Creatures',
  balance: 'Progression',
  buffs: 'Buffs',
  perks: 'Perks',
  skills: 'Skills',
  sequences: 'Sequences',
  arsenals: 'Arsenals',
  itemdata: 'Item data',
} as const;
export type Category = keyof typeof categories;
export type Mode = Category | 'new-item' | 'new-recipe';
export type Operation = 'set' | 'mul' | 'add' | 'reset' | 'json';
export interface DraftField { path: string; op: Operation; value: string }

export interface Field {
  path: string;
  label?: string;
  kind: string;
  enum?: string[];
  writable?: boolean;
  example?: string;
  operation?: Operation;
}

const numeric = (path: string, label: string, example = '1'): Field => ({ path, label, kind: 'number', example });
const toggle = (path: string, label: string): Field => ({ path, label, kind: 'bool' });
const lootFields = [
  numeric('stackSizeMin', 'Minimum stack'), numeric('stackSizeMax', 'Maximum stack'), numeric('stackSizeMaxScaled', 'Scaled maximum stack'),
];
const rarity = { path: 'rarity', label: 'Rarity', kind: 'enum', enum: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'], example: 'Epic' };
export const recommendedFields: Record<Category, Field[]> = {
  items: [numeric('maxStackSize', 'Maximum stack size', '1000'), numeric('damageSetup.dmgMod', 'Damage multiplier', '1.25'), rarity, { path: 'generateRarity', label: 'Roll rarity', kind: 'bool', example: 'false' }],
  recipes: [{ path: 'outputs', label: 'Crafting output', kind: 'list', operation: 'mul', example: '2' }, { path: 'inputs', label: 'Ingredients', kind: 'list', operation: 'mul', example: '0.5' }, numeric('craftingDuration', 'Crafting time in seconds', '30'), numeric('waterCharges', 'Water charges')],
  loot: lootFields,
  drops: [{ ...numeric('count', 'Drop count', '2'), operation: 'mul' }, { ...numeric('chance', 'Drop chance', '0.5'), operation: 'mul' }],
  gear: [numeric('power', 'Tooltip damage', '50'), numeric('maxStack', 'Maximum stack size', '1000'), numeric('staminaCost', 'Stamina cost'), rarity, { path: 'socket', label: 'Gem socket', kind: 'bool', example: 'true' }],
  balance: [],
  templates: [numeric('ScaleComponent.uniformScale', 'Scale', '1.2')],
  buffs: [numeric('defaultLifeTime', 'Duration in seconds', '60'), toggle('hideInUi', 'Hide from the HUD'), toggle('despawnOnDeath', 'Remove on death')],
  perks: [numeric('damageModifier.distribution.magicalIceDamage', 'Ice damage share')],
  skills: [numeric('costs', 'Skill point cost')],
  sequences: [numeric('length', 'Duration in seconds', '2'), toggle('loop', 'Loop the sequence')],
  arsenals: [numeric('attacks[*].description.maxRange', 'Maximum range of all attacks', '5'),
    numeric('attacks[*].description.selectionChance', 'Selection weight of all attacks', '0.5')],
  itemdata: [numeric('damageSetup.dmgMod', 'Damage multiplier', '1.25'), numeric('impactValues.ManaCost', 'Spell mana cost', '30')],
};

export const starters = [
  { id: 'stack', title: 'Bigger stacks', description: 'Carry more in every slot', icon: 'stack', category: 'items', selector: 'Material_T1_Wood_Logs', fields: [{ path: 'maxStackSize', op: 'set', value: '1000' }] },
  { id: 'recipe', title: 'Double crafting output', description: 'Get more from each craft', icon: 'hammer', category: 'recipes', selector: 'Ammo_Arrow_T1_Flint', fields: [{ path: 'outputs', op: 'mul', value: '2' }] },
  { id: 'drops', title: 'More drops', description: 'Increase counts in drop tables', icon: 'gem', category: 'drops', selector: '*', fields: [{ path: 'count', op: 'mul', value: '2' }] },
] as const satisfies readonly { id: string; title: string; description: string; icon: string; category: Category; selector: string; fields: readonly DraftField[] }[];

export const initialPack: Pack = { format: 1 };

export const scopeFor = (mode: Mode): Category => mode === 'new-item' ? 'items' : mode === 'new-recipe' ? 'recipes' : mode;
export const catalogSection = (scope: Category): string => scope === 'gear' || scope === 'itemdata' ? 'items' : scope;

export function modId(name: string): string {
  return name.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64).replace(/-$/, '');
}

export type Settings = { name: string; id: string; version: string; side: string; clients: string; apiVersion: string; boot: string };
export const initialSettings: Settings = { name: 'My data pack', id: '', version: '1.0.0', side: 'both', clients: 'auto', apiVersion: '', boot: 'auto' };

export function definitions(pack: Pack, section: Category): Json[] {
  const page = pack[section];
  return isObject(page) && Array.isArray(page.add) ? page.add : [];
}

export function apiSupportsPatch(version: string, minimum: number): boolean | undefined {
  const plain = version.match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(-[\w.-]+)?(?:\+[\w.-]+)?$/i);
  if (!plain) return undefined;
  const [major, minor, patch] = plain.slice(1, 4).map(part => Number(part ?? 0));
  return major > 0 || minor > 2 || minor === 2 && (patch > minimum || patch === minimum && !plain[4]);
}

export const skillRewardApiPatch = 38;
export function hasSkillRewards(pack: Pack): boolean {
  return registryEdits(pack).some(({ registry, field }) =>
    registry === 'knowledge' || registry === 'balance' && (field === 'skillPoints.shroudRoot' || field === 'skillPoints.elixirWell'));
}

export function manifestFor(settings: Settings, content: Pack | readonly Pack[], hasIcon: boolean, original?: Pack, originalHadGearRules = false): Pack {
  const packs: readonly Pack[] = Array.isArray(content) ? content : [content as Pack];
  const name = settings.name.trim();
  const newContent = packs.some(pack => (['items', 'recipes', 'templates', 'sequences', 'buffs', 'perks', 'skills'] as const)
    .some(section => definitions(pack, section).length > 0) || (isObject(pack.registry) && Array.isArray(pack.registry.add) && pack.registry.add.length > 0));
  const customItemIcon = packs.some(pack => definitions(pack, 'items').some(item => isObject(item) && typeof item.icon === 'string' && /\.png$/i.test(item.icon)));
  const skillRewards = packs.some(hasSkillRewards);
  const balance = skillRewards || packs.some(pack => balanceEdits(pack).length > 0);
  const clients = settings.clients === 'auto' ? balance || customItemIcon ? 'mod' : newContent ? 'kiln' : 'none' : settings.clients;
  const importedApi = typeof original?.apiVersion === 'string' ? original.apiVersion : undefined;
  const minimum = skillRewards ? skillRewardApiPatch : balance ? 17 : 0;
  const apiVersion = settings.apiVersion.trim() ||
    (minimum && (!importedApi || apiSupportsPatch(importedApi, minimum) === false) ? `0.2.${minimum}` : importedApi ?? '0.2');
  const extras = { ...original };
  // Raising the required API for reward fields must not change an existing pack's relative operations.
  const builtWith = isObject(original?.kilnBuild) && typeof original.kilnBuild.api === 'string' ? original.kilnBuild.api : undefined;
  if (skillRewards && original && importedApi && apiVersion !== importedApi && original.gate === undefined &&
      apiSupportsPatch(importedApi, 33) === false && (!builtWith || apiSupportsPatch(builtWith, 33) !== true)) {
    extras.gate = 0;
  }
  delete extras.icon;
  delete extras.clients;
  if (settings.boot === 'required') extras.boot = 'required';
  else if (settings.boot === 'on' || settings.boot === 'off') extras.boot = settings.boot === 'on';
  else if (!Object.hasOwn(extras, 'boot') && !originalHadGearRules && packs.some(pack => Object.hasOwn(pack, 'gearRules'))) extras.boot = true;
  return {
    ...extras,
    id: settings.id.trim() || modId(name),
    name,
    version: settings.version.trim(),
    apiVersion,
    side: settings.side,
    ...(clients === 'default' ? {} : { clients }),
    ...(hasIcon ? { icon: 'mod-icon.png' } : {}),
  };
}

export interface Change {
  section: Category;
  selector: string;
  body: Json;
  index?: number;
}

const balanceTarget = 'game:balance';

function registryEdits(pack: Pack): Pack[] {
  const registry = pack.registry;
  if (!isObject(registry)) return [];
  return ['add', 'alter', 'final'].flatMap(stage => {
    const edits = registry[stage];
    return Array.isArray(edits) ? edits.filter(isObject) : [];
  });
}

export function balanceEdits(pack: Pack): Pack[] {
  return registryEdits(pack).filter(edit => edit.registry === 'balance');
}

function guidedBalanceEdit(edit: Json): edit is Pack & { field: string } {
  if (!isObject(edit) || edit.registry !== 'balance' || typeof edit.field !== 'string' || !Object.hasOwn(edit, 'op')) return false;
  return edit.select === balanceTarget || (isObject(edit.select) && edit.select.id === balanceTarget && Object.keys(edit.select).length === 1);
}

export function changesIn(pack: Pack): Change[] {
  const result: Change[] = [];
  for (const [section, value] of Object.entries(pack)) {
    if (section === 'registry' && isObject(value) && Array.isArray(value.alter)) {
      value.alter.forEach((edit, index) => {
        if (guidedBalanceEdit(edit)) result.push({ section: 'balance', selector: edit.field, body: edit.op, index });
      });
    }
    if (section === 'balance' || !Object.hasOwn(categories, section) || !isObject(value)) continue;
    for (const [selector, body] of Object.entries(value)) {
      if (selector === 'add' && Array.isArray(body)) {
        body.forEach((entry, index) => result.push({
          section: section as Category,
          selector: isObject(entry) ? String(entry.displayName || entry.name || 'New entry') : 'New entry',
          body: entry,
          index,
        }));
      } else {
        result.push({ section: section as Category, selector, body });
      }
    }
  }
  return result;
}

export function putChange(pack: Pack, change: Change): void {
  if (change.section === 'balance') {
    if (pack.registry !== undefined && !isObject(pack.registry)) throw new Error('Fix the registry section in JSON first.');
    const registry = isObject(pack.registry) ? pack.registry : {};
    if (registry.alter !== undefined && !Array.isArray(registry.alter)) throw new Error('Fix registry.alter in JSON first.');
    const edits = Array.isArray(registry.alter) ? registry.alter : [];
    const edit = { registry: 'balance', select: { id: balanceTarget }, field: change.selector, op: change.body };
    if (change.index !== undefined && guidedBalanceEdit(edits[change.index])) {
      edits[change.index] = { ...(edits[change.index] as Pack), ...edit };
    } else edits.push(edit);
    registry.alter = edits;
    pack.registry = registry;
    return;
  }
  const previous = pack[change.section];
  const section = isObject(previous) ? previous : {};
  pack[change.section] = section;
  if (change.index !== undefined) {
    const entries = Array.isArray(section.add) ? section.add : [];
    entries[change.index] = change.body;
    section.add = entries;
  } else {
    Object.defineProperty(section, change.selector, { value: change.body, enumerable: true, configurable: true, writable: true });
  }
}

export function removeChange(pack: Pack, change: Change): void {
  if (change.section === 'balance') {
    const registry = pack.registry;
    if (!isObject(registry) || !Array.isArray(registry.alter) || change.index === undefined || !guidedBalanceEdit(registry.alter[change.index])) return;
    registry.alter.splice(change.index, 1);
    if (!registry.alter.length) delete registry.alter;
    if (!Object.keys(registry).length) delete pack.registry;
    return;
  }
  const section = pack[change.section];
  if (!isObject(section)) return;
  if (change.index !== undefined && Array.isArray(section.add)) {
    section.add.splice(change.index, 1);
    if (!section.add.length) delete section.add;
  } else {
    delete section[change.selector];
  }
  if (!Object.keys(section).length) delete pack[change.section];
}

export function fieldValue({ op, value }: DraftField, field?: Field): Json {
  if (op === 'reset') return { reset: true };
  const text = value.trim();
  if (!text) throw new Error('Enter a value.');
  if (op === 'json') {
    try {
      const result: Json = JSON.parse(text);
      return result;
    } catch {
      throw new Error('Enter valid JSON, including double quotes around text.');
    }
  }
  if (op === 'mul' || op === 'add') {
    const n = Number(text);
    if (!Number.isFinite(n)) throw new Error('Enter a number for this operation.');
    return { [op]: n };
  }
  if (!['enum', 'string', 'guid', 'ref'].includes(field?.kind ?? '')) {
    if (text === 'true' || text === 'false') return text === 'true';
    const n = Number(text);
    if (Number.isFinite(n)) return n;
    if (isNumericField(field?.kind)) throw new Error('Enter a number.');
    if (field?.kind === 'bool' || field?.kind === 'boolean') throw new Error('Choose true or false.');
  }
  return text;
}

export function isNumericField(kind?: string): boolean {
  return kind !== undefined && /^(number|[us]?int\d*|float\d*|double|time|duration)$/i.test(kind);
}

export function fieldDraft(path: string, value: Json): DraftField {
  if (isObject(value) && Object.keys(value).length === 1) {
    if (typeof value.mul === 'number') return { path, op: 'mul', value: String(value.mul) };
    if (typeof value.add === 'number') return { path, op: 'add', value: String(value.add) };
    if (value.reset === true) return { path, op: 'reset', value: '' };
  }
  // Keep strings which resemble a number or boolean as strings after an edit.
  if (typeof value === 'string' && (Number.isFinite(Number(value)) || /^(true|false)$/.test(value))) {
    return { path, op: 'json', value: JSON.stringify(value) };
  }
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
    return { path, op: 'set', value: String(value) };
  }
  return { path, op: 'json', value: JSON.stringify(value) };
}
