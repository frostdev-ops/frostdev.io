// Verified data, numbers, verbatim lint-checked code samples, and frostdev.io link map for /kiln/why.
// Numbers match Kiln v0.2.0-dev.33.28 (mod API 0.2.74); update here when a newer release changes them.

export interface WhyStat {
  value: string;
  label: string;
}

export interface UpdateStop {
  update: string;
  date: string;
  gameUtc: string;
  kilnRelease: string;
  kilnUtc: string;
  badge: string;
}

export interface ArchLayer {
  name: string;
  code: string;
  summary: string;
}

export interface StabilityTier {
  tier: string;
  tone: 'stable' | 'advanced' | 'native';
  uses: string;
  afterUpdate: string;
}

export interface CodeLine {
  text: string;
  note: string;
}

export interface CodeSample {
  id: string;
  filename: string;
  lang: 'json' | 'csharp';
  caption: string;
  manifestNote?: string;
  lines: readonly CodeLine[];
}

export interface BlockGroup {
  name: string;
  sections: readonly string[];
}

export interface SafetyItem {
  title: string;
  summary: string;
  limit?: string;
}

export const WHY_PAGE_URL = 'https://frostdev.io/kiln/why';
export const WHY_MCP_URL = 'https://frostdev.io/kiln/mcp';

export const WHY_LINKS = {
  thisPage: '/kiln/why',
  home: '/kiln',
  download: '/kiln/download',
  quickStart: '/kiln/wiki/quick-start',
  firstMod: '/kiln/wiki/first-mod',
  dataPacks: '/kiln/wiki/data-packs',
  blocks: '/kiln/wiki/blocks',
  datapackGenerator: '/kiln/datapack-generator',
  effectBuilder: '/kiln/effect-builder',
  agents: '/kiln/agents',
  api: '/kiln/api/',
  packs: '/kiln/crucible',
  otherMods: '/kiln/wiki/other-mods',
  servers: '/kiln/wiki/servers',
  communityLibraries: '/kiln/wiki/community-libraries',
  hooks: '/kiln/wiki/hooks',
  backups: '/kiln/wiki/backups',
  roadmap: '/kiln/roadmap',
  discord: '/kiln/discord',
} as const;

export const WHY_STATS: readonly WhyStat[] = [
  { value: '5/5', label: 'Game updates, Dec 1 to 15, supported the same day' },
  { value: '81', label: 'Block section kinds' },
  { value: '40+', label: 'C# services in the SDK' },
  { value: '35', label: 'Project templates' },
  { value: '135', label: 'Ready effects (GlimmerFX)' },
];

export const COMPARISON_QUOTE =
  'When each mod patches the game on its own, each one has to find its way again after an update. With Kiln, that work happens once, in the layer under the mods.';

export const AUTHOR_POLICY_QUOTE =
  "Kiln focuses on its existing supported loaders and won't add new one-off loaders, so if a favorite mod isn't on Kiln yet, share this page with its author and ask for a Kiln version!";

export const AUTHOR_HELP_LINE =
  'Authors: we are happy to help you move it over. Ask in #mod-dev.';

export const SHARE_NOTE_TEXT =
  `Hi! I love your mod and would like to use it with Kiln. Would you consider a Kiln version? The Kiln team is happy to help with the move. Here is why it helps: ${WHY_PAGE_URL}`;

export const DEC_UPDATE_TIMELINE: readonly UpdateStop[] = [
  {
    update: 'Patch #2',
    date: 'Dec 1, 2026',
    gameUtc: '10:10 UTC',
    kilnRelease: '32.4 servers · 32.5 client',
    kilnUtc: '16:09 / 17:17 UTC',
    badge: 'Same day',
  },
  {
    update: 'Hotfix #6',
    date: 'Dec 1, 2026',
    gameUtc: '17:23 UTC',
    kilnRelease: 'Kiln 32.6',
    kilnUtc: '18:46 UTC',
    badge: 'Same day',
  },
  {
    update: 'Hotfix #7',
    date: 'Dec 3, 2026',
    gameUtc: '10:11 UTC',
    kilnRelease: 'Kiln 32.13',
    kilnUtc: '16:00 UTC',
    badge: 'Same day',
  },
  {
    update: 'Hotfix #8',
    date: 'Dec 9, 2026',
    gameUtc: '10:13 UTC',
    kilnRelease: 'Build pack · 32.31',
    kilnUtc: '12:43 / 13:15 UTC',
    badge: 'Same day',
  },
  {
    update: 'Hotfix #9',
    date: 'Dec 15, 2026',
    gameUtc: '14:24 UTC',
    kilnRelease: 'Build pack · 33.6',
    kilnUtc: '15:24 / 16:29 UTC',
    badge: 'Same day',
  },
];

