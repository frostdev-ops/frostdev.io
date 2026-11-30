'use strict';
let lastHover = 0,
  priorFocus = '',
  lastAction = '',
  closing = false,
  oldButtons = [],
  repeatAt = 0;
const chosenFocus = new Map();
const selector = (a) => '[data-act="' + CSS.escape(a) + '"]';
const focusAction = (a) => {
  const e = document.querySelector(selector(a));
  if (e && !e.disabled && !e.closest('[inert]')) {
    e.focus({ preventScroll: true });
    return true;
  }
  return false;
};
const activeActions = () =>
  [
    ...(state.modal
      ? $('#overlay')
      : state.scene === 'menu'
        ? $('#shell')
        : $('#scene')
    ).querySelectorAll('button:not(:disabled),input:not(:disabled)'),
  ].filter((e) => e.offsetWidth && e.offsetHeight && !e.closest('[inert]'));
function cue(name) {
  if (
    !state.sound ||
    parms.has('still') ||
    !navigator.userActivation?.hasBeenActive
  )
    return;
  const a = new Audio('private/' + name + '.wav');
  a.volume = 0.23;
  a.play().catch(() => {});
}
function device(d) {
  if (state.device === d) return;
  state.device = d;
  document.body.dataset.device = d;
  if (state.scene === 'menu') $('#hints').innerHTML = footer();
}
function enterPose(el, start) {
  el.classList.add(start);
  void el.offsetWidth;
  el.classList.remove(start);
}
function animatePage() {
  enterPose($('#page'), 'enter-from');
}
function gotoSection(s) {
  if (s === state.section && state.scene === 'menu') {
    if (s === 'Settings' && state.owner) backToOwners();
    return;
  }
  if (s === 'Settings') state.owner = '';
  if (document.activeElement?.closest('#page'))
    chosenFocus.set(state.section, document.activeElement.dataset.act);
  state.section = s;
  state.binding = -1;
  state.scene = 'menu';
  state.modal = '';
  render();
  animatePage();
  cue('tabChange');
  if (state.device === 'pad' || document.body.classList.contains('navmode')) {
    if (!focusAction(chosenFocus.get(s) || ''))
      focusAction(s === 'Mods' ? 'mod:' + state.selected : 'page:' + s);
  }
}
function modal(m) {
  if (m === 'setup')
    state.greetDraft = state.greeting ?? 'Welcome to Embervale, Flameborn.';
  priorFocus = document.activeElement?.dataset.act || lastAction;
  state.modal = m;
  render();
  const actions = activeActions();
  (
    actions.find((e) => e.classList.contains('chosen')) ||
    actions.find((e) => !e.classList.contains('close')) ||
    actions[0]
  )?.focus();
  cue('open');
}
function dismiss() {
  if (state.modal === 'greetpad') {
    state.modal = 'setup';
    render();
    $('#greeting').focus();
    cue('back');
    return;
  }
  state.modal = '';
  render();
  focusAction(priorFocus);
  cue('back');
}
function repaint(a) {
  render();
  if (a) focusAction(a);
}
function closeMenu() {
  if (closing) return;
  closing = true;
  document.body.classList.add('leaving');
  cue('close');
  setTimeout(
    () => {
      chosenFocus.set(state.section, document.activeElement?.dataset.act);
      state.scene = 'closed';
      state.binding = -1;
      closing = false;
      document.body.classList.remove('leaving');
      render();
      focusAction('open');
    },
    state.reduce ? 0 : 150,
  );
}
function openMenu() {
  state.scene = 'menu';
  render();
  $('#shell').classList.add('open-settle');
  enterPose($('#shell'), 'open-from');
  cue('open');
  focusAction(chosenFocus.get(state.section) || 'page:' + state.section);
}
function back() {
  if (demoReturn) return endNoticeDemo();
  if (state.modal) return dismiss();
  if (state.binding !== -1) {
    state.binding = -1;
    repaint(lastAction);
    cue('back');
    return;
  }
  if (state.scene === 'menu') {
    if (state.section === 'Settings' && state.owner) return backToOwners();
    if (document.activeElement?.id === 'ownersearch') {
      (document.querySelector('.ownerrow') || $(selector('page:Settings'))).focus();
      return;
    }
    if (document.activeElement?.id === 'search') {
      document.activeElement.blur();
      focusAction('mod:' + state.selected);
      cue('back');
      return;
    }
    if (document.activeElement?.closest('#detail')) {
      focusAction('mod:' + state.selected);
      cue('back');
      return;
    }
    if (
      document.activeElement?.closest('#page') &&
      (state.device === 'pad' || document.body.classList.contains('navmode'))
    ) {
      focusAction('page:' + state.section);
      cue('back');
      return;
    }
    closeMenu();
  } else if (state.scene === 'closed') return;
  else {
    state.scene = 'menu';
    state.section = state.menuReturn || 'Mods';
    render();
    focusAction(state.section === 'Mods' ? 'ledger' : 'page:' + state.section);
    cue('close');
  }
}
function capture(value, deviceName) {
  if (state.binding < 0) return false;
  const idx = state.binding;
  if ((state.captureSlot === 'keys') !== (deviceName === 'keys')) {
    cue('entryTriggerFailed');
    return true;
  }
  if (idx === 0 && deviceName !== 'keys') {
    cue('entryTriggerFailed');
    return true;
  }
  state[state.captureSlot][idx] = value;
  state.binding = -1;
  repaint('bind:' + idx + ':' + state.captureSlot);
  cue('entryTrigger');
  announce('Binding saved', bindings[idx] + ' · ' + value);
  return true;
}
function act(action) {
  lastAction = action;
  const [a, b, c] = action.split(':');
  if (a === 'page') return gotoSection(b);
  if (a === 'back') return back();
  if (a === 'dismiss') return dismiss();
  if (a === 'open') return openMenu();
  if (
    [
      'engines',
      'severity',
      'reset',
      'setup',
      'installation',
      'resetkeys',
      'searchpad',
    ].includes(a)
  )
    return modal(a);
  if (a === 'modsettings') return openOwner(ownerForMod(state.selected));
  if (a === 'owner') return openOwner(b);
  if (a === 'owners') return backToOwners();
  if (a === 'clearowners') {
    state.settingQuery = '';
    render();
    return $('#ownersearch').focus();
  }
  if (a === 'mod') {
    modPick(+b, true);
    cue('columnChange');
    return;
  }
  if (a === 'filter' || a === 'engine' || a === 'clear') {
    if (a === 'filter') state.filter = b;
    if (a === 'engine') {
      state.engine = b;
      state.modal = '';
    }
    if (a === 'clear') {
      state.filter = 'All';
      state.engine = 'All engines';
      state.query = '';
    }
    render();
    syncList();
    focusAction(
      a === 'engine' ? 'engines' : a === 'clear' ? 'filter:All' : action,
    );
    cue('tabChange');
    return;
  }
  if (a === 'ledger') {
    state.menuReturn = state.section;
    state.scene = 'ledger';
    repaint('altar:' + state.altar);
    cue('open');
    return;
  }
  if (a === 'ledgeroptions') {
    return openOwner('altars');
  }
  if (a === 'altar') {
    state.altar = +b;
    repaint(action);
    cue('columnChange');
    return;
  }
  if (a === 'pin') {
    state.pinned = state.pinned === state.altar ? -1 : state.altar;
    repaint(action);
    announce(
      state.pinned < 0 ? 'Altar unpinned' : 'Altar pinned',
      altars[state.altar][0],
    );
    cue('entryTrigger');
    return;
  }
  if (a === 'sf') {
    const selected = state.selected, m = mods[selected];
    m.status = m.status === 'Off' ? 'On' : 'Off';
    render();
    if (state.selected !== selected || !focusAction('sf'))
      focusAction(filterList().length ? 'mod:' + state.selected : 'filter:' + state.filter);
    cue('settingWidgetToggle');
    return;
  }
  if (a === 'tooltab') {
    state.toolTab = b;
    repaint(action);
    animatePage();
    cue('tabChange');
    return;
  }
  if (a === 'inspect') return inspectField(b);
  if (a === 'choice') {
    inspectField(b);
    return modal('choice');
  }
  if (['choose', 'toggle', 'color', 'item'].includes(a)) {
    const id = a === 'choose' ? state.focusedField : a === 'color' ? 'tint' : a === 'item' ? 'item' : b;
    inspectField(id);
    setPreference(id, a === 'toggle' ? !fieldValue(fieldFor(id)) : b);
    state.modal = '';
    repaint(a === 'choose' ? 'choice:' + id : action);
    cue('settingWidgetToggle');
    return;
  }
  if (a === 'undo' || a === 'doreset') {
    const o = owners[state.owner];
    if (a === 'undo' && o.undo) {
      o.values = o.undo;
      o.undo = null;
    } else if (a === 'doreset') {
      if (customized(o)) {
        o.undo = { ...o.values };
        for (const f of o.fields) if (!f.locked) o.values[f.id] = f.default;
      }
      state.modal = '';
      announce('Defaults restored', o.name);
    }
    applyPreferences();
    repaint('reset');
    cue('entryTrigger');
    return;
  }
  if (a === 'relight' || a === 'restorelights') {
    if (a === 'relight') {
      priorLight = lanternLight;
      lanternLight = owners.lanterns.values.light;
    } else if (priorLight !== null) {
      lanternLight = priorLight;
      priorLight = null;
    }
    repaint('relight');
    announce(a === 'relight' ? 'Three lanterns relit' : 'Lantern light restored', lanternLight);
    cue('entryTrigger');
    return;
  }
  if (a === 'serverwin' || a === 'here') {
    const k = a === 'serverwin' ? 'serverWindows' : 'here';
    state[k] = !state[k];
    repaint(action);
    cue('settingWidgetToggle');
    return;
  }
  if (a === 'level') {
    state.logFilter = b;
    state.modal = '';
    repaint('severity');
    cue('entryTrigger');
    return;
  }
  if (a === 'bind') {
    state.binding = +b;
    state.captureSlot = c;
    repaint(action);
    cue('clickNeutral');
    return;
  }
  if (a === 'unbind') {
    if (state.binding > 0) {
      state[state.captureSlot][state.binding] = 'Unbound';
      state.binding = -1;
      repaint('resetkeys');
      cue('entryTrigger');
    }
    return;
  }
  if (a === 'cancelbind') {
    const prev = 'bind:' + state.binding + ':' + state.captureSlot;
    state.binding = -1;
    repaint(prev);
    cue('back');
    return;
  }
  if (a === 'dokeys') {
    state.keys = ['Insert', 'F6', 'G', 'F7'];
    state.padKeys = ['Pause menu', 'Y', 'X', 'Unbound'];
    state.binding = -1;
    state.modal = '';
    repaint('resetkeys');
    announce('Default bindings restored');
    cue('entryTrigger');
    return;
  }
  if (a === 'gate') {
    state.chosenGate = +b;
    repaint(action);
    cue('columnChange');
    return;
  }
  if (a === 'raw') {
    state.raw = !state.raw;
    repaint(action);
    cue('settingWidgetToggle');
    return;
  }
  if (a === 'savegreeting') {
    state.greeting = $('#greeting').value;
    dismiss();
    announce('Greeting saved', 'Embervale · World setup');
    return;
  }
  if (a === 'testtoast') {
    state.logTest = true;
    repaint(action);
    announce('Kiln overlay works', 'Test notice from Developer tools.');
    cue('menuUpdateNotification');
    return;
  }
  if (a === 'letter' || a === 'delchar' || a === 'padclear') {
    const input = $('#padquery');
    input.value =
      a === 'letter'
        ? (input.value + b).slice(0, input.maxLength)
        : a === 'delchar'
          ? input.value.slice(0, -1)
          : '';
    cue('textEnter');
    return;
  }
  if (a === 'padgreeting') {
    state.greetDraft = $('#padquery').value;
    state.modal = 'setup';
    render();
    focusAction('savegreeting');
    cue('entryTrigger');
    return;
  }
  if (a === 'padfind') {
    if (state.section === 'Settings') {
      state.settingQuery = $('#padquery').value;
      state.modal = '';
      render();
      document.querySelector('.ownerrow, [data-act="clearowners"]')?.focus();
      cue('entryTrigger');
      return;
    }
    state.query = $('#padquery').value;
    state.modal = '';
    render();
    syncList();
    focusAction(filterList().length ? 'mod:' + state.selected : 'clear');
    cue('entryTrigger');
    return;
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (b && !b.disabled) act(b.dataset.act);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    state.query = e.target.value;
    syncList();
  }
  if (e.target.id === 'ownersearch') {
    state.settingQuery = e.target.value;
    $('.ownerrows').innerHTML = ownerRows();
  }
  if (e.target.type === 'range' && e.target.closest('.fieldwrap')) {
    const el = e.target;
    inspectField(el.id);
    setPreference(el.id, +el.value, !el.hasAttribute('data-editing'));
    el.dataset.editing = 'true';
    el.nextElementSibling.textContent = fieldDisplay(fieldFor(el.id), +el.value);
    $('#fieldinfo').innerHTML = inspector();
    $(selector('undo')).disabled = !owners[state.owner].undo;
  }
});
document.addEventListener('change', e => {
  if (e.target.type === 'range') delete e.target.dataset.editing;
});
document.addEventListener('focusin', e => {
  const field = e.target.closest('.fieldwrap');
  if (field) inspectField(field.dataset.field);
  if (e.target.matches('#modrows .modrow')) modPick(+e.target.dataset.act.slice(4));
});
document.addEventListener('pointermove', (e) => {
  if (e.movementX || e.movementY) {
    device('keys');
    document.body.classList.remove('navmode');
  }
});
document.addEventListener('pointerover', (e) => {
  const field = e.target.closest('.fieldwrap');
  if (field && !state.modal && !document.body.classList.contains('navmode')) inspectField(field.dataset.field);
  const b = e.target.closest('button');
  if (
    b &&
    !b.disabled &&
    !b.contains(e.relatedTarget) &&
    performance.now() - lastHover > 1000
  ) {
    lastHover = performance.now();
    cue('mouseHover');
  }
});
document.addEventListener('pointerdown', (e) => {
  device('keys');
  document.body.classList.remove('navmode');
  if (e.target.closest('button:not(:disabled)')) cue('clickNeutral');
});
function move(dir) {
  const current = document.activeElement;
  if (!state.modal && state.section === 'Mods' && state.scene === 'menu' && (dir === 'up' || dir === 'down')) {
    const list = filterList();
    if (list.length && (current === document.body || current.id === 'modtrack' || current.matches('#modrows .modrow'))) {
      const pos = list.findIndex(m => m.i === state.selected);
      const next = Math.min(list.length - 1, Math.max(0, pos + (dir === 'down' ? 1 : -1)));
      if (next !== pos || !current.matches('#modrows .modrow')) {
        modPick(list[next].i, true);
        cue('highlightChange');
        return;
      }
    }
  }
  const elements = activeActions(),
    cur = document.activeElement;
  if (!elements.includes(cur)) {
    (
      elements.find((e) => e.matches('.selected,.chosen')) || elements[0]
    )?.focus();
    return;
  }
  if (cur.type === 'range' && ['left', 'right'].includes(dir)) {
    (dir === 'left' ? () => cur.stepDown() : () => cur.stepUp())();
    cur.dispatchEvent(new Event('input', { bubbles: true }));
    cur.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const box = cur.getBoundingClientRect(),
    vert = dir === 'up' || dir === 'down',
    sign = dir === 'up' || dir === 'left' ? -1 : 1;
  const center = (r, axis) =>
    axis === 'x' ? r.x + r.width / 2 : r.y + r.height / 2;
  const options = elements
    .filter((e) => e !== cur)
    .map((e) => {
      const r = e.getBoundingClientRect(),
        primary =
          sign * (center(r, vert ? 'y' : 'x') - center(box, vert ? 'y' : 'x')),
        cross = Math.abs(
          center(r, vert ? 'x' : 'y') - center(box, vert ? 'x' : 'y'),
        );
      const overlaps = vert
        ? r.right > box.left && r.left < box.right
        : r.bottom > box.top && r.top < box.bottom;
      return {
        e,
        primary,
        score: primary + cross * 0.65 + (overlaps ? 0 : 2000),
      };
    })
    .filter((o) => o.primary > 3)
    .sort((a, b) => a.score - b.score);
  if (options.length) {
    const e = options[0].e;
    if (e.matches('#modrows .modrow')) modPick(+e.dataset.act.split(':')[1], true);
    else e.focus();
    document.activeElement.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
    cue('highlightChange');
  }
}
function stepSection(delta) {
  if (!state.modal && state.scene === 'menu') {
    gotoSection(sections[(sections.indexOf(state.section) + 6 + delta) % 6]);
  }
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.key === 'F5') return;
  device('keys');
  document.body.classList.add('navmode');
  if (demoReturn && e.key !== 'Escape' && e.key !== 'Tab') return;
  if (e.key === 'Escape') {
    e.preventDefault();
    back();
    return;
  }
  if (state.binding !== -1) {
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault();
    capture(
      [
        e.ctrlKey ? 'Ctrl' : '',
        e.altKey ? 'Alt' : '',
        e.shiftKey ? 'Shift' : '',
        e.key.length === 1 ? e.key.toUpperCase() : e.key,
      ]
        .filter(Boolean)
        .join(' + '),
      'keys',
    );
    return;
  }
  if (
    e.ctrlKey &&
    e.key.toLowerCase() === 'f' &&
    state.scene === 'menu' &&
    !state.modal
  ) {
    e.preventDefault();
    if (state.section === 'Settings') {
      if (state.owner) backToOwners();
      $('#ownersearch').focus();
    } else {
      if (state.section !== 'Mods') gotoSection('Mods');
      $('#search').focus();
    }
    return;
  }
  const typing = e.target.matches('input') && e.target.type !== 'range';
  if (typing && e.key !== 'Tab') return;
  if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.altKey && !state.modal && state.scene === 'menu' && state.section === 'Mods' && filterList().length) {
    if (ownerForMod(state.selected)) {
      e.preventDefault();
      act('modsettings');
    }
    return;
  }
  if (e.key === 'Tab' && state.modal) {
    const els = activeActions();
    if (
      (e.shiftKey && e.target === els[0]) ||
      (!e.shiftKey && e.target === els.at(-1))
    ) {
      e.preventDefault();
      els[e.shiftKey ? els.length - 1 : 0]?.focus();
    }
    return;
  }
  if (e.key === 'Insert' && !state.modal) {
    e.preventDefault();
    state.scene === 'closed' ? openMenu() : closeMenu();
    return;
  }
  if (['q', 'e'].includes(e.key.toLowerCase()) && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    stepSection(e.key.toLowerCase() === 'q' ? -1 : 1);
    return;
  }
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    move(e.key.slice(5).toLowerCase());
  }
});
function padStep(p) {
  const held = p.buttons.map((b) => b.pressed),
    fresh = (i) => held[i] && !oldButtons[i];
  const ax = p.axes;
  if (held.some(Boolean) || ax.some((n) => Math.abs(n) > 0.55)) {
    device('pad');
    document.body.classList.add('navmode');
    if (!state.padFamilyLock) {
      const family = /dualshock|dualsense|playstation|054c/i.test(p.id)
        ? 'PS'
        : /xbox|xinput|045e/i.test(p.id)
          ? 'XB'
          : state.family;
      if (family !== state.family) {
        const focused = document.activeElement?.dataset.act;
        state.family = family;
        render();
        if (focused) focusAction(focused);
      }
    }
  }
  if (state.binding !== -1) {
    if (fresh(1)) back();
    else {
      const n = held.findIndex((v, i) => v && !oldButtons[i]);
      if (n >= 0)
        capture(
          [
            'A',
            'B',
            'X',
            'Y',
            'LB',
            'RB',
            'LT',
            'RT',
            'View',
            'Menu',
            'LS',
            'RS',
            'Up',
            'Down',
            'Left',
            'Right',
          ][n] || 'Button ' + (n + 1),
          'pad',
        );
    }
  } else if (fresh(9) && state.scene === 'closed') openMenu();
  else if (fresh(1)) back();
  else if (fresh(4) || fresh(5)) stepSection(fresh(4) ? -1 : 1);
  else if (
    fresh(3) &&
    state.scene === 'menu' &&
    (state.section === 'Mods' || (state.section === 'Settings' && !state.owner)) &&
    !state.modal
  )
    modal('searchpad');
  else if (fresh(2) && !state.modal && state.section === 'Mods' && state.scene === 'menu' && filterList().length && ownerForMod(state.selected)) act('modsettings');
  else if (fresh(0)) {
    const el = document.activeElement;
    if (el?.id === 'search' || el?.id === 'ownersearch') modal('searchpad');
    else if (el?.id === 'greeting') {
      state.greetDraft = el.value;
      state.modal = 'greetpad';
      render();
      focusAction('letter:A');
      cue('open');
    } else if (el?.id === 'padquery') focusAction('letter:A');
    else if (activeActions().includes(el) && el.tagName === 'BUTTON')
      el.click();
    else activeActions()[0]?.focus();
  } else {
    const dir =
      held[12] || ax[1] < -0.55
        ? 'up'
        : held[13] || ax[1] > 0.55
          ? 'down'
          : held[14] || ax[0] < -0.55
            ? 'left'
            : held[15] || ax[0] > 0.55
              ? 'right'
              : '';
    if (dir && performance.now() > repeatAt) {
      move(dir);
      repeatAt = performance.now() + 185;
    }
    if (!dir) repeatAt = 0;
    if (Math.abs(ax[3]) > 0.22 && !state.modal) {
      const pane =
        document.activeElement.closest('.scroller') || $('#page .scroller');
      if (pane) pane.scrollTop += ax[3] * 13;
    }
  }
  oldButtons = held;
}
function watchPad() {
  const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
  if (pad) padStep(pad);
  else oldButtons = [];
  requestAnimationFrame(watchPad);
}
if (parms.get('capture') === '1') {
  state.binding = 2;
  state.captureSlot = 'keys';
}
if (parms.has('selected'))
  state.selected = Math.max(
    0,
    Math.min(mods.length - 1, Number(parms.get('selected')) || 0),
  );
