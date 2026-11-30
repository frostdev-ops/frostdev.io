'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
const img = (name, cls = '', alt = '') =>
  '<img draggable="false" class="' +
  cls +
  '" alt="' +
  esc(alt) +
  '" src="private/' +
  name +
  '.png">';
const icon = (name, cls = '') =>
  '<i aria-hidden="true" class="icon ' +
  cls +
  '" style="--icon:url(private/' +
  name +
  '.png)"></i>';
const sections = ['Mods', 'Settings', 'Keys', 'Server', 'Conflicts', 'Tools'];
const navIcons = [
  'recipe_category_essential',
  'cogwheel',
  'edit',
  'dedicated',
  'shield',
  'journal_icons_blacksmith',
];
const mods = [
  {
    name: 'Flame Altars',
    author: 'Iona Vale',
    version: '1.4.2',
    status: 'On',
    iconFile: 'flame-altars',
    engine: 'Kiln',
    side: 'Client & server',
    desc: 'Keep a ledger of your Flame Altars. See the reach of each base, track offerings, and pin an altar to your compass.',
  },
  {
    name: 'Dressed to Kill',
    author: 'Ash & Iron',
    version: '2.1.0',
    status: 'On',
    iconFile: 'dressed-to-kill',
    engine: 'Kiln',
    side: 'Client',
    desc: 'Pair armour and weapons in named loadouts, then change your appearance from the wardrobe.',
  },
  {
    name: 'Hearth & Home',
    author: 'Mossworks',
    version: '1.8.3',
    status: 'On',
    iconFile: 'hearth-home',
    engine: 'Kiln',
    side: 'Client & server',
    desc: 'Expand your home with settlement presets and configurable building limits.',
  },
  {
    name: 'Cartographer’s Journal',
    author: 'Northwind',
    version: '1.2.0',
    status: 'On',
    iconFile: 'cartographers-journal',
    engine: 'Kiln',
    side: 'Client',
    desc: 'Collect landmarks and field notes in a journal shared across your expeditions.',
  },
  {
    name: 'Workshop Orders',
    author: 'Rowan',
    version: '0.9.5',
    status: 'Error',
    iconFile: 'workshop-orders',
    engine: 'Kiln',
    side: 'Server',
    desc: 'Queue orders at crafting stations and inspect the materials still needed.',
  },
  {
    name: 'Wayfarer’s Satchel',
    author: 'Fern & Flint',
    version: '1.0.6',
    status: 'Off',
    iconFile: 'wayfarers-satchel',
    engine: 'ShroudForge',
    side: 'Client',
    desc: 'Group supplies for the road into compact, named inventory sets.',
  },
];
const badges = {
  On: ['ok', '◆'],
  Off: ['idle', '○'],
  'Needs restart': ['warn', '↻'],
  Error: ['bad', '×'],
  Ready: ['ok', '◆'],
  Online: ['ok', '◆'],
  Synced: ['ok', '◆'],
};
const badge = (label, tone, sign) => {
  const v = badges[label] || ['idle', '◇'];
  return (
    '<span class="badge ' +
    (tone || v[0]) +
    '"><b aria-hidden="true">' +
    (sign ?? v[1]) +
    '</b>' +
    esc(label) +
    '</span>'
  );
};
const cap = (t) => '<span class="cap">' + esc(t) + '</span>';
const key = (t) => '<kbd>' + esc(t) + '</kbd>';
const glyph = (part, fam = state.family) =>
  img(
    'DeviceButton_' +
      (part === 'Dpad' || part === 'Generic_Stick_Right' ? '' : fam + '_') +
      part,
    'glyph',
    {
      Face_Bottom: fam === 'PS' ? 'Cross' : 'A',
      Face_Right: fam === 'PS' ? 'Circle' : 'B',
      Face_Left: fam === 'PS' ? 'Square' : 'X',
      Face_Top: fam === 'PS' ? 'Triangle' : 'Y',
      Shoulder_Left_Upper: fam === 'PS' ? 'L1' : 'LB',
      Shoulder_Right_Upper: fam === 'PS' ? 'R1' : 'RB',
      Dpad: 'D-pad',
      Generic_Stick_Right: 'Right stick',
    }[part],
  );
const btn = (label, action, kind = 'secondary', extra = '') =>
  '<button type="button" class="action ' +
  kind +
  '" data-act="' +
  action +
  '" ' +
  extra +
  '><span>' +
  label +
  '</span></button>';
