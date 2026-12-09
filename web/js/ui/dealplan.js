// Une « vraie » affaire, deuxième version (demande du propriétaire, 2026-12-09 : « on doit comprendre que l'échelle n'est
// pas la même » et « de la variété, comme pour les colis ») : le gang présente l'affaire AVANT tout choix. Rien n'est
// chargé : c'est une proposition sur le papier. Tirée au sort avec la voiture noire et le camion ('deal', nextDeal).
import { W, H, R, clamp01, ease, bands, line, vignette } from './pixel.js';
import { sceneShip } from './sceneship.js';

const NIGHT_SKY = ['#05070d', '#0b0f1c', '#121a2c', '#1a2438'];
// Sur le capot de la berline, sous les phares, le patron déplie le plan de cale du navire (le vrai modèle, en traits blancs
// sur papier bleu). Il dessine un petit colis dans le coin et le barre, puis hachure toute la cale au marqueur rouge.
const PLAN = '#1d4f8a', PLAN_GRID = '#265c9a', INK = '#e8f0ff', RED = '#e0453a';
const outlines = new Map();
function planShip(sh, key) {
  if (outlines.has(key)) return outlines.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cg = c.getContext('2d'); sh.draw(cg, Math.round((W + sh.len) / 2), 70, { keel: true });
  const src = cg.getImageData(0, 0, W, H), d = src.data, out = cg.createImageData(W, H), o = out.data;
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!A(x, y)) continue;
    const edge = !A(x - 1, y) || !A(x + 1, y) || !A(x, y - 1) || !A(x, y + 1), i = (y * W + x) * 4;
    const [r, g2, b] = edge ? [232, 240, 255] : [58, 106, 168];
    o[i] = r; o[i + 1] = g2; o[i + 2] = b; o[i + 3] = edge ? 255 : 120;
  }
  cg.clearRect(0, 0, W, H); cg.putImageData(out, 0, 0);
  outlines.set(key, c); return c;
}
export function paintStowPlan(g, t, o = {}) {
  g.drawImage(bands('sky-night-dark', NIGHT_SKY, 50), 0, 0);
  R(g, 0, 50, W, 44, '#11141a'); // le quai, la nuit
  // Le papier : quadrillage, un coin qui rebique, l'ombre portée
  R(g, 12, 9, 178, 86, 'rgba(0,0,0,0.5)'); R(g, 10, 7, 178, 86, PLAN);
  for (let x = 10; x < 188; x += 8) R(g, x, 7, 1, 86, PLAN_GRID);
  for (let y = 7; y < 93; y += 8) R(g, 10, y, 178, 1, PLAN_GRID);
  R(g, 180, 7, 8, 8, '#16406f'); R(g, 180, 7, 1, 8, '#3a6aa8');
  // Le navire du joueur, en plan (coque entière, quille comprise), mis à la largeur du papier
  const sh0 = sceneShip(o, 'box', { laden: false }), far = Math.min(2.4, 150 / sh0.len);
  const sh = sceneShip(o, 'box', { laden: false, far });
  const key = `${o.ship?.art || o.ship?.type || 'box'}:${sh.len}`;
  g.drawImage(planShip(sh, key), 0, 4);
  const bx = Math.round((W + sh.len) / 2), wy = 74;
  R(g, bx - sh.len - 4, wy, sh.len + 8, 1, 'rgba(232,240,255,0.35)'); // la flottaison, en pointillé léger
  for (let x = bx - sh.len - 4; x < bx + 4; x += 4) R(g, x, wy, 2, 1, PLAN);
  // Le capot de la berline et les phares : la lumière tombe sur le plan
  R(g, 0, 94, W, 18, '#0d0d10'); R(g, 0, 94, W, 1, '#26262c'); R(g, 0, 100, W, 1, '#141418');
  R(g, 10, 7, 178, 86, 'rgba(255,246,192,0.06)'); // la lumière des phares sur le papier
  // 1. Le petit colis, dans le coin, puis barré (« pas un colis »)
  const px = 20, py = 14, p1 = clamp01((t - 0.3) / 0.6), p2 = clamp01((t - 1.1) / 0.3);
  if (p1 > 0) { const n = Math.round(p1 * 4); if (n > 0) R(g, px, py, 9, 1, INK); if (n > 1) R(g, px + 8, py, 1, 7, INK); if (n > 2) R(g, px, py + 6, 9, 1, INK); if (n > 3) { R(g, px, py, 1, 7, INK); R(g, px + 4, py, 1, 7, INK); } }
  if (p2 > 0) { const k = Math.round(p2 * 13); for (let i = 0; i < k; i++) { R(g, px - 2 + i, py - 3 + i, 2, 1, RED); R(g, px + 10 - i, py - 3 + i, 2, 1, RED); } }
  // 2. Toute la cale, hachurée de l'arrière vers l'avant
  const a = 0.28, b = 0.82, x0 = Math.round(bx + sh.x(a)), x1 = Math.round(bx + sh.x(b));
  const top = Math.round(wy + Math.max(sh.deck(a), sh.deck(b))) + 4, bot = wy + sh.depth - 1;
  const p3 = ease(clamp01((t - 1.7) / 2.6)), xe = x0 + Math.round(p3 * (x1 - x0));
  for (let x = x0; x < xe; x++) for (let y = top; y < bot; y++) if ((x + y) % 4 === 0) R(g, x, y, 1, 1, RED);
  if (p3 >= 1) { R(g, x0 - 1, top - 1, x1 - x0 + 2, 1, RED); R(g, x0 - 1, bot, x1 - x0 + 2, 1, RED); R(g, x0 - 1, top - 1, 1, bot - top + 2, RED); R(g, x1, top - 1, 1, bot - top + 2, RED); }
  // 3. Deux traits sous la cale : « tout ça »
  const p4 = clamp01((t - 4.5) / 0.5);
  if (p4 > 0) { const w = Math.round(p4 * (x1 - x0)); R(g, x0, bot + 3, w, 1, RED); R(g, x0 + 2, bot + 5, Math.max(0, w - 4), 1, RED); }
  // La main gantée du patron et son marqueur, qui suit le trait
  let hx, hy;
  if (t < 1.1) { const n = clamp01((t - 0.3) / 0.6); hx = px + 9 * Math.min(1, n * 2); hy = py + 7 * clamp01(n * 2 - 1); }
  else if (t < 1.7) { const k = clamp01((t - 1.1) / 0.3); hx = px + 10 - k * 12; hy = py - 3 + k * 13; }
  else if (t < 4.5) { hx = xe; hy = top + ((Math.floor(t * 9) % 2) ? 2 : bot - top - 2); }
  else { hx = x0 + Math.round(p4 * (x1 - x0)); hy = bot + 4; }
  if (t > 0.2 && t < 5.4) {
    hx = Math.round(hx); hy = Math.round(hy);
    line(g, hx, hy, hx + 4, hy - 6, '#c9c9c9'); R(g, hx, hy, 1, 1, RED); // le marqueur
    R(g, hx + 3, hy - 9, 6, 4, '#141418'); R(g, hx + 8, hy - 7, 14, 4, '#141418'); R(g, hx + 8, hy - 8, 14, 1, '#2b2b30'); // le gant, la manche
    R(g, hx + 20, hy - 8, 30, 6, '#2b2b30'); R(g, hx + 18, hy - 8, 2, 6, '#e8e2d0'); // le manteau, le poignet de chemise
  }
  vignette(g, 'rgba(10,14,30,A)', 0.3);
}
