// What the browser keeps, so that nothing is lost on a reload: the project and how the stage is set. Nothing is sent anywhere.
import type { Library, Project, StageLook } from '../types.ts';
import { modIdOf } from '../model/names.ts';
import { fromFile, toFile } from '../model/share.ts';

const PROJECT = 'effect-builder:project';
const LOOK = 'effect-builder:look';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    // full, or the browser does not allow it
    return false;
  }
};

/** Whether this browser keeps anything at all: some do not in a private window. */
export function canKeep(): boolean {
  const key = 'effect-builder:try';
  if (!write(key, '1')) return false;
  localStorage.removeItem(key);
  return true;
}
export const keepProject = (project: Project): boolean => write(PROJECT, toFile(project));
export function keptProject(library: Library): Project | null {
  const text = read(PROJECT);
  return text ? fromFile(library, text).project : null;
}

const SKIES: readonly string[] = ['day', 'night', 'black'], FIGURES: readonly string[] = ['person', 'animal', 'none'];
export const keepLook = (look: Pick<StageLook, 'sky' | 'figure'>): void => void write(LOOK, JSON.stringify({ sky: look.sky, figure: look.figure }));
export function keptLook(): Pick<StageLook, 'sky' | 'figure'> {
  const look = { sky: 'night', figure: 'person' } as Pick<StageLook, 'sky' | 'figure'>;
  try {
    const kept = JSON.parse(read(LOOK) ?? '{}') as Record<string, string>;
    if (SKIES.includes(kept.sky)) look.sky = kept.sky as StageLook['sky'];
    if (FIGURES.includes(kept.figure)) look.figure = kept.figure as StageLook['figure'];
  } catch {
    // somebody else wrote it
  }
  return look;
}

const MOD = 'effect-builder:mod';
/** The id somebody gave their mod, for the code of the export. */
export const keepMod = (id: string): void => void write(MOD, id);
export const keptMod = (): string => modIdOf(read(MOD) ?? '');
