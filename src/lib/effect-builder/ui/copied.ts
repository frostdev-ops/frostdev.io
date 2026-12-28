// A whole effect of the time line, copied. Keys and movements have their own ways (keying.ts, acting.ts): what was copied last is what one pastes.
import type { Step } from '../types.ts';
import { addStep, type StepChange } from '../model/project.ts';
import type { Studio } from './state.ts';

export class CopiedEffect {
  readonly #studio: Studio;
  #step: Step | null = null;

  constructor(studio: Studio) { this.#studio = studio; }

  /** null: nothing was copied, or something else after it. */
  get step(): Step | null {
    const { keying, acting } = this.#studio;
    return keying.clip || acting.copiedLast ? null : this.#step;
  }
  /** Whether anything can be put on the time line. */
  get any(): boolean {
    const { keying, acting } = this.#studio;
    return acting.copiedLast || (keying.clip ? keying.clip.kind === 'step' : this.#step !== null);
  }
  /** What the clipboard says of it, so that a picture that was copied before does not come back in its place. null: there is nothing of ours. */
  get words(): string | null {
    const { keying, acting } = this.#studio, what = acting.copiedLast ? 'Movements' : keying.clip ? 'Keyframes' : this.#step ? 'An effect' : null;
    return what && `${what} of the Effect Builder`;
  }
  copy(): boolean {
    const studio = this.#studio, { step } = studio;
    if (!step || studio.opened || studio.preview) return false;
    this.#step = step;
    studio.keying.clip = null;
    studio.acting.copiedLast = false;
    studio.note({ text: `${step.use} is copied. Ctrl+V or Paste puts it in at the marker.` });
    studio.touched();
    return true;
  }
  /** Puts it in at the marker. change: what is to be other than it was. */
  paste(change: StepChange = {}): boolean {
    const studio = this.#studio, { step } = this;
    if (!step) return false;
    const { id: _, use, ...rest } = step;
    if (!studio.usedBy(step)) {
      studio.note({ kind: 'warn', text: `${use} is not there any more.` });
      return true;
    }
    const { project, id } = addStep(studio.project, use, { ...rest, at: Math.max(0, Math.round(studio.clock.time * 1000)), ...change });
    studio.settle();
    if (studio.change(project)) {
      studio.close();
      studio.choose(id);
    }
    studio.settle();
    return true;
  }
}
