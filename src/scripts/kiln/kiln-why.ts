// Interactive controllers for /kiln/why:
// - Hero Kiln forge replay + ember pause/resume (pauses off-screen and on hidden tabs)
// - S2 "Ship a game update" shockwave simulator + accessible "Why?" capability disclosure
// - S2 Dec 2026 5-of-5 update timeline stamp reveal
// - S3 5-step ARIA tablist capability ladder with hash deep links, sub-tabs, line explanations & copy
// - S4 Multiplayer topology Server-only / Shared-content toggle
// - S5 World backup peel & missing-item animation + Replay
// - S6 Share friendly note / copy canonical link with fallback selection
// Strictly respects prefers-reduced-motion: reduce and uses zero inline style attributes.

import { prefersReducedMotion, sparks } from './kiln-motion';

function copyText(text: string, fallbackEl?: HTMLTextAreaElement | HTMLElement | null): Promise<'copied' | 'selected'> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard
      .writeText(text)
      .then(() => 'copied' as const)
      .catch(() => selectFallback(fallbackEl));
  }
  return Promise.resolve(selectFallback(fallbackEl));
}

function selectFallback(el?: HTMLTextAreaElement | HTMLElement | null): 'selected' {
  if (!el) return 'selected';
  if (el instanceof HTMLTextAreaElement) {
    el.focus();
    el.select();
  } else {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }
  return 'selected';
}

function observeOnce(el: Element, threshold: number, onEnter: () => void): void {
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        io.disconnect();
        onEnter();
      }
    },
    { threshold },
  );
  io.observe(el);
}

// What is put away stays findable: the browser's find-in-page opens it again and says so with "beforematch".
// aria-hidden: a screen reader would meet it as an empty panel with a name.
function show(el: HTMLElement, shown: boolean): void {
  if (shown) {
    el.removeAttribute('hidden');
    el.removeAttribute('aria-hidden');
  } else {
    el.setAttribute('hidden', 'until-found');
    el.setAttribute('aria-hidden', 'true');
  }
}

const withModifier = (event: KeyboardEvent) => event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

export function initKilnWhy(): void {
  const root = document.querySelector<HTMLElement>('[data-kiln-why]');
  if (!root) return;
  // kiln-why.css: only where the browser knows hidden="until-found"; everywhere else hidden is hidden
  if ('onbeforematch' in root) root.dataset.findable = 'true';
  root.querySelectorAll<HTMLElement>('[hidden="until-found"]').forEach((el) => show(el, false));

  initHeroForge(root);
  initShockwaveSim(root);
  initTimelineStamps(root);
  initCapabilityLadder(root);
  initMultiplayerTopology(root);
  initWorldSafety(root);
  initShareCard(root);
}

function initHeroForge(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>('[data-why-forge]');
  if (!stage) return;

  const replayBtn = stage.querySelector<HTMLButtonElement>('[data-forge-replay]');
  const pauseBtn = stage.querySelector<HTMLButtonElement>('[data-forge-pause]');
  let userPaused = false;
  let inView = true;

  const syncEmbers = () => {
    if (prefersReducedMotion() || userPaused || document.hidden || !inView) {
      stage.dataset.embers = 'paused';
    } else {
      stage.dataset.embers = 'run';
    }
  };

  const playTiles = () => {
    if (prefersReducedMotion()) return;
    delete stage.dataset.anim;
    void stage.offsetWidth;
    stage.dataset.anim = 'play';
  };

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        syncEmbers();
      },
      { threshold: 0.1 },
    );
    io.observe(stage);
  }

  document.addEventListener('visibilitychange', syncEmbers);

  replayBtn?.addEventListener('click', () => {
    playTiles();
    sparks(replayBtn);
  });

  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    const label = pauseBtn.querySelector('span');
    if (label) label.textContent = userPaused ? 'Resume embers' : 'Pause embers';
    syncEmbers();
  });

  if (!prefersReducedMotion()) {
    playTiles();
    syncEmbers();
  }
}