export const ARCH_LAYERS: readonly ArchLayer[] = [
  {
    name: 'Symbol database',
    code: 'sigdb/',
    summary:
      'Kiln records where game functions and fields live for each build it knows (13 builds on record: 7 client, 6 server). A tool drafts the record for a new build from the old one, and it is checked before it ships.',
  },
  {
    name: 'Typed reflection',
    code: 'kiln.types',
    summary:
      'Kiln reads and writes game data by name and type instead of fragile raw memory offsets.',
  },
  {
    name: 'Capability table',
    code: 'Capabilities.Is',
    summary:
      'If something cannot be proven on the running build, that feature turns off and says why. The rest keeps running. Compiler diagnostic KILN121 warns authors when a check is missing.',
  },
  {
    name: 'Stable C# API',
    code: 'Kiln.Api',
    summary:
      'Mods call Kiln’s own names. A release check stops a public API that has shipped from being removed.',
  },
  {
    name: 'Build packs',
    code: 'data-only',
    summary:
      'Since 32.15, a small hash-verified data download (data only, no code; it can be withdrawn) can add support for a new game update without a full Kiln release. Larger game changes still need a release.',
  },
];

export const STABILITY_TIERS: readonly StabilityTier[] = [
  {
    tier: 'Stable',
    tone: 'stable',
    uses: 'Kiln’s own names: registries, typed blocks, Kiln services',
    afterUpdate:
      'Kiln updates its mapping underneath; the mod stays as it is. Any field Kiln cannot prove is refused with a plain reason.',
  },
  {
    tier: 'Advanced',
    tone: 'advanced',
    uses: 'The game’s own internal names',
    afterUpdate:
      'Checked against the running game build; refused with a message if renamed or removed.',
  },
  {
    tier: 'Native',
    tone: 'native',
    uses: 'Addresses and raw memory',
    afterUpdate: 'Maintained by the mod author for each build.',
  },
];

// Verbatim verified code samples (RESEARCH.md section 6): do not alter whitespace or characters in `text`.
export const SAMPLE_DATAPACK_MANIFEST =
  '{ "id": "why-datapack", "name": "Why Datapack", "version": "1.0.0", "apiVersion": "0.2.74", "side": "both" }';

export const SAMPLE_DATAPACK: CodeSample = {
  id: 'datapack',
  filename: 'content/tweaks.json',
  lang: 'json',
  caption: 'Bigger material stacks, more arrows per craft, better wood drops. No code.',
  manifestNote: 'Pair with a one-line kiln.mod.json manifest. Remove the pack and its value edits are put back.',
  lines: [
    { text: '{', note: 'One plain JSON file under content/. No compiler or C# project needed.' },
    { text: '  "format": 1,', note: 'Declares Kiln data pack schema version 1 so lint and editors validate every key.' },
    { text: '  "items": {', note: 'Override properties on existing items without touching game files.' },
    {
      text: '    "*": { "@where": { "maxStackSize": ">1", "category": "Materials" },',
      note: 'Select every stackable material at once using * and @where filters.',
    },
    {
      text: '           "maxStackSize": { "mul": 2, "max": 9999, "raiseOnly": true } },',
      note: 'Double each matching stack size up to 9999, never lowering an item that already stacks higher.',
    },
    {
      text: '    "Material_T1_Wood_Logs": { "maxStackSize": 1000 }',
      note: 'Target a specific item by name to set wood log stacks to 1000.',
    },
    { text: '  },', note: 'Several mods can change different fields of the same item: Kiln’s Gate keeps track.' },
    {
      text: '  "recipes": { "Ammo_Arrow_T1_Flint": { "outputs": { "mul": 2 } } },',
      note: 'Doubles the flint arrows you get from each craft.',
    },
    {
      text: '  "loot": { "Material_T1_Wood_Logs": { "stackSizeMin": 5, "stackSizeMax": 20 } }',
      note: 'Sets wood log drops to between 5 and 20 logs.',
    },
    { text: '}', note: 'Turn off the pack later and Kiln puts the game’s original numbers back.' },
  ],
};

