// Small things the whole model uses: numbers, colors, comparing.

export const round = (n: number, places = 4): number => {
  const f = 10 ** places;
  return Math.round(n * f) / f + 0;
};
/** A number as the library writes it in words: two places at most. */
export const num = (n: number): string => String(round(n, 2));
export const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const clone = <T>(value: T): T => structuredClone(value);

export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isObject(a) || !isObject(b)) return false;
  const keys = Object.keys(a).filter((k) => a[k] !== undefined);
  return keys.length === Object.keys(b).filter((k) => b[k] !== undefined).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}

// ---- colors ------------------------------------------------------------------------------------------------------------
export type Rgb = [number, number, number];

/** "#rrggbb" or "#rgb", with or without "#". Null when it is no color. The numbers are 0..1, as written (sRGB). */
export function parseHex(text: unknown): Rgb | null {
  const m = typeof text === 'string' && /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (!m) return null;
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as Rgb;
}
export const toHex = (rgb: Rgb): string => '#' + rgb.map((c) => Math.round(clamp(c, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
/** As Kiln reads a color: it draws in linear light. */
export const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const fromLinear = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const linear = (hex: string): Rgb => (parseHex(hex) ?? [1, 1, 1]).map(toLinear) as Rgb;
export const hexFromLinear = (rgb: Rgb): string => toHex(rgb.map((c) => fromLinear(clamp(c, 0, 1))) as Rgb);
