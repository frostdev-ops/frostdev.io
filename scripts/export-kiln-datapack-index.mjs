import { readFileSync, writeFileSync } from 'node:fs';

const [catalogPath, outputPath, registryEntriesPath] = process.argv.slice(2);
if (!catalogPath || !outputPath) throw new Error('Usage: node scripts/export-kiln-datapack-index.mjs <Kiln client.json> <output> [regmap_entries.json from the same game build]');
const catalog = JSON.parse(readFileSync(catalogPath));
const build = catalog.game?.kfcVersion?.split('|')[0];
if (catalog.kind !== 'kiln.catalog' || catalog.game?.side !== 'client' || !/^\d+$/.test(build ?? '')) {
  throw new Error('Use a Kiln client catalog with a data build.');
}
const { items, recipes, templates, loot, drops, workshops, buffs, perks, skills, arsenals, sequences } = catalog.sections;
const dropSources = new Map();
if (registryEntriesPath) {
  const entries = JSON.parse(readFileSync(registryEntriesPath));
  const rows = entries.registries?.drops;
  if (entries.format !== 1 || !Array.isArray(rows) || rows.some(row =>
    typeof row.guid !== 'string' || !Array.isArray(row.namedBy) || row.namedBy.some(name => typeof name !== 'string'))) {
    throw new Error('Use the drop entries from Kiln’s regmap_entries.py output.');
  }
  for (const { guid, namedBy } of rows) dropSources.set(guid.toLowerCase(), [...new Set(namedBy)]);
  if (dropSources.size !== drops.length || drops.some(({ guid }) => !dropSources.has(guid.toLowerCase()))) {
    throw new Error('The drop GUIDs in the registry entries and client catalog must match.');
  }
}
const defined = value => Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));
const entry = ({ name, id, kind }) => defined({ name, id, kind });
const sorted = rows => rows.sort((a, b) => String(a.name ?? a.guid).localeCompare(String(b.name ?? b.guid), 'en'));
const sections = {
  items: sorted(items.map(row => defined({ ...entry(row), maxStack: row.maxStack, tier: row.tier }))),
  recipes: sorted(recipes.map(row => defined({ ...entry(row), workshopName: row.workshopName, outputs: row.outputs?.filter(stack => stack.item).map(({ item, count }) => ({ item, count })) }))),
  templates: sorted(templates.filter(row => /^(?:animal_|enemy_|npc_)/i.test(row.name ?? '') || /^(?:Animal|Npc)/.test(row.family ?? '')).map(row => defined({ ...entry(row), kind: row.kind ?? row.family }))),
  loot: sorted(loot.map(entry)),
  drops: sorted(drops.map(({ guid }) => defined({ guid, namedBy: dropSources.get(guid.toLowerCase()) }))),
  workshops: sorted(workshops.map(entry)),
  buffs: sorted(buffs.map(row => defined({ ...entry(row), displayName: row.displayName, kind: row.slot ?? row.kind }))),
  perks: sorted(perks.map(entry)),
  skills: sorted(skills.map(entry)),
  arsenals: sorted(arsenals.map(row => defined({ ...entry(row), guid: row.guid, templates: row.templates }))),
  sequences: sorted(sequences.map(entry)),
};
const lines = Object.entries(sections).map(([key, rows]) =>
  `    ${JSON.stringify(key)}: [\n      ${rows.map(row => JSON.stringify(row)).join(',\n      ')}\n    ]`);
writeFileSync(outputPath, `{\n  "format": 1,\n  "kind": "kiln.catalog",\n  "game": ${JSON.stringify({ side: 'client', build })},\n  "sections": {\n${lines.join(',\n')}\n  }\n}\n`);
