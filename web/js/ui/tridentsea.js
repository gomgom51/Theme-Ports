// La course au ras de l'eau vers le soleil couchant : le ciel de l'écran d'ouverture (ui/sunsetfilm.js), sa gamme de couleurs, et une mer en
// vraie perspective qui défile sous nous.
import { BAYER as RAW } from './pixel.js';
import { RAMP, noise, noiseRow } from './sunsetfilm.js';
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
  return { hz, sky, out, g, im, buf: new Uint32Array(im.data.buffer), at: new Int32Array(FW), A: new Float64Array(FW), B: new Float64Array(FW) };
}
// Une ligne du ciel, puis une ligne de la mer.
const tone = (v) => RAMP[v > 13 ? 13 : v < 0 ? 0 : v | 0];
function skyRow(y, from, { vx, sy, sun, halo }) {
  const { sky, buf, at } = S, row = y * FW, b = (y & 3) << 2, dy = y - sy, near = Math.abs(dy) < halo;
  for (let x = 0; x < FW; x++) {
    let r = sky[from + at[x]]; const dx = x - vx;
    if (near && dx < halo && dx > -halo) { const d = Math.sqrt(dx * dx + dy * dy); if (d < sun) r = 12.2 + clamp01((sy - y + sun * 0.3) / sun) * 0.9; else if (d < halo) r += (1 - (d - sun) / (sun * 0.7)) * 2.4; }
    buf[row + x] = tone(r + BAYER[b + (x & 3)]);
  }
}
function seaRow(y, near, calm, wide, vx) {
  const { buf, A, B } = S, row = y * FW, w = (y & 3) << 2, base = 6.6 - near * 3.6, rough = 2 + 6.4 * calm;
  for (let x = 0; x < FW; x++) {
    const a = A[x], b = B[x], n = a * 0.62 + b * 0.38 - 0.5, s = (x - vx + n * 60 * near) / wide, gl = s * s < 45 ? Math.exp(-s * s) : 0;
    const v = b + a * 0.5 > 1.02 - gl * 0.3 + near * 0.06 ? 8.4 + gl * 4.2 - near * 1.4 : base + n * rough + gl * 2.2;
    buf[row + x] = tone(v + BAYER[w + (x & 3)]);
  }
}
export function runSea(g, t, { vx, hz, sun, dist, zoom }) {
  if (!S || S.hz !== hz) S = make(hz);
  const { at, A, B } = S, c = SKW / 2, bob = Math.sin(t * 2.6) * 1.6, view = { vx, sun, sy: hz - sun * 0.35, halo: sun * 1.7 };
  for (let x = 0; x < FW; x++) at[x] = Math.floor(c + (x - vx) / zoom); // la colonne du ciel vue par chaque colonne de l'écran
  for (let y = 0; y < hz; y++) skyRow(y, Math.max(0, Math.floor(hz - 1 - (hz - 1 - y) / zoom)) * SKW, view);
  for (let y = hz; y < FH; y++) {
    const dy = y - hz + 0.6 + bob * ((y - hz) / 150), z = 300 / Math.max(0.6, dy), kx = z / 300 * 1.6, near = clamp01((y - hz) / (FH - hz)), wz = z * 1.5 + dist * 3;
    noiseRow(A, 0, FW, 40 - vx * kx * 1.1, kx * 1.1, wz * 1.25); noiseRow(B, 0, FW, 11 - vx * kx * 3.1, kx * 3.1, wz * 3.3 + 5);
    seaRow(y, near, clamp01(2.4 / z + 0.12), sun * (0.8 + near * 0.8), vx);
  }
  S.g.putImageData(S.im, 0, 0); g.drawImage(S.out, 0, 0);
}
