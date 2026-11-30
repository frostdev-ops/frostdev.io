'use strict';

const owners = {
  kiln: { name: 'Kiln', icon: 'kiln', fields: [
    { id: 'blur', name: 'World blur', group: 'Appearance & input', default: true, desc: 'Blur the world behind open menus and windows.' },
    { id: 'sound', name: 'Interface sounds', default: true, desc: 'Play the game’s menu cues when you move between controls.' },
    { id: 'reduce', name: 'Reduced motion', default: false, desc: 'Open panels and show notices with instant transitions.' },
    { id: 'glyphs', name: 'Controller glyphs', default: 'Automatic', choices: ['Automatic', 'Xbox', 'PlayStation'], desc: 'Choose the button symbols shown in hints. Automatic follows the connected controller.' },
  ] },
  graphics: { name: 'Graphics', icon: 'cogwheel', fields: [
    { id: 'fps', name: 'Frame limit', group: 'Graphics profile', default: '60 fps', choices: ['60 fps', '90 fps', '120 fps', '144 fps'], desc: 'Set the maximum number of frames rendered each second.' },
    { id: 'upscaler', name: 'Upscaler', default: 'Game default', locked: 'Game profile', desc: 'Kiln follows the upscaler selected in the game’s graphics menu.' },
    { id: 'readout', name: 'Performance readout', default: false, desc: 'Show a frame-rate readout during play.' },
  ] },
  altars: { mod: 0, fields: [
    { id: 'pins', name: 'Show altar pins', group: 'Map & compass', default: true, desc: 'Mark your pinned Flame Altar on the compass.' },
    { id: 'radius', name: 'Tracking radius', default: 160, range: [40, 240, 10], unit: 'm', restart: true, desc: 'Choose how far from a Flame Altar its compass pin remains visible. The ledger reads this distance when the game starts.' },
    { id: 'mode', name: 'Pin priority', default: 'Nearest altar', choices: ['Nearest altar', 'Highest level', 'Pinned altar'], desc: 'Choose which pin takes priority when more than one altar is in range.' },
    { id: 'tint', name: 'Compass colour', group: 'Appearance & offerings', default: 'Gold', desc: 'Choose the colour of your altar marker on the compass.' },
    { id: 'item', name: 'Tracked offering', default: 'spark', desc: 'Choose the offering to track in the altar ledger.' },
    { id: 'limit', name: 'World altar limit', default: 6, locked: 'Server host', desc: 'The host sets how many Flame Altars the world can hold. Embervale currently allows six.' },
  ] },
  hearth: { mod: 2, fields: [
    { id: 'names', name: 'Settlement names', group: 'Settlement ledger', default: true, desc: 'Show the name of each settlement beside its ledger entry.' },
    { id: 'order', name: 'Sort settlements', default: 'By name', choices: ['By name', 'By region'], desc: 'Choose how settlements are ordered when you open the ledger.' },
  ] },
  journal: { mod: 3, fields: [
    { id: 'notes', name: 'Show field notes', group: 'Landmarks', default: true, desc: 'Display your field notes beside discovered landmarks.' },
    { id: 'sort', name: 'Journal order', default: 'By region', choices: ['By region', 'Most recent'], desc: 'Choose how to group the landmarks in your journal.' },
  ] },
  lanterns: { mod: 14, fields: [
    { id: 'light', name: 'Lantern light', group: 'Waylights', default: 'Warm amber', choices: ['Warm amber', 'Moon white', 'Shroud blue'], desc: 'Choose the light used for newly placed lanterns. Existing lanterns keep their colour until you relight them.' },
    { id: 'dusk', name: 'Kindle at dusk', default: true, desc: 'Light your waylights automatically as the sun sets.' },
  ] },
};
for (const owner of Object.values(owners)) {
  if (owner.mod !== undefined) owner.name = mods[owner.mod].name;
  owner.values = Object.fromEntries(owner.fields.map(f => [f.id, f.default]));
  owner.loaded = { ...owner.values };
}
// The review profile opens mid-session with one pending restart and one personal preference.
owners.altars.undo = { ...owners.altars.values };
owners.altars.values.radius = 180;
owners.hearth.values.order = 'By region';
const ownerForMod = i => Object.keys(owners).find(k => owners[k].mod === i);
const valuesFor = id => owners[id].values;
const fieldFor = id => owners[state.owner].fields.find(f => f.id === id);
const fieldValue = f => valuesFor(state.owner)[f.id];
const fieldDisplay = (f, v) => {
  if (f.id === 'item') return items.find(([k]) => k === v)[1];
  if (typeof v === 'boolean') return v ? 'On' : 'Off';
  return String(v) + (f.unit ? ' ' + f.unit : '');
};
const hasRestart = o => o.fields.some(f => f.restart && o.values[f.id] !== o.loaded[f.id]);
const customized = o => o.fields.some(f => !f.locked && o.values[f.id] !== f.default);
function ownerIcon(o) {
  if (o.icon === 'cogwheel') return icon(o.icon);
  return o.icon ? img(o.icon) : modIcon(mods[o.mod]);
}
function ownerRows() {
  const matches = Object.entries(owners).filter(([, o]) =>
    o.name.toLowerCase().includes(state.settingQuery.trim().toLowerCase()));
  if (!matches.length) return '<div class="empty"><h3>No matching settings</h3><p>Try another mod name.</p>' + btn('Clear search', 'clearowners') + '</div>';
  let group = '';
  return matches.map(([id, o]) => {
    const category = o.icon ? 'Kiln preferences' : 'Mod settings';
    const divider = group === category ? '' : sectionHead(category);
    group = category;
    const marker = hasRestart(o) ? badge('Needs restart') : customized(o) ? badge('Modified', 'info', '◇') : '';
    return divider + '<button class="modrow ownerrow" data-act="owner:' + id + '"><span class="thumb">' +
      ownerIcon(o) + '</span><span class="rowname"><strong>' + esc(o.name) + '</strong><small>' +
      o.fields.length + ' settings</small></span>' + marker + '<b class="row-next" aria-hidden="true">›</b></button>';
  }).join('');
}
function settingsPage() {
  if (!state.owner) return '<section class="panel book directory">' + head('Settings') +
    '<div class="searchline"><label class="search"><i aria-hidden="true"></i><input id="ownersearch" type="search" aria-label="Search settings by owner" placeholder="Search Kiln or a mod" value="' +
    esc(state.settingQuery) + '"></label></div><div class="scroller ownerrows">' + ownerRows() + '</div></section>';
  const o = owners[state.owner];
  return '<div class="split form-split"><section class="panel book settings"><div class="backline"><button data-act="owners">‹ &nbsp; Settings</button></div>' +
    head(o.name) + '<div class="formbody scroller">' + o.fields.map(fieldRow).join('') +
    (state.owner === 'lanterns' ? lanternActions() : '') + '</div><div class="actions">' +
    btn('Undo', 'undo', 'secondary', o.undo ? '' : 'disabled') +
    btn('Reset to defaults', 'reset') + '</div></section><aside id="fieldinfo" class="panel framed info">' +
    inspector() + '</aside></div>';
}
function fieldRow(f) {
  const value = fieldValue(f);
  let control;
  if (f.locked) control = '<button class="readvalue" aria-label="Inspect ' + f.name + '" data-act="inspect:' + f.id + '">' + fieldDisplay(f, value) + ' ◇</button>';
  else if (f.range) control = '<label class="ranger"><input id="' + f.id + '" type="range" aria-label="' + f.name + '" min="' + f.range[0] + '" max="' + f.range[1] + '" step="' + f.range[2] + '" value="' + value + '"><output for="' + f.id + '">' + fieldDisplay(f, value) + '</output></label>';
  else if (f.choices) control = '<button class="select" data-act="choice:' + f.id + '">' + esc(value) + ' <span>⌄</span></button>';
  else if (f.id === 'item') control = slots();
  else if (f.id === 'tint') control = swatches();
  else control = toggle(value, 'toggle:' + f.id, f.name);
  const note = f.restart ? badge('Needs restart') : f.locked ? (f.locked === 'Server host' ? 'Server-locked' : 'From game profile') :
    ['tint','item'].includes(f.id) ? fieldDisplay(f, value) : '';
  return (f.group ? sectionHead(f.group) : '') + '<div class="fieldwrap' + (state.focusedField === f.id ? ' inspected' : '') + '" data-field="' + f.id + '">' +
    setting(f.name, note, control) + '</div>';
}
function inspector() {
  const f = fieldFor(state.focusedField);
  const choices = f.choices || (f.id === 'item' ? items.map(x => x[1]) :
    f.id === 'tint' ? colors.map(x => x[0]) : typeof f.default === 'boolean' ? ['Off','On'] : null);
  return '<div class="motif">' + icon(f.locked ? 'shield' : 'cogwheel') + '</div>' +
    cap('Setting details') + '<h2>' + f.name + '</h2><p>' + f.desc + '</p>' +
    sectionHead('Value') + line('Current', fieldDisplay(f, fieldValue(f))) + line('Default', fieldDisplay(f, f.default)) +
    (f.range ? line('Range', f.range[0] + '–' + f.range[1] + ' ' + f.unit) + line('Increment', f.range[2] + ' ' + f.unit) :
      line('Choices', choices ? choices.join(' · ') : fieldDisplay(f, f.default))) +
    sectionHead('Scope') + line('Changed by', f.locked || 'Player') +
    line('Takes effect', f.restart ? 'Next launch' : 'Immediately') +
    (f.restart && fieldValue(f) !== owners[state.owner].loaded[f.id] ?
      '<div class="pending">' + badge('Needs restart') + '<small>Active this session · ' + fieldDisplay(f, owners[state.owner].loaded[f.id]) + '</small></div>' : '');
}
let lanternLight = 'Warm amber';
let priorLight = null;
function lanternActions() {
  return '<div class="provider-actions">' + sectionHead('Lantern Keeper actions') +
    '<p>Relight the three nearby lanterns with your chosen light.</p><div>' +
    btn('Apply to lanterns', 'relight', 'primary') + btn('Restore lanterns', 'restorelights', 'secondary', priorLight === null ? 'disabled' : '') +
    '</div><small>Nearby lanterns · ' + lanternLight + '</small></div>';
}
function inspectField(id) {
  if (!state.owner || !id || id === state.focusedField) return;
  state.focusedField = id;
  $$('.fieldwrap').forEach(el => el.classList.toggle('inspected', el.dataset.field === id));
  $('#fieldinfo').innerHTML = inspector();
}
function setPreference(id, value, remember = true) {
  const o = owners[state.owner], f = fieldFor(id);
  if (!f || f.locked || o.values[id] === value) return;
  if (remember) o.undo = { ...o.values };
  o.values[id] = value;
  applyPreferences();
}
function applyPreferences() {
  const { blur, sound, reduce, glyphs } = owners.kiln.values;
  Object.assign(state, { blur, sound, reduce, padFamilyLock: glyphs !== 'Automatic' });
  if (state.padFamilyLock) state.family = glyphs === 'Xbox' ? 'XB' : 'PS';
}
function openOwner(id) {
  if (!owners[id]) return;
  if (!owners[id].name.toLowerCase().includes(state.settingQuery.trim().toLowerCase())) state.settingQuery = '';
  state.section = 'Settings';
  state.scene = 'menu';
  state.owner = id;
  state.focusedField = owners[id].fields[0].id;
  render();
  $('.fieldwrap :is(button,input)')?.focus({preventScroll: true});
  animatePage();
  cue('open');
}
function backToOwners() {
  const id = state.owner;
  state.owner = '';
  render();
  if (!focusAction('owner:' + id)) $('#ownersearch').focus();
  animatePage();
  cue('back');
}