const tab = (label, action, active) =>
  '<button type="button" class="tab ' +
  (active ? 'chosen' : '') +
  '" aria-pressed="' +
  !!active +
  '" data-act="' +
  action +
  '">' +
  esc(label) +
  '</button>';
const head = (title, meta = '') =>
  '<div class="panelhead"><h1>' + esc(title) + '</h1>' + meta + '</div>';
const sectionHead = (title, end = '') =>
  '<div class="divider">' + cap(title) + '<i></i>' + end + '</div>';
const line = (k, v) =>
  '<div class="pair"><span>' +
  esc(k) +
  '</span><strong>' +
  v +
  '</strong></div>';
const art = (name, label = '', cls = '') =>
  '<div class="art ' +
  cls +
  '"><div class="orbit"></div>' +
  img(name, 'artwork') +
  (label ? '<span class="artlabel">' + esc(label) + '</span>' : '') +
  '</div>';
const items = [
  ['spark', 'Spark'],
  ['resin', 'Resin'],
  ['amber', 'Amber'],
  ['core', 'Shroud Core'],
];
const colors = [
  ['Gold', '#f5c558'],
  ['Frost', '#93cddb'],
  ['Heather', '#be9cdb'],
  ['Leaf', '#a5c890'],
];
const parms = new URLSearchParams(location.search);
const initial =
  sections.find((s) => s.toLowerCase() === parms.get('view')) || 'Mods';
const state = {
  section: initial,
  scene: parms.get('scene') || 'menu',
  selected: 0,
  filter: 'All',
  query: '',
  device: parms.has('pad') ? 'pad' : 'keys',
  family: parms.get('pad') === 'ps' ? 'PS' : 'XB',
  modal: '',
  owner: '',
  settingQuery: '',
  focusedField: '',
  modScroll: 0,
  toolTab: 'Log',
  raw: false,
  keys: ['Insert', 'F6', 'G', 'F6'],
  padKeys: ['Pause menu', 'Y', 'X', 'Unbound'],
  binding: -1,
  captureSlot: 'keys',
  serverWindows: true,
  here: true,
  altar: 0,
  pinned: 0,
  chosenGate: 0,
  notice: '',
  sound: true,
  blur: true,
  reduce: false,
  playerScale: 1,
  engine: 'All engines',
  logFilter: 'All',
  logTest: false,
  detail: 0,
  menuReturn: '',
  padFamilyLock: false,
};
const altars = [
  ['Cinderwatch', 'Springlands', 4, 160],
  ['Wickerbank', 'Revelwood', 3, 120],
  ['Sunspire', 'Nomad Highlands', 2, 80],
];
const bindings = [
  'Open Kiln menu',
  'Open altar ledger',
  'Pin nearest altar',
  'Open settlement ledger',
];
const gates = [
  [
    'Altar build radius',
    'Building limits',
    'Hearth & Home',
    'Flame Altars',
    '160 m',
    '120 m',
  ],
  [
    'Altar pin distance',
    'Compass markers',
    'Cartographer’s Journal',
    'Flame Altars',
    '200 m',
    '160 m',
  ],
];
const filterList = () =>
  mods
    .map((m, i) => ({ ...m, i }))
    .filter(
      (m) =>
        (state.engine === 'All engines' || m.engine === state.engine) &&
        (state.filter === 'All' || packageStatus(m) === state.filter) &&
        (m.name + ' ' + m.author + ' ' + m.engine)
          .toLowerCase()
          .includes(state.query.toLowerCase()),
    );
