import type { ValidateFunction } from 'ajv';
import { strToU8, zipSync } from 'fflate';
import { dropTemplateName, examples, fieldsFor, loadPublicCatalog, matchingEntries, numericResult, readCatalog, readableName, usePublicDropSources, type Catalog, type Entry } from '../../lib/datapack/catalog';
import {
  balanceEdits, categories, catalogSection, changesIn, definitions, fieldDraft, fieldValue, formatJson, initialPack, initialSettings,
  hasSkillRewards, isObject, manifestFor, modId, recommendedFields, isNumericField, putChange, removeChange, scopeFor, starters,
  type Category, type Change, type DraftField, type Mode, type Operation, type Pack, type Settings,
} from '../../lib/datapack/content';
import { jsonLimit, lintPack, parsePack, type Issue } from '../../lib/datapack/lint';
import { launcherDatapack } from '../../lib/datapack/launcher';
import { archiveManifest, exportPackZip, openPackJson, openPackZip, packIconLimit, zipImportLimit, type OpenedPackZip } from '../../lib/datapack/import';
import { clearArchiveDraft, readArchiveDraft, saveArchiveDraft, type ArchiveDraft } from '../../lib/datapack/archive-draft';
import { balanceFieldFor, balanceFields, balanceValueError, type BalanceField } from '../../lib/datapack/balance';
import { element, entryIcon, highlightJson, icon, iconButton } from './datapack-elements';

const storageKey = 'kiln-datapack-generator-v1';
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById('dp-' + id) as T;
const input = (id: string) => byId<HTMLInputElement>(id);
const button = (id: string) => byId<HTMLButtonElement>(id);
const select = (id: string) => byId<HTMLSelectElement>(id);
const glyphs: Partial<Record<Category, string>> = { recipes: 'hammer', loot: 'gem', drops: 'gem', gear: 'sword', items: 'stack', templates: 'paw', balance: 'growth' };
const human = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });
const narrowLayout = window.matchMedia('(max-width: 735px)');

const nameInput = input('name');
const idInput = input('mod-id');
const versionInput = input('version');
const side = select('side');
const clients = select('clients');
const apiVersionInput = input('api-version');
const bootInput = select('boot');
const editor = byId<HTMLTextAreaElement>('json');
const category = select('category');
const selector = input('selector');
const form = byId<HTMLFormElement>('form');
const formError = byId('form-error');
const fields = byId('fields');

let catalog = examples;
let publicCatalog: Catalog | undefined;
let originalManifest: Pack | undefined;
let originalHadGearRules = false;
let archive: {
  pack: OpenedPackZip;
  active: string;
  edits: Map<string, { text: string; parsed: ReturnType<typeof parsePack> }>;
  icon?: File | null;
  sourceToSave?: File;
} | undefined;
let packIcon: File | undefined;
let packIconUrl: string | undefined;
let current: ReturnType<typeof parsePack> = { issues: [] };
let manifest: Pack;
let issues: Issue[] = [];
let previewText = '';
let launcherLink: string | undefined;
let fileTab: 'content' | 'manifest' = 'content';
let editing: Change | undefined;
let mode: 'guided' | 'json' = 'guided';
let guidedSource: string | undefined;
let pendingRefresh: number | undefined;
let catalogRequest = 0;
let iconRequest = 0;
let packImportRequest = 0;
let registryValidator: ValidateFunction | undefined;
let registryStatus: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
let awaitingRegistry = false;

function loadDraft(): { text: string; settings: Settings; manifest?: Pack; hadGearRules?: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (isObject(saved) && typeof saved.text === 'string' && isObject(saved.settings)) {
      const settings = { ...initialSettings };
      const source = saved.settings;
      for (const key of Object.keys(settings) as (keyof Settings)[]) {
        if (typeof source[key] === 'string') settings[key] = source[key];
      }
      return { text: saved.text, settings, manifest: isObject(saved.manifest) ? saved.manifest : undefined, hadGearRules: saved.hadGearRules === true };
    }
  } catch {
    // The generator still works when the browser blocks draft storage.
  }
  return { text: formatJson(initialPack), settings: initialSettings };
}

function saveDraft() {
  if (archive) {
    const working = archive;
    const source = working.sourceToSave;
    working.sourceToSave = undefined;
    if (source) byId('save-status').textContent = 'Saving ZIP in this browser…';
    const edits = new Map([...working.edits].map(([path, edit]) => [path, edit.text]));
    if (editor.value === working.pack.content.get(working.active)?.text) edits.delete(working.active);
    else edits.set(working.active, editor.value);
    const draft = { active: working.active, edits: [...edits], settings: settings(), icon: working.icon };
    void saveArchiveDraft(draft, source).then(() => {
      if (archive === working && !working.sourceToSave) byId('save-status').textContent = 'Saved in this browser';
    }, () => {
      if (source) working.sourceToSave = source;
      if (archive === working) byId('save-status').textContent = 'Browser storage failed. Download the ZIP to keep your edits.';
    });
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify({ text: editor.value, settings: settings(), manifest: originalManifest, hadGearRules: originalHadGearRules }));
    byId('save-status').textContent = 'Saved in this browser';
  } catch {
    byId('save-status').textContent = 'Draft could not be saved';
  }
}

function settings(): Settings {
  return { name: nameInput.value, id: idInput.value, version: versionInput.value, side: side.value, clients: clients.value, apiVersion: apiVersionInput.value, boot: bootInput.value };
}

function applySettings(value: Settings) {
  nameInput.value = value.name;
  idInput.value = value.id;
  versionInput.value = value.version;
  side.value = value.side;
  clients.value = value.clients;
  apiVersionInput.value = value.apiVersion;
  bootInput.value = value.boot;
}

function contentPath(path = archive?.active) {
  return path && archive ? path.slice(archive.pack.manifestPath.lastIndexOf('/') + 1) : 'content/changes.json';
}

function editablePacks(): Pack[] {
  const working = archive;
  if (!working) return current.pack ? [current.pack] : [];
  return [...working.pack.content].flatMap(([path, file]) => {
    const pack = (working.edits.get(path) ?? file).parsed?.pack;
    return pack ? [pack] : [];
  });
}

function announce(message: string) {
  byId('feedback').textContent = message;
}

function currentMode(): Mode {
  return category.value as Mode;
}

function chosenField(path: string) {
  return fieldsFor(catalog, scopeFor(currentMode())).find(field => field.path === path);
}