export const SAMPLE_BLOCKS: CodeSample = {
  id: 'blocks',
  filename: 'blocks/frost.json',
  lang: 'json',
  caption: 'A Frostbolt: it bursts, chills and slows. Craft it from twigs.',
  manifestNote: 'Set "side": "both", "clients": "kiln" in kiln.mod.json so joined Kiln players receive the spell.',
  lines: [
    { text: '{ "format": 1,', note: 'Version 1 of Kiln’s block files, checked by kiln lint and JSON Schema in your editor.' },
    {
      text: '  "statuses": { "chilled": { "name": "Chilled", "seconds": 8, "tickEvery": 2, "look": "frost", "onTick": [ { "damage": { "ice": 3 }, "flinch": "none" } ], "modifies": { "move-speed": -0.5 } } },',
      note: 'Defines a new Chilled status: 8 seconds, 3 ice damage every 2 seconds, frost visual, -50% move speed.',
    },
    {
      text: '  "effects": { "frost-burst": { "damage": { "ice": 40 }, "knockback": "small", "applies": "chilled" } },',
      note: 'Defines the impact payload: 40 ice damage, small knockback, and applies Chilled.',
    },
    {
      text: '  "spells": { "frostbolt": { "name": "Frostbolt", "cast": { "manaCost": 30 },',
      note: 'Adds a brand-new Frostbolt spell costing 30 mana.',
    },
    {
      text: '      "delivery": { "type": "projectile", "onImpact": [ { "area": { "radius": 3, "effects": [ "frost-burst" ] } } ] },',
      note: 'Fires a projectile that triggers frost-burst in a 3-meter radius on hit.',
    },
    {
      text: '      "recipe": { "makes": 10, "needs": { "Material_T1_Twigs": 2 } } } } }',
      note: 'Adds a crafting recipe: 2 twigs make 10 Frostbolt charges.',
    },
  ],
};

