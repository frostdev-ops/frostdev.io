// node scripts/glimmer-release.mjs [file]: ends with 1 while Glimmer's release data still holds placeholders. ops/deploy.sh asks it before it builds.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRelease } from '../src/lib/glimmer/release.ts';

const file = process.argv[2] ?? fileURLToPath(new URL('../src/data/glimmer-release.json', import.meta.url));
const data = JSON.parse(readFileSync(file, 'utf8'));
if (!readRelease(data) || !/^[0-9a-f]{7,40}$/.test(data.commit ?? '')) {
  console.error('Glimmer has no real release data: src/data/glimmer-release.json needs version, date, commit, and name, bytes and sha256 of both files.');
  process.exit(1);
}
console.log(`Glimmer ${data.version}, ${data.files.map((f) => f.name).join(', ')}`);