const scale = () => {
  const u = Math.min(innerWidth / 1920, innerHeight / 1080) * state.playerScale;
  document.body.style.setProperty('--world-blur', 7 * u + 'px');
  const c = $('#canvas');
  c.style.setProperty('--ppu', u);
  c.style.width = innerWidth / u + 'px';
  c.style.height = innerHeight / u + 'px';
};
function mast() {
  return (
    '<div class="mast-inner"><div class="signature">' +
    img('kiln', 'mark') +
    '<strong>Kiln</strong></div><div class="thread"><i></i></div><div class="worldmeta">' +
    icon('journal_bases_altars') +
    '<span>Embervale</span><i></i>' +
    icon('network_good', 'connection') +
    '<span class="muted">Connected</span></div></div>'
  );
}
function nav() {
  return (
    '<div class="navtop">' +
    cap('Game menu') +
    '</div>' +
    sections
      .map(
        (s, i) =>
          (i === 5
            ? '<div class="navdivide">' + cap('Developer') + '</div>'
            : '') +
          '<button type="button" class="navrow ' +
          (state.section === s ? 'selected' : '') +
          '" data-act="page:' +
          s +
          '" ' +
          (state.section === s ? 'aria-current="page"' : '') +
          '>' +
          icon(navIcons[i]) +
          '<span>' +
          s +
          '</span>' +
          (i === 4 ? '<em>2</em>' : '') +
          '</button>',
      )
      .join('') +
    '<div class="profile">' +
    icon('private_game') +
    '<div>' +
    cap('Active profile') +
    '<strong>Springlands</strong></div></div>'
  );
}
function footer() {
  const pad = state.device === 'pad';
  const hint = (g, t) => '<span class="hint">' + g + esc(t) + '</span>';
  const searching = state.section === 'Mods' || (state.section === 'Settings' && !state.owner);
  const modSettings = state.section === 'Mods' && filterList().length && ownerForMod(state.selected);
  let out = pad
    ? [
        hint(
          glyph('Shoulder_Left_Upper') + glyph('Shoulder_Right_Upper'),
          'Sections',
        ),
        hint(glyph('Dpad'), 'Move'),
        hint(glyph('Generic_Stick_Right'), 'Scroll'),
        ...(searching
          ? [hint(glyph('Face_Top'), 'Search')]
          : []),
        ...(modSettings ? [hint(glyph('Face_Left'), 'Settings')] : []),
        hint(glyph('Face_Bottom'), 'Choose'),
        hint(glyph('Face_Right'), 'Back'),
      ]
    : [
        hint(key('Q') + key('E'), 'Sections'),
        ...(searching
          ? [hint(key('Ctrl') + key('F'), 'Search')]
          : []),
        ...(state.section === 'Mods' ? [hint(key('↑') + key('↓'), 'Scroll')] : []),
        ...(modSettings ? [hint(key('S'), 'Settings')] : []),
        hint(key('Enter'), 'Choose'),
        hint(key('Esc'), 'Back'),
      ];
  return (
    '<div class="foot-inner"><span class="footleft"><i></i>Kiln mod framework</span><div class="hintset">' +
    out.join('') +
    '</div></div>'
  );
}
function rows() {
  const list = filterList();
  return list.length
    ? list
        .map(
          (m) =>
            '<button type="button" class="modrow ' +
            (m.i === state.selected ? 'selected' : '') +
            '" data-act="mod:' +
            m.i +
            '" aria-pressed="' +
            (state.selected === m.i) +
            '"><span class="thumb">' +
            modIcon(m) +
            '</span><span class="rowname"><strong>' +
            m.name +
            '</strong><small>' +
            m.author + ' · ' + m.engine +
            '</small></span><span class="ver">' +
            m.version +
            '</span>' +
            badge(packageStatus(m)) +
            '</button>',
        )
        .join('')
    : '<div class="empty"><h3>No matching mods</h3><p>Try another name, author, or filter.</p>' +
        btn('Clear filters', 'clear', 'primary') +
        '</div>';
}
function modDetail() {
  const m = mods[state.selected];
  return (
    '<div class="art mod-art"><div class="orbit"></div>' + modIcon(m, 'artwork') +
    '<span class="artlabel">Mod details</span></div>' +
    '<div class="detailbody"><div class="eyeline">' +
    cap(m.engine + ' mod') +
    badge(packageStatus(m)) +
    '</div><h2>' +
    m.name +
    '</h2><div class="byline">By ' +
    m.author +
    ' <i>·</i> Version ' +
    m.version +
    '</div><p class="description">' +
    m.desc +
    '</p>' +
    sectionHead('Installation') +
    line('Runs on', m.side) +
    line(
      m.status === 'Error' ? 'Missing requirement' : 'Load order',
      m.status === 'Error'
        ? 'Workshop Library'
        : m.status === 'Off'
          ? 'Disabled'
          : 'Position ' + (state.selected + 1),
    ) +

    '</div><div class="actions">' +
    (state.selected === 0
      ? btn('Open altar ledger', 'ledger', 'primary')
      : m.engine === 'ShroudForge'
        ? btn(
            m.status === 'Off' ? 'Enable mod' : 'Disable mod',
            'sf',
            'primary',
          )
        : btn(
            m.status === 'Error' ? 'View error' : 'View installation',
            'installation',
            'primary',
          )) +
    (ownerForMod(state.selected) ? btn('Settings', 'modsettings') : '') +
    '</div>'
  );
}
function modsPage() {
  return (
    '<div class="split mods-split"><section class="panel book modlist">' +
    head(
      'Installed mods',
      '<span class="counter">' + mods.length + ' mods</span>',
    ) +
    '<div class="searchline"><label class="search"><i aria-hidden="true"></i><input id="search" type="search" autocomplete="off" aria-label="Search installed mods" placeholder="Search mods or authors" value="' +
    esc(state.query) +
    '"></label><button class="select" data-act="engines">' +
    esc(state.engine) +
    ' <span>⌄</span></button></div><div class="tabs">' +
    ['All', 'On', 'Off', 'Error', 'Needs restart']
      .map((x) => tab(x, 'filter:' + x, state.filter === x))
      .join('') +
    '</div><div class="listwindow"><div id="modrows" class="scroller">' +
    rows() +
    '</div><div id="modtrack" role="scrollbar" tabindex="0" aria-label="Scroll installed mods" aria-controls="modrows" aria-orientation="vertical"><i></i></div></div>' +
    '<div class="listfoot"><span id="resultcount"></span><span class="device-label">Installed on this device</span>' +
    '<span class="scrolllegend">Wheel <i>/</i> ' + glyph('Generic_Stick_Right') + ' Scroll list</span></div></section><section id="detail" class="panel framed detail">' +
    (filterList().length ? modDetail() : emptyDetail()) +
    '</section></div>'
  );
}
const toggle = (on, action, label) =>
  '<button class="toggle" data-act="' +
  action +
  '" role="switch" aria-checked="' +
  on +
  '" aria-label="' +
  esc(label) +
  '">' +
  img('fancy_button_toggle_' + (on ? 'on' : 'off')) +
  '<span>' +
  (on ? 'On' : 'Off') +
  '</span></button>';
