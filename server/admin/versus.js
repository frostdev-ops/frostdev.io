/* frostdev HQ, Kiln's "Active users" view against ShroudForge (active.json, stats/kiln-updates.mjs). `lead` is the view:
   Kiln's game starts (one per game start made through the launcher, 0.2.0-dev.32.3 on) beside ShroudForge's update checks
   (one per game start, from GitHub's public counter), day for day, with each one's 7-day peak and the Kiln/ShroudForge
   ratio over time. `draw` is the older secondary view: Kiln's launcher checks plus an estimate for the Nexus Mods build
   (which makes no check) as two numbers counting up, Kiln's share as a ring, both lines on one chart with their trends
   drawn on, and when the lines would meet. `pair` and `systemMix` are the numbers behind them. Everything is drawn with
   SVG attributes and moved with requestAnimationFrame (the page's CSP allows no inline styles); with "reduce motion" on,
   nothing moves. */
(() => {
  'use strict';
  const C = globalThis.HQCharts;
  const { el, svg, fmt, dayLabel } = C;
  const DAY = 86_400_000;
  const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const dayAt = (name) => Date.parse(`${name}T00:00:00Z`);
  const nameOf = (ms) => new Date(ms).toISOString().slice(0, 10);
  const longDate = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  /** Runs fn(0..1) over ms with an ease-out; at once when motion is reduced. Returns a stop function. */
  function animate(ms, fn) {
    if (still()) { fn(1); return () => {}; }
    let raf = 0;
    const start = performance.now();
    const step = (now) => { const t = Math.min(1, (now - start) / ms); fn(1 - (1 - t) ** 3); if (t < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }

  /** Least squares through [x, y] points: {slope, at(x)}; null for fewer than two points. */
  function fit(points) {
    if (points.length < 2) return null;
    const n = points.length, mx = points.reduce((a, p) => a + p[0], 0) / n, my = points.reduce((a, p) => a + p[1], 0) / n;
    const den = points.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    if (!den) return null;
    const slope = points.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / den;
    return { slope, at: (x) => my + slope * (x - mx) };
  }

  /** The numbers the view shows, from active.json. Times are days (ms / DAY) so slopes read as "checks a day, per day". */
  /** The owner's estimate for launchers from Nexus Mods, which make no update check (2026-11-30): half of Kiln's Nexus
   *  downloads so far count as one check a day each. `totals`: [[day name, downloads so far]] as collected; before the
   *  first collected day the total is spread evenly from 0 on the day Kiln's count starts. Returns day name -> checks. */
  function nexusEstimate(totals, firstDay, share = 0.5) {
    const known = [...(totals || [])].filter((p) => typeof p[1] === 'number').sort((a, b) => a[0].localeCompare(b[0]));
    if (!known.length || !firstDay) return () => 0;
    const map = new Map(known);
    const [d0, v0] = known[0], start = dayAt(firstDay);
    return (day) => {
      if (map.has(day)) return map.get(day) * share;
      const at = dayAt(day);
      if (at < dayAt(d0)) return at <= start ? 0 : v0 * (at - start) / Math.max(DAY, dayAt(d0) - start) * share;
      // a day after the first that was never collected: the last total before it
      let last = v0; for (const [d, v] of known) { if (d <= day) last = v; else break; }
      return last * share;
    };
  }

  const AMBER = '#f0b354';
  /** Kiln's game starts against ShroudForge's update checks, paired by UTC day: the days both have, from the first day
   *  with a game start. A pair is final when Kiln's day is final and the day is not today (ShroudForge's day is the
   *  difference of two GitHub totals, the last one of today is still counting). The 7-day peak of each is the most of the
   *  last 7 final pairs, so a player who skips a day stays a regular one (owner 2026-11-30); today has none. The ratio is
   *  Kiln's peak over ShroudForge's peak (the daily ratio too). Returns {rows: [{day, final, kiln, sf, kilnPeak, sfPeak,
   *  ratio, daily}], kilnNow, sfNow, ratioNow} with the last final peaks (null while there is none). */
  function pair(data, now = Date.now()) {
    const today = nameOf(now);
    const first = (data.days || []).find((d) => d.starts > 0)?.day;
    const sf = new Map(((data.other || {}).days || []).filter((d) => typeof d.checks === 'number').map((d) => [d.day, d.checks]));
    const rows = (data.days || []).filter((d) => first && d.day >= first && sf.has(d.day)).map((d) => ({ day: d.day, final: !!d.final && d.day < today, kiln: d.starts || 0, sf: sf.get(d.day) }));
    const finals = rows.map((r) => (r.final ? r : null));
    rows.forEach((r, i) => {
      const w = finals.slice(Math.max(0, i - 6), i + 1).filter(Boolean);
      r.kilnPeak = r.final && w.length ? Math.max(...w.map((x) => x.kiln)) : null;
      r.sfPeak = r.final && w.length ? Math.max(...w.map((x) => x.sf)) : null;
      r.ratio = r.kilnPeak !== null && r.sfPeak > 0 ? r.kilnPeak / r.sfPeak : null;
      r.daily = r.final && r.sf > 0 ? r.kiln / r.sf : null;
    });
    const last = [...rows].reverse().find((r) => r.final);
    return { rows, kilnNow: last?.kilnPeak ?? null, sfNow: last?.sfPeak ?? null, ratioNow: last?.ratio ?? null };
  }

  /** Launcher downloads per day by system, from kiln.json: [{day, final, missing, values: [Windows, Linux, other]}]. Only
   *  the launcher's own self-updates count (client "launcher": one per launcher that updates itself, the file's folder says
   *  its system): neither the update check nor the game start names a system, and a person's installer download is a new
   *  install, not an active launcher. Linux holds the Steam Deck, which runs the Linux build. */
  function systemMix(kiln) {
    if (!kiln?.days?.length) return [];
    const out = kiln.days.map(() => [0, 0, 0]);
    for (const [day, file, , client, , , downloads] of kiln.rows || []) {
      const f = kiln.files?.[file];
      if (!f || f.kind !== 'launcher' || kiln.clients?.[client] !== 'launcher') continue;
      out[day][f.file.startsWith('windows/') ? 0 : f.file.startsWith('linux/') ? 1 : 2] += downloads;
    }
    return kiln.days.map((d, i) => ({ day: d.day, final: d.final, missing: d.missing, values: out[i] }));
  }

  function model(data, now = Date.now(), nexusTotals = null) {
    const today = nameOf(now);
    const counted = data.days.filter((d) => d.final && d.launcher > 0 && !d.inflated);
    const est = nexusEstimate(nexusTotals, counted[0]?.day);
    // Someone who did not open the launcher on one day is still a regular player (owner 2026-11-30), so the counted
    // checks are smoothed to the most seen on any of the last 7 days, the same for ShroudForge's daily numbers.
    const peak = (rows, i, get) => Math.max(...rows.slice(Math.max(0, i - 6), i + 1).map(get));
    const kiln = counted.map((d, i) => { const c = peak(counted, i, (x) => x.launcher); return [dayAt(d.day) / DAY, c + est(d.day), d.day, c, est(d.day)]; });
    // (Kiln 0.2.0-dev.32.3 on) game starts made through the launcher, every build: the same event as ShroudForge's
    // number, measured, no estimate; drawn as its own line from the first day that has any, 7-day peak as above
    // (every final day from the first with any: a day without starts after that is a 0, not a gap, as the tile has it)
    const firstStart = data.days.findIndex((d) => (d.starts || 0) > 0);
    const startDays = firstStart < 0 ? [] : data.days.slice(firstStart).filter((d) => d.final);
    const starts = startDays.map((d, i) => [dayAt(d.day) / DAY, peak(startDays, i, (x) => x.starts || 0), d.day]);
    const other = data.other || {};
    const eras = (other.eras || []).map((e) => ({ ...e, x0: dayAt(e.from) / DAY, x1: dayAt(e.to) / DAY }));
    const rawDaily = (other.days || []).filter((d) => d.checks !== null && d.day < today);
    const daily = rawDaily.map((d, i) => [dayAt(d.day) / DAY, peak(rawDaily, i, (x) => x.checks), d.day]);
    const t = now / DAY;
    const mean = (rows) => (rows.length ? rows.reduce((a, r) => a + r[1], 0) / rows.length : null);
    // now: the counted checks' 7-day peak plus the Nexus estimate as it stands today (a running total, so no mean)
    const countedNow = kiln.length ? kiln.at(-1)[3] : null;
    const nexusNow = est(today);
    const kilnNow = countedNow === null ? null : countedNow + nexusNow;
    const otherNow = daily.length ? daily.at(-1)[1] : other.average?.perDay ?? eras.at(-1)?.perDay ?? null;
    // ShroudForge's trend: measured only once there is a week of its daily numbers. Until then it is drawn level: a
    // release's average says nothing about growth inside those weeks, and the step between two releases' averages is
    // mostly its launch ramp (owner 2026-11-30: "why are we expecting them to also grow so rapidly?").
    const otherPoints = daily.length >= 7 ? daily.slice(-14) : [];
    const otherFit = fit(otherPoints);
    const paces = [['the last 14 days', kiln.slice(-14)], ['since launch', kiln]].map(([name, rows]) => {
      const f = fit(rows);
      if (!f || otherNow === null || kilnNow === null) return { name, slope: f?.slope ?? null, meet: null };
      const gap = otherNow - kilnNow, closing = f.slope - (otherFit?.slope || 0);
      const days = gap <= 0 ? 0 : closing > 0 ? gap / closing : null;
      return { name, slope: f.slope, closing, meet: days === null || days > 3650 ? null : now + days * DAY, days };
    });
    const need = kilnNow !== null && otherNow !== null && otherNow > kilnNow ? (otherFit?.slope || 0) + (otherNow - kilnNow) / 90 : null;
    const kilnCounted = countedNow, kilnNexus = nexusNow;
    return { kiln, starts, startsNow: starts.length ? starts.at(-1)[1] : null, eras, daily, t, kilnNow, kilnCounted, kilnNexus, est, otherNow, otherSlope: otherFit?.slope ?? null, otherMeasured: daily.length >= 7, paces, need, share: kilnNow !== null && otherNow ? kilnNow / otherNow : null };
  }

  /** Two numbers counting up with bars to scale, and Kiln's share as a ring. */
  function duel(m) {
    const most = Math.max(m.kilnNow || 0, m.otherNow || 0, 1);
    const side = (cls, name, value, sub) => {
      const num = el('strong', { class: 'vs-num', text: value === null ? '—' : '0' });
      const bar = svg('rect', { class: `vs-fill ${cls}`, x: 0, y: 0, width: 0, height: 10, rx: 5 });
      const track = svg('svg', { viewBox: '0 0 300 10', preserveAspectRatio: 'none', class: 'vs-bar', 'aria-hidden': 'true' });
      track.append(svg('rect', { class: 'vs-track', x: 0, y: 0, width: 300, height: 10, rx: 5 }), bar);
      const box = el('div', { class: `vs-side ${cls}` }, el('span', { class: 'vs-name', text: name }), num, el('span', { class: 'vs-unit', text: 'checks a day' }), track, el('span', { class: 'vs-sub', text: sub }));
      return { box, run: (p) => { if (value !== null) { num.textContent = fmt(value * p); bar.setAttribute('width', String(300 * value / most * p)); } } };
    };
    const a = side('kiln', 'Kiln', m.kilnNow, m.kilnNexus > 0 ? `${fmt(m.kilnCounted)} counted (7-day peak) + ${fmt(m.kilnNexus)} estimated from Nexus` : 'Launcher starts, 7-day peak');
    const b = side('other', 'ShroudForge', m.otherNow, m.daily.length ? 'Game starts, 7-day peak' : 'Game starts, average of its current release');
    const R = 52, LEN = 2 * Math.PI * R;
    const arc = svg('circle', { class: 'vs-arc', cx: 64, cy: 64, r: R, 'stroke-dasharray': `0 ${LEN}`, transform: 'rotate(-90 64 64)' });
    const pct = svg('text', { class: 'vs-pct', x: 64, y: 62, 'text-anchor': 'middle' });
    const cap = svg('text', { class: 'vs-cap', x: 64, y: 80, 'text-anchor': 'middle' });
    cap.textContent = 'of ShroudForge';
    pct.textContent = m.share === null ? '—' : '0 %';
    const ring = svg('svg', { viewBox: '0 0 128 128', class: 'vs-ring', role: 'img', 'aria-label': m.share === null ? 'No share yet' : `Kiln's checks are ${Math.round(m.share * 100)} percent of ShroudForge's` });
    ring.append(svg('circle', { class: 'vs-ring-track', cx: 64, cy: 64, r: R }), arc, pct, cap);
    const box = el('section', { class: 'vs-duel', 'aria-label': 'Kiln and ShroudForge, checks a day' }, a.box, ring, b.box);
    const run = (p) => {
      a.run(p); b.run(p);
      if (m.share !== null) { pct.textContent = `${Math.round(m.share * 100 * p)} %`; arc.setAttribute('stroke-dasharray', `${Math.min(1, m.share) * LEN * p} ${LEN}`); }
    };
    return { box, run };
  }

  /** Both lines on one chart: what was counted (solid), each trend carried forward (dashed), and where they meet. */
  function race(host, m, pace) {
    const width = Math.max(360, host.clientWidth || 900), height = 320, left = 48, right = 16, top = 16, bottom = 30;
    const plotW = width - left - right, plotH = height - top - bottom;
    const x0 = Math.min(m.kiln[0]?.[0] ?? m.t - 30, m.eras[0]?.x0 ?? m.t - 30, m.t - 30);
    const ahead = pace?.meet ? Math.min(365, Math.max(45, (pace.meet / DAY - m.t) * 1.25)) : 90;
    const x1 = m.t + ahead;
    const kAt = (x) => Math.max(0, (m.kilnNow ?? 0) + (pace?.slope || 0) * (x - m.t));
    const oAt = (x) => Math.max(0, (m.otherNow ?? 0) + (m.otherSlope || 0) * (x - m.t));
    const most = Math.max(...m.kiln.map((p) => p[1]), ...m.starts.map((p) => p[1]), ...m.eras.map((e) => e.perDay), ...m.daily.map((p) => p[1]), kAt(x1), oAt(x1), 1);
    const { step, max } = C.axis(most);
    const X = (x) => left + (x - x0) / (x1 - x0) * plotW, Y = (v) => top + plotH - v / max * plotH;
    const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'vs-race',
      'aria-label': `Checks a day over time. Kiln about ${fmt(m.kilnNow || 0)}, ShroudForge about ${fmt(m.otherNow || 0)}. ${pace?.meet ? `At this pace the lines meet around ${longDate(pace.meet)}.` : 'At this pace the lines do not meet.'}` });
    for (let v = 0; v <= max; v += step) {
      root.append(svg('line', { class: 'vs-grid', x1: left, x2: width - right, y1: Y(v), y2: Y(v) }));
      const label = svg('text', { x: left - 6, y: Y(v) + 4, 'text-anchor': 'end' }); label.textContent = C.compact(v); root.append(label);
    }
    for (let x = Math.ceil(x0 / 14) * 14; x <= x1; x += Math.max(14, Math.ceil((x1 - x0) / 8 / 7) * 7)) {
      const label = svg('text', { x: X(x), y: height - 8, 'text-anchor': 'middle' }); label.textContent = dayLabel(nameOf(x * DAY)); root.append(label);
    }
    root.append(svg('line', { class: 'vs-today', x1: X(m.t), x2: X(m.t), y1: top, y2: top + plotH }));
    const todayLabel = svg('text', { class: 'vs-today-label', x: X(m.t) + 5, y: top + 10 }); todayLabel.textContent = 'today'; root.append(todayLabel);
    const path = (points) => points.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ');
    // ShroudForge: a step per release while it was the newest, then its daily numbers
    const steps = m.eras.flatMap((e) => [[e.x0, e.perDay], [Math.min(e.x1, m.t), e.perDay]]);
    const otherLine = svg('path', { class: 'vs-line other', d: path([...steps, ...m.daily]) });
    const kilnLine = svg('path', { class: 'vs-line kiln', d: path(m.kiln) });
    const startsLine = svg('path', { class: 'vs-line starts', d: m.starts.length > 1 ? path(m.starts) : '' });
    const future = [m.t, x1];
    const otherDash = svg('path', { class: 'vs-line other dash', d: path(future.map((x) => [x, oAt(x)])) });
    const kilnDash = svg('path', { class: 'vs-line kiln dash', d: path(future.map((x) => [x, kAt(x)])) });
    root.append(otherLine, otherDash, startsLine, kilnLine, kilnDash);
    let mark = null;
    if (pace?.meet && pace.meet / DAY <= x1) {
      const mx = pace.meet / DAY;
      mark = svg('g', { class: 'vs-meet', opacity: 0 });
      const label = svg('text', { x: X(mx), y: Y(kAt(mx)) - 14, 'text-anchor': 'middle' }); label.textContent = longDate(pace.meet);
      mark.append(svg('circle', { cx: X(mx), cy: Y(kAt(mx)), r: 6 }), label);
      root.append(mark);
    }
    host.replaceChildren(root);
    const lines = [kilnLine, otherLine, startsLine].map((line) => [line, line.getTotalLength?.() || 0]);
    for (const [line, len] of lines) if (len) { line.setAttribute('stroke-dasharray', `${len} ${len}`); line.setAttribute('stroke-dashoffset', String(still() ? 0 : len)); }
    for (const dash of [kilnDash, otherDash]) dash.setAttribute('opacity', still() ? '1' : '0');
    return animate(1400, (p) => {
      for (const [line, len] of lines) if (len) line.setAttribute('stroke-dashoffset', String(len * (1 - Math.min(1, p / 0.7))));
      const late = Math.max(0, (p - 0.7) / 0.3);
      for (const dash of [kilnDash, otherDash]) dash.setAttribute('opacity', String(late));
      mark?.setAttribute('opacity', String(late));
    });
  }

  /** The lead view: Kiln's game starts and ShroudForge's update checks day by day (bars), each one's 7-day peak (lines)
   *  and Kiln's peak over ShroudForge's (a line on the right axis), on one chart; three short caveats under it. */
  function lead(host, data, now = Date.now()) {
    const p = pair(data, now);
    const chart = el('div', { class: 'chart' });
    const days = p.rows.map((r) => ({ day: r.day, final: r.final }));
    const per = (key) => p.rows.map((r) => r[key]);
    const times = (v) => `${v >= 10 ? v.toFixed(0) : v.toFixed(1)}×`;
    const table = C.seriesChart(chart, {
      days, measure: 'Kiln game starts and ShroudForge update checks',
      bars: [{ name: 'Kiln game starts', color: 'var(--people)', values: per('kiln') }, { name: 'ShroudForge update checks', color: 'var(--auto)', values: per('sf') }],
      lines: [{ name: 'Kiln, 7-day peak', color: 'var(--bright)', values: per('kilnPeak'), points: true }, { name: 'ShroudForge, 7-day peak', color: AMBER, values: per('sfPeak'), points: true },
        { name: 'Kiln ÷ ShroudForge, 7-day peaks (right axis)', color: 'var(--indigo-2)', values: per('ratio'), axis: 'right', dash: true, points: true, format: times }],
      left: { title: 'Game starts or update checks per day' }, right: { title: 'Kiln ÷ ShroudForge (times)', integer: false, format: (v) => `${v.toFixed(v < 10 && v % 1 ? 1 : 0)}×` },
      empty: 'Nothing to compare yet: Kiln counts game starts from launchers of 0.2.0-dev.32.3 on, and ShroudForge’s daily numbers start once two days in a row have been collected.',
    });
    const say = el('p', { class: 'vs-verdict', role: 'status' });
    if (p.kilnNow !== null && p.sfNow !== null) {
      say.textContent = `Kiln’s game starts: ${fmt(p.kilnNow)} a day at the 7-day peak. ShroudForge’s update checks: ${fmt(p.sfNow)} a day. ${p.ratioNow === null ? '' : p.ratioNow >= 1 ? `Kiln is at ${times(p.ratioNow)} ShroudForge.` : `Kiln is at ${Math.round(p.ratioNow * 100)} % of ShroudForge.`}`;
    } else if (p.rows.length) say.textContent = 'No finished day is paired yet: the peaks start with the first one. Today is not over.';
    const caveats = el('ul', { class: 'caveats' },
      el('li', { text: 'Kiln’s game starts miss launchers older than 0.2.0-dev.32.3 and games started straight from Steam.' }),
      el('li', { text: 'ShroudForge’s GitHub counter also counts manual or bot downloads of that checksum file.' }),
      el('li', { text: 'Players who run ShroudForge mods through Kiln skip ShroudForge’s own check, so they are not in its number.' }));
    host.append(el('h2', { text: 'Kiln game starts against ShroudForge update checks' }),
      el('p', { class: 'sub', text: 'The same event on both sides: one count per game start. Days are UTC; today is not over.' }), say, chart, ...(table ? [C.folded(table)] : []), caveats);
    return { destroy() {} };
  }

  function draw(host, data, nexusTotals = null) {
    const m = model(data, Date.now(), nexusTotals);
    const d = duel(m);
    let paceIndex = 0, stop = () => {};
    const chart = el('div', { class: 'chart vs-chart' });
    const verdict = el('p', { class: 'vs-verdict', role: 'status' });
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Which pace of Kiln to carry forward' });
    const signed = (v) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}`;
    const say = () => {
      const p = m.paces[paceIndex];
      const parts = [];
      if (m.kilnNow === null || m.otherNow === null || p.slope === null) parts.push('Not enough days yet to draw a trend.');
      else if (m.kilnNow >= m.otherNow) parts.push('Kiln is ahead on checks a day.');
      else if (p.meet) parts.push(`At Kiln’s pace of ${p.name} (${signed(p.slope)} checks a day, each day) ${m.otherMeasured ? `against ShroudForge’s ${signed(m.otherSlope || 0)}` : 'with ShroudForge level'}, the lines meet around ${longDate(p.meet)}, in about ${fmt(p.days)} days.`);
      else parts.push(`At Kiln’s pace of ${p.name} (${signed(p.slope)} checks a day, each day) the lines do not meet: ShroudForge grows by ${signed(m.otherSlope || 0)} a day, so the gap ${p.closing < 0 ? `widens by ${fmt(-p.closing)}` : 'stays'} each day.`);
      if (!m.otherMeasured && m.otherNow !== null) parts.push('ShroudForge is drawn level for now: its own trend is measured once a week of its daily numbers has been collected.');
      if (m.need !== null && !(p.meet && p.days <= 90)) parts.push(`To be level in 90 days Kiln would need ${signed(m.need)} checks a day, each day.`);
      verdict.textContent = parts.join(' ');
    };
    const show = () => {
      stop();
      for (const [i, b] of [...seg.children].entries()) b.setAttribute('aria-pressed', String(i === paceIndex));
      say();
      stop = race(chart, m, { ...m.paces[paceIndex], rows: paceIndex ? m.kiln : m.kiln.slice(-14) });
    };
    m.paces.forEach((p, i) => { const b = el('button', { type: 'button', text: `Kiln’s pace: ${p.name}` }); b.addEventListener('click', () => { paceIndex = i; show(); }); seg.append(b); });
    const legend = el('div', { class: 'vs-legend' },
      el('span', { class: 'vs-key kiln', text: m.kilnNexus > 0 ? 'Kiln, launcher checks + Nexus estimate' : 'Kiln, launcher checks' }), el('span', { class: 'vs-key other', text: 'ShroudForge, update checks' }),
      ...(m.starts.length > 1 ? [el('span', { class: 'vs-key starts', text: 'Kiln, game starts (measured)' })] : []), el('span', { class: 'vs-key dash', text: 'dashed: the trend carried forward' }));
    host.append(d.box, el('h2', { text: 'When do the lines meet?' }), el('div', { class: 'filters-row' }, seg, legend), chart, verdict);
    const stopDuel = animate(1100, d.run);
    show();
    const onResize = () => show();
    globalThis.addEventListener('resize', onResize);
    return { destroy: () => { stop(); stopDuel(); globalThis.removeEventListener('resize', onResize); } };
  }

  globalThis.HQVersus = { draw, lead, pair, systemMix, model, fit, nexusEstimate };
})();
