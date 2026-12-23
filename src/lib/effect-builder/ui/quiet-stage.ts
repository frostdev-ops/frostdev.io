// A stage without a picture: only its clock. It stands in where the browser has no WebGL 2, so that the time line and everything else still work.
import type { Library, Project, Stage, StageEvents } from '../types.ts';
import { spanOf } from './light.ts';

/** How long everything takes; what has no end counts for a while. */
export function lengthOfAll(library: Library, project: Project): number {
  const ends = project.steps.filter((s) => !s.off).map((s) => {
    const span = spanOf(library, project, s);
    return span.ends === Infinity ? span.from + 4 : span.ends;
  });
  return Math.max(0.5, ...ends);
}

export function quietStage(library: Library, still: boolean): Stage {
  const heard: { [K in keyof StageEvents]: Set<(value: StageEvents[K]) => void> } = { time: new Set(), stats: new Set(), state: new Set(), context: new Set(), missing: new Set() };
  const tell = <K extends keyof StageEvents>(event: K, value: StageEvents[K]) => heard[event].forEach((l) => l(value));
  let long = 0.5, time = 0, plays = !still, last = 0, asked = 0;
  const said = () => tell('state', { playing: plays, loading: false });
  const next = (now: number) => {
    asked = 0;
    if (plays) {
      time += last ? Math.min((now - last) / 1000, 0.25) * stage.rate : 0;
      if (time >= long) {
        time = stage.loop ? 0 : long;
        plays = stage.loop;
        if (!plays) said();
      }
    }
    last = plays ? now : 0;
    tell('time', time);
    if (plays) wake();
  };
  const wake = () => void (asked ||= requestAnimationFrame(next));
  const stage: Stage = {
    loop: true,
    rate: 1,
    get playing() { return plays; },
    get time() { return time; },
    get length() { return long; },
    async show(project) {
      long = lengthOfAll(library, project);
      time = Math.min(time, long);
      said();
      wake();
    },
    play() {
      if (time >= long - 1e-6) time = 0;
      plays = true;
      said();
      wake();
    },
    pause() {
      plays = false;
      said();
      wake();
    },
    seek(seconds) {
      time = Math.min(Math.max(seconds, 0), long);
      wake();
    },
    on(event, listener) {
      heard[event].add(listener);
      return () => void heard[event].delete(listener);
    },
    look() {}, frame() {}, solo() {}, resize() {},
    still: () => Promise.reject(new Error('no picture')),
    dispose() { cancelAnimationFrame(asked); },
  };
  return stage;
}
