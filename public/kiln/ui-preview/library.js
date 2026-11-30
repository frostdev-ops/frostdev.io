'use strict';

function modPick(i, focus = false, reveal = true) {
  const pane = $('#modrows');
  const row = pane?.querySelector(selector('mod:' + i));
  if (!row) return;
  if (i !== state.selected || !row.classList.contains('selected')) {
    const prev = pane.querySelector('.selected');
    prev?.classList.remove('selected');
    prev?.setAttribute('aria-pressed', 'false');
    state.selected = i;
    row.classList.add('selected');
    row.setAttribute('aria-pressed', 'true');
    $('#detail').innerHTML = modDetail();
    $('#hints').innerHTML = footer();
  }
  if (focus) row.focus({preventScroll: true});
  if (reveal) {
    if (row.offsetTop < pane.scrollTop) pane.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > pane.scrollTop + pane.clientHeight)
      pane.scrollTop = row.offsetTop + row.offsetHeight - pane.clientHeight;
  }
}

function measureLibrary() {
  const pane = $('#modrows');
  if (!pane || state.scene !== 'menu' || state.section !== 'Mods') return;
  const track = $('#modtrack'), thumb = track.firstElementChild;
  const rows = Array.from(pane.querySelectorAll('.modrow'));
  state.modScroll = pane.scrollTop;
  const top = pane.scrollTop, bottom = top + pane.clientHeight;
  const max = pane.scrollHeight - pane.clientHeight;
  const window = pane.parentElement;
  window.classList.toggle('cut-top', top > 1);
  window.classList.toggle('cut-bottom', top < max - 1);
  track.hidden = max <= 1;
  track.setAttribute('aria-valuemin', 0);
  track.setAttribute('aria-valuemax', Math.max(0, max));
  track.setAttribute('aria-valuenow', Math.round(top));
  if (max > 0) {
    const h = Math.max(36, track.clientHeight * pane.clientHeight / pane.scrollHeight);
    thumb.style.height = h + 'px';
    thumb.style.top = ((track.clientHeight - h) * top / max) + 'px';
  }
  const visible = rows.filter(r => r.offsetTop < bottom && r.offsetTop + r.offsetHeight > top);
  const fullyVisible = visible.filter(r => r.offsetTop >= top && r.offsetTop + r.offsetHeight <= bottom);
  const n = rows.length;
  const count = n ? (rows.indexOf(visible[0]) + 1) + '–' + (rows.indexOf(visible.at(-1)) + 1) + ' of ' + n : '0 of 0';
  $('#resultcount').textContent = count;
  track.setAttribute('aria-valuetext', count);
  const selected = rows.find(r => r.classList.contains('selected'));
  if (fullyVisible.length && !fullyVisible.includes(selected)) {
    const next = selected && selected.offsetTop >= bottom - selected.offsetHeight ? fullyVisible.at(-1) : fullyVisible[0];
    modPick(+next.dataset.act.slice(4), pane.contains(document.activeElement), false);
  }
}

function installLibrary() {
  const pane = $('#modrows'), track = $('#modtrack'), thumb = track.firstElementChild;
  pane.scrollTop = state.modScroll;
  measureLibrary();
  pane.addEventListener('scroll', measureLibrary);
  let grab = 0;
  function drag(e) {
    const box = track.getBoundingClientRect();
    const travel = box.height - thumb.getBoundingClientRect().height;
    if (travel > 0) pane.scrollTop = (e.clientY - box.top - grab) / travel * (pane.scrollHeight - pane.clientHeight);
    measureLibrary();
  }
  track.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    track.focus({preventScroll: true});
    track.setPointerCapture(e.pointerId);
    const rect = thumb.getBoundingClientRect();
    grab = e.target === thumb ? e.clientY - rect.top : rect.height / 2;
    drag(e);
  });
  track.addEventListener('pointermove', e => {
    if (track.hasPointerCapture(e.pointerId)) drag(e);
  });
  track.addEventListener('keydown', e => {
    const dest = { Home: 0, End: pane.scrollHeight, PageUp: pane.scrollTop - pane.clientHeight,
      PageDown: pane.scrollTop + pane.clientHeight, ArrowDown: pane.scrollTop + 82, ArrowUp: pane.scrollTop - 82 };
    if (!(e.key in dest)) return;
    e.stopPropagation();
    e.preventDefault();
    pane.scrollTop = dest[e.key];
    measureLibrary();
  });
}

function syncList() {
  const list = filterList();
  state.modScroll = 0;
  if (list.length) state.selected = list[0].i;
  const pane = $('#modrows');
  pane.innerHTML = rows();
  pane.scrollTop = 0;
  $('#detail').innerHTML = list.length ? modDetail() : emptyDetail();
  $('#hints').innerHTML = footer();
  measureLibrary();
}

const emptyDetail = () => '<div class="empty">' + cap('Mod details') + '<h3>Select a matching mod</h3></div>';