function addField(initial: DraftField = { path: '', op: 'set', value: '' }): HTMLSelectElement {
  const row = element('div', 'dp-field-row');
  const fieldLabel = element('label', undefined, 'What should change?');
  const choice = element('select');
  choice.dataset.fieldChoice = '';
  const options = fieldsFor(catalog, scopeFor(currentMode())).filter(field => field.writable !== false);
  options.sort((a, b) => Number(Boolean(b.label)) - Number(Boolean(a.label)) || (a.label ?? a.path).localeCompare(b.label ?? b.path));
  const empty = element('option', undefined, 'Choose a setting');
  empty.value = '';
  const other = element('option', undefined, 'Custom field path');
  other.value = 'custom';
  choice.append(empty, ...options.map(field => {
    const option = element('option', undefined, field.label ?? readableName(field.path));
    option.value = field.path;
    return option;
  }), other);
  const path = element('input');
  path.dataset.fieldPath = '';
  path.setAttribute('aria-label', 'Custom field path');
  path.placeholder = 'Kiln field path';
  path.autocomplete = 'off';
  path.value = initial.path;
  choice.value = options.some(field => field.path === initial.path) ? initial.path : initial.path ? 'custom' : '';
  path.hidden = choice.value !== 'custom';
  fieldLabel.append(choice, path);
  const operationLabel = element('label', undefined, 'How should it change?');
  const operation = element('select');
  operation.dataset.fieldOperation = '';
  for (const [key, label] of [['set', 'Set to'], ['mul', 'Multiply by'], ['add', 'Add an amount'], ['reset', 'Restore default'], ['json', 'Custom JSON value']]) {
    const option = element('option', undefined, label);
    option.value = key;
    operation.append(option);
  }
  operation.value = initial.op;
  operationLabel.append(operation);
  const valueLabel = element('label');
  const valueTitle = document.createTextNode('Value');
  const value = element('input');
  value.autocomplete = 'off';
  value.dataset.fieldValue = '';
  value.value = initial.value;
  const valueChoice = element('select');
  valueChoice.dataset.fieldEnum = '';
  valueChoice.setAttribute('aria-label', 'Value');
  const guidance = element('small', 'dp-field-help');
  valueLabel.append(valueTitle, value, valueChoice);
  const remove = iconButton('Remove field', 'close');
  remove.addEventListener('click', () => {
    if (fields.children.length > 1) {
      row.remove();
      button('add-field').focus();
    } else {
      path.value = value.value = valueChoice.value = choice.value = '';
      path.hidden = true;
      operation.value = 'set';
      updateControls();
      choice.focus();
    }
  });
  const updateControls = () => {
    const field = chosenField(path.value.trim());
    const choices = field?.enum ?? (['bool', 'boolean'].includes(field?.kind ?? '') ? ['true', 'false'] : []);
    const hasChoices = operation.value === 'set' && choices.length > 0;
    const disabled = operation.value === 'reset';
    valueTitle.data = operation.value === 'mul' ? 'Multiplier' : operation.value === 'add' ? 'Amount to add' : 'Value';
    value.setAttribute('aria-label', valueTitle.data);
    valueLabel.hidden = disabled;
    value.disabled = disabled || hasChoices;
    value.hidden = disabled || hasChoices;
    valueChoice.hidden = !hasChoices;
    const chosen = choices.find(choice => choice.toLowerCase() === value.value.toLowerCase());
    const prompt = element('option', undefined, 'Choose a value');
    prompt.value = '';
    valueChoice.replaceChildren(prompt, ...(hasChoices ? choices : []).map(choice => {
      const option = element('option', undefined, choice === 'true' ? 'On' : choice === 'false' ? 'Off' : choice);
      option.value = choice;
      return option;
    }));
    if (chosen) valueChoice.value = chosen;
    value.placeholder = operation.value === 'json' ? 'Enter JSON' : field?.example ? 'e.g. ' + field.example : 'Enter a value';
    value.inputMode = ['mul', 'add'].includes(operation.value) || isNumericField(field?.kind) ? 'decimal' : 'text';
    guidance.textContent = disabled ? 'Use the game’s default value.'
      : operation.value === 'mul' ? '2 doubles the current value. 0.5 halves it.'
      : operation.value === 'add' ? 'Use a negative number to make it smaller.' : '';
    guidance.hidden = !guidance.textContent;
  };
  valueChoice.addEventListener('change', () => { value.value = valueChoice.value; });
  path.addEventListener('input', updateControls);
  choice.addEventListener('change', () => {
    path.hidden = choice.value !== 'custom';
    path.value = path.hidden ? choice.value : '';
    const field = chosenField(path.value);
    value.value = '';
    if (field?.operation) operation.value = field.operation;
    else operation.value = 'set';
    updateControls();
    if (!path.hidden) path.focus();
  });
  operation.addEventListener('change', updateControls);
  row.append(fieldLabel, operationLabel, valueLabel, remove, guidance);
  fields.append(row);
  updateControls();
  return choice;
}

const recipeSlots = { input: 'ingredient', output: 'result' } as const;
type RecipeSlot = keyof typeof recipeSlots;
const recipeSlotKeys = ['input', 'output'] as const;

function recipeItems(): Entry[] {
  const added = editablePacks().flatMap(pack => definitions(pack, 'items')).filter(isObject).flatMap(item =>
    typeof item.name === 'string' ? [{ key: item.name, displayName: String(item.displayName ?? item.name), kind: 'Custom items', named: true }] : []);
  return [...added, ...(catalog.sections.get('items') ?? [])];
}

function renderRecipeSlots() {
  const rows = recipeItems();
  for (const slot of recipeSlotKeys) {
    const key = input('recipe-' + slot).value;
    const choice = button('browse-recipe-' + slot);
    const row = key ? rows.find(row => row.key === key) ?? matchingEntries(catalog, 'items', key)[0] : undefined;
    const name = row?.displayName ?? (key ? readableName(key) : '');
    const action = `Choose ${recipeSlots[slot]}`;
    choice.replaceChildren(icon(name ? 'edit' : 'search', 15), element('span', undefined, name || action));
    choice.setAttribute('aria-label', name ? `Change ${recipeSlots[slot]} · ${name}` : action);
    choice.setAttribute('aria-pressed', String(stackTarget === slot));
  }
}

function configureForm() {
  const mode = currentMode();
  const scope = scopeFor(mode);
  const clone = mode === 'new-item' || mode === 'new-recipe';
  const target = selector.value.trim();
  const balance = mode === 'balance' ? balanceFieldFor(target) : undefined;
  form.hidden = !target;
  byId('edit-empty').hidden = !form.hidden;
  byId('edit-empty').textContent = mode === 'balance' ? 'Choose a progression or balance setting.'
    : bulkScope[mode] ? 'Choose one entry from the catalog, or use the button above the results to change them all.'
    : 'Choose an entry from the catalog to get started.';
  byId('definition-label').textContent = mode === 'new-recipe' ? 'Name your recipe' : 'Name your item';
  byId('definition').hidden = !clone;
  byId('recipe-stacks').hidden = mode !== 'new-recipe';
  byId('fields-wrap').hidden = clone;
  byId('clone-hint').hidden = mode === 'new-recipe';
  byId('balance-help').hidden = !balance;
  byId('balance-description').textContent = balance?.description ?? '';
  button('add-field').hidden = mode === 'balance';
  const picked = byId('picked');
  const entry = mode === 'new-recipe'
    ? catalogRows(mode).find(row => row.key === target)
    : target && target !== '*' && !balance ? matchingEntries(catalog, catalogSection(scope), target)[0] : undefined;
  const label = balance?.label ?? entry?.displayName ?? (target === '*' ? bulkScope[mode]?.title ?? 'All ' + categories[scope].toLowerCase() : target);
  picked.hidden = !label;
  picked.replaceChildren();
  if (label) {
    const labels = element('div');
    labels.append(element('strong', undefined, label));
    const detail = target === '*' ? 'This change affects the entire category.' : balance ? 'balance.' + balance.path : entry?.maxStack !== undefined ? 'Current stack size ' + human.format(entry.maxStack) : entry?.kind ? readableName(entry.kind) : '';
    if (entry?.variant || detail) labels.append(element('small', undefined, [detail, entry?.variant && `Variant ${entry.variant}`].filter(Boolean).join(' · ')));
    if (entry?.dropSources?.length) {
      const sources = element('details', 'dp-drop-sources');
      const count = entry.dropSources.length;
      const summary = element('summary', undefined, count + (count === 1 ? ' linked template' : ' linked templates'));
      const list = element('ul');
      for (const source of entry.dropSources) {
        const row = element('li', undefined, dropTemplateName(source));
        row.title = source;
        list.append(row);
      }
      sources.append(summary, list);
      labels.append(sources);
    }
    picked.append(entryIcon(entry, glyphs[scope] ?? 'box'), labels);
  }
  for (const tab of categoryButtons) tab.setAttribute('aria-pressed', String(tab.dataset.category === mode));
  const extra = moreOptions.find(option => option.dataset.moreCategory === mode);
  for (const option of moreOptions) option.setAttribute('aria-pressed', String(option === extra));
  moreTrigger.dataset.current = String(!!extra);
  const moreLabel = extra?.querySelector('span')?.textContent;
  byId('more-label').textContent = moreLabel ?? 'More';
  moreTrigger.setAttribute('aria-label', moreLabel ? `More categories · ${moreLabel}` : 'More categories');
  if (mode === 'new-recipe') renderRecipeSlots();
  renderLibrary();
}

function addBalanceValue(field: BalanceField, value?: DraftField) {
  const label = element('label', 'dp-balance-value', field.kind === 'bool' ? 'Setting' : 'New value');
  let control: HTMLInputElement | HTMLSelectElement;
  if (field.kind === 'bool') {
    const select = element('select');
    for (const [key, title] of [['', 'Choose On or Off'], ['true', 'On'], ['false', 'Off']]) {
      const option = element('option', undefined, title);
      option.value = key;
      select.append(option);
    }
    control = select;
  } else {
    const input = element('input');
    input.type = 'number';
    input.step = field.kind === 'int' ? '1' : 'any';
    if (field.min !== undefined) input.min = String(field.min);
    if (field.max !== undefined) input.max = String(field.max);
    if (field.path === 'skillPointsPerLevel') input.placeholder = 'e.g. 4';
    control = input;
  }
  control.id = 'dp-balance-value';
  control.value = value?.value ?? '';
  label.append(control);
  if (field.min !== undefined && field.max !== undefined) {
    label.append(element('small', 'dp-hint', `Allowed range ${human.format(field.min)}–${human.format(field.max)}`));
  }
  fields.append(label);
}