function initShockwaveSim(root: HTMLElement): void {
  const sim = root.querySelector<HTMLElement>('[data-why-sim]');
  if (!sim) return;

  const triggerBtn = sim.querySelector<HTMLButtonElement>('[data-sim-trigger]');
  const statusEl = sim.querySelector<HTMLElement>('[data-sim-status]');
  const whyBtn = sim.querySelector<HTMLButtonElement>('[data-sim-why]');
  const whyPop = sim.querySelector<HTMLElement>('[data-sim-why-pop]');
  const directCards = Array.from(sim.querySelectorAll<HTMLElement>('[data-direct-card]'));
  const kilnCards = Array.from(sim.querySelectorAll<HTMLElement>('[data-kiln-card]'));
  const slab = sim.querySelector<HTMLElement>('[data-kiln-slab]');
  const slabPill = sim.querySelector<HTMLElement>('[data-slab-pill]');
  const versionBadges = Array.from(sim.querySelectorAll<HTMLElement>('[data-game-ver]'));

  const timers: number[] = [];
  const clearTimers = () => {
    while (timers.length) window.clearTimeout(timers.pop());
  };

  const setCardState = (card: HTMLElement, state: 'ok' | 'broken' | 'paused', text: string, jolt = false) => {
    card.dataset.state = jolt ? 'jolt' : state;
    if (jolt) {
      timers.push(
        window.setTimeout(() => {
          card.dataset.state = state;
        }, 420),
      );
    }
    const label = card.querySelector<HTMLElement>('[data-card-label]');
    if (label) label.textContent = text;
    const icon = card.querySelector<SVGSVGElement>('[data-card-icon]');
    if (icon) {
      const path = icon.querySelector('path');
      if (path) {
        if (state === 'ok') path.setAttribute('d', 'M5 13l4 4L19 7');
        else if (state === 'broken') path.setAttribute('d', 'M6 6l12 12M18 6L6 18');
        else path.setAttribute('d', 'M9 5v14M15 5v14');
      }
    }
  };

  const applyFinalState = () => {
    sim.dataset.phase = 'done';
    versionBadges.forEach((v) => {
      v.textContent = 'v1 → v2';
    });
    directCards.forEach((card, i) => {
      if (i === 1) setCardState(card, 'ok', 'Patched later');
      else setCardState(card, 'broken', 'Needs update');
    });
    if (slab) slab.dataset.slab = 'ready';
    if (slabPill) slabPill.textContent = 'Updated once';
    kilnCards.forEach((card, i) => {
      if (i === 3) setCardState(card, 'paused', 'Paused: feature not on this build');
      else setCardState(card, 'ok', 'Running');
    });
    if (statusEl) {
      statusEl.innerHTML =
        '<strong>After update v2:</strong> Each direct-hook mod needed its own fix. Kiln was updated once: three mods kept running, and one paused a feature and said why.';
    }
    if (triggerBtn) {
      const span = triggerBtn.querySelector('span');
      if (span) span.textContent = 'Replay game update';
    }
  };

  const runSimulation = () => {
    clearTimers();
    if (prefersReducedMotion()) {
      applyFinalState();
      return;
    }

    // Reset to v1 steady state first
    sim.dataset.phase = 'v1';
    delete sim.dataset.wave;
    if (whyPop) show(whyPop, false);
    whyBtn?.setAttribute('aria-expanded', 'false');
    versionBadges.forEach((v) => {
      v.textContent = 'Enshrouded v1';
    });
    directCards.forEach((c) => setCardState(c, 'ok', 'Running'));
    kilnCards.forEach((c) => setCardState(c, 'ok', 'Running'));
    if (slab) slab.dataset.slab = 'idle';
    if (slabPill) slabPill.textContent = 'Standing guard';
    if (statusEl) {
      statusEl.innerHTML = '<strong>Shipping game update v1 → v2…</strong>';
    }

    // 60ms: flip to v2 and launch shockwave
    timers.push(
      window.setTimeout(() => {
        sim.dataset.phase = 'shock';
        void sim.offsetWidth;
        sim.dataset.wave = 'run';
        versionBadges.forEach((v) => {
          v.textContent = 'v1 → v2';
        });
      }, 60),
    );

    // 300ms: Kiln slab absorbs wave and updates once; left direct-hook cards break one by one
    timers.push(
      window.setTimeout(() => {
        if (slab) slab.dataset.slab = 'updating';
        if (slabPill) slabPill.textContent = 'Updating once…';
        if (directCards[0]) setCardState(directCards[0], 'broken', 'Needs update', true);
      }, 320),
    );
    timers.push(
      window.setTimeout(() => {
        if (directCards[1]) setCardState(directCards[1], 'broken', 'Needs update', true);
      }, 520),
    );
    timers.push(
      window.setTimeout(() => {
        if (directCards[2]) setCardState(directCards[2], 'broken', 'Needs update', true);
      }, 720),
    );
    timers.push(
      window.setTimeout(() => {
        if (directCards[3]) setCardState(directCards[3], 'broken', 'Needs update', true);
      }, 880),
    );

    // 960ms: Kiln slab finishes updating; 3 mods stay green, 4th pauses cleanly
    timers.push(
      window.setTimeout(() => {
        if (slab) slab.dataset.slab = 'ready';
        if (slabPill) slabPill.textContent = 'Updated once';
        if (kilnCards[0]) setCardState(kilnCards[0], 'ok', 'Running');
        if (kilnCards[1]) setCardState(kilnCards[1], 'ok', 'Running');
        if (kilnCards[2]) setCardState(kilnCards[2], 'ok', 'Running');
      }, 960),
    );

    timers.push(
      window.setTimeout(() => {
        if (kilnCards[3]) setCardState(kilnCards[3], 'paused', 'Paused: feature not on this build');
      }, 1220),
    );

    // 1550ms: One direct-hook mod patches unevenly while others stay broken
    timers.push(
      window.setTimeout(() => {
        if (directCards[1]) setCardState(directCards[1], 'ok', 'Patched later');
        sim.dataset.phase = 'done';
        if (statusEl) {
          statusEl.innerHTML =
            '<strong>After update v2:</strong> Each direct-hook mod needed its own fix. Kiln was updated once: three mods kept running, and one paused a feature and said why.';
        }
        if (triggerBtn) {
          const span = triggerBtn.querySelector('span');
          if (span) span.textContent = 'Replay game update';
        }
      }, 1550),
    );
  };

  let used = false; // it plays by itself once, and not any more when the visitor was first
  triggerBtn?.addEventListener('click', () => {
    used = true;
    statusEl?.setAttribute('aria-live', 'polite'); // read out what the visitor started, not what plays by itself
    runSimulation();
    sparks(triggerBtn);
  });

  whyBtn?.addEventListener('click', () => {
    if (!whyPop) return;
    used = true;
    const open = whyPop.hasAttribute('hidden');
    show(whyPop, open);
    whyBtn.setAttribute('aria-expanded', String(open));
  });
  whyPop?.addEventListener('beforematch', () => {
    used = true;
    show(whyPop, true);
    whyBtn?.setAttribute('aria-expanded', 'true');
  });

  if (prefersReducedMotion()) {
    applyFinalState();
  } else {
    observeOnce(sim, 0.35, () => {
      // it would take "Why?" away from under the focus
      if (!used && !sim.contains(document.activeElement)) runSimulation();
    });
  }
}

