import type { ValidateFunction } from 'ajv';
import { gzipSync, strToU8 } from 'fflate';
import { definitions, isObject, type Json, type Pack } from './content.ts';
import { launcherSchemaIssues, parsePack } from './lint.ts';
import { hasControl, safeIdError, trimKiln, validApiVersion, versionError } from './manifest.ts';

// Keep this wire format and its limits in sync with kiln_manage::datapack (dev32/rel3210).
const prefix = 'kiln://datapack/v1/';
const maxLinkLength = 8192;
const maxPayloadBytes = 512 * 1024;
const maxCompressionRatio = 1032;
const maxDepth = 64;
const maxValues = 16_384;
const linkManifestKeys = new Set(['id', 'name', 'version', 'apiVersion', 'side', 'clients', 'boot']);
const zipInstead = 'Download the ZIP instead, then drop it onto Add mods in Kiln.';
const tooLarge = 'This pack is too large for an Add to Kiln link. ' + zipInstead;

export type LauncherDatapack = { url: string; reason?: never } | { url?: never; reason: string };

export function supportsLauncherManifest(manifest: Pack): boolean {
  return Object.entries(manifest).every(([key, value]) => linkManifestKeys.has(key) && (key === 'boot' ? typeof value === 'boolean' || value === 'required' : typeof value === 'string'));
}

export function launcherPayloadError(payloadBytes: number, compressedBytes: number): string | undefined {
  if (payloadBytes > maxPayloadBytes) return tooLarge;
  if (payloadBytes > compressedBytes * maxCompressionRatio) return 'This pack compresses beyond the Add to Kiln link limit. ' + zipInstead;
  if (Math.ceil(compressedBytes * 4 / 3) + prefix.length > maxLinkLength) return tooLarge;
}

function packBoundsError(pack: Pack): string | undefined {
  const pending: { value: Json; depth: number }[] = [{ value: pack, depth: 1 }];
  let values = 0;
  while (pending.length) {
    const { value, depth } = pending.pop()!;
    if (depth > maxDepth) return 'This pack is nested too deeply for an Add to Kiln link (64 levels maximum). ' + zipInstead;
    if (++values > maxValues) return 'This pack has too many values for an Add to Kiln link (16,384 maximum). ' + zipInstead;
    const children = Array.isArray(value) ? value : isObject(value) ? Object.values(value) : [];
    if (pending.length + values + children.length > maxValues) return 'This pack has too many values for an Add to Kiln link (16,384 maximum). ' + zipInstead;
    for (const child of children) pending.push({ value: child, depth: depth + 1 });
  }
}

function fileJson(text: string, name: string): { pack: Pack; nonIntegerPaths?: Set<string> } | { reason: string } {
  // The link's files are strict JSON, not JSONC. Never silently repair ambiguous input.
  try { JSON.parse(text); } catch { return { reason: `Fix the JSON in ${name} before using Add to Kiln.` }; }
  const parsed = parsePack(text);
  if (!parsed.pack) return { reason: `${name}: ${parsed.issues[0]?.message ?? 'Use a JSON object.'}` };
  // serde_json rejects unpaired UTF-16 surrogates, unlike JavaScript's JSON.parse.
  const pending: Json[] = [parsed.pack];
  const unpairedSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;
  while (pending.length) {
    const value = pending.pop()!;
    if (typeof value === 'string' && unpairedSurrogate.test(value)) return { reason: `Remove the invalid Unicode character in ${name}.` };
    if (Array.isArray(value)) {
      for (const child of value) pending.push(child);
    }
    else if (isObject(value)) {
      for (const [key, child] of Object.entries(value)) pending.push(key, child);
    }
  }
  return { pack: parsed.pack, nonIntegerPaths: parsed.nonIntegerPaths };
}

export function launcherDatapack(manifest: string, pack: string, validateRegistry?: ValidateFunction): LauncherDatapack {
  const payload = strToU8(JSON.stringify({ manifest, pack }));
  if (payload.length > maxPayloadBytes) return { reason: tooLarge };
  const parsedManifest = fileJson(manifest, 'kiln.mod.json');
  if ('reason' in parsedManifest) return parsedManifest;
  const parsedPack = fileJson(pack, 'changes.json');
  if ('reason' in parsedPack) return parsedPack;
  const m = parsedManifest.pack;
  const p = parsedPack.pack;
  if (!supportsLauncherManifest(m)) return { reason: 'An Add to Kiln link cannot include extra manifest settings or files. ' + zipInstead };
  if (typeof m.id === 'string') {
    const reason = safeIdError(m.id);
    if (reason) return { reason };
    if (['kiln', 'kiln.api', 'game', 'enshrouded', 'native', 'permissions'].includes(m.id) || m.id.startsWith('native.')) {
      return { reason: 'Choose a different Mod ID. This name is reserved by Kiln.' };
    }
  }
  if (typeof m.version === 'string') {
    const reason = versionError(m.version);
    if (reason) return { reason };
  }
  if (typeof m.apiVersion === 'string' && !validApiVersion(m.apiVersion)) return { reason: 'Set a valid minimum Kiln API version or range in Pack settings.' };
  const name = m.name ?? m.id;
  if (typeof name === 'string' && (!trimKiln(name) || hasControl(name) || [...name].length > 100)) {
    return { reason: 'For Add to Kiln, use a pack name of 1–100 characters with no line breaks or control characters. ' + zipInstead };
  }
  const bounds = packBoundsError(p);
  if (bounds) return { reason: bounds };
  const invalid = launcherSchemaIssues(p, m, validateRegistry, parsedPack.nonIntegerPaths).find(issue => issue.severity === 'error');
  if (invalid) return { reason: `${invalid.path}: ${invalid.message} ${zipInstead}` };
  if (definitions(p, 'items').some(item => isObject(item) && typeof item.icon === 'string' && /\.png$/i.test(item.icon))) {
    return { reason: 'Add to Kiln cannot include PNG item files. Download the ZIP, add the PNG files to the mod folder, then drop it onto Add mods in Kiln.' };
  }
  // Match the launcher's preview counts, including empty definition lists and skipped metadata.
  const hasChanges = Object.entries(p).some(([key, section]) => {
    if (key === 'format' || key === 'comment' || key.startsWith('$') || key.startsWith('@')) return false;
    return !isObject(section) || Object.values(section).some(value => !Array.isArray(value) || value.length > 0);
  });
  if (!hasChanges) return { reason: 'Add a change before using Add to Kiln.' };
  // gzipSync emits one gzip member. Use a fixed timestamp for reproducible links.
  const compressed = gzipSync(payload, { mtime: 0 });
  const reason = launcherPayloadError(payload.length, compressed.length);
  if (reason) return { reason };
  const encoded = btoa(String.fromCharCode(...compressed)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return { url: prefix + encoded };
}

export function launcherDatapackUrl(manifest: string, pack: string, validateRegistry?: ValidateFunction): string | undefined {
  return launcherDatapack(manifest, pack, validateRegistry).url;
}