function makeDraft(next: Mode, target = '', draftFields: readonly DraftField[] = [], original?: Change) {
  editing = original;
  category.value = next;
  selector.value = target || (next === 'new-recipe' ? 'hand' : '');
  fields.replaceChildren();
  if (next === 'balance') {
    const field = balanceFieldFor(target);
    if (field) addBalanceValue(field, draftFields[0]);
  } else if (draftFields.length) draftFields.forEach(addField);
  else addField();
  input('definition-display').value = '';
  input('recipe-input').value = '';
  input('recipe-output').value = '';
  input('recipe-input-count').value = '1';
  input('recipe-output-count').value = '1';
  byId('form-title').textContent = original ? 'Edit change' : next === 'balance' ? 'Edit a setting' : 'Make a change';
  byId('submit-label').textContent = original ? 'Save change' : 'Add change';
  button('cancel-edit').hidden = !original;
  formError.textContent = '';
  configureForm();
}

function starterDraft(starter: (typeof starters)[number], focus: boolean) {
  if (!switchMode('guided')) return;
  stackTarget = undefined;
  makeDraft(starter.category, starter.selector, starter.fields);
  resetLibrary();
  if (focus) {
    fields.querySelector<HTMLElement>('[data-field-value]')?.focus();
    announce(starter.title + ' loaded into the editor');
  }
}

const categoryButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-category]'));
const more = byId('more');
const moreTrigger = button('category-more');
const moreChoices = byId('more-choices');
const moreOptions = Array.from(moreChoices.querySelectorAll<HTMLButtonElement>('button[data-more-category]'));
const queryInput = input('browse-query');
const kindSelect = select('browse-kind');
const sortSelect = select('browse-sort');
const pageSize = 20;
let page = 0;
let libraryLoading = true;
let libraryError = false;
let stackTarget: RecipeSlot | undefined;
const pageLabel = new Intl.NumberFormat();
const typeOrder = ['Materials', 'Weapons', 'Equipment', 'Tools', 'Consumables', 'Ammunition', 'BuildTools'];
const bulkScope: Partial<Record<Mode, { title: string; action: string }>> = {
  items: { title: 'All items', action: 'Change all items' },
  recipes: { title: 'All recipes', action: 'Change all recipes' },
  loot: { title: 'All random loot', action: 'Change all random loot' },
  drops: { title: 'All drop tables', action: 'Change all drop tables' },
  gear: { title: 'All gear', action: 'Change all gear' },
  buffs: { title: 'All buffs', action: 'Change all buffs' },
  perks: { title: 'All perks', action: 'Change all perks' },
  skills: { title: 'All skills', action: 'Change all skills' },
  arsenals: { title: 'All arsenals', action: 'Change all arsenals' },
  sequences: { title: 'All sequences', action: 'Change all sequences' },
  itemdata: { title: 'All item data', action: 'Change all item data' },
};
const browseCopy: Partial<Record<Mode, [string, string]>> = {
  items: ['Browse items', 'Pick an item to edit its stats.'],
  recipes: ['Browse recipes', 'Pick an existing recipe to change its ingredients, output, or crafting time.'],
  loot: ['Browse random loot', 'Pick an item to change its stacks in random loot.'],
  drops: ['Browse drop tables', 'Find a table by the enemies, containers, or plants that use it.'],
  templates: ['Browse creatures', 'Pick a creature to adjust its template.'],
  balance: ['Progression & balance', 'For example: 2 skill points per Shroud Root, 4 per Elixir Well, and 3 per level-up. Root and well rewards need Kiln 32.10 or newer.'],
  'new-item': ['Choose a base item', 'Your new item inherits the base item’s behavior, stats, and look.'],
  'new-recipe': ['Choose a crafting station', 'Craft by hand or use an existing workshop or recipe’s station.'],
};
const creatureGroups = { Animal: 'Animals', Animal_Enemy: 'Creatures', Npc: 'NPCs', Npc_Townsfolk: 'Townsfolk' };
const linkedDrops = '@linked';
const browserGlyph = (scope: Category) => glyphs[scope] ?? 'box';

function groupFor(row: Entry, scope: Category) {
  if (scope === 'recipes' && row.workshopName) return readableName(row.workshopName.replace(/^Craftingstation_?/i, ''));
  if (scope === 'templates') {
    if (row.name?.startsWith('Enemy_')) return 'Enemies';
    return creatureGroups[row.kind as keyof typeof creatureGroups] ?? (row.kind ? readableName(row.kind) : '');
  }
  return row.kind ? readableName(row.kind) : '';
}

function catalogRows(mode: Mode): Entry[] {
  if (stackTarget) return recipeItems();
  if (mode === 'balance') return balanceFields.map(field => ({ key: field.path, id: 'balance.' + field.path, displayName: field.label, kind: field.group }));
  if (mode === 'new-recipe') {
    const hand = { key: 'hand', displayName: 'Hand crafting', kind: 'Hand crafting' };
    return [hand, ...(catalog.sections.get('workshops') ?? []).filter(entry => entry.id).map(entry => ({
      ...entry, key: entry.id!, displayName: entry.displayName.replace(/^Craftingstation\s*/i, '') || entry.displayName, kind: 'Workshop',
    })), ...(catalog.sections.get('recipes') ?? []).map(entry => ({ ...entry, kind: 'Existing recipe' }))];
  }
  const rows = catalog.sections.get(catalogSection(scopeFor(mode))) ?? [];
  if (mode === 'templates') return rows.filter(row => /^(?:animal_|enemy_|npc_)/i.test(row.name ?? '') || /^(?:Animal|Npc)/.test(row.kind ?? ''));
  return rows;
}

function currentRows() {
  const mode = currentMode();
  const scope = stackTarget ? 'items' : scopeFor(mode);
  const rows = catalogRows(mode);
  const kind = kindSelect.value;
  const tokens = queryInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = rows.filter(row => {
    if (kind === linkedDrops ? !row.dropSources?.length : kind && groupFor(row, mode === 'new-recipe' ? 'items' : scope) !== kind) return false;
    const sources = row.dropSources?.map(name => name + ' ' + dropTemplateName(name)).join(' ') ?? '';
    const searchable = [row.displayName, row.name, row.key, row.id, row.guid, sources].join(' ').toLowerCase();
    return tokens.every(token => searchable.includes(token));
  });
  if (mode !== 'balance') {
    const preferNamed = sortSelect.value === 'game';
    const direction = sortSelect.value === 'desc' ? -1 : 1;
    list.sort((a, b) => {
      const named = preferNamed ? Number(Boolean(b.named)) - Number(Boolean(a.named)) : 0;
      const aName = a.displayName.replace(/^[^\p{L}\p{N}]+/u, '');
      const bName = b.displayName.replace(/^[^\p{L}\p{N}]+/u, '');
      return named || direction * (aName.localeCompare(bName, undefined, { numeric: true }) || a.key.localeCompare(b.key));
    });
  }
  return list;
}

function populateKinds() {
  const mode = currentMode();
  const scope = stackTarget || mode === 'new-recipe' ? 'items' : scopeFor(mode);
  const groups = new Set(catalogRows(mode).map(row => groupFor(row, scope)).filter(Boolean));
  const existing = kindSelect.value;
  const preferred = (key: string) => typeOrder.includes(key) ? typeOrder.indexOf(key) : typeOrder.length;
  const sorted = [...groups].sort((a, b) => preferred(a) - preferred(b) || a.localeCompare(b));
  const all = element('option', undefined, scope === 'balance' ? 'All settings' : scope === 'drops' ? 'All tables' : 'All types');
  all.value = '';
  const linked = element('option', undefined, 'Linked to a template');
  linked.value = linkedDrops;
  const hasLinked = scope === 'drops' && catalogRows(mode).some(row => row.dropSources?.length);
  kindSelect.replaceChildren(all, ...(hasLinked ? [linked] : []), ...sorted.map(kind => {
    const option = element('option', undefined, kind);
    option.value = kind;
    return option;
  }));
  if (groups.has(existing) || hasLinked && existing === linkedDrops) kindSelect.value = existing;
  kindSelect.disabled = !groups.size;
}

