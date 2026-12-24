// The browser's part of bringing a picture: files that were dropped, pasted or chosen become raw points (import-picture.ts).
import type { Source } from './import-picture.ts';

/** What the file chooser offers. */
export const PICTURE_FILES = 'image/png,image/jpeg,image/webp,image/gif';

/** One picture, one animated GIF, or several pictures as frames (in the order of their names). Throws an Error whose message can be shown. */
export function readPictureFiles(files: readonly File[]): Promise<Source> {
  return Promise.reject(new Error(files.length ? 'not written yet' : 'There is no picture here.'));
}
