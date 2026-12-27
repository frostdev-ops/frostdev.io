// Plays what the studio is about: brings changes to the stage, keeps the moment when one goes deeper or looks at something, and holds back
// what flashes fast until somebody says yes.
import type { Actor, Stage } from '../types.ts';
import { withStage } from '../model/staging.ts';
import { flashesFast } from './flash.ts';
import { spanOf } from './light.ts';
import { actedUntil } from './quiet-stage.ts';
import { bestMoment, rehearse, sceneOf, type Scene } from './scene.ts';
import type { StageView } from './stage-view.ts';
import type { Studio } from './state.ts';
import type { Timeline } from './timeline.ts';
import type { Transport } from './transport.ts';

export interface Player {
  readonly stage: Stage | null;
  /** real: it draws, not only counts */
  bind(stage: Stage, real: boolean): void;
  toggle(): void;
  tryIt(): void;
  focus(id: string): void;
  attempt: Stage['attempt'];
  /** a second of the rows */
  seek(seconds: number): void;
  by(seconds: number): void;
  /** seconds of the rows until everything is over */
  readonly length: number;
  /** shows a new effect: from its beginning, and paused again afterwards when it was paused. rest: the second at which it stands then */
  introduce(milliseconds: number, rest?: number): void;
}
export function player(studio: Studio, o: { view: StageView; bar: () => Transport; time: () => Timeline; still: boolean }): Player {
  const { library } = studio;
  let stage: Stage | null = null;
  let real = false;
  let scene: Scene = sceneOf(studio);
  /** somebody wants it to run */
  let wants = !o.still;
  let everPlayed = !o.still;
  /** fast flashes are fine for this visit */
  let allowed = false;
  let before: { at: number; wants: boolean } | null = null;
  let trying: Actor | null = null;
  let previousLoop: boolean | undefined;
  let trial: { back: number; from: number; until: number } | null = null;
  let turn = 0;
  /** done when the stage knows the project of now */
  let shown: Promise<void> = Promise.resolve();

  const projectTime = () => scene.origin + (stage?.time ?? 0);
  const rowTime = () => Math.max(0, (projectTime() - scene.rows) * scene.pace);
  const rowLength = () => (stage ? Math.max(0.05, (scene.origin + stage.length - scene.rows) * scene.pace) : 0);
  studio.clock = {
    get playing() { return wants && trial === null; },
    get time() { return trial ? trial.back : before ? before.at : projectTime(); },
  };

  /** There is something to play: an effect, or somebody who does something. */
  const plentiful = () => scene.project.steps.length > 0 || (!scene.whole && actedUntil(scene.project) > 0);
  /** Runs or rests, and says why when it does not run. */
  function settle(): void {
    if (!stage) return;
    const fast = flashesFast(library, scene.project);
    const held = fast && !allowed && real;
    // with nothing to play it rests, and goes on with the first effect
    const run = (wants || trial !== null) && !held && plentiful();
    if (run !== stage.playing) run ? stage.play() : stage.pause();
    everPlayed ||= run;
    o.view.flashes(fast && real);
    if (!real) return;
    if (held && (wants || trial)) o.view.hold({ kind: 'flash', play: () => ((allowed = true), (wants = true), settle()) });
    else if (!everPlayed && plentiful()) o.view.hold({ kind: 'play', play: () => ((wants = true), settle()) });
    else o.view.hold({ kind: 'none' });
  }
  /** The stage learns a new project a little later. Until then it cuts a time off at the length it knew, and its first project begins at 0: then once more. */
  function goTo(seconds: number): void {
    if (!stage) return;
    const mine = ++turn, it = stage, short = it.length < seconds;
    it.seek(seconds);
    void shown.then(() => mine === turn && it === stage && (short || !it.playing) && it.seek(seconds));
  }
  function show(): void {
    if (!stage) return void (scene = sceneOf(studio));
    const next = sceneOf(studio), moment = projectTime();
    if (trying) {
      next.key = 'look movement';
      next.project = withStage(next.project, { caster: trying });
    }
    const other = next.key !== scene.key;
    if (other && next.key === 'look group') {
      previousLoop = stage.loop;
      o.bar().repeat();
    } else if (other && previousLoop !== undefined) {
      o.bar().repeat(previousLoop);
      previousLoop = undefined;
    }
    if (other && next.key.startsWith('look') && !before) before = { at: trial ? trial.back : moment, wants };
    scene = next;
    shown = stage.show(next.project, next.origin, next.whole).catch(() => {});
    stage.solo(next.step, next.layer);
    if (other) {
      trial = null;
      if (studio.preview || trying || studio.trying) {
        wants = !!studio.trying || !o.still;
        goTo(wants ? 0 : bestMoment(library, next.project));
      } else {
        const at = before ? before.at : moment;
        if (before) ({ wants } = before);
        before = null;
        const inside = at - next.origin;
        goTo(inside >= 0 && (next.origin === 0 || inside < spanEnd()) ? inside : 0);
      }
    } else if (!plentiful() && stage.time > 0) goTo(0);
    settle();
  }
  const spanEnd = () => (studio.step ? spanOf(library, studio.project, studio.step).ends - studio.step.at / 1000 : Infinity);

  studio.on('project', () => { trying = null; show(); });
  studio.on('preview', show);
  studio.on('rest', () => {
    trial = null;
    wants = false;
    settle();
  });
  studio.on('choice', () => {
    const next = sceneOf(studio);
    // the same project: only what is shown of it
    if (next.key === scene.key && next.project === scene.project) {
      scene = next;
      stage?.solo(next.step, next.layer);
    } else show();
  });

  const tick = () => {
    if (!stage) return;
    const now = stage.time, group = studio.trying;
    if (group && scene.key === 'look group') {
      group.elapsed += Math.max(0, now - group.previous + (now < group.previous ? stage.length : 0));
      group.previous = now;
      if (group.elapsed >= group.until) {
        studio.trying = null;
        studio.touched();
        return;
      }
      if (now >= group.cycle) {
        group.previous = 0;
        goTo(0);
      }
    }
    if (trial && (now >= trial.until || now < trial.from - 0.3)) {
      const { back } = trial;
      trial = null;
      settle();
      goTo(Math.max(0, back - scene.origin));
    }
    o.time().tick(rowTime(), stage.playing);
    o.bar().tick(rowTime(), rowLength());
    studio.tick();
  };
  let slow = 0;
  const it: Player = {
    get stage() { return real ? stage : null; },
    get length() { return rowLength(); },
    tryIt() {
      const { step, trying: active } = studio;
      if (!step || step.off) return;
      if (active?.until === Infinity) studio.trying = null;
      else {
        const next = rehearse(library, studio.project, step, studio.itemKind, active);
        if (typeof next === 'string') return studio.note({ kind: 'warn', text: next });
        studio.endPreview();
        trying = null;
        studio.swing = false;
        studio.trying = next;
        if (active) {
          wants = true;
          if (!next.elapsed) goTo(0);
        }
      }
      studio.touched();
    },
    attempt(end, actor) {
      // A movement tried from the list has to drive the emitter as well as the figure.
      if (end === 'caster' && (trying || (actor && studio.project.steps.some((s) => s.on)))) {
        trying = actor;
        show();
      } else stage?.attempt(end, actor);
    },
    focus(id) {
      const current = shown;
      void current.then(() => current === shown && stage?.frame(id));
    },
    bind(next, draws) {
      stage?.dispose();
      stage = next;
      real = draws;
      o.bar().bind(next);
      next.on('time', tick);
      next.on('stats', (x) => o.bar().sprites(x.sprites));
      next.on('state', ({ playing, loading }) => {
        // the end of what plays once
        if (!playing && wants && !trial && next.time >= next.length - 1e-3) wants = false;
        o.bar().playing(playing);
        // where it stopped
        if (!playing) tick();
        clearTimeout(slow);
        if (loading) slow = window.setTimeout(() => o.view.loading(true), 400);
        else o.view.loading(false);
      });
      next.on('context', (there) => (there ? settle() : o.view.hold({ kind: 'broken', title: 'The picture is gone for a moment', text: 'The browser took the graphics chip away. It comes back by itself, or when you load the page again. Nothing of your project is lost.' })));
      next.on('missing', () => studio.note({ kind: 'warn', text: 'A picture did not load, so a part of this is not shown.', action: { label: 'Load the page again', run: () => location.reload() } }));
      if (real) o.view.bind(next);
      show();
      if (o.still) goTo(bestMoment(library, scene.project));
    },
    toggle() {
      const on = stage?.playing ?? false;
      trial = null;
      wants = !on;
      settle();
    },
    seek(seconds) {
      if (studio.trying) {
        studio.trying = null;
        studio.touched();
      }
      trial = null;
      goTo(seconds / scene.pace + scene.rows - scene.origin);
      settle();
    },
    by(seconds) {
      this.seek(Math.min(Math.max(rowTime() + seconds, 0), rowLength()));
    },
    introduce(milliseconds, rest) {
      const from = milliseconds / 1000, { step, acting } = studio, { pick } = acting, one = pick && acting.span(pick.end, pick.id);
      if (!stage) return;
      // a sequence is shown whole
      const moves = one ? acting.spans(pick.end).filter((s) => s === one || (s.move.set !== null && s.move.set === one.move.set)) : [];
      const ends = step ? spanOf(library, studio.project, step).ends : Math.max(from + 0.5, ...moves.map((s) => s.to / 1000));
      if (o.still) goTo(Math.max(0, (rest ?? (one ? (from + ends) / 2 : bestMoment(library, studio.project, step?.id))) - scene.origin));
      else if (wants) goTo(Math.max(0, from - scene.origin - 0.12));
      else {
        trial = { back: rest ?? from, from: Math.max(0, from - scene.origin), until: Math.min(ends, from + 4) - scene.origin };
        goTo(Math.max(0, from - scene.origin));
        settle();
      }
    },
  };
  studio.on('once', () => void (!wants && !studio.keying.recording && studio.step && it.introduce(studio.step.at, studio.clock.time)));
  return it;
}