function renderLibrary() {
  const mode = currentMode();
  const scope = stackTarget ? 'items' : scopeFor(mode);
  const [title, description] = stackTarget
    ? [stackTarget === 'input' ? 'Choose an ingredient' : 'Choose a result', 'Browse or filter by item name.']
    : browseCopy[mode] ?? ['Browse ' + categories[scope].toLowerCase(), 'Choose a game entry to change.'];
  byId('library-title').textContent = title;
  byId('library-caption').textContent = description;
  const scopeAction = button('library-scope');
  const bulk = bulkScope[mode];
  scopeAction.hidden = !stackTarget && !bulk;
  scopeAction.textContent = stackTarget ? 'Back to stations' : bulk?.action ?? '';
  if (!stackTarget && bulk) scopeAction.setAttribute('aria-pressed', String(selector.value === '*'));
  else scopeAction.removeAttribute('aria-pressed');
  const list = currentRows();
  const last = Math.max(0, Math.ceil(list.length / pageSize) - 1);
  page = Math.min(last, page);
  const start = page * pageSize;
  const grid = byId('browse-grid');
  grid.classList.toggle('dp-settings-grid', scope === 'balance');
  sortSelect.parentElement!.hidden = scope === 'balance';
  byId('library-total').textContent = libraryLoading && scope !== 'balance' ? 'Loading catalog…'
    : pageLabel.format(list.length) + (scope === 'balance' ? ' settings' : scope === 'drops' ? (list.length === 1 ? ' table' : ' tables') : list.length === 1 ? ' entry' : ' entries');
  byId('browse-pages').hidden = last === 0;
  button('browse-prev').disabled = page === 0;
  button('browse-next').disabled = page >= last;
  byId('browse-page').textContent = pageLabel.format(start + 1) + '–' + pageLabel.format(Math.min(start + pageSize, list.length)) + ' of ' + pageLabel.format(list.length);
  const cards = list.slice(start, start + pageSize).map(row => {
    const li = element('li');
    const card = element('button', 'dp-browse-card');
    card.type = 'button';
    card.dataset.entry = row.key;
    card.title = row.key;
    card.setAttribute('aria-pressed', String((stackTarget ? input('recipe-' + stackTarget).value : selector.value) === row.key));
    const title = element('strong', undefined, row.displayName);
    const group = groupFor(row, mode === 'new-recipe' ? 'items' : scope);
    const count = row.dropSources?.length ?? 0;
    const detail = scope === 'drops' && count > 1 ? group + ' · ' + count + ' linked templates' : scope === 'items' && row.tier !== undefined && group ? group + ' · Tier ' + row.tier : group || (row.key !== row.displayName ? row.key : '');
    const labels = element('span', 'dp-browse-label');
    labels.append(title);
    if (detail) labels.append(element('small', undefined, detail));
    if (row.variant) labels.append(element('small', undefined, `Variant ${row.variant}`));
    card.append(entryIcon(row, browserGlyph(scope)), labels);
    card.addEventListener('click', () => chooseEntry(row));
    li.append(card);
    return li;
  });
  if (!cards.length || libraryError && scope !== 'balance') {
    const message = libraryError && scope !== 'balance' ? 'The public catalog could not be loaded. Reload the page to retry, or open a local catalog below.'
      : libraryLoading ? 'Loading game entries…' : 'No entries match these filters.';
    cards.push(element('li', 'dp-library-message', message));
  }
  grid.replaceChildren(...cards);
}

function resetLibrary() {
  page = 0;
  queryInput.value = '';
  kindSelect.value = '';
  sortSelect.value = 'game';
  populateKinds();
  if (currentMode() === 'drops' && kindSelect.querySelector('option[value="@linked"]')) kindSelect.value = linkedDrops;
  renderLibrary();
}

function selectMode(next: Mode) {
  if (!switchMode('guided')) return;
  stackTarget = undefined;
  makeDraft(next);
  resetLibrary();
}

function chooseEntry(row: Entry) {
  if (stackTarget) {
    const slot = stackTarget;
    stackTarget = undefined;
    input('recipe-' + slot).value = row.key;
    renderRecipeSlots();
    resetLibrary();
    button('browse-recipe-' + slot).focus();
    return;
  }
  if (currentMode() === 'new-recipe' || currentMode() === 'new-item') {
    selector.value = row.key;
    configureForm();
  } else {
    const previous = current.pack ? changesIn(current.pack).find(change => change.section === currentMode() && change.selector === row.key &&
      (change.index === undefined || change.section === 'balance')) : undefined;
    if (previous) {
      editChange(previous);
      return;
    }
    const first = currentMode() === 'balance' ? undefined : recommendedFields[scopeFor(currentMode())][0];
    const drafts = first ? [{ path: first.path, op: first.operation ?? 'set', value: '' } as DraftField] : [];
    makeDraft(currentMode(), row.key, drafts);
  }
  focusChangeEditor();
}

function focusChangeEditor() {
  if (narrowLayout.matches) byId('form-title').scrollIntoView({ block: 'start', behavior: 'instant' });
  form.querySelector<HTMLElement>('#dp-balance-value, [data-field-choice], #dp-definition-display')?.focus({ preventScroll: narrowLayout.matches });
}

for (const tab of categoryButtons) tab.addEventListener('click', () => selectMode(tab.dataset.category as Mode));
function positionMoreChoices() {
  const padding = 10;
  const gap = 6;
  const anchor = moreTrigger.getBoundingClientRect();
  const maxLeft = document.documentElement.clientWidth - moreChoices.offsetWidth - padding;
  const below = window.innerHeight - anchor.bottom - gap - padding;
  const above = anchor.top - gap - padding;
  const opensAbove = below < Math.min(moreChoices.scrollHeight, 340) && above > below;
  moreChoices.dataset.placement = opensAbove ? 'above' : 'below';
  moreChoices.style.left = Math.max(padding, Math.min(anchor.left, maxLeft)) - anchor.left + 'px';
  moreChoices.style.maxHeight = Math.max(44, opensAbove ? above : below) + 'px';
}

function closeMoreChoices(returnFocus = false) {
  if (moreChoices.hidden) return;
  moreChoices.hidden = true;
  moreTrigger.setAttribute('aria-expanded', 'false');
  if (returnFocus) moreTrigger.focus();
}

function openMoreChoices(edge?: 'first' | 'last') {
  moreChoices.hidden = false;
  moreTrigger.setAttribute('aria-expanded', 'true');
  positionMoreChoices();
  const selected = moreOptions.find(option => option.getAttribute('aria-pressed') === 'true');
  const focus = edge === 'last' ? moreOptions.at(-1) : edge === 'first' ? moreOptions[0] : selected ?? moreOptions[0];
  focus?.focus({ preventScroll: true });
  focus?.scrollIntoView({ block: 'nearest' });
}

moreTrigger.addEventListener('click', () => {
  if (moreChoices.hidden) openMoreChoices();
  else closeMoreChoices();
});
more.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !moreChoices.hidden) {
    event.preventDefault();
    closeMoreChoices(true);
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  if (moreChoices.hidden) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    openMoreChoices(event.key === 'ArrowUp' ? 'last' : 'first');
    return;
  }
  event.preventDefault();
  const current = moreOptions.indexOf(document.activeElement as HTMLButtonElement);
  const last = moreOptions.length - 1;
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? last
    : event.key === 'ArrowUp' ? (current <= 0 ? last : current - 1) : (current >= last ? 0 : current + 1);
  moreOptions[index]?.focus();
});
more.addEventListener('focusout', event => {
  if (event.relatedTarget && !more.contains(event.relatedTarget as Node)) closeMoreChoices();
});
document.addEventListener('pointerdown', event => {
  if (!more.contains(event.target as Node)) closeMoreChoices();
});
window.addEventListener('resize', () => {
  if (!moreChoices.hidden) positionMoreChoices();
});
for (const option of moreOptions) {
  option.addEventListener('click', () => {
    selectMode(option.dataset.moreCategory as Mode);
    closeMoreChoices(true);
  });
}
for (const filter of [queryInput, kindSelect, sortSelect]) filter.addEventListener('input', () => {
  page = 0;
  renderLibrary();
});
button('browse-prev').addEventListener('click', () => { page--; renderLibrary(); });
button('browse-next').addEventListener('click', () => { page++; renderLibrary(); });
button('library-scope').addEventListener('click', () => {
  if (stackTarget) {
    const slot = stackTarget;
    stackTarget = undefined;
    renderRecipeSlots();
    resetLibrary();
    button('browse-recipe-' + slot).focus();
    return;
  }
  const scope = bulkScope[currentMode()];
  if (scope) chooseEntry({ key: '*', displayName: scope.title });
});
for (const slot of recipeSlotKeys) {
  button('browse-recipe-' + slot).addEventListener('click', () => {
    stackTarget = slot;
    renderRecipeSlots();
    resetLibrary();
    queryInput.focus();
  });
}