function initTimelineStamps(root: HTMLElement): void {
  const timeline = root.querySelector<HTMLElement>('[data-why-timeline]');
  if (!timeline) return;
  observeOnce(timeline, 0.35, () => {
    timeline.dataset.stamped = 'run';
  });
}

function initCapabilityLadder(root: HTMLElement): void {
  const ladder = root.querySelector<HTMLElement>('[data-why-ladder]');
  if (!ladder) return;

  const tabs = Array.from(ladder.querySelectorAll<HTMLButtonElement>('[data-ladder-tab]'));
  const panels = Array.from(ladder.querySelectorAll<HTMLElement>('[data-ladder-panel]'));
  const said = ladder.querySelector<HTMLElement>('[data-ladder-said]');
  const revealedPanels = new Set<string>();

  const revealCodeOnce = (panel: HTMLElement) => {
    const id = panel.id;
    if (revealedPanels.has(id) || prefersReducedMotion()) return;
    revealedPanels.add(id);
    panel.querySelectorAll<HTMLElement>('[data-code-card]').forEach((card) => {
      card.dataset.reveal = 'run';
    });
  };

  // The address names the open level. The mark says this history entry has been there: Back and a reload keep their place.
  const setAddress = (panel: HTMLElement) => {
    try {
      history.replaceState({ whyLevel: true }, '', `#${panel.dataset.hash}`);
    } catch {
      /* ignore restricted history contexts */
    }
  };

  const activate = (index: number, focus = false, updateHash = false) => {
    const tab = tabs[index];
    const panel = panels[index];
    if (!tab || !panel) return;

    tabs.forEach((t, i) => {
      const selected = i === index;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      if (selected && focus) t.focus();
    });

    panels.forEach((p, i) => show(p, i === index));

    revealCodeOnce(panel);

    if (updateHash) setAddress(panel);
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(index, false, true));
    tab.addEventListener('keydown', (event) => {
      if (withModifier(event)) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        activate((index + 1) % tabs.length, true, true);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        activate((index - 1 + tabs.length) % tabs.length, true, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        activate(0, true, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        activate(tabs.length - 1, true, true);
      }
    });
  });
  panels.forEach((panel, index) => panel.addEventListener('beforematch', () => activate(index)));

  // Sub-tabs inside C# panel (C# SDK vs Libraries & hooks)
  const subTabs = Array.from(ladder.querySelectorAll<HTMLButtonElement>('[data-subtab]'));
  const subPanels = Array.from(ladder.querySelectorAll<HTMLElement>('[data-subpanel]'));
  const activateSub = (index: number, focus = false) => {
    subTabs.forEach((t, i) => {
      const selected = i === index;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      if (selected && focus) t.focus();
    });
    subPanels.forEach((p, i) => show(p, i === index));
  };
  subPanels.forEach((panel, index) => panel.addEventListener('beforematch', () => activateSub(index)));

  subTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateSub(index));
    tab.addEventListener('keydown', (event) => {
      if (withModifier(event)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        activateSub((index + 1) % subTabs.length, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        activateSub((index - 1 + subTabs.length) % subTabs.length, true);
      }
    });
  });

  // Interactive code line plain-English notes + copy buttons
  ladder.querySelectorAll<HTMLElement>('[data-code-card]').forEach((card) => {
    const lines = Array.from(card.querySelectorAll<HTMLElement>('[data-code-line]'));
    const explain = card.querySelector<HTMLElement>('[data-code-explain-text]');
    const copyBtn = card.querySelector<HTMLButtonElement>('[data-copy-sample]');
    const pre = card.querySelector<HTMLElement>('pre code');
    const raw = card.dataset.raw ?? '';
    let copyTimer = 0;

    const highlightNote = (lineEl: HTMLElement) => {
      lines.forEach((l) => {
        if (l === lineEl) l.dataset.active = 'true';
        else delete l.dataset.active;
        l.tabIndex = l === lineEl ? 0 : -1;
      });
      if (explain && lineEl.dataset.note) explain.textContent = lineEl.dataset.note;
    };

    // One tab stop per sample; the arrow keys, Home and End go from line to line.
    lines.forEach((lineEl, index) => {
      lineEl.addEventListener('keydown', (event) => {
        if (withModifier(event)) return;
        const to = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: lines.length - 1 }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        lines[to]?.focus();
      });
      lineEl.addEventListener('mouseenter', () => {
        // a line scrolled under a resting pointer doesn't take the note from the line the keyboard is on
        if (!card.querySelector('[data-code-line]:focus-visible')) highlightNote(lineEl);
      });
      lineEl.addEventListener('focus', () => highlightNote(lineEl));
      lineEl.addEventListener('click', () => highlightNote(lineEl));
    });

    copyBtn?.addEventListener('click', async () => {
      const result = await copyText(raw, pre);
      const label = copyBtn.querySelector('span');
      copyBtn.dataset.copied = 'true';
      if (label) label.textContent = result === 'copied' ? 'Copied' : 'Selected';
      if (said) said.textContent = result === 'copied' ? 'Copied' : 'Selected. Press Ctrl+C or ⌘C to copy it.';
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        delete copyBtn.dataset.copied;
        if (label) label.textContent = 'Copy';
        if (said) said.textContent = '';
      }, 2000);
    });
  });

  // Deep-link hash support (#play, #data-pack, #blocks, #creative, #csharp)
  const syncFromHash = () => {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const matchIndex = panels.findIndex((p) => p.dataset.hash === hash);
    if (matchIndex < 0) return;
    activate(matchIndex, false, false);
    if (history.state?.whyLevel) return;
    panels[matchIndex].scrollIntoView({ block: 'start' });
    setAddress(panels[matchIndex]);
  };

  syncFromHash();
  window.addEventListener('hashchange', syncFromHash);
}

