import { strToU8, unzipSync, zipSync } from 'fflate';
import { formatJson, initialSettings, type Pack, type Settings } from './content.ts';
import { jsonLimit, parsePack, wrongContentMessage } from './lint.ts';

export const zipImportLimit = 32 * 1024 * 1024;
export const packIconLimit = 2 * 1024 * 1024;
const expandedZipLimit = 128 * 1024 * 1024;
const entryLimit = 2048;

export function openPackJson(text: string) {
  const parsed = parsePack(text);
  if (!parsed.pack) throw new Error(parsed.issues[0]?.message ?? 'Choose a Kiln data pack JSON file.');
  const wrongFile = wrongContentMessage(parsed.pack);
  if (wrongFile) throw new Error(wrongFile);
  return { text, hasGearRules: Object.hasOwn(parsed.pack, 'gearRules') };
}

export interface ZipContent {
  text: string | undefined;
  parsed?: ReturnType<typeof parsePack>;
}

export interface OpenedPackZip {
  files: Map<string, Uint8Array<ArrayBuffer>>;
  manifestPath: string;
  manifest: Pack;
  settings: Settings;
  content: Map<string, ZipContent>;
  firstFile: string;
  hasGearRules: boolean;
  iconPath: string;
  icon?: Uint8Array<ArrayBuffer>;
  canSendDirectly: boolean;
}

export function openPackZip(bytes: Uint8Array): OpenedPackZip {
  if (bytes.length > zipImportLimit) throw new Error('Choose a data pack ZIP up to 32 MiB.');
  if (bytes.length < 22) throw new Error('This ZIP could not be read.');
  const sizes = new Map<string, number>();
  const occupied = new Set<string>();
  let expandedSize = 0;
  const unzipped = unzipSync(bytes, { filter(file) {
    if (sizes.size >= entryLimit) throw new Error('This ZIP contains too many files to open in the browser.');
    const path = file.name;
    const normalized = path.replace(/\/$/, '');
    const parts = normalized.split('/');
    if (/[\\:\u0000-\u001f]/.test(path) || parts.some(part => !part || part === '.' || part === '..' || part === '__proto__')) {
      throw new Error('This ZIP contains an invalid file path.');
    }
    const key = normalized.toLowerCase();
    if (occupied.has(key)) throw new Error('This ZIP contains duplicate file paths.');
    if ((file.compression === 0 && file.size !== file.originalSize) || (path.endsWith('/') && file.originalSize !== 0)) {
      throw new Error('This ZIP has an invalid file size.');
    }
    expandedSize += file.originalSize;
    if (expandedSize > expandedZipLimit) throw new Error('This ZIP expands to more than 128 MiB.');
    occupied.add(key);
    sizes.set(path, file.originalSize);
    return true;
  } });

  const files: OpenedPackZip['files'] = new Map();
  for (const [path, size] of sizes) {
    const data = unzipped[path];
    if (!data || data.length !== size) throw new Error('This ZIP contains a damaged file.');
    files.set(path, data);
  }
  const filePaths = new Set([...files.keys()].filter(path => !path.endsWith('/')).map(path => path.toLowerCase()));
  for (const path of occupied) {
    let slash = path.lastIndexOf('/');
    while (slash >= 0) {
      if (filePaths.has(path.slice(0, slash))) throw new Error('This ZIP uses the same path for a file and a folder.');
      slash = path.lastIndexOf('/', slash - 1);
    }
  }
  const manifests = [...files.keys()].filter(path => /(^|\/)kiln\.mod\.json$/.test(path));
  if (manifests.length !== 1) throw new Error('Open a ZIP containing one Kiln mod manifest.');
  const manifestPath = manifests[0];
  const root = manifestPath.slice(0, -'kiln.mod.json'.length);
  const manifestBytes = files.get(manifestPath)!;
  if (manifestBytes.length > 16 * 1024) throw new Error('kiln.mod.json is too large to edit in the generator.');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parsedManifest = parsePack(decoder.decode(manifestBytes), { allowTrailingComma: true });
  const manifest = parsedManifest.pack;
  if (!manifest) throw new Error(`Could not read kiln.mod.json. ${parsedManifest.issues[0]?.message ?? ''}`.trim());
  if (['entryAssembly', 'entryType', 'native', 'exports'].some(key => Object.hasOwn(manifest, key)) ||
      typeof manifest.id !== 'string' || typeof manifest.version !== 'string' || typeof manifest.apiVersion !== 'string') {
    throw new Error('Choose a data-only Kiln mod ZIP.');
  }
  const side = manifest.side ?? 'server';
  const declaredClients = Object.hasOwn(manifest, 'clients');
  const clients = declaredClients ? manifest.clients : 'default';
  if (typeof side !== 'string' || typeof clients !== 'string' || !['client', 'server', 'both'].includes(side) ||
      (declaredClients && !['none', 'kiln', 'mod'].includes(clients))) throw new Error('Check the side and clients values in kiln.mod.json.');

  const content = new Map<string, ZipContent>();
  const prefix = root + 'content/';
  for (const path of [...files.keys()].sort()) {
    if (!path.startsWith(prefix) || !/^[^/]+\.jsonc?$/i.test(path.slice(prefix.length))) continue;
    const bytes = files.get(path)!;
    let text: string | undefined;
    if (bytes.length <= jsonLimit) {
      try { text = decoder.decode(bytes).replace(/\r\n?/g, '\n'); } catch { /* Keep non-UTF-8 files in the archive. */ }
    }
    const parsed = text === undefined ? undefined : parsePack(text);
    content.set(path, { text, parsed });
  }
  const available = [...content].filter(([, file]) => file.text !== undefined);
  const firstFile = (available.find(([, file]) => file.parsed?.pack) ?? available[0])?.[0];
  if (!firstFile) throw new Error('The ZIP needs an editable JSON or JSONC file in its content folder, up to 512 KiB.');
  const declaredIcon = typeof manifest.icon === 'string' && /\.png$/i.test(manifest.icon) ? root + manifest.icon : undefined;
  const defaultIcon = root + 'mod-icon.png';
  const iconPath = declaredIcon && files.has(declaredIcon) ? declaredIcon : defaultIcon;
  const icon = files.get(iconPath);
  return {
    files, manifestPath, manifest, content, firstFile, iconPath, icon,
    hasGearRules: available.some(([, file]) => file.parsed?.pack && Object.hasOwn(file.parsed.pack, 'gearRules')),
    settings: { ...initialSettings, id: manifest.id, name: typeof manifest.name === 'string' ? manifest.name : manifest.id, version: manifest.version, side, clients },
    canSendDirectly: firstFile === prefix + 'changes.json' && [...files.keys()].every(path =>
      path === root || path === prefix || path === firstFile || path === manifestPath || (path === defaultIcon && path === iconPath)),
  };
}