function readFields(): Pack {
  const result: Pack = Object.create(null);
  for (const row of fields.querySelectorAll('.dp-field-row')) {
    const pathInput = row.querySelector<HTMLInputElement>('[data-field-path]')!;
    const valueInput = row.querySelector<HTMLInputElement>('[data-field-value]')!;
    const path = pathInput.value.trim();
    if (!path) throw new Error('Choose a setting to change.');
    if (Object.hasOwn(result, path)) throw new Error(`The field “${path}” appears twice.`);
    const op = row.querySelector<HTMLSelectElement>('[data-field-operation]')!.value as Operation;
    try {
      result[path] = fieldValue({ path, op, value: valueInput.value }, chosenField(path));
    } catch (error) {
      throw new Error(`${chosenField(path)?.label ?? readableName(path)} · ${(error as Error).message}`);
    }
  }
  return result;
}

function buildChange(pack: Pack): Change {
  const mode = currentMode();
  const section = scopeFor(mode);
  const target = selector.value.trim();
  if (!target) throw new Error(mode === 'new-recipe' ? 'Choose where the recipe is crafted.' : 'Choose an entry from the catalog.');
  if (mode === 'balance') {
    const field = balanceFieldFor(target);
    if (!field) throw new Error('Choose a balance setting from the list.');
    const input = byId<HTMLInputElement | HTMLSelectElement>('balance-value');
    const value = field.kind === 'bool' ? input.value === '' ? null : input.value === 'true'
      : input.value === '' ? null : Number(input.value);
    const message = balanceValueError(field, value);
    if (message) throw new Error(message);
    return { section, selector: target, body: value, index: editing?.index };
  }
  if (mode !== 'new-item' && mode !== 'new-recipe') {
    if (target === 'add') throw new Error('Choose a game entry for this rule. “add” is reserved for new definitions.');
    return { section, selector: target, body: readFields() };
  }

  const displayName = input('definition-display').value.trim();
  if (!displayName) throw new Error(mode === 'new-item' ? 'Give the new item a name.' : 'Give the new recipe a name.');
  const previous = editing && isObject(editing.body) ? editing.body : {};
  const guid = typeof previous.guid === 'string' ? previous.guid : crypto.randomUUID();
  const name = typeof previous.name === 'string' ? previous.name : `pack_${modId(displayName) || 'entry'}_${guid.slice(0, 8)}`;
  const body: Pack = { ...previous, guid, name, displayName };
  if (mode === 'new-item') {
    body.base = target;
  } else {
    body.station = target;
    const stack = (slot: RecipeSlot) => {
      const entry = input('recipe-' + slot).value.trim();
      const count = input('recipe-' + slot + '-count').valueAsNumber;
      if (!entry) throw new Error(`Choose a recipe ${recipeSlots[slot]}.`);
      if (!Number.isInteger(count) || count < 1 || count > 65535) throw new Error(`Enter a whole amount from 1 to 65,535 for the ${recipeSlots[slot]}.`);
      return [{ item: entry, count }];
    };
    body.inputs = stack('input');
    body.outputs = stack('output');
  }
  return { section, selector: displayName, body, index: editing?.index ?? definitions(pack, section).length };
}

function writePack(pack: Pack) {
  editor.value = formatJson(pack);
  refresh();
}

function editChange(change: Change) {
  if (mode === 'json' && !switchMode('guided')) return;
  const categoryChanged = currentMode() !== change.section;
  stackTarget = undefined;
  if (change.section === 'balance') {
    if (!balanceFieldFor(change.selector) || !['number', 'boolean'].includes(typeof change.body)) {
      switchMode('json');
      editor.focus();
      return;
    }
    makeDraft('balance', change.selector, [fieldDraft(change.selector, change.body)], change);
    if (categoryChanged) resetLibrary();
    focusChangeEditor();
    return;
  }
  if (!isObject(change.body)) {
    switchMode('json');
    editor.focus();
    return;
  }
  if (change.index === undefined) {
    makeDraft(change.section, change.selector, Object.entries(change.body).map(([path, value]) => fieldDraft(path, value)), change);
  } else {
    const body = change.body;
    const simpleStack = (value: unknown): { item: string; count: number } | undefined => {
      if (!Array.isArray(value) || value.length !== 1) return;
      const row = value[0];
      if (isObject(row) && Object.keys(row).length === 2 && typeof row.item === 'string' && typeof row.count === 'number') {
        return { item: row.item, count: row.count };
      }
    };
    const ingredient = simpleStack(body.inputs);
    const result = simpleStack(body.outputs);
    if (!(change.section === 'items' && typeof body.base === 'string') &&
        !(change.section === 'recipes' && ingredient && result && typeof body.station === 'string')) {
      switchMode('json');
      editor.focus();
      return;
    }
    const item = change.section === 'items';
    makeDraft(item ? 'new-item' : 'new-recipe', String(item ? body.base : body.station), [], change);
    input('definition-display').value = String(body.displayName ?? body.name ?? '');
    if (!item && ingredient && result) {
      input('recipe-input').value = ingredient.item;
      input('recipe-input-count').value = String(ingredient.count);
      input('recipe-output').value = result.item;
      input('recipe-output-count').value = String(result.count);
      renderRecipeSlots();
    }
  }
  if (categoryChanged || currentMode() !== change.section) resetLibrary();
  focusChangeEditor();
}

function changeDescription(change: Change, matches: ReturnType<typeof matchingEntries>): string {
  if (change.section === 'balance') return (typeof change.body === 'number' ? human.format(change.body) + ' · ' : typeof change.body === 'boolean' ? (change.body ? 'On · ' : 'Off · ') : '') + 'Requires restart';
  if (change.index !== undefined) return change.section === 'items' ? 'New item' : change.section === 'recipes' ? 'New recipe' : 'New ' + categories[change.section].toLowerCase() + ' entry';
  const description: string[] = [categories[change.section]];
  if ((catalog.local || catalog.source) && matches.length) {
    if (isObject(change.body) && Object.hasOwn(change.body, '@where')) {
      description.push(human.format(matches.length) + ' before filters');
    } else {
      description.push(human.format(matches.length) + (matches.length === 1 ? ' match' : ' matches'));
      if (matches.length === 1 && isObject(change.body)) {
        const entry = matches[0];
        const stack = entry.maxStack;
        const operation = change.body.maxStackSize ?? change.body.maxStack;
        if (stack !== undefined && operation !== undefined) {
          const result = numericResult(stack, operation);
          if (result !== undefined && Number.isInteger(result) && result >= 1 && result <= 65535) {
            description.push(human.format(stack) + ' → ' + human.format(result) + ' per stack');
          }
        } else if (change.section === 'recipes' && entry.outputs?.length === 1 && isObject(change.body.outputs)) {
          const count = entry.outputs[0].count;
          const result = numericResult(count, change.body.outputs);
          if (result !== undefined && Number.isInteger(result) && result > 0) {
            description.push(human.format(count) + ' → ' + human.format(result) + ' per craft');
          }
        }
      }
    }
  }
  return description.join(' · ');
}

function renderChanges() {
  const list = byId('changes');
  const rows = current.pack ? changesIn(current.pack) : [];
  const source = editor.value;
  byId('change-count').textContent = String(rows.length);
  if (!rows.length) {
    const extra = current.pack && Object.keys(current.pack).some(key => !['format', 'comment'].includes(key));
    list.replaceChildren(element('li', 'dp-hint', extra ? 'Open JSON to see the other changes in this pack.' : 'Your saved changes will appear here.'));
    return;
  }
  list.replaceChildren(...rows.map(change => {
    const row = element('li', 'dp-change');
    const balance = change.section === 'balance' ? balanceFieldFor(change.selector) : undefined;
    const base = change.index !== undefined && isObject(change.body) ? String(change.body.base ?? '') : change.selector;
    const matches = base ? matchingEntries(catalog, catalogSection(change.section), base) : [];
    const entry = matches.length === 1 ? matches[0] : undefined;
    const label = balance?.label ?? (change.index === undefined ? entry?.displayName ?? (change.selector === '*' ? 'All ' + categories[change.section].toLowerCase() : readableName(change.selector)) : change.selector);
    const text = element('span', 'dp-change-body');
    text.append(
      element('strong', undefined, label),
      element('small', undefined, changeDescription(change, matches)),
    );
    const actions = element('span', 'dp-change-actions');
    const edit = iconButton('Edit ' + label, 'edit');
    const remove = iconButton('Remove ' + label, 'trash');
    edit.addEventListener('click', () => {
      if (editor.value === source) editChange(change);
    });
    remove.addEventListener('click', () => {
      if (!current.pack || editor.value !== source) return;
      removeChange(current.pack, change);
      if (editing) makeDraft(currentMode());
      writePack(current.pack);
      announce(label + ' removed');
      queryInput.focus();
    });
    actions.append(edit, remove);
    row.append(entryIcon(entry, glyphs[change.section] ?? 'box'), text, actions);
    return row;
  }));
}