const swatches = () =>
  '<div class="swatches">' +
  colors
    .map(
      ([name, c]) =>
        '<button class="swatch ' +
        (name === valuesFor(state.owner).tint ? 'chosen' : '') +
        '" style="--sw:' +
        c +
        '" data-act="color:' +
        name +
        '" aria-label="' +
        name +
        '" aria-pressed="' +
        (name === valuesFor(state.owner).tint) +
        '" title="' +
        name +
        '"></button>',
    )
    .join('') +
  '</div>';
const slots = () =>
  '<div class="slots">' +
  items
    .map(
      ([a, n]) =>
        '<button class="slot ' +
        (valuesFor(state.owner).item === a ? 'chosen' : '') +
        '" data-act="item:' +
        a +
        '" aria-label="' +
        n +
        '" aria-pressed="' +
        (valuesFor(state.owner).item === a) +
        '" title="' +
        n +
        '">' +
        img(a) +
        '</button>',
    )
    .join('') +
  '</div>';
const setting = (name, sub, ctrl) =>
  '<div class="settingrow"><div><strong>' +
  name +
  '</strong>' +
  (sub ? '<small>' + sub + '</small>' : '') +
  '</div><div>' +
  ctrl +
  '</div></div>';
const padLabel = (k) =>
  ({
    Y: 'Face_Top',
    X: 'Face_Left',
    A: 'Face_Bottom',
    B: 'Face_Right',
    LB: 'Shoulder_Left_Upper',
    RB: 'Shoulder_Right_Upper',
  })[k];