export const SAMPLE_CSHARP: CodeSample = {
  id: 'csharp',
  filename: 'ChillMod.cs',
  lang: 'csharp',
  caption: 'Hit a creature and it attacks slower. Note the capability check: the mod asks before it acts.',
  manifestNote: 'Add Combat to KilnServices in your .csproj; reload code changes live on a running server.',
  lines: [
    { text: 'using Kiln;', note: 'Import Kiln’s stable public C# API.' },
    { text: '', note: 'One concise file is enough for a full event-driven C# mod.' },
    { text: 'public sealed class ChillMod : Mod', note: 'Your mod is a class that extends Mod. Kiln loads it, gives it a log and reloads it.' },
    { text: '{', note: 'Keep only lightweight mod state inside your Mod class.' },
    {
      text: '    // the one creature this mod has slowed (Kiln follows its body, so a new creature with the same id is not slowed)',
      note: 'EntityRef tracks the living instance, not a recycled slot id.',
    },
    { text: '    private EntityRef _chilled = EntityRef.None;', note: 'Initialize safely to EntityRef.None.' },
    { text: '', note: 'Hover or focus any line to read what it does.' },
    { text: '    [Subscribe]', note: 'Subscribes to the event below. The code for it is generated when you build.' },
    { text: '    private void OnDamaged(EntityDamagedEvent e)', note: 'Runs whenever something takes damage, players too.' },
    { text: '    {', note: 'Check who dealt the hit and what was hit before modifying combat state.' },
    {
      text: '        if (e.OwnerPlayer.IsNone || e.RootTarget.IsNone || e.RootTarget.IsPlayer) return;',
      note: 'Act only when a player damages a non-player creature.',
    },
    {
      text: '        if (!Capabilities.Is("combat.creature_speed")) return;   // a joined client, or no server world: Reason says why',
      note: 'Ask Kiln before acting: if the feature is unavailable on this build or side, step back cleanly.',
    },
    { text: '        var creature = new EntityRef(e.RootTarget, 0);', note: 'Capture a stable handle to that creature.' },
    {
      text: '        if (!_chilled.IsNone && _chilled.Id != creature.Id) CreatureAttackSpeed.Clear(_chilled);',
      note: 'Release the previously chilled target before chilling a new one.',
    },
    {
      text: '        CreatureAttackSpeed.Set(creature, 0.6);       // this mod\'s value; other mods\' values multiply with it',
      note: 'Sets this mod’s 0.6× attack-speed multiplier; other mods compose multiplicatively instead of clobbering it.',
    },
    { text: '        _chilled = creature;', note: 'Remember which creature currently carries this mod’s chill.' },
    { text: '    }', note: 'If this code throws, Kiln logs it and carries on.' },
    { text: '', note: 'Clean unload keeps hot reload and server restarts predictable.' },
    { text: '    public override void OnUnload()', note: 'Called automatically on unload or live hot reload.' },
    { text: '    {', note: 'Kiln removes a mod’s active values on unload; clearing explicitly keeps state tidy.' },
    {
      text: '        // Kiln drops a mod\'s values when it unloads; clearing your own is still tidy (and what a "chill ends" does)',
      note: 'Even if a mod forgets, Kiln tears down its layer when it unloads.',
    },
    { text: '        if (!_chilled.IsNone) CreatureAttackSpeed.Clear(_chilled);', note: 'Clears the active slow cleanly.' },
    { text: '        _chilled = EntityRef.None;', note: 'Resets the reference.' },
    { text: '    }', note: 'Ready to build with kiln build && kiln deploy --reload.' },
    { text: '}', note: 'Checked by 40 KILN analyzer diagnostics when you build, and by 107 kiln lint rules.' },
  ],
};

export const BLOCK_GROUPS: readonly BlockGroup[] = [
  {
    name: 'Combat & magic',
    sections: ['statuses', 'effects', 'spells', 'weapons', 'wands', 'strengths', 'onHits', 'triggers', 'attacks'],
  },
  {
    name: 'Gear & items',
    sections: ['items', 'armor', 'armorSets', 'affixes', 'affixPools', 'rarityUpgrades', 'rarityRolls', 'recipes', 'lootTables'],
  },
  {
    name: 'Creatures & people',
    sections: ['creatures', 'npcs', 'bodies', 'animations', 'ais', 'behaviours', 'routines', 'pets', 'tamings'],
  },
  {
    name: 'Story',
    sections: ['quests', 'dialogues', 'knowledge'],
  },
  {
    name: 'Building & world',
    sections: [
      'buildingTools',
      'terrainBrushes',
      'buildingMaterials',
      'terrainMaterials',
      'blueprints',
      'scaledShapes',
      'containers',
      'doors',
      'beds',
      'seats',
      'props',
    ],
  },
  {
    name: 'Looks & sound',
    sections: ['looks', 'vfx', 'materials', 'surfaces', 'screenEffects', 'sounds', 'cosmetics', 'hair', 'beards'],
  },
  {
    name: 'Player & UI',
    sections: ['abilities', 'talents', 'talentTrees', 'perks', 'windows', 'hudLines', 'menus', 'keyBindings'],
  },
];

// Only the 9 verified supported loaders (leave off dllmod and Ember).
export const SUPPORTED_LOADERS: readonly string[] = [
  'EMF',
  'EML',
  'ShroudForge',
  'SET',
  'Greeneye',
  'Flame',
  'Shroudtopia',
  'Enshwick',
  'shroudlink',
];

