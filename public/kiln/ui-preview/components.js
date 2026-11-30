'use strict';
const specimenStates = [
  'Normal',
  'Hover',
  'Pressed',
  'Focused',
  'Disabled',
  'Error',
];
const demos = [
  ['Primary button', () => btn('Open ledger', 'demo', 'primary')],
  ['Secondary button', () => btn('Cancel', 'demo')],
  ['Destructive button', () => btn('Remove pin', 'demo', 'destructive')],
  ['Toggle · off', () => toggle(false, 'demo', 'Show pins')],
  ['Toggle · on', () => toggle(true, 'demo', 'Show pins')],
  [
    'Checkbox · clear',
    () => '<span class="spec-check"><i></i> Show pins</span>',
  ],
  [
    'Checkbox · checked',
    () => '<span class="spec-check"><i>✓</i> Show pins</span>',
  ],
  [
    'Slider',
    () =>
      '<div class="spec-range"><i class="track"><b></b></i><span>160 m</span></div>',
  ],
  [
    'Dropdown · closed',
    () => '<div class="select">Nearest altar <span>⌄</span></div>',
  ],
  [
    'Dropdown · open',
    () =>
      '<div class="open-select"><div class="select">Nearest altar <span>⌃</span></div><div class="dropchoices"><span>◆ Nearest altar</span><span>Highest level</span></div></div>',
  ],
  [
    'Text field',
    (s) =>
      '<div class="spec-field">' +
      (s === 'error' ? '· · ·' : 'Cinderwatch') +
      (s === 'focused' ? '<i></i>' : '') +
      '</div>',
  ],
  [
    'Search',
    (s) =>
      '<label class="search"><i></i><span>' +
      (s === 'error' ? 'No matches' : 'Altar') +
      '</span></label>',
  ],
  [
    'Tabs',
    () =>
      '<div class="demo-tabs"><span class="tab chosen">Mods</span><span class="tab">Keys</span></div>',
  ],
  [
    'List row',
    () =>
      '<div class="spec-row">' +
      icon('journal_bases_altars') +
      '<span>Cinderwatch</span><b>›</b></div>',
  ],
  [
    'Card',
    () =>
      '<div class="spec-card">' +
      img('tile_bases') +
      '<div>' +
      cap('World') +
      '<strong>Embervale</strong></div></div>',
  ],
  [
    'Tooltip',
    (s) =>
      '<div class="tooltip">' +
      (s === 'error' ? 'Invalid radius' : 'Track this offering') +
      '</div>',
  ],
  ['Scrollbar', () => '<div class="scroll-demo"><span></span><i></i></div>'],
  [
    'Badge',
    (s) =>
      badge(
        s === 'error' ? 'Failed' : 'Ready',
        s === 'error' ? 'bad' : 'ok',
        s === 'error' ? '×' : '◆',
      ),
  ],
  [
    'Progress',
    (s) =>
      '<div class="spec-progress"><span><i></i></span><b>' +
      (s === 'error' ? 'Paused' : '3 / 6') +
      '</b></div>',
  ],
  [
    'Item slot · rare',
    () => '<div class="slot rare">' + img('core') + '</div>',
  ],
];
const labels = {
  'Primary button': 'Could not open',
  'Secondary button': 'Unavailable',
  'Destructive button': 'Remove failed',
  'Toggle · off': 'Locked by server',
  'Toggle · on': 'Could not save',
  'Checkbox · clear': 'Required',
  'Checkbox · checked': 'Could not save',
  Slider: 'Out of range',
  'Dropdown · closed': 'Choice unavailable',
  'Dropdown · open': 'Choice unavailable',
  'Text field': 'Name required',
  Search: 'Try another name',
  Tabs: 'Page unavailable',
  'List row': 'Missing altar',
  Card: 'World unavailable',
  Tooltip: 'Check the limits',
  Scrollbar: 'List unavailable',
  Badge: 'Load failed',
  Progress: 'Sync interrupted',
  'Item slot · rare': 'Item unavailable',
};
$('#matrix').innerHTML =
  '<div class="srow sheader" role="row"><b role="columnheader">Widget</b>' +
  specimenStates.map((n) => '<b role="columnheader">' + n + '</b>').join('') +
  '</div>' +
  demos
    .map(
      ([name, draw]) =>
        '<div class="srow ' +
        (name === 'Dropdown · open' ? 'tall' : '') +
        '" role="row"><h2 role="rowheader">' +
        name +
        '</h2>' +
        specimenStates
          .map(
            (n) =>
              '<div class="sample" role="cell" data-state="' +
              n.toLowerCase() +
              '"><div class="demo">' +
              draw(n.toLowerCase()) +
              '</div>' +
              (n === 'Error'
                ? '<small>! &nbsp;' + labels[name] + '</small>'
                : '') +
              '</div>',
          )
          .join('') +
        '</div>',
    )
    .join('');
document.getElementById('matrix').inert = true;