function initMultiplayerTopology(root: HTMLElement): void {
  const card = root.querySelector<HTMLElement>('[data-why-net]');
  if (!card) return;

  const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-net-mode]'));
  const note = card.querySelector<HTMLElement>('[data-net-note]');
  const vanillaStatus = card.querySelector<SVGTextElement>('[data-vanilla-status]');

  const NOTES: Record<string, string> = {
    'server-only':
      'clients: “none”. Players without Kiln can join. For server logic, chat commands, and terrain or build changes made through the game’s own build paths.',
    shared:
      'clients: “kiln” or “mod”. The server sends the definitions to Kiln players. By default, a player without Kiln is turned away before world data loads.',
  };

  const setMode = (mode: 'server-only' | 'shared') => {
    card.dataset.mode = mode;
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.netMode === mode));
    });
    if (note) note.textContent = NOTES[mode];
    if (vanillaStatus) {
      vanillaStatus.textContent = mode === 'server-only' ? '✓ Connected' : '✕ Needs Kiln';
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.netMode === 'shared' ? 'shared' : 'server-only';
      setMode(mode);
    });
  });

  let inView = false;
  const syncMotion = () => {
    card.dataset.active = !prefersReducedMotion() && inView && !document.hidden ? 'true' : 'false';
  };

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        syncMotion();
      },
      { threshold: 0.2 },
    );
    io.observe(card);
  }
  document.addEventListener('visibilitychange', syncMotion);
}