export const SAFETY_CARDS: readonly SafetyItem[] = [
  {
    title: 'Backed up before a new game version',
    summary:
      'Before the first modded start on an unchecked game build, Kiln copies your saves and its world records to kiln/backups/new-build/ (the newest 3 are kept) and asks before running mods.',
    limit: 'Only when the game starts with Kiln. No copy if it would be over 4 GiB or leave less than 2 GiB free.',
  },
  {
    title: 'Backed up when a world misses a mod',
    summary:
      'When something a mod placed in a world is missing at the next load, Kiln copies that world first, so you can go back (since 33.23).',
    limit: 'Not yet tried in a real co-op game you host. A start without Kiln outside the launcher gets no copy.',
  },
  {
    title: 'Launcher safety copies',
    summary:
      'Starting without mods or switching to a changed mod list makes a backup before the game starts.',
    limit: 'Applies to launches started through the Kiln Launcher.',
  },
  {
    title: 'Removed items stay legible in bags',
    summary:
      'Items from a removed mod stay in your backpack as [Missing: …] placeholders, and come back when you install the mod again.',
    limit: 'Only while Kiln is running. Placed blocks and objects from a removed mod do not stay (contents included), and terrain a mod dug or built is not undone.',
  },
  {
    title: 'Separate or shared saves per profile',
    summary:
      'Keep an experimental mod profile’s saves apart from your main world, or share saves across profiles with a guided setup.',
    limit: 'Save separation is your choice per profile.',
  },
  {
    title: 'Save Editor, Character Editor & MIT core',
    summary:
      'The built-in Save Editor backs up before writing, and the Character Editor previews your character in 3D. Kiln’s core is open-source (MIT).',
    limit: 'Separate GPL components keep their own licences and source.',
  },
];

export function sampleText(sample: CodeSample): string {
  return sample.lines.map((line) => line.text).join('\n');
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Pure token highlighter that strictly preserves every character and space verbatim.
 */
export function highlightLine(line: string, lang: 'json' | 'csharp'): string {
  if (!line) return '&nbsp;';
  if (lang === 'json') {
    const tokenRe = /("(?:\\.|[^"\\])*"(?=\s*:))|("(?:\\.|[^"\\])*")|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?\b)/g;
    let out = '';
    let last = 0;
    for (const m of line.matchAll(tokenRe)) {
      const idx = m.index ?? 0;
      if (idx > last) out += escapeHtml(line.slice(last, idx));
      if (m[1]) out += `<span class="t-k">${escapeHtml(m[1])}</span>`;
      else if (m[2]) out += `<span class="t-s">${escapeHtml(m[2])}</span>`;
      else if (m[3]) out += `<span class="t-t">${escapeHtml(m[3])}</span>`;
      else if (m[4]) out += `<span class="t-a">${escapeHtml(m[4])}</span>`;
      last = idx + m[0].length;
    }
    if (last < line.length) out += escapeHtml(line.slice(last));
    return out;
  }

  // C# highlighting: preserve inline comments and strings verbatim
  const commentIdx = line.indexOf('//');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const csRe =
    /("(?:\\.|[^"\\])*")|(\b(?:using|public|sealed|class|private|void|if|return|var|new|override)\b)|(\b(?:Kiln|Mod|EntityRef|Subscribe|EntityDamagedEvent|Capabilities|CreatureAttackSpeed)\b)|(\b\d+(?:\.\d+)?\b)/g;
  let out = '';
  let last = 0;
  for (const m of codePart.matchAll(csRe)) {
    const idx = m.index ?? 0;
    if (idx > last) out += escapeHtml(codePart.slice(last, idx));
    if (m[1]) out += `<span class="t-s">${escapeHtml(m[1])}</span>`;
    else if (m[2]) out += `<span class="t-k">${escapeHtml(m[2])}</span>`;
    else if (m[3]) out += `<span class="t-t">${escapeHtml(m[3])}</span>`;
    else if (m[4]) out += `<span class="t-a">${escapeHtml(m[4])}</span>`;
    last = idx + m[0].length;
  }
  if (last < codePart.length) out += escapeHtml(codePart.slice(last));
  if (commentPart) out += `<span class="t-c">${escapeHtml(commentPart)}</span>`;
  return out;
}
