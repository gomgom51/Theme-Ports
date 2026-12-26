// La course au ras de l'eau vers le soleil couchant : le ciel de l'écran d'ouverture (ui/sunsetfilm.js), sa gamme de couleurs, et une mer en
// vraie perspective qui défile sous nous.
import { BAYER as RAW } from './pixel.js';
import { RAMP, noise } from './sunsetfilm.js';
import { FW, FH, sheet, clamp01 } from './tridentkit.js';

export const BAYER = RAW.map((v) => (v + 0.5) / 16), noise01 = noise;
let S = null;
const SKW = 960; // le ciel, plus large que l'écran : on zoome dedans
function make(hz) {
  const sky = new Float32Array(SKW * hz), c = SKW / 2;
  for (let y = 0; y < hz; y++) for (let x = 0; x < SKW; x++) {
    const v = y / hz, dx = Math.abs(x - c) / FH, d = Math.hypot((x - c) * 0.62, y - hz) / FH; let r = 1 + 8.1 * v ** 1.75 - 2.4 * v * (dx / 0.9) ** 1.15 + 3.6 * Math.exp(-d / 0.2);
    const n = noise(x * 0.012 + 9, y * 0.11) * 0.62 + noise(x * 0.034, y * 0.23 + 7) * 0.38, band = clamp01((v - 0.12) / 0.25) * clamp01((1.02 - v) / 0.1), k = clamp01((n - 0.56) * 9) * band * clamp01((d - 0.16) * 9);
    if (k > 0) { const under = noise(x * 0.012 + 9, (y + 3) * 0.11) * 0.62 + noise(x * 0.034, (y + 3) * 0.23 + 7) * 0.38; r += under < n - 0.035 ? k * 2 : -k * 2.1; }
    sky[y * SKW + x] = r;
  }
  const out = sheet(FW, FH, () => {}), g = out.getContext('2d'), im = g.createImageData(FW, FH);
  return { hz, sky, out, g, im, buf: new Uint32Array(im.data.buffer) };
}
export function runSea(g, t, { vx, hz, sun, dist, zoom }) {
  if (!S || S.hz !== hz) S = make(hz);
  const { sky, buf } = S, c = SKW / 2, sy = hz - sun * 0.35, bob = Math.sin(t * 2.6) * 1.6;
  for (let y = 0; y < hz; y++) { const yy = Math.max(0, Math.floor(hz - 1 - (hz - 1 - y) / zoom)) * SKW; for (let x = 0; x < FW; x++) { const X = Math.floor(c + (x - vx) / zoom); let r = sky[yy + X]; const d = Math.hypot(x - vx, y - sy); if (d < sun) r = 12.2 + clamp01((sy - y + sun * 0.3) / sun) * 0.9; else if (d < sun * 1.7) r += (1 - (d - sun) / (sun * 0.7)) * 2.4; r += BAYER[((y & 3) << 2) + (x & 3)]; buf[y * FW + x] = RAMP[r > 13 ? 13 : r < 0 ? 0 : r | 0]; } }
  for (let y = hz; y < FH; y++) {
    const dy = y - hz + 0.6 + bob * ((y - hz) / 150), z = 300 / Math.max(0.6, dy), kx = z / 300, near = clamp01((y - hz) / (FH - hz)), row = y * FW, wz = z * 1.5 + dist * 3, calm = clamp01(2.4 / z + 0.12), base = 6.6 - near * 3.6;
    for (let x = 0; x < FW; x++) {
      const wx = (x - vx) * kx * 1.6, a = noise(wx * 1.1 + 40, wz * 1.25), b = noise(wx * 3.1 + 11, wz * 3.3 + 5), n = a * 0.62 + b * 0.38 - 0.5; let v = base + n * (2 + 6.4 * calm);
      const s = (x - vx + n * 60 * near) / (sun * (0.8 + near * 0.8)), gl = Math.exp(-s * s); v += gl * 2.2; if (b + a * 0.5 > 1.02 - gl * 0.3 + near * 0.06) v = 8.4 + gl * 4.2 - near * 1.4;
      v += BAYER[((y & 3) << 2) + (x & 3)]; buf[row + x] = RAMP[v > 13 ? 13 : v < 0 ? 0 : v | 0];
    }
  }
  S.g.putImageData(S.im, 0, 0); g.drawImage(S.out, 0, 0);
}
