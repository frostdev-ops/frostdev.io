// The word of warning before something that flashes fast.
import type { Library, Project } from '../types.ts';
import { advise } from '../model/advice.ts';

const known = new WeakMap<Project, boolean>();
/** More than three flashes within a second, as the advice of the model counts them. */
export function flashesFast(library: Library, project: Project): boolean {
  let fast = known.get(project);
  if (fast === undefined) known.set(project, (fast = advise(library, project).some((p) => /flashes more than three times/.test(p.message))));
  return fast;
}
