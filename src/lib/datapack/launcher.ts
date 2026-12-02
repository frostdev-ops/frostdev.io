import { gzipSync, strToU8 } from 'fflate';
import type { Pack } from './content';

// Keep this wire format and its limits in sync with kiln_manage::datapack.
const prefix = 'kiln://datapack/v1/';
const maxLinkLength = 8192;
const maxPayloadBytes = 512 * 1024;
const linkManifestKeys = new Set(['id', 'name', 'version', 'apiVersion', 'side', 'clients', 'boot']);

export function supportsLauncherManifest(manifest: Pack): boolean {
  return Object.entries(manifest).every(([key, value]) => linkManifestKeys.has(key) && (key === 'boot' ? typeof value === 'boolean' || value === 'required' : typeof value === 'string'));
}

export function launcherDatapackUrl(manifest: string, pack: string): string | undefined {
  const payload = strToU8(JSON.stringify({ manifest, pack }));
  if (payload.length > maxPayloadBytes) return;
  const compressed = gzipSync(payload);
  if (Math.ceil(compressed.length * 4 / 3) + prefix.length > maxLinkLength) return;
  const encoded = btoa(String.fromCharCode(...compressed)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return prefix + encoded;
}