function renderPreview() {
  const isManifest = fileTab === 'manifest';
  button('manifest-tab').setAttribute('aria-pressed', String(isManifest));
  button('content-tab').setAttribute('aria-pressed', String(!isManifest));
  byId('json-label').textContent = contentPath();
  byId('file-path').textContent = isManifest ? 'kiln.mod.json' : contentPath();
  previewText = isManifest ? formatJson(exportManifest()) : current.pack ? (archive ? editor.value : formatJson(current.pack)) : '';
  button('copy').disabled = !previewText;
  if (previewText) highlightJson(byId('code'), previewText);
  else byId('code').textContent = 'Fix the JSON syntax to restore this preview.';
}

function exportManifest() {
  return archive ? archiveManifest(archive.pack, manifest, settings(), archive.icon !== undefined) : manifest;
}

function renderChecks() {
  const empty = issues.length === 1 && issues[0].message === 'Add a change before downloading your pack.';
  const errors = issues.filter(issue => issue.severity === 'error').length;
  const warnings = issues.length - errors;
  const status = empty || awaitingRegistry ? 'empty' : errors ? 'error' : warnings ? 'warning' : 'clean';
  byId('check-icon').closest<HTMLElement>('.dp-checkbox')!.dataset.state = status;
  byId('check-icon').replaceChildren(icon(empty ? 'plus' : issues.length ? 'alert' : 'check'));
  const title = awaitingRegistry ? 'Checking registry changes' : empty ? 'Ready for a change' : errors ? 'Fix before downloading' : warnings ? 'Review these checks' : 'Browser checks passed';
  const counts = [errors ? `${errors} ${errors === 1 ? 'error' : 'errors'}` : '', warnings ? `${warnings} ${warnings === 1 ? 'warning' : 'warnings'}` : ''].filter(Boolean);
  byId('check-title').textContent = title;
  byId('check-summary').textContent = empty ? 'Add a change to preview and check it here.'
    : [...counts, archive ? 'Selected and edited files' : catalog.local ? 'Kiln schemas and local game catalog' : 'Kiln schemas'].join(' · ');
  const list = byId('issues');
  list.hidden = !issues.length || empty;
  list.replaceChildren(...issues.slice(0, 35).map(issue => {
    const row = element('li');
    row.append(element('strong', undefined, issue.path), document.createTextNode(issue.message));
    return row;
  }));
  if (issues.length > 35) list.append(element('li', undefined, `Showing the first 35 of ${issues.length} checks.`));
  button('download').disabled = errors > 0 || awaitingRegistry;
  button('download-json').disabled = archive ? !current.pack : button('download').disabled;
  renderExportActions();
}

function lintArchive(packs: Pack[]): Issue[] {
  const working = archive;
  if (!working) return [];
  const checked = new Set([working.active, ...working.edits.keys()]);
  // The original archive can contain files with existing warnings or invalid JSON.
  // Report problems in the selected file and block ZIP export for errors in edits.
  const manifestIssues = lintPack(initialPack, manifest, catalog, undefined, { allowEmpty: true });
  const findings = [...checked].flatMap(path => {
    const edit = working.edits.get(path);
    const parsed = edit?.parsed ?? working.pack.content.get(path)!.parsed!;
    const fileIssues = parsed.pack ? lintPack(parsed.pack, manifest, catalog, registryValidator, { allowEmpty: true, relatedPacks: packs }) : parsed.issues;
    return fileIssues.map((issue): Issue => {
      if (issue.path.startsWith('kiln.mod.json') && manifestIssues.some(base => base.path === issue.path && base.message === issue.message)) return issue;
      return {
        ...issue,
        severity: edit ? issue.severity : 'warning',
        path: issue.path.startsWith('changes.json') ? contentPath(path) + issue.path.slice('changes.json'.length) : contentPath(path) + ' › ' + issue.path,
      };
    });
  });
  return [...new Map([...manifestIssues, ...findings].map(issue => [issue.severity + issue.path + issue.message, issue])).values()];
}

function refresh(renderSavedChanges = true) {
  window.clearTimeout(pendingRefresh);
  pendingRefresh = undefined;
  current = parsePack(editor.value);
  if (archive) {
    if (editor.value === archive.pack.content.get(archive.active)?.text) archive.edits.delete(archive.active);
    else archive.edits.set(archive.active, { text: editor.value, parsed: current });
  }
  const packs = editablePacks();
  manifest = manifestFor(settings(), packs, !!packIcon, originalManifest, originalHadGearRules);
  if (archive && !packs.some(hasSkillRewards) && !apiVersionInput.value.trim() && typeof originalManifest?.apiVersion === 'string' &&
      [...archive.pack.content.values()].some(file => file.parsed?.pack && balanceEdits(file.parsed.pack).length) &&
      ![...archive.edits].some(([path, edit]) => JSON.stringify(balanceEdits(edit.parsed.pack ?? initialPack)) !==
        JSON.stringify(balanceEdits(archive?.pack.content.get(path)?.parsed?.pack ?? initialPack)))) {
    manifest.apiVersion = originalManifest.apiVersion;
  }
  idInput.placeholder = modId(nameInput.value) || 'your-mod-id';
  apiVersionInput.placeholder = String(manifest.apiVersion);
  byId('compatibility-settings').hidden = !originalManifest && !apiVersionInput.value && bootInput.value === 'auto' && !packs.some(pack => Object.hasOwn(pack, 'gearRules'));
  const registryInEdits = archive && [...archive.edits.values()].some(file => isObject(file.parsed.pack?.registry));
  const needsRegistry = isObject(current.pack?.registry) || registryInEdits;
  if (needsRegistry && registryStatus === 'idle') {
    registryStatus = 'loading';
    void import('../../lib/datapack/registry-validator.generated.js').then(({ validateRegistry }) => {
      registryValidator = validateRegistry;
      registryStatus = 'ready';
      refresh(false);
    }).catch(() => {
      registryStatus = 'failed';
      refresh(false);
    });
  }
  awaitingRegistry = !!needsRegistry && registryStatus === 'loading';
  issues = archive ? lintArchive(packs) : current.pack ? lintPack(current.pack, manifest, catalog, registryValidator) : current.issues;
  if (needsRegistry && registryStatus === 'failed') {
    issues.push({ severity: 'error', path: 'changes.json › registry', message: 'Reload this page to retry loading the Kiln registry rules.' });
  }
  byId('json-error').textContent = current.pack ? '' : current.issues[0]?.message ?? '';
  button('mode-guided').disabled = !current.pack;
  byId('mode-guided').title = current.pack ? '' : 'Fix the JSON syntax first';
  if (renderSavedChanges) renderChanges();
  renderPreview();
  renderChecks();
  saveDraft();
}

function switchMode(next: 'guided' | 'json') {
  if (pendingRefresh !== undefined) refresh();
  if (next === 'guided' && !current?.pack) return false;
  if (next !== mode) {
    if (next === 'json') guidedSource = editor.value;
    else {
      if (guidedSource !== editor.value) {
        stackTarget = undefined;
        makeDraft(currentMode());
        resetLibrary();
      }
      guidedSource = undefined;
    }
  }
  mode = next;
  byId('library').hidden = next === 'json';
  document.querySelector<HTMLElement>('.dp-workspace')!.dataset.mode = next;
  byId('form-title').textContent = next === 'json' ? 'Edit JSON' : editing ? 'Edit change' : currentMode() === 'balance' ? 'Edit a setting' : 'Make a change';
  byId('guided').hidden = next !== 'guided';
  byId('json-editor').hidden = next !== 'json';
  button('mode-guided').setAttribute('aria-pressed', String(next === 'guided'));
  button('mode-json').setAttribute('aria-pressed', String(next === 'json'));
  renderChanges();
  return true;
}