function initWorldSafety(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>('[data-why-safety]');
  if (!stage) return;

  const replayBtn = stage.querySelector<HTMLButtonElement>('[data-safety-replay]');
  const play = () => {
    if (prefersReducedMotion()) return;
    delete stage.dataset.anim;
    void stage.offsetWidth;
    stage.dataset.anim = 'play';
  };

  replayBtn?.addEventListener('click', () => {
    play();
    sparks(replayBtn);
  });

  observeOnce(stage, 0.35, play);
}

function initShareCard(root: HTMLElement): void {
  const card = root.querySelector<HTMLElement>('[data-why-share]');
  if (!card) return;

  const noteArea = card.querySelector<HTMLTextAreaElement>('[data-share-note]');
  const copyNoteBtn = card.querySelector<HTMLButtonElement>('[data-share-copy]');
  const copyLinkBtn = card.querySelector<HTMLButtonElement>('[data-share-link]');
  const feedback = card.querySelector<HTMLElement>('[data-share-feedback]');
  const pageUrl = card.dataset.url ?? window.location.href;
  let timer = 0;

  const announce = (msg: string) => {
    if (feedback) feedback.textContent = msg;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (feedback) feedback.textContent = '';
    }, 2800);
  };

  copyNoteBtn?.addEventListener('click', async () => {
    const text = noteArea?.value ?? '';
    const res = await copyText(text, noteArea);
    sparks(copyNoteBtn);
    announce(res === 'copied' ? '✓ Note copied, ready to paste.' : 'Note selected. Press Ctrl+C or ⌘C to copy it.');
  });

  copyLinkBtn?.addEventListener('click', async () => {
    const res = await copyText(pageUrl, noteArea);
    sparks(copyLinkBtn);
    announce(res === 'copied' ? `✓ Link copied (${pageUrl}).` : 'Link selected in the note. Press Ctrl+C or ⌘C to copy it.');
  });
}