if (parms.has('scroll')) state.modScroll = Math.max(0, Number(parms.get('scroll')) || 0);
if (state.section === 'Settings' && (Object.hasOwn(owners, parms.get('owner')) || parms.has('confirm'))) {
  state.owner = parms.has('confirm') ? 'altars' : parms.get('owner');
  const fields = owners[state.owner].fields;
  state.focusedField = fields.find(f => f.id === parms.get('field'))?.id || fields[0].id;
}
if (state.owner === 'lanterns' && parms.has('relit')) {
  setPreference('light', 'Moon white');
  priorLight = lanternLight;
  lanternLight = 'Moon white';
}
if (parms.has('setup')) state.modal = 'setup';
if (parms.has('confirm')) state.modal = 'reset';

let demoReturn = null, demoTimer;
function endNoticeDemo() {
  clearTimeout(demoTimer);
  document.body.classList.remove('notice-demo');
  state.scene = demoReturn.scene;
  const focus = demoReturn.focus;
  demoReturn = null;
  render();
  if (!focusAction(focus)) $('#demo-notices').focus({preventScroll: true});
}
$('#demo-notices').addEventListener('click', () => {
  if (state.modal) return;
  if (!demoReturn) demoReturn = { scene: state.scene, focus: document.activeElement?.dataset.act };
  clearTimeout(demoTimer);
  clearTimeout(announce.timer);
  $('#live').replaceChildren();
  state.scene = 'feedback';
  document.body.classList.add('notice-demo');
  render();
  focusAction('back');
  cue('menuUpdateNotification');
  demoTimer = setTimeout(endNoticeDemo, 7200);
});
if (parms.has('still')) document.body.classList.add('still');
render();
if (state.modal) $('#overlay .actions button')?.focus();
else if (state.scene === 'menu' && state.section === 'Settings' && state.owner) {
  $('.fieldwrap.inspected :is(input,button)')?.focus({ preventScroll: true });
}
if (state.device === 'pad') {
  document.body.classList.add('navmode');
  focusAction('mod:' + state.selected);
}
window.addEventListener('resize', () => { scale(); measureLibrary(); });
watchPad();