function download(data: Uint8Array<ArrayBuffer> | string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = element('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readModIcon(file: File) {
  if (file.size > packIconLimit || file.size < 24) throw new Error('Choose a PNG under 2 MiB.');
  const bytes = new Uint8Array(await file.slice(0, 24).arrayBuffer());
  if (![137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82].every((byte, index) => bytes[index] === byte)) {
    throw new Error('This file is not a PNG.');
  }
  const header = new DataView(bytes.buffer);
  const width = header.getUint32(16);
  const height = header.getUint32(20);
  if (!width || !height || width > 1024 || height > 1024) {
    throw new Error('Choose a PNG up to 1,024 × 1,024 pixels.');
  }
  try {
    const image = await createImageBitmap(file);
    image.close();
  } catch {
    throw new Error('This PNG could not be read.');
  }
}

function setModIcon(file?: File, render = true) {
  if (archive && render) archive.icon = file ?? null;
  if (packIconUrl) URL.revokeObjectURL(packIconUrl);
  packIcon = file;
  packIconUrl = file ? URL.createObjectURL(file) : undefined;
  const preview = byId<HTMLImageElement>('mod-icon-preview');
  preview.hidden = !file;
  if (packIconUrl) preview.src = packIconUrl;
  else preview.removeAttribute('src');
  byId('mod-icon-label').textContent = file ? 'Change mod icon' : 'Add mod icon';
  byId('icon-hint').textContent = file ? archive ? 'Included in this ZIP.' : 'Included in this export. Reattach it if you reopen the page.' : 'Optional PNG. A 256 × 256 image works best.';
  button('remove-icon').hidden = !file;
  if (render) refresh(false);
}

form.addEventListener('input', () => { formError.textContent = ''; });
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!current.pack) return;
  formError.textContent = '';
  try {
    const pack = current.pack;
    const change = buildChange(pack);
    if (pack[change.section] !== undefined && !isObject(pack[change.section])) {
      throw new Error('Fix this section in JSON before adding to it.');
    }
    const isOriginalKey = editing && editing.section === change.section && editing.selector === change.selector;
    if (change.index === undefined && !isOriginalKey && changesIn(pack).some(row =>
      (row.index === undefined || row.section === 'balance') && row.section === change.section && row.selector.toLowerCase() === change.selector.toLowerCase())) {
      throw new Error('This entry already has a change. Edit the existing change or choose another entry.');
    }
    if (editing && editing.index === undefined && !isOriginalKey) removeChange(pack, editing);
    putChange(pack, change);
    const wasEditing = !!editing;
    const label = change.index !== undefined && change.section !== 'balance' ? change.selector : byId('picked').querySelector('strong')?.textContent ?? readableName(change.selector);
    writePack(pack);
    const selected = selector.value;
    makeDraft(currentMode());
    const card = Array.from(byId('browse-grid').querySelectorAll<HTMLButtonElement>('[data-entry]')).find(node => node.dataset.entry === selected);
    if (narrowLayout.matches) byId('results-heading').focus();
    else (card ?? queryInput).focus({ preventScroll: true });
    announce((wasEditing ? 'Saved ' : 'Added ') + label);
  } catch (error) {
    formError.textContent = (error as Error).message;
  }
});

button('add-field').addEventListener('click', () => addField().focus());
button('cancel-edit').addEventListener('click', () => {
  makeDraft(currentMode());
  queryInput.focus();
});
for (const starter of starters) {
  document.querySelector(`[data-starter="${starter.id}"]`)?.addEventListener('click', () => starterDraft(starter, true));
}
button('mode-guided').addEventListener('click', () => switchMode('guided'));
button('mode-json').addEventListener('click', () => {
  switchMode('json');
  editor.focus();
});
button('content-tab').addEventListener('click', () => { fileTab = 'content'; renderPreview(); });
button('manifest-tab').addEventListener('click', () => { fileTab = 'manifest'; renderPreview(); });
for (const setting of [nameInput, idInput, versionInput, side, clients, apiVersionInput, bootInput]) {
  setting.addEventListener('input', () => refresh(false));
}
editor.addEventListener('input', () => {
  window.clearTimeout(pendingRefresh);
  pendingRefresh = window.setTimeout(refresh, 130);
});
editor.addEventListener('blur', () => { if (pendingRefresh !== undefined) refresh(); });
window.addEventListener('pagehide', () => { if (pendingRefresh !== undefined) saveDraft(); });

function confirmDraftChange(title: string, message: string, action: string): Promise<boolean> {
  const dialog = byId<HTMLDialogElement>('open-confirm');
  byId('open-confirm-title').textContent = title;
  byId('open-confirm-copy').textContent = message;
  button('open-confirm-action').textContent = action;
  dialog.returnValue = 'cancel';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'open'), { once: true });
    dialog.showModal();
  });
}

function renderExportActions() {
  const zipOnly = archive?.pack.canSendDirectly === false;
  const canDownload = !button('download').disabled;
  launcherLink = undefined;
  let reason: string | undefined;
  if (!canDownload) reason = awaitingRegistry ? 'Wait for the registry checks to finish.'
    : issues.find(issue => issue.severity === 'error')?.message ?? 'Fix the checks above before exporting your pack.';
  else if (zipOnly) reason = 'This pack includes other files. Download ZIP keeps every file; drop it onto Add mods in Kiln.';
  else if (packIcon) reason = 'An Add to Kiln link cannot include your custom icon. Download the ZIP instead, then drop it onto Add mods in Kiln.';
  else if (current.pack) {
    const result = launcherDatapack(formatJson(exportManifest()), formatJson(current.pack), registryValidator);
    launcherLink = result.url;
    reason = result.reason;
  } else reason = 'Fix the JSON before using Add to Kiln. Download ZIP keeps the original files.';
  button('download-json').textContent = archive ? 'Download selected JSON' : 'JSON only';
  button('add-to-kiln').hidden = zipOnly;
  button('add-to-kiln').disabled = !launcherLink;
  const zipPrimary = canDownload && !launcherLink;
  button('download').classList.toggle('dp-button-primary', zipPrimary);
  button('download').classList.toggle('dp-button-quiet', !zipPrimary);
  byId('launcher-status').textContent = reason
    ?? 'Review your pack in Kiln 0.2.0-dev.32.10 or newer. On an older launcher, download the ZIP and drop it onto Add mods in Kiln.';
}

function loadContentFile(text: string, preferredMode: 'guided' | 'json') {
  editor.value = text;
  stackTarget = undefined;
  makeDraft('items');
  resetLibrary();
  refresh();
  switchMode(current.pack ? preferredMode : 'json');
}

function openArchive(source: File, pack: OpenedPackZip, draft?: ArchiveDraft) {
  const active = draft && pack.content.get(draft.active)?.text !== undefined ? draft.active : pack.firstFile;
  const edits = new Map<string, { text: string; parsed: ReturnType<typeof parsePack> }>();
  for (const [path, text] of draft?.edits ?? []) {
    const original = pack.content.get(path)?.text;
    if (original !== undefined && original !== text) edits.set(path, { text, parsed: parsePack(text) });
  }
  archive = { pack, active, edits, icon: draft?.icon, sourceToSave: draft ? undefined : source };
  originalManifest = pack.manifest;
  originalHadGearRules = pack.hasGearRules;
  applySettings(draft?.settings ?? pack.settings);
  ++iconRequest;
  const importedIcon = pack.icon ? new File([pack.icon], pack.iconPath.split('/').at(-1)!, { type: 'image/png' }) : undefined;
  setModIcon(archive.icon === undefined ? importedIcon : archive.icon ?? undefined, false);

  const picker = select('content-files');
  picker.replaceChildren(...[...pack.content].map(([path, file]) => {
    const option = element('option', undefined, contentPath(path) + (file.text === undefined ? ' (preserved as is)' : ''));
    option.value = path;
    option.disabled = file.text === undefined;
    return option;
  }));
  picker.value = active;
  byId('pack-files').hidden = false;
  byId('content-files-hint').textContent = `${pack.content.size} ${pack.content.size === 1 ? 'content file' : 'content files'}. Download ZIP includes the whole pack.`;
  renderExportActions();
  loadContentFile(edits.get(active)?.text ?? pack.content.get(active)!.text!, 'guided');
}

select('content-files').addEventListener('change', () => {
  if (!archive) return;
  const next = select('content-files').value;
  const original = archive.pack.content.get(next)?.text;
  if (next === archive.active || original === undefined) return;
  refresh(false);
  archive.active = next;
  fileTab = 'content';
  loadContentFile(archive.edits.get(next)?.text ?? original, mode);
  announce(contentPath() + ' selected');
});

