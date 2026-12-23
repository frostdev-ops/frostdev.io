// Names Kiln accepts (letters, digits, "_", "." and "-") that can also be file names on any system.
export const MAX_NAME = 48;
// names of devices on Windows, and names that mean something else to a JavaScript object
const DEVICE = /^(?:(?:con|prn|aux|nul|com[0-9]|lpt[0-9])($|\.)|(?:__proto__|constructor|prototype)$)/i;

export const isName = (name: unknown): boolean =>
  typeof name === 'string' && name.length <= MAX_NAME && /^[A-Za-z0-9_-]([A-Za-z0-9_.-]*[A-Za-z0-9_-])?$/.test(name) && !DEVICE.test(name);

/** What somebody typed, as a name. */
export function cleanName(text: unknown, otherwise: string): string {
  const name = String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_.-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[.-]+/, '')
    .slice(0, MAX_NAME)
    .replace(/[.-]+$/, '');
  if (!name) return otherwise;
  return DEVICE.test(name) ? `my-${name}`.slice(0, MAX_NAME).replace(/[.-]+$/, '') : name;
}

/** The name, or the name with a number, so that it is not in the list. Capitals do not tell two names apart. */
export function freeName(name: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((n) => n.toLowerCase()));
  if (!used.has(name.toLowerCase())) return name;
  const stem = name.replace(/-\d+$/, '') || name;
  for (let i = 2; ; i++) {
    const next = `${stem.slice(0, MAX_NAME - 1 - String(i).length)}-${i}`;
    if (!used.has(next.toLowerCase())) return next;
  }
}

/** A project's name as somebody typed it: any letters and spaces, one line. It goes into code comments, so nothing that a compiler reads as a new line. */
export function titleOf(text: unknown, otherwise = 'My effect'): string {
  return String(text ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim().slice(0, 64) || otherwise;
}
/** What somebody typed, as the id of a mod: "My Mod" is "my-mod". Kiln takes small letters, and some words are its own. */
export function modIdOf(text: unknown): string {
  const id = cleanName(text, 'my-mod').toLowerCase().replace(/^_+/, '') || 'my-mod';
  return ['kiln', 'kiln.api', 'game', 'enshrouded', 'native', 'permissions'].includes(id) ? `my-${id}` : id;
}
/** The name its effect and its files get: "Ember gate" is "ember-gate". */
export const slugOf = (title: string): string => cleanName(title, 'my-effect').toLowerCase();