function keysPage() {
  const clashes = state.keys.map(
    (k, i) =>
      (k !== 'Unbound' && state.keys.some((v, j) => v === k && j !== i)) ||
      (state.padKeys[i] !== 'Unbound' &&
        state.padKeys.some((v, j) => v === state.padKeys[i] && j !== i)),
  );
  return (
    '<div class="split system-split"><section class="panel book">' +
    head('Key bindings') +
    '<div class="bodypad scroller">' +
    sectionHead('Action bindings') +
    '<div class="bindrow columns"><span>Action</span><span>Keyboard</span><span>Controller</span></div>' +
    bindings
      .map(
        (name, i) =>
          ([0, 1, 3].includes(i)
            ? '<div class="groupcap">' +
              cap(
                i === 0 ? 'Kiln' : i === 1 ? 'Flame Altars' : 'Hearth & Home',
              ) +
              '</div>'
            : '') +
          '<div class="bindrow ' +
          (clashes[i] ? 'clash' : '') +
          '"><div><strong>' +
          name +
          '</strong>' +
          (clashes[i]
            ? '<small class="warntext">◇ Shared binding</small>'
            : '') +
          '</div>' +
          ['keys', 'padKeys']
            .map(
              (k) =>
                '<button class="binding ' +
                (state.binding === i && state.captureSlot === k
                  ? 'listen'
                  : '') +
                '" data-act="bind:' +
                i +
                ':' +
                k +
                '" ' +
                (k === 'padKeys' && i === 0 ? 'disabled' : '') +
                '>' +
                (state.binding === i && state.captureSlot === k
                  ? 'Listening…'
                  : k === 'keys'
                    ? key(state.keys[i])
                    : padLabel(state.padKeys[i])
                      ? glyph(padLabel(state.padKeys[i]))
                      : state.padKeys[i]) +
                '</button>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '</div><div class="listfoot"><span>Select a binding to change it.</span></div></section><aside class="panel framed info"><div class="motif">' +
    icon('edit') +
    '</div>' +
    cap('Binding inspector') +
    '<h2>' +
    (state.binding !== -1 ? 'Rebind action' : 'Shared bindings') +
    '</h2><p>' +
    (state.binding !== -1
      ? 'Press a ' +
        (state.captureSlot === 'keys' ? 'keyboard key' : 'controller button') +
        ' to bind “' +
        bindings[state.binding] +
        '”.'
      : 'Actions that share a button can trigger together.') +
    '</p>' +
    sectionHead('Conflict') +
    (clashes.some(Boolean)
      ? bindings
          .map((n, i) =>
            clashes[i]
              ? line(
                  n,
                  key(state.keys[i]) +
                    (padLabel(state.padKeys[i])
                      ? glyph(padLabel(state.padKeys[i]))
                      : ''),
                )
              : '',
          )
          .join('')
      : badge('No clashes', 'ok')) +
    '<div class="bottom">' +
    (state.binding !== -1
      ? btn('Cancel rebind', 'cancelbind') +
        (state.binding > 0 ? btn('Unbind action', 'unbind') : '')
      : btn('Restore bindings', 'resetkeys')) +
    '</div></aside></div>'
  );
}
function serverPage() {
  return (
    '<div class="split system-split"><section class="panel book">' +
    head('Server', '<span class="counter">Private world</span>') +
    '<div class="bodypad scroller">' +
    sectionHead('Connected world') +
    '<div class="serverhero">' +
    img('tile_bases') +
    '<div>' +
    cap('Dedicated server') +
    '<h2>Embervale</h2><span class="muted">Springlands</span></div>' +
    badge('Online') +
    '</div><div class="stats">' +
    [
      ['Players', '3 / 8'],
      ['Round trip', '24 ms'],
      ['Mod sync', 'Up to date'],
    ]
      .map(([a, b]) => '<div>' + cap(a) + '<strong>' + b + '</strong></div>')
      .join('') +
    '</div>' +
    sectionHead('Players', '<span>3 online</span>') +
    [
      ['Aster', 'Host', 'Local'],
      ['Wren', 'Member', '24 ms'],
      ['Rowan', 'Member', '31 ms'],
    ]
      .map(
        ([a, b, c]) =>
          '<div class="player">' +
          icon('shield') +
          '<strong>' +
          a +
          '</strong><span>' +
          b +
          '</span><em>' +
          c +
          '</em></div>',
      )
      .join('') +
    '</div></section><aside class="panel framed info"><div class="motif">' +
    icon('dedicated') +
    '</div>' +
    cap('Server windows') +
    '<h2>World setup</h2><p>Choose which setup windows Embervale can offer when you join.</p>' +
    sectionHead('Permissions') +
    setting(
      'Server windows',
      'All worlds',
      toggle(state.serverWindows, 'serverwin', 'Server windows'),
    ) +
    setting(
      'On this server',
      'Embervale',
      toggle(state.here, 'here', 'On this server'),
    ) +
    '<div class="bottom">' +
    btn(
      'Open setup window',
      'setup',
      'primary',
      state.serverWindows && state.here ? '' : 'disabled',
    ) +
    '</div></aside></div>'
  );
}
function conflictsPage() {
  let g = gates[state.chosenGate];
  return (
    '<div class="split system-split"><section class="panel book">' +
    head('Conflicts', badge('2 overlaps', 'warn', '◇')) +
    '<div class="bodypad scroller">' +
    sectionHead('The Gate') +
    '<p class="intro">Inspect changes that two mods make to the same setting. Load order determines which value is used.</p>' +
    gates
      .map(
        (r, i) =>
          '<button class="gatecard ' +
          (state.chosenGate === i ? 'chosen' : '') +
          '" data-act="gate:' +
          i +
          '"><div class="gateicon">' +
          icon(i ? 'recipe_category_essential' : 'journal_bases_altars') +
          '</div><div>' +
          cap(r[1]) +
          '<h3>' +
          r[0] +
          '</h3><small>' +
          r[2] +
          ' <i>·</i> ' +
          r[3] +
          '</small></div><b>›</b></button>',
      )
      .join('') +
    sectionHead('Effective changes') +
    line('Records with overlapping edits', '2') +
    line('Resolution', 'By load order') +
    '</div></section><aside class="panel framed info"><div class="motif">' +
    icon('shield') +
    '</div>' +
    cap('Change history') +
    '<h2>' +
    g[0] +
    '</h2><p>' +
    g[1] +
    ' · Two mod changes</p>' +
    sectionHead('Applied order') +
    '<div class="history"><div>' +
    cap('Earlier change') +
    '<h3>' +
    g[3] +
    '</h3><span>' +
    g[5] +
    '</span></div><div>' +
    badge('Effective', 'ok', '◆') +
    '<h3>' +
    g[2] +
    '</h3><span>' +
    g[4] +
    '</span></div></div><div class="bottom">' +
    (state.raw
      ? '<code>' +
        ['world.altar.build_radius', 'compass.altar.pin_distance'][
          state.chosenGate
        ] +
        '</code>'
      : '') +
    btn(state.raw ? 'Hide raw ID' : '#  Show raw ID', 'raw') +
    '</div></aside></div>'
  );
}
const logs = [
  ['18:42:17', 'Info', 'World session opened', 'Embervale'],
  ['18:42:18', 'Info', 'Mod catalog refreshed', 'Kiln'],
  ['18:42:18', 'Warning', 'Two changes overlap', 'The Gate'],
  ['18:42:19', 'Error', 'Workshop Library is missing', 'Workshop Orders'],
  ['18:42:20', 'Info', 'Altar ledger loaded', 'Flame Altars'],
];
function toolsPage() {
  const t = state.toolTab;
  const rec = [
    ...logs,
    ...(state.logTest
      ? [['18:42:21', 'Info', 'Test notice shown', 'Kiln']]
      : []),
  ].filter((x) => state.logFilter === 'All' || x[1] === state.logFilter);
  return (
    '<div class="split system-split"><section class="panel book">' +
    head('Developer tools') +
    '<div class="tabs">' +
    ['Log', 'Hooks', 'Status']
      .map((x) => tab(x, 'tooltab:' + x, t === x))
      .join('') +
    '</div><div class="bodypad scroller">' +
    (t === 'Log'
      ? sectionHead(
          'Session log',
          '<button class="select" data-act="severity">' +
            state.logFilter +
            ' levels ⌄</button>',
        ) +
        rec
          .map(
            ([time, level, msg, src]) =>
              '<div class="logrow"><time>' +
              time +
              '</time><div><strong>' +
              msg +
              '</strong><small>' +
              src +
              '</small></div>' +
              badge(
                level,
                level === 'Error'
                  ? 'bad'
                  : level === 'Warning'
                    ? 'warn'
                    : 'info',
                level === 'Error' ? '×' : level === 'Warning' ? '!' : 'i',
              ) +
              '</div>',
          )
          .join('')
      : t === 'Hooks'
        ? sectionHead('Installed hooks') +
          ['Overlay present', 'Controller input', 'Menu entry', 'HUD notices']
            .map((x) => line(x, badge('Ready')))
            .join('')
        : sectionHead('Runtime status') +
          line('Game session', 'In world') +
          line('Overlay surface', '1920 × 1080') +
          line('Render time', '0.8 ms') +
          line('Input', 'Keyboard and gamepad')) +
    '</div></section><aside class="panel framed info"><div class="motif">' +
    icon('cogwheel') +
    '</div>' +
    cap('Overlay status') +
    '<h2>Runtime</h2><p>Current overlay and service health for this session.</p>' +
    sectionHead('Services') +
    line('Overlay', badge('Ready')) +
    line('Network', badge('Synced')) +
    line('Active hooks', '4 / 4') +
    line('Failed mods', '1') +
    '<div class="bottom">' +
    btn('Send test toast', 'testtoast', 'primary') +
    '</div></aside></div>'
  );
}
const messages = [
  [
    'info',
    'info_circle',
    'Information',
    'Server settings received',
    'Embervale has synced its world rules.',
  ],
  [
    'ok',
    'checkmark',
    'Success',
    'Altar pinned',
    'Cinderwatch is marked on your compass.',
  ],
  [
    'warn',
    'warning_triangle',
    'Warning',
    'Restart needed',
    'The new tracking radius applies next launch.',
  ],
  [
    'bad',
    'unfulfilled',
    'Error',
    'Workshop Orders could not load',
    'Install Workshop Library in the launcher.',
  ],
];
function toast([tone, symbol, kind, title, body]) {
  return (
    '<article class="toast ' +
    tone +
    '">' +
    icon(symbol) +
    '<div>' +
    cap(kind) +
    '<strong>' +
    esc(title) +
    '</strong><small>' +
    esc(body) +
    '</small></div><i class="sparkmark"></i></article>'
  );
}
function ledger() {
  return (
    '<div class="window panel framed"><div class="winhead"><span>' +
    img('kiln', 'mark') +
    cap('Mod window') +
    '</span><button class="close" data-act="back" aria-label="Close altar ledger">×</button></div><div class="wintitle">' +
    img('tile_altar_level1') +
    '<div><h1>Flame Altars</h1><p>Embervale · Altar ledger</p></div></div>' +
    sectionHead('Your altars', '<span>3 of 6 built</span>') +
    '<div class="altargrid columns"><span>Altar</span><span>Level</span><span>Build radius</span></div>' +
    altars
      .map(
        ([n, r, l, v], i) =>
          '<button class="altargrid altarrow ' +
          (i === state.altar ? 'chosen' : '') +
          '" data-act="altar:' +
          i +
          '"><span>' +
          icon(state.pinned === i ? 'pin' : 'journal_bases_altars') +
          '<span><strong>' +
          n +
          '</strong><small>' +
          r +
          (state.pinned === i ? ' · Pinned' : '') +
          '</small></span></span><b>' +
          l +
          '</b><b>' +
          v +
          ' m</b></button>',
      )
      .join('') +
    '<div class="actions">' +
    btn(
      state.pinned === state.altar ? 'Unpin altar' : 'Pin altar',
      'pin',
      'primary',
    ) +
    btn('Settings', 'ledgeroptions') +
    '</div></div>'
  );
}
function feedback() {
  return (
    '<div class="servernotice">' +
    img('kiln', 'mark') +
    '<div>' +
    cap('Server notice') +
    '<strong>Embervale will restart in ten minutes.</strong></div></div><div class="hudline">' +
    icon('journal_bases_altars') +
    '<span>Cinderwatch</span><i>·</i><strong>84 m</strong></div><div class="toaststack">' +
    messages.map(toast).join('') +
    '</div><button class="sceneexit" data-act="back">' +
    key('Esc') +
    ' Back</button>'
  );
}
const pages = {
  Mods: modsPage,
  Settings: () => settingsPage(),
  Keys: keysPage,
  Server: serverPage,
  Conflicts: conflictsPage,
  Tools: toolsPage,
};
function render() {
  scale();
  document.body.dataset.scene = state.scene;
  document.body.dataset.device = state.device;
  document.body.classList.toggle('sharp', !state.blur);
  document.body.classList.toggle('instant', state.reduce);
  $('#shell').inert = state.scene !== 'menu' || !!state.modal;
  $('#scene').inert = !!state.modal;
  if (state.scene === 'menu') {
    $('#mast').innerHTML = mast();
    $('#nav').innerHTML = nav();
    $('#page').innerHTML = pages[state.section]();
    if (state.section === 'Mods') installLibrary();
    $('#hints').innerHTML = footer();
  }
  $('#scene').innerHTML =
    state.scene === 'ledger'
      ? ledger()
      : state.scene === 'feedback'
        ? feedback()
        : state.scene === 'closed'
          ? '<button class="reopen action primary" data-act="open"><span>Open Kiln menu</span></button>'
          : '';
  $('#overlay').innerHTML = state.modal ? modalHTML() : '';
  document.title =
    'Kiln · ' + (state.scene === 'menu' ? state.section : state.scene);
}
const options = (list, act, current) =>
  '<div class="options">' +
  list
    .map(
      (x) =>
        '<button class="option ' +
        (x === current ? 'chosen' : '') +
        '" data-act="' +
        act +
        ':' +
        esc(x) +
        '">' +
        esc(x) +
        (x === current ? ' <span>◆</span>' : '') +
        '</button>',
    )
    .join('') +
  '</div>';
function modalHTML() {
  let title = '',
    content = '',
    actions = '',
    kicker = 'Kiln',
    danger = false;
  switch (state.modal) {
    case 'reset':
      title = 'Reset ' + esc(owners[state.owner].name) + ' settings?';
      kicker = 'Confirm changes';
      content =
        '<p>Restore the editable settings for ' + esc(owners[state.owner].name) + ' to their defaults? You can undo this change.</p>';
      actions =
        btn('Keep settings', 'dismiss') +
        btn('Reset to defaults', 'doreset', 'destructive');
      danger = true;
      break;
    case 'engines':
      title = 'Filter by engine';
      content = options(
        ['All engines', ...engines],
        'engine',
        state.engine,
      );
      break;
    case 'choice': {
      const field = fieldFor(state.focusedField);
      title = field.name;
      content = options(field.choices, 'choose', fieldValue(field));
      break;
    }
    case 'severity':
      title = 'Log level';
      content = options(
        ['All', 'Info', 'Warning', 'Error'],
        'level',
        state.logFilter,
      );
      break;
    case 'setup':
      title = 'World setup';
      kicker = 'Embervale · Server window';
      content =
        '<p>Choose the greeting shown when players join Embervale.</p><label class="fieldlabel">Welcome message<input type="text" id="greeting" maxlength="80" value="' +
        esc(
          state.greetDraft ??
            state.greeting ??
            'Welcome to Embervale, Flameborn.',
        ) +
        '"></label>';
      actions =
        btn('Cancel', 'dismiss') +
        btn('Save greeting', 'savegreeting', 'primary');
      break;
    case 'installation': {
      let m = mods[state.selected];
      title = m.name;
      kicker = 'Installation';
      content =
        '<p>' +
        (m.status === 'Error'
          ? 'Install the missing Workshop Library dependency in the launcher, then restart the game.'
          : m.status === 'Off'
            ? 'This package is disabled in the current profile.'
            : 'This package is loaded and ready. Manage the installed version in the launcher.') +
        '</p>' +
        line('Engine', m.engine) +
        line('Installed version', m.version);
      break;
    }
    case 'resetkeys':
      title = 'Restore default bindings?';
      content =
        '<p>Replace your custom shortcuts with the defaults for this profile.</p>';
      actions =
        btn('Keep bindings', 'dismiss') +
        btn('Restore defaults', 'dokeys', 'destructive');
      break;
    case 'searchpad':
    case 'greetpad': {
      const greeting = state.modal === 'greetpad';
      title = greeting ? 'Edit greeting' : state.section === 'Settings' ? 'Find settings' : 'Find a mod';
      kicker = greeting ? 'Embervale' : state.section === 'Settings' ? 'Settings' : 'Installed library';
      content =
        '<label class="fieldlabel">' +
        (greeting ? 'Welcome message' : state.section === 'Settings' ? 'Search settings by owner' : 'Search by name or author') +
        '<input id="padquery" type="text" maxlength="' +
        (greeting ? 80 : 100) +
        '" value="' +
        esc(greeting ? state.greetDraft : state.section === 'Settings' ? state.settingQuery : state.query) +
        '"></label><div class="letterboard">' +
        Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?')
          .map((x) => '<button data-act="letter:' + x + '">' + x + '</button>')
          .join('') +
        '</div>';
      actions =
        btn('Space', 'letter: ') +
        btn('Delete', 'delchar') +
        btn('Clear', 'padclear') +
        btn(
          greeting ? 'Use greeting' : 'Show results',
          greeting ? 'padgreeting' : 'padfind',
          'primary',
        );
      break;
    }
    default:
      return '';
  }
  return (
    '<div class="scrim"></div><div class="dialog panel framed" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="winhead"><span>' +
    img('kiln', 'mark') +
    cap(kicker) +
    '</span><button class="close" data-act="dismiss" aria-label="Close dialog">×</button></div>' +
    (danger
      ? '<div class="dialogcrest">' + icon('journal_bases_altars') + '</div>'
      : '') +
    '<h2 id="dialog-title">' +
    title +
    '</h2>' +
    content +
    (actions ? '<div class="actions">' + actions + '</div>' : '') +
    '</div>'
  );
}
function announce(title, body = '', tone = 'ok') {
  clearTimeout(announce.timer);
  $('#live').innerHTML = toast([
    tone,
    tone === 'bad'
      ? 'unfulfilled'
      : tone === 'warn'
        ? 'warning_triangle'
        : tone === 'info'
          ? 'info_circle'
          : 'checkmark',
    tone === 'bad'
      ? 'Error'
      : tone === 'warn'
        ? 'Warning'
        : tone === 'info'
          ? 'Information'
          : 'Success',
    title,
    body,
  ]);
  announce.timer = setTimeout(() => $('#live').replaceChildren(), 3600);
}