button('close-archive').addEventListener('click', async () => {
  const working = archive;
  if (!working) return;
  refresh(false);
  const changed = working.edits.size || working.icon !== undefined || JSON.stringify(settings()) !== JSON.stringify(working.pack.settings);
  if (changed && !await confirmDraftChange('Close this ZIP?', 'Download the ZIP first if you want to keep your edits.', 'Close ZIP')) return;
  if (archive !== working) return;
  archive = undefined;
  const clear = clearArchiveDraft();
  byId('pack-files').hidden = true;
  const status = byId('pack-import-status');
  status.hidden = true;
  ++iconRequest;
  setModIcon(undefined, false);
  renderExportActions();
  restoreStandaloneDraft();
  byId('results-heading').focus();
  await clear.catch(() => {
    status.hidden = false;
    status.textContent = 'The browser could not clear its saved ZIP draft.';
  });
});

input('pack-import').addEventListener('change', async event => {
  const picker = event.currentTarget as HTMLInputElement;
  const file = picker.files?.[0];
  picker.value = '';
  if (!file) return;
  const request = ++packImportRequest;
  const status = byId('pack-import-status');
  status.hidden = false;
  status.textContent = 'Opening ' + file.name + '…';
  try {
    const archive = /\.zip$/i.test(file.name) || file.type === 'application/zip';
    if (file.size > (archive ? zipImportLimit : jsonLimit)) throw new Error(archive ? 'Choose a data pack ZIP up to 32 MiB.' : 'Choose a JSON file under 512 KiB.');
    const opened = archive ? openPackZip(new Uint8Array(await file.arrayBuffer())) : openPackJson(await file.text());
    if (request !== packImportRequest) return;
    const hasChanges = !current.pack || JSON.stringify(current.pack) !== JSON.stringify(initialPack);
    const hasSettings = !!originalManifest || !!packIcon || JSON.stringify(settings()) !== JSON.stringify(initialSettings);
    const replacement = archive ? `${file.name} will replace your open pack and its settings.`
      : `${file.name} will replace ${contentPath()}. Your other files and pack settings will be kept.`;
    if ((hasChanges || (archive && hasSettings)) && !await confirmDraftChange('Open another pack?', replacement, 'Open pack')) {
      status.textContent = 'Kept your current pack.';
      return;
    }
    if (request !== packImportRequest) return;
    fileTab = 'content';
    if ('files' in opened) openArchive(file, opened);
    else loadContentFile(opened.text, 'guided');
    status.textContent = `${file.name} is open for editing.`;
    byId('results-heading').focus();
  } catch (error) {
    if (request === packImportRequest) status.textContent = (error as Error).message;
  }
});

input('catalog-file').addEventListener('change', async event => {
  const chooser = event.currentTarget as HTMLInputElement;
  const file = chooser.files?.[0];
  chooser.value = '';
  if (!file) return;
  const request = ++catalogRequest;
  const message = byId('catalog-message');
  message.textContent = 'Reading ' + file.name + '…';
  try {
    if (file.size > 128 * 1024 * 1024) throw new Error('Choose a catalog under 128 MiB.');
    const parsed = readCatalog(JSON.parse(await file.text()));
    if (request !== catalogRequest) return;
    catalog = publicCatalog ? usePublicDropSources(parsed, publicCatalog) : parsed;
    libraryLoading = libraryError = false;
    byId('catalog-info').textContent = parsed.label + ' · ' + human.format(parsed.count) + ' entries';
    configureForm();
    resetLibrary();
    refresh();
    message.textContent = 'Catalog loaded for this visit.';
  } catch (error) {
    if (request === catalogRequest) message.textContent = error instanceof SyntaxError ? 'The catalog JSON could not be read.' : (error as Error).message;
  }
});

input('mod-icon').addEventListener('change', async event => {
  const chooser = event.currentTarget as HTMLInputElement;
  const file = chooser.files?.[0];
  chooser.value = '';
  if (!file) return;
  const request = ++iconRequest;
  try {
    await readModIcon(file);
    if (request === iconRequest) setModIcon(file);
  } catch (error) {
    if (request === iconRequest) byId('icon-hint').textContent = (error as Error).message;
  }
});
button('remove-icon').addEventListener('click', () => {
  ++iconRequest;
  setModIcon();
  input('mod-icon').focus();
});

button('copy').addEventListener('click', async () => {
  if (pendingRefresh !== undefined) refresh();
  if (!previewText) return;
  const copy = button('copy');
  try {
    await navigator.clipboard.writeText(previewText);
    copy.replaceChildren(icon('check'));
    announce('Copied ' + byId('file-path').textContent);
    window.setTimeout(() => copy.replaceChildren(icon('copy')), 1200);
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(byId('code'));
    selection?.removeAllRanges();
    selection?.addRange(range);
    byId('code').parentElement?.focus();
    announce('JSON selected. Use your device’s copy shortcut.');
  }
});

button('add-to-kiln').addEventListener('click', () => {
  refresh(false);
  if (!current.pack || button('add-to-kiln').disabled || !launcherLink) return;
  const link = launcherLink;
  const status = byId('launcher-status');
  // Keep the ID even if the player renames the pack before sending an update.
  idInput.value = String(manifest.id);
  saveDraft();
  status.textContent = 'Review your pack in Kiln. If the launcher doesn’t open, download the ZIP and drop it onto Add mods.';
  window.location.href = link;
});

button('download-json').addEventListener('click', () => {
  refresh(false);
  if (!current.pack || button('download-json').disabled) return;
  const filename = archive ? contentPath().split('/').at(-1)! : String(manifest.id) + '.json';
  download(archive ? editor.value : formatJson(current.pack), filename, 'application/json');
  announce('Data pack JSON downloaded');
});

button('download').addEventListener('click', async () => {
  refresh(false);
  if (button('download').disabled) return;
  const id = String(manifest.id);
  const version = String(manifest.version);
  const filename = `${id}-${version}.zip`;
  const opened = archive;
  const attached = packIcon;
  try {
    if (opened) {
      const edits = new Map([...opened.edits].map(([path, edit]) => [path, edit.text]));
      const nextManifest = exportManifest();
      const icon = opened.icon ? new Uint8Array(await opened.icon.arrayBuffer()) : opened.icon;
      download(exportPackZip(opened.pack, edits, nextManifest, icon), filename, 'application/zip');
    } else {
      if (!current.pack) return;
      const files: Record<string, Uint8Array> = {
        [id + '/kiln.mod.json']: strToU8(formatJson(manifest)),
        [id + '/content/changes.json']: strToU8(formatJson(current.pack)),
      };
      if (attached) files[id + '/mod-icon.png'] = new Uint8Array(await attached.arrayBuffer());
      download(zipSync(files), filename, 'application/zip');
    }
    announce('Kiln mod ZIP downloaded');
  } catch {
    byId('check-title').textContent = 'The ZIP could not be downloaded';
    announce('The ZIP could not be downloaded');
  }
});

function restoreStandaloneDraft() {
  const draft = loadDraft();
  originalManifest = draft.manifest;
  originalHadGearRules = draft.hadGearRules ?? false;
  applySettings(draft.settings);
  fileTab = 'content';
  loadContentFile(draft.text, 'guided');
}

async function startDraft() {
  const saved = await readArchiveDraft().catch(() => undefined);
  if (saved) {
    try {
      const pack = openPackZip(new Uint8Array(await saved.source.arrayBuffer()));
      openArchive(saved.source, pack, saved.draft);
      return;
    } catch {
      const status = byId('pack-import-status');
      status.hidden = false;
      status.textContent = 'This browser could not restore the ZIP. Reopen the original ZIP to continue.';
    }
  }
  restoreStandaloneDraft();
}

const generator = document.getElementById('datapack')!;
generator.inert = true;
void startDraft().finally(() => { generator.inert = false; }).then(loadPublicCatalog).then(result => {
  publicCatalog = result;
  if (catalog.local) {
    catalog = usePublicDropSources(catalog, result);
    populateKinds();
    configureForm();
    refresh();
    return;
  }
  catalog = result;
  libraryLoading = false;
  byId('catalog-info').textContent = result.label + ' · data build ' + result.build + '. You can also load a catalog from your own game.';
  populateKinds();
  if (currentMode() === 'drops' && !kindSelect.value && !queryInput.value && kindSelect.querySelector('option[value="@linked"]')) kindSelect.value = linkedDrops;
  configureForm();
  refresh();
}).catch(() => {
  if (catalog.local) return;
  libraryLoading = false;
  libraryError = true;
  renderLibrary();
});
