// Draws a row of the time line: light lying on its side, as bright and as wide as the effect is at that moment.
import { parseHex, type Rgb } from '../model/values.ts';

export function drawGlow(canvas: HTMLCanvasElement, values: Float32Array, color: string, width: number, height: number): void {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.min(1600, Math.round(width * ratio))), high = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== high) canvas.height = high;
  const paint = canvas.getContext('2d');
  if (!paint) return;
  const image = paint.createImageData(w, high), data = image.data;
  const [r, g, b] = (parseHex(color) ?? ([1, 1, 1] as Rgb)).map((c) => c * 255);
  const half = (high - 1) / 2, last = values.length - 1;
  for (let x = 0; x < w; x++) {
    const place = (x / Math.max(1, w - 1)) * last, i = Math.min(Math.floor(place), last - 1);
    const v = values[i] + (values[i + 1] - values[i]) * (place - i);
    if (v < 0.004) continue;
    const reach = Math.max(1, half * (0.06 + 0.94 * v)), strong = 0.22 + 0.78 * v ** 1.3, pale = 0.85 * v ** 2.2;
    for (let y = 0; y <= half; y++) {
      const d = (half - y) / reach;
      if (d >= 1) continue;
      const core = 1 - d, alpha = strong * core ** 1.25 * 255, white = pale * core ** 3;
      for (const row of [y, high - 1 - y]) {
        const at = (row * w + x) * 4;
        data[at] = r + (255 - r) * white;
        data[at + 1] = g + (255 - g) * white;
        data[at + 2] = b + (255 - b) * white;
        data[at + 3] = alpha;
      }
    }
  }
  paint.putImageData(image, 0, 0);
}
