import type { ErrorObject, ValidateFunction } from 'ajv';
import { getNodeValue, parseTree, printParseErrorCode, type Node, type ParseError } from 'jsonc-parser';
import { fieldsFor, matchingEntries, type Catalog } from './catalog.ts';
import { balanceFieldFor, balanceValueError } from './balance.ts';
import { apiSupportsPatch, balanceEdits, catalogSection, changesIn, definitions, hasSkillRewards, isNumericField, isObject, skillRewardApiPatch, type Pack } from './content.ts';
import { validateLauncherPack, validateManifest, validatePack } from './validators.generated.js';
import { safeIdError, validApiVersion, versionError } from './manifest.ts';

export type Issue = { severity: 'error' | 'warning'; path: string; message: string };
export const jsonLimit = 512 * 1024;
const error = (path: string, message: string): Issue => ({ severity: 'error', path, message });
const warning = (path: string, message: string): Issue => ({ severity: 'warning', path, message });
const sections = new Set(['items', 'recipes', 'loot', 'drops', 'options', 'templates', 'arsenals', 'sequences', 'buffs', 'perks', 'skills', 'itemdata', 'creatures', 'gear', 'gearRules', 'registry', 'abilities', 'format', 'comment']);

export function parsePack(text: string, { allowTrailingComma = false } = {}): { pack?: Pack; issues: Issue[]; nonIntegerPaths?: Set<string> } {
  if (text.length > jsonLimit) return { issues: [error('changes.json', 'Keep this file under 512 KiB.')] };
  const errors: ParseError[] = [];
  let tree: Node | undefined;
  try {
    tree = parseTree(text, errors, { allowTrailingComma, disallowComments: false });
  } catch {
    return { issues: [error('changes.json', 'The JSON is nested too deeply.')] };
  }
  const location = (offset: number) => `changes.json · line ${text.slice(0, offset).split('\n').length}`;
  if (errors.length) {
    return { issues: errors.slice(0, 8).map(({ offset, error: code }) =>
      error(location(offset), printParseErrorCode(code).replace(/([a-z])([A-Z])/g, '$1 $2') + '.')) };
  }
  if (!tree || tree.type !== 'object') return { issues: [error('changes.json', 'A data pack must be a JSON object.')] };

  const issues: Issue[] = [];
  const nonIntegerPaths = new Set<string>();
  const pending = [{ node: tree, depth: 1, path: '' }];
  while (pending.length && issues.length < 12) {
    const { node, depth, path } = pending.pop()!;
    // Parser safety is separate from the link's 64-value-depth limit. Deeper files can still use a ZIP.
    if (depth > 128) return { issues: [error(location(node.offset), 'The JSON is nested too deeply.')] };
    if (node.type === 'object') {
      const keys = new Set<string>();
      for (const prop of node.children ?? []) {
        const key = prop.children?.[0]?.value as string;
        if (keys.has(key)) issues.push(error(location(prop.offset), `“${key}” appears twice in this object.`));
        keys.add(key);
      }
    }
    if (node.type === 'number' && !Number.isFinite(node.value)) {
      issues.push(error(location(node.offset), 'Use a finite number.'));
    }
    if (node.type === 'number' && /[.eE]/.test(text.slice(node.offset, node.offset + node.length))) nonIntegerPaths.add(path);
    for (const [index, child] of (node.children ?? []).entries()) {
      const key = node.type === 'object' ? String(child.children![0].value) : String(index);
      const value = node.type === 'object' ? child.children![1] : child;
      pending.push({ node: value, depth: depth + 1, path: path + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1') });
    }
  }
  // Parse the original object ourselves to keep arbitrary property names such as "__proto__" as data.
  if (!issues.length) return { pack: readNode(tree) as Pack, issues, nonIntegerPaths };
  return { issues };
}

function readNode(node: Node): Pack[string] {
  if (node.type === 'object') return Object.fromEntries((node.children ?? []).map(property =>
    [String(property.children![0].value), readNode(property.children![1])]));
  if (node.type === 'array') return (node.children ?? []).map(readNode);
  return getNodeValue(node);
}

export function wrongContentMessage(pack: Pack): string | undefined {
  if (pack.kind === 'kiln.catalog' || (isObject(pack.game) && isObject(pack.sections))) {
    return 'This is a game catalog. Use the catalog picker under “Use a different game build” to open it.';
  }
  if (typeof pack.id === 'string' && typeof pack.version === 'string' && typeof pack.apiVersion === 'string') {
    return 'This is a mod manifest. Open the mod ZIP or a JSON file from its content folder.';
  }
}

function schemaIssues(file: string, errors: ErrorObject[] | null | undefined): Issue[] {
  if (!errors?.length) return [];
  const specific = errors.filter(row => !['if', 'anyOf', 'oneOf', 'propertyNames'].includes(row.keyword));
  const unions = errors.filter(row => ['anyOf', 'oneOf'].includes(row.keyword));
  const kinds: Record<string, string> = {
    anyOf: 'Does not match a supported value for this field.',
    oneOf: 'Choose a supported value for this field.',
    not: 'This value is not allowed here.',
    unevaluatedProperties: 'This setting is not recognized. Remove it or check its spelling for Add to Kiln.',
  };
  const result = [];
  // A display cap must never hide a blocking error behind warning-only annotations.
  const rows = (specific.length ? specific : unions).sort((a, b) =>
    Number(a.parentSchema?.['x-kiln-severity'] === 'warning') - Number(b.parentSchema?.['x-kiln-severity'] === 'warning'));
  for (const row of rows) {
    // A branch of a union may report a type mismatch even though another branch reached a more precise constraint.
    if (row.keyword === 'type' && specific.some(other => other !== row && other.keyword !== 'type' &&
      (row.parentSchema?.['x-kiln-severity'] === 'warning' || other.parentSchema?.['x-kiln-severity'] !== 'warning') &&
      (other.instancePath === row.instancePath || other.instancePath.startsWith(row.instancePath + '/')))) continue;
    const field = row.instancePath.split('/').slice(1).map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'));
    const detail = row.params.missingProperty ?? row.params.additionalProperty ?? row.params.unevaluatedProperty ?? row.propertyName;
    if (typeof detail === 'string') field.push(detail);
    const path = file + (field.length ? ' › ' + field.join(' › ') : '');
    const annotation = row.parentSchema?.['x-kiln-message'];
    const message = typeof annotation === 'string' ? annotation : row.keyword === 'const' ? `Use ${JSON.stringify(row.params.allowedValue)}.`
      : kinds[row.keyword] ?? (row.message ? row.message[0].toUpperCase() + row.message.slice(1) + '.' : 'Check this value.');
    result.push(row.parentSchema?.['x-kiln-severity'] === 'warning' ? warning(path, message) : error(path, message));
    if (result.length === 16) break;
  }
  return result;
}

export function launcherSchemaIssues(pack: Pack, manifest: Pack, validateRegistry?: ValidateFunction, nonIntegerPaths?: Set<string>): Issue[] {
  const issues: Issue[] = [];
  if (!validateLauncherPack.call({ nonIntegerPaths }, pack)) issues.push(...schemaIssues('changes.json', validateLauncherPack.errors));
  if (!validateManifest(manifest)) issues.push(...schemaIssues('kiln.mod.json', validateManifest.errors));
  if (isObject(pack.registry)) {
    if (!validateRegistry) issues.push(error('changes.json › registry', 'Wait for the registry checks to finish before using Add to Kiln.'));
    else if (!validateRegistry.call({ nonIntegerPaths, prefix: '/registry' }, pack.registry)) issues.push(...schemaIssues('changes.json › registry', validateRegistry.errors));
  }
  issues.push(...contentRuleIssues(pack), ...definitionPolicyIssues(pack, manifest));
  return issues;
}

// Content-only rules from kiln-manage/src/lint/rules.rs: Defs::check and refs(no_catalog).
function contentRuleIssues(pack: Pack, relatedPacks: readonly Pack[] = []): Issue[] {
  const issues: Issue[] = [];
  const guids = new Set<string>();
  const ids = new Map<string, string>();
  const names = new Set<string>();
  for (const section of ['items', 'recipes', 'templates', 'sequences', 'buffs', 'perks'] as const) {
    const group = section === 'items' || section === 'recipes' ? section : 'gamedata';
    for (const [index, definition] of definitions(pack, section).entries()) {
      if (!isObject(definition)) continue;
      const path = `changes.json › ${section} › add › ${index}`;
      if (typeof definition.name === 'string') {
        const key = section + ':' + definition.name;
        if (names.has(key)) issues.push(error(path + ' › name', 'This definition name is already used in this section. Choose a different name.'));
        names.add(key);
      }
      if (typeof definition.guid !== 'string') continue;
      const guid = definition.guid.toLowerCase();
      if (guids.has(group + ':' + guid)) {
        issues.push(error(path + ' › guid', 'This GUID is already used by another definition. Choose a new GUID.'));
        continue;
      }
      guids.add(group + ':' + guid);
      const hex = guid.replace(/[{}-]/g, '');
      if (!/^[0-9a-f]{32}$/.test(hex)) continue;
      const bytes = hex.match(/../g)!.map(byte => parseInt(byte, 16));
      let hash = 0x811c9dc5;
      // Guid.ToByteArray() order, then FNV-1a, exactly as Kiln hashes a resource ID.
      for (const i of [3, 2, 1, 0, 5, 4, 7, 6, 8, 9, 10, 11, 12, 13, 14, 15]) hash = Math.imul(hash ^ bytes[i], 0x01000193) >>> 0;
      const key = group + ':' + hash;
      if (ids.has(key) && ids.get(key) !== guid) issues.push(error(path + ' › guid', 'This GUID produces the same game ID as another definition. Choose a new GUID.'));
      ids.set(key, guid);
    }
  }
  if (isObject(pack.creatures) && Array.isArray(pack.creatures.spawnRules)) {
    const variants = new Set([pack, ...relatedPacks].flatMap(doc => isObject(doc.creatures) && Array.isArray(doc.creatures.variants)
      ? doc.creatures.variants.flatMap(value => isObject(value) && typeof value.id === 'string' ? [value.id] : []) : []));
    for (const [index, rule] of pack.creatures.spawnRules.entries()) {
      if (isObject(rule) && typeof rule.with === 'string' && !variants.has(rule.with)) {
        issues.push(error(`changes.json › creatures › spawnRules › ${index} › with`, 'Add a creature variant with this ID, or choose an existing variant ID.'));
      }
    }
  }
  return issues;
}

function normalizeField(section: string, path: string): string {
  const normalized = path.replace(/\[[^\]]*\]/g, '[]');
  return section === 'templates' ? normalized.replace(/^([^.#]+)#\d+(?=\.|\[|$)/, '$1') : normalized;
}
const gameDataNamespace = /^(impactValues|configValues|uiValues|sequences|ImpactConfiguration)\./;
const nativeRuleKeys: Record<string, string[]> = {
  recipes: ['inputs', 'outputs'],
  gear: ['damage', 'armor', 'block', 'levels', 'rolled', 'perks', 'recipe'],
};

function catalogIssues(pack: Pack, catalog: Catalog, relatedPacks: readonly Pack[]): Issue[] {
  if (!catalog.local) return [];
  const issues: Issue[] = [];
  const changes = changesIn(pack);
  const metadataBySection = new Map<string, ReturnType<typeof fieldsFor>>();
  const addedItems = new Set([pack, ...relatedPacks].flatMap(doc => definitions(doc, 'items')).flatMap(item =>
    isObject(item) ? [item.name, item.guid].filter((ref): ref is string => typeof ref === 'string').map(ref => ref.toLowerCase()) : []));
  const refExists = (section: string, ref: string) => !!matchingEntries(catalog, section, ref).length;
  for (const change of changes) {
    if (!isObject(change.body)) continue;
    const { section, body, selector } = change;
    const path = `${section} › ${selector}`;
    const table = catalogSection(section);
    if (change.index === undefined && catalog.sections.has(table) && !(section === 'skills' && selector.startsWith('item:'))) {
      if (!refExists(table, selector) && !(table === 'items' && addedItems.has(selector.toLowerCase()))) {
        issues.push(warning(path, 'No entries match this selector in the loaded catalog.'));
      }
    }
    if (change.index !== undefined && typeof body.base === 'string' && catalog.sections.has(table) && !refExists(table, body.base)) {
      issues.push(warning(path + ' › base', 'This base entry is missing from the loaded catalog.'));
    }
    if (section === 'recipes' && catalog.sections.has('items')) {
      for (const key of ['inputs', 'outputs']) {
        const list = body[key];
        if (!Array.isArray(list)) continue;
        for (const stack of list) {
          if (!isObject(stack) || typeof stack.item !== 'string') continue;
          if (!addedItems.has(stack.item.toLowerCase()) && !refExists('items', stack.item)) {
            issues.push(warning(path + ' › ' + key, `“${stack.item}” is missing from the loaded item catalog.`));
          }
        }
      }
    }
    const stored = change.index === undefined ? body : body.fields;
    if (!isObject(stored)) continue;
    if (!metadataBySection.has(section)) {
      metadataBySection.set(section, fieldsFor(catalog, section).map(field => ({ ...field, path: normalizeField(table, field.path) })));
    }
    const metadata = metadataBySection.get(section)!;
    for (const [key, value] of Object.entries(stored)) {
      const normalized = normalizeField(table, key);
      const field = metadata.find(candidate => candidate.path === normalized);
      if (field?.writable === false) {
        issues.push(error(path + ' › ' + key, 'This field is read-only in Kiln.'));
      } else if (isNumericField(field?.kind) && typeof value === 'string' && !value.startsWith('0x')) {
        issues.push(warning(path + ' › ' + key, 'The catalog describes this field as numeric.'));
      } else if (typeof value === 'string' && field?.enum?.length &&
          !field.enum.some(choice => choice.toLowerCase() === value.replace(/^[+!-]/, '').toLowerCase())) {
        issues.push(warning(path + ' › ' + key, `Unknown value. Try ${field.enum.slice(0, 6).join(', ')}.`));
      } else if (!field && catalog.fields.get(table)?.length && !key.startsWith('@') && key !== 'comment' && !gameDataNamespace.test(key) &&
          !nativeRuleKeys[section]?.includes(key) && !metadata.some(({ path }) =>
            path.startsWith(normalized + '.') || normalized.startsWith(path + '.') ||
            path.startsWith(normalized + '[') || normalized.startsWith(path + '['))) {
        issues.push(warning(path + ' › ' + key, 'This field path is missing from the loaded catalog.'));
      }
    }
  }
  return issues;
}

export function lintPack(pack: Pack, manifest: Pack, catalog: Catalog, validateRegistry?: ValidateFunction,
  { allowEmpty = false, relatedPacks = [] }: { allowEmpty?: boolean; relatedPacks?: readonly Pack[] } = {}): Issue[] {
  const wrongFile = wrongContentMessage(pack);
  if (wrongFile) return [error('changes.json', wrongFile)];
  const issues: Issue[] = [];
  if (!validatePack(pack)) issues.push(...schemaIssues('changes.json', validatePack.errors));
  if (isObject(pack.registry) && validateRegistry && !validateRegistry(pack.registry)) {
    issues.push(...schemaIssues('changes.json › registry', validateRegistry.errors));
  }
  if (!validateManifest(manifest)) issues.push(...schemaIssues('kiln.mod.json', validateManifest.errors));
  if (typeof manifest.id === 'string' && manifest.id.startsWith('native.')) {
    issues.push(error('kiln.mod.json › id', 'Mod IDs starting with “native.” are reserved by Kiln.'));
  }
  if (typeof manifest.id === 'string') {
    const message = safeIdError(manifest.id);
    if (message) issues.push(error('kiln.mod.json › id', message));
  }
  if (typeof manifest.version === 'string') {
    const message = versionError(manifest.version);
    if (message) issues.push(error('kiln.mod.json › version', message));
  }
  if (typeof manifest.apiVersion === 'string' && !validApiVersion(manifest.apiVersion)) {
    issues.push(error('kiln.mod.json › apiVersion', 'Use a Kiln API version or range such as 0.2 or >=0.2 <1.'));
  }
  const content = Object.keys(pack).filter(key => key !== 'format' && key !== 'comment' && !key.startsWith('@'));
  if (!allowEmpty && !content.some(key => !isObject(pack[key]) || Object.keys(pack[key]).length)) {
    issues.push(error('changes.json', 'Add a change before downloading your pack.'));
  }
  for (const key of content) {
    if (!sections.has(key)) issues.push(warning(`changes.json › ${key}`, 'Unknown section. Kiln skips it unless a service registers it.'));
  }
  issues.push(...contentRuleIssues(pack, relatedPacks));
  for (const change of changesIn(pack)) {
    if (!isObject(change.body)) continue;
    const path = `${change.section} › ${change.selector}`;
    if (change.index !== undefined) {
      if (change.section === 'items' && typeof change.body.icon === 'string' && /\.png$/i.test(change.body.icon)) {
        issues.push(warning(path + ' › icon', 'Add this PNG to the downloaded mod folder at the path in your definition.'));
      }
      continue;
    }
    const { maxStackSize, waterCharges, stackSizeMin, stackSizeMax } = change.body;
    if (change.section === 'items' && typeof maxStackSize === 'number' && (!Number.isInteger(maxStackSize) || maxStackSize < 1 || maxStackSize > 65535)) {
      issues.push(error(path + ' › maxStackSize', 'Use a whole number from 1 to 65,535.'));
    }
    if (change.section === 'recipes' && typeof waterCharges === 'number' && (!Number.isInteger(waterCharges) || waterCharges < 0 || waterCharges > 1023)) {
      issues.push(error(path + ' › waterCharges', 'Use a whole number from 0 to 1,023.'));
    }
    if (change.section === 'loot' && typeof stackSizeMin === 'number' && typeof stackSizeMax === 'number' && stackSizeMin > stackSizeMax) {
      issues.push(error(path, 'The minimum stack exceeds the maximum stack.'));
    }
  }
  const balance = balanceEdits(pack);
  const skillRewards = hasSkillRewards(pack);
  if ((balance.length || skillRewards) && typeof manifest.apiVersion === 'string') {
    const minimum = skillRewards ? skillRewardApiPatch : 17;
    const support = apiSupportsPatch(manifest.apiVersion, minimum);
    const subject = skillRewards ? 'Root, well and knowledge rewards' : 'Progression settings';
    if (support === false) issues.push(error('kiln.mod.json › apiVersion', `${subject} need Kiln API 0.2.${minimum} or newer. Update the minimum API in Pack settings.`));
    else if (support === undefined) issues.push(warning('kiln.mod.json › apiVersion', `Check that this API range requires Kiln API 0.2.${minimum} or newer for these changes.`));
  }
  if (Object.hasOwn(pack, 'gearRules') && manifest.boot !== true && manifest.boot !== 'required') {
    issues.push(warning('kiln.mod.json › boot', 'Gear rules need startup rules enabled in Pack settings.'));
  }
  if ((balance.length || skillRewards) && (manifest.side !== 'both' || manifest.clients !== 'mod')) {
    issues.push(warning('kiln.mod.json', 'For multiplayer, install this balance pack on the server and every client. Choose Client and server and Require this mod.'));
  }
  for (const edit of balance) {
    const field = typeof edit.field === 'string' ? balanceFieldFor(edit.field) : undefined;
    const value = isObject(edit.op) && Object.hasOwn(edit.op, 'set') ? edit.op.set : edit.op;
    if (!field || value === undefined || isObject(value)) continue;
    const message = balanceValueError(field, value);
    if (message) issues.push(error('balance › ' + field.label, message));
  }
  issues.push(...definitionPolicyIssues(pack, manifest));
  if (!issues.some(issue => issue.severity === 'error')) issues.push(...catalogIssues(pack, catalog, relatedPacks));
  return [...new Map(issues.map(issue => [issue.severity + issue.path + issue.message, issue])).values()];
}

function definitionPolicyIssues(pack: Pack, manifest: Pack): Issue[] {
  // Staging lints the two files together, so match the effective policy, including defaults.
  const clients = manifest.clients ?? ((manifest.side ?? 'server') === 'server' ? 'none' : 'mod');
  const addsDefinitions = (['items', 'recipes', 'templates', 'sequences', 'buffs', 'perks'] as const)
    .some(section => definitions(pack, section).length > 0);
  return clients === 'none' && addsDefinitions
    ? [error('kiln.mod.json › clients', 'New definitions need Require Kiln or Require this mod in Pack settings.')]
    : [];
}