export function archiveManifest(archive: OpenedPackZip, manifest: Pack, settings: Settings, iconEdited: boolean): Pack {
  const result = { ...manifest };
  for (const key of ['side', 'name'] as const) {
    if (!Object.hasOwn(archive.manifest, key) && settings[key] === archive.settings[key]) delete result[key];
  }
  if (!iconEdited && Object.hasOwn(archive.manifest, 'icon')) result.icon = archive.manifest.icon;
  else if (!iconEdited) delete result.icon;
  else if (typeof result.icon === 'string') result.icon = archive.iconPath.slice(archive.manifestPath.lastIndexOf('/') + 1);
  return result;
}

export function exportPackZip(archive: OpenedPackZip, edits: ReadonlyMap<string, string>, manifest: Pack,
  icon?: Uint8Array<ArrayBuffer> | null): Uint8Array<ArrayBuffer> {
  const files = new Map(archive.files);
  for (const [path, text] of edits) {
    if (archive.content.get(path)?.text !== text) files.set(path, strToU8(text));
  }
  const original = archive.manifest;
  if (Object.keys(original).length !== Object.keys(manifest).length ||
      Object.keys(manifest).some(key => !Object.hasOwn(original, key) || JSON.stringify(original[key]) !== JSON.stringify(manifest[key]))) {
    files.set(archive.manifestPath, strToU8(formatJson(manifest)));
  }
  if (icon === null) files.delete(archive.iconPath);
  else if (icon) {
    const path = archive.iconPath.toLowerCase();
    if ([...files.keys()].some(key => key !== archive.iconPath &&
      (key.toLowerCase() === path || key.toLowerCase().startsWith(path + '/')))) {
      throw new Error('The ZIP already uses the pack icon path for another entry.');
    }
    files.set(archive.iconPath, icon);
  }
  return zipSync(Object.fromEntries(files));
}
