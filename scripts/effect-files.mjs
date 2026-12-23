// The Effect Builder's files get a new address when they change. The page asks for library.json, small.webp, the shaders and the
// rest by fixed names, /projects/ is kept for a day and may be used stale for seven more, and the parts depend on each other. So
// after a build the folder dist/projects/kiln/effect-builder is effect-builder-<hash of all its files>, and the page's data-assets
// names that one. The source folder and `astro dev` keep the plain name.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLAIN = '/projects/kiln/effect-builder';
export const PAGE = 'kiln/effect-builder/index.html';

/** 12 hex digits over every file's path and bytes. */
export function folderHash(dir) {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/')).sort();
  const hash = createHash('sha256');
  for (const f of files) {
    const bytes = readFileSync(join(dir, f));
    hash.update(`${f}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest('hex').slice(0, 12);
}

/** Renames the folder in a finished build and puts its address into the page. Returns the address. */
export function giveAddress(root) {
  const page = join(root, PAGE), address = `${PLAIN}-${folderHash(join(root, PLAIN))}`;
  const [before, after, ...more] = readFileSync(page, 'utf8').split(`data-assets="${PLAIN}"`);
  if (after === undefined || more.length) throw new Error(`effect-files: /kiln/effect-builder must name data-assets="${PLAIN}" once`);
  renameSync(join(root, PLAIN), join(root, address));
  writeFileSync(page, `${before}data-assets="${address}"${after}`);
  return address;
}

export default function effectFiles() {
  return {
    name: 'effect-files',
    hooks: { 'astro:build:done': ({ dir, logger }) => logger.info(`effect files: ${giveAddress(fileURLToPath(dir))}`) },
  };
}
