// Les portraits qui parlent : quatre dirigeants rivaux, cinq conseillers et le courtier (choix du propriétaire, 2026-12-22 : à plat, trois
// tons, un cerne, de trois quarts ; tous ouvrent la bouche, clignent des yeux et bougent). Ils sont peints dans
// tools/portraits/ et rangés en calques dans portraitdata.js ; ici, on pose les calques et le cadre de bois.
import { hash, hex } from './advisorkit.js';
import { PORTRAITS, SIGNS } from './portraitdata.js';

const W = 80, B = 4; // le dessin, l'épaisseur du cadre
export const FRAMED = W + B * 2;
const rgba = (c) => { const [r, g, b] = hex(c); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };

// Le cadre de bois, peint une fois : clair en haut et à gauche, sombre en bas et à droite, veiné.
let wood = null;
function woodFrame() {
  if (wood) return wood;
  const tones = ['#140b06', '#2a180d', '#3d2414', '#56351d', '#70472a'].map(rgba), N = FRAMED;
  wood = new Uint32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (x >= B && y >= B && x < N - B && y < N - B) continue;
    const top = y < B && x >= y && x < N - y, left = x < B && y > x && y < N - x, bottom = y >= N - B && x > N - 1 - y && x < y;
    const outer = x === 0 || y === 0 || x === N - 1 || y === N - 1, inner = x === B - 1 || y === B - 1 || x === N - B || y === N - B;
    let t = top || left ? 3 : 1;
    if (top || bottom ? hash(x >> 2, y, 5) > 0.7 : hash(x, y >> 2, 6) > 0.7) t += top || left ? 1 : 0.5;
    if (outer) t = 0; else if (inner) t = top || left ? 0 : 1;
    wood[y * N + x] = tones[Math.floor(t)];
  }
  return wood;
}
// Un dessin de 80 × 80 (pixels RGBA) dans son cadre.
export function framed(px) {
  const src = new Uint32Array(px.buffer), out = woodFrame().slice();
  for (let y = 0; y < W; y++) out.set(src.subarray(y * W, (y + 1) * W), (y + B) * FRAMED + B);
  return new ImageData(new Uint8ClampedArray(out.buffer), FRAMED, FRAMED);
}

// Un calque déplié : une couleur par pixel, 0 là où il laisse voir celui du dessous. Déplié une fois.
const unpacked = new Map();
function unpack(pal, code) {
  let px = unpacked.get(code);
  if (px) return px;
  px = new Uint32Array(W * W);
  let at = 0;
  for (const [, sign, n] of code.matchAll(/(\D)(\d*)/gu)) {
    const end = at + (Number(n) || 1);
    if (sign !== ' ') px.fill(pal[SIGNS.indexOf(sign)], at, end);
    at = end;
  }
  unpacked.set(code, px);
  return px;
}
const palettes = {};
const paletteOf = (id) => palettes[id] ||= PORTRAITS[id].pal.match(/.{6}/g).map((c) => rgba(`#${c}`));
// Le portrait dans un état, 80 × 80 : { mouth : 'rest' | 'close' | 'half' | 'open' | 'oh' (et 'bine' pour Petruța), blink :
// 'half' | 'closed', lift : sourcils levés, dy : 1 = la tête baisse d'un pixel, gy : -1 = le geste (le téléphone de Max, le
// faucon de Zafir, le couteau de Lucía) }. Ce qu'une personne n'a pas (les sourcils de Viktor) reste au repos.
function pixelsOf(id, st) {
  const { at } = PORTRAITS[id], dy = st.dy ? 1 : 0, L = at[dy], blink = st.blink || 'open';
  const eyes = L.eyes[`${blink}${st.lift ? 'Up' : ''}`] ?? L.eyes[blink];
  const out = new Uint32Array(W * W);
  for (const code of [at[0].still, dy && L.still, L.mouth[st.mouth], eyes, st.gy && L.hand]) {
    if (!code) continue;
    const px = unpack(paletteOf(id), code);
    for (let i = 0; i < px.length; i++) if (px[i]) out[i] = px[i];
  }
  return out;
}
// Dans son cadre de bois (88 × 88), ou nu (80 × 80) pour qui a un autre cadre : le courtier et son laiton.
export const portraitImage = (id, st = {}) => framed(pixelsOf(id, st));
export const bareImage = (id, st = {}) => new ImageData(new Uint8ClampedArray(pixelsOf(id, st).buffer), W, W);
// La personne seule, sans son fond (`cut` dans portraitdata.js) : le bouton « Conseil » du panneau de commande (ui/railart.js).
export function cutImage(id) {
  const px = pixelsOf(id, {});
  let at = 0;
  PORTRAITS[id].cut.split(' ').forEach((n, k) => { if (k % 2 === 0) px.fill(0, at, at + +n); at += +n; });
  return new ImageData(new Uint8ClampedArray(px.buffer), W, W);
}
