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

// ---------- Largage au large : le patron montre qu'il ne faut pas entrer au port ----------
// Pour un blacklisté, un port fermé (choix du propriétaire 2026-12-10) : même capot, même gant, cette fois une carte
// marine. Il entoure le port de rouge et le barre, pousse du doigt votre navire jusqu'au bord du cercle, un go-fast blanc
// sort de la côte prendre la marchandise, puis le navire repart seul vers un autre port, ouvert.
const CHART = '#efe6cf', WATER = '#d4e3e4', DEEP = '#bfd4d8', LAND = '#d9c79a', COAST = '#5a4632';
const coastX = (y) => Math.round(126 + 9 * Math.sin(y / 11) + (y > 40 && y < 60 ? 6 * Math.sin((y - 40) / 20 * Math.PI) : 0));
const PORT = [130, 50], OTHER = [134, 86], RING = 20, DROP = [PORT[0] - RING - 1, PORT[1] + 3];
// Le navire sur la carte, vu de dessus : coque pointue de la couleur de la compagnie, cap à droite (dir 1) ou à gauche.
function token(g, x, y, c, dir = 1) {
  x = Math.round(x); y = Math.round(y);
  R(g, x - 7, y - 2, 12, 5, c); R(g, x + (dir > 0 ? 5 : -7), y - 1, 2, 3, c); R(g, x + (dir > 0 ? 7 : -8), y, 1, 1, c); // la coque, l'étrave
  R(g, x - 7, y + 3, 12, 1, 'rgba(0,0,0,0.25)'); // son ombre sur le papier
  R(g, x + (dir > 0 ? -6 : 2), y - 1, 3, 3, '#f4f1e6'); // la passerelle
}
function goFastToken(g, x, y, dir, t) {
  x = Math.round(x); y = Math.round(y);
  R(g, x - 3, y - 1, 7, 2, '#f4f4f4'); R(g, x + (dir > 0 ? 4 : -5), y - 1, 1, 1, '#f4f4f4'); R(g, x + (dir > 0 ? -3 : 3), y - 1, 1, 2, '#2f6db5');
  for (let i = 1; i < 7; i++) if ((i + Math.floor(t * 10)) % 2) R(g, x - dir * (3 + i * 2), y - 1 + (i % 2), 1, 1, '#ffffff'); // le sillage
}
// La vedette des garde-côtes, grise, qui patrouille devant le port : la raison du cercle.
// Gyrophare bleu qui clignote, comme la vedette des films de patrouille (Design coordination : sans lui, un gris neutre se
// lit comme n'importe quel navire). Le go-fast reste blanc : c'est celui du film de livraison qui suit.
function patrolToken(g, x, y, dir, t) {
  x = Math.round(x); y = Math.round(y);
  R(g, x - 4, y - 1, 8, 3, '#6b7480'); R(g, x + (dir > 0 ? 4 : -5), y, 1, 1, '#6b7480'); R(g, x - 1, y - 1, 2, 2, '#e8ecef');
  if (Math.floor(t * 4) % 2) { R(g, x, y - 2, 1, 1, '#4aa3ff'); R(g, x - 1, y - 3, 3, 3, 'rgba(74,163,255,0.35)'); }
}
const lerp = (a, b, k) => a + (b - a) * k;
export function paintDropOff(g, t, o = {}) {
  g.drawImage(bands('sky-night-dark', NIGHT_SKY, 50), 0, 0);
  R(g, 0, 50, W, 44, '#11141a');
  // La carte : la mer, les fonds en pointillés, la terre à droite, le trait de côte
  R(g, 12, 9, 178, 86, 'rgba(0,0,0,0.5)'); R(g, 10, 7, 178, 86, CHART);
  for (let y = 8; y < 92; y++) {
    const cx = coastX(y);
    R(g, 11, y, cx - 11, 1, WATER); R(g, 11, y, Math.max(0, cx - 40), 1, DEEP);
    R(g, cx, y, 187 - cx, 1, LAND); R(g, cx, y, 1, 1, COAST);
    if (y % 2) { R(g, cx - 12, y, 1, 1, '#9fbfc6'); R(g, cx - 26, y, 1, 1, '#9fbfc6'); }
  }
  for (let x = 30; x < 120; x += 24) for (let y = 16; y < 90; y += 18) R(g, x, y, 1, 1, '#8aa8b0'); // les sondes
  // La rose des vents, le coin qui rebique
  R(g, 26, 18, 1, 9, COAST); R(g, 22, 22, 9, 1, COAST); R(g, 26, 16, 1, 1, RED);
  R(g, 180, 7, 8, 8, '#d9ccb0'); R(g, 180, 7, 1, 8, '#fff8e6');
  // Les deux ports : celui de l'affaire, celui où le navire finit
  for (const [x, y] of [PORT, OTHER]) { R(g, x - 1, y - 1, 3, 3, COAST); R(g, x, y, 1, 1, CHART); }
  R(g, 0, 94, W, 18, '#0d0d10'); R(g, 0, 94, W, 1, '#26262c'); R(g, 0, 100, W, 1, '#141418'); // le capot
  R(g, 10, 7, 178, 86, 'rgba(255,246,192,0.05)');
  const c = o.color || '#c0392b';
  const pk = (Math.sin(t * 1.3) + 1) / 2; patrolToken(g, PORT[0] - 8 - pk * 6, PORT[1] - 6 + pk * 12, Math.cos(t * 1.3) > 0 ? 1 : -1, t);
  // 1. Le cercle rouge autour du port, puis la croix
  const p1 = clamp01((t - 0.4) / 0.9), p2 = clamp01((t - 1.4) / 0.3);
  const n = Math.round(p1 * 64);
  for (let i = 0; i < n; i++) { const a = Math.PI + (i / 64) * Math.PI * 2; if (i % 4 < 3) R(g, Math.round(PORT[0] + Math.cos(a) * RING), Math.round(PORT[1] + Math.sin(a) * RING * 0.9), 1, 1, RED); }
  if (p2 > 0) { const k = Math.round(p2 * 7); for (let i = 0; i < k; i++) { R(g, PORT[0] - 3 + i, PORT[1] - 3 + i, 1, 1, RED); R(g, PORT[0] + 3 - i, PORT[1] - 3 + i, 1, 1, RED); } }
  // 2. Le doigt pousse le navire jusqu'au bord du cercle ; la route en pointillé derrière lui
  const S = [24, 72], p3 = ease(clamp01((t - 1.9) / 1.6));
  let sx = lerp(S[0], DROP[0] - 8, p3), sy = lerp(S[1], DROP[1], p3), dir = 1;
  for (let k = 0; k < p3; k += 0.04) if (Math.round(k * 25) % 2) R(g, Math.round(lerp(S[0], DROP[0] - 8, k)), Math.round(lerp(S[1], DROP[1], k)) + 2, 1, 1, COAST);
  // 3. Le go-fast sort de la côte, prend la marchandise bord à bord, rentre
  const p4 = clamp01((t - 3.7) / 1.4);
  if (p4 > 0 && p4 < 1) {
    const out = p4 < 0.45 ? ease(p4 / 0.45) : p4 < 0.6 ? 1 : 1 - ease((p4 - 0.6) / 0.4);
    goFastToken(g, lerp(PORT[0] - 4, DROP[0] + 3, out), lerp(PORT[1] + 1, DROP[1] - 2, out), p4 < 0.6 ? -1 : 1, t);
  }
  // 4. Le navire repart seul, contourne le cercle, entre dans l'autre port
  const p5 = ease(clamp01((t - 5.2) / 1.6));
  if (p5 > 0) {
    const path = [[DROP[0] - 8, DROP[1]], [DROP[0] - 6, OTHER[1] - 3], [OTHER[0] - 10, OTHER[1]]];
    const seg = p5 < 0.5 ? 0 : 1, k = p5 < 0.5 ? p5 * 2 : (p5 - 0.5) * 2;
    sx = lerp(path[seg][0], path[seg + 1][0], k); sy = lerp(path[seg][1], path[seg + 1][1], k);
    for (let j = 0; j < 12; j++) { const q = j / 12; if (q < p5 && j % 2) { const s2 = q < 0.5 ? 0 : 1, k2 = q < 0.5 ? q * 2 : (q - 0.5) * 2; R(g, Math.round(lerp(path[s2][0], path[s2 + 1][0], k2)) - 3, Math.round(lerp(path[s2][1], path[s2 + 1][1], k2)) + 2, 1, 1, COAST); } }
  }
  token(g, sx, sy, c, dir);
  if (p5 >= 1) { R(g, OTHER[0] - 3, OTHER[1] - 3, 7, 1, COAST); R(g, OTHER[0] - 3, OTHER[1] + 3, 7, 1, COAST); R(g, OTHER[0] - 3, OTHER[1] - 3, 1, 7, COAST); R(g, OTHER[0] + 3, OTHER[1] - 3, 1, 7, COAST); } // entouré : là, oui
  // Le gant : le marqueur pour le cercle et la croix, puis l'index sur le navire ; il se retire quand le go-fast sort
  let hx = null, hy = null, finger = false;
  if (t > 0.2 && t < 1.4) { const a = Math.PI + clamp01((t - 0.4) / 0.9) * Math.PI * 2; hx = PORT[0] + Math.cos(a) * RING; hy = PORT[1] + Math.sin(a) * RING * 0.9; }
  else if (t >= 1.4 && t < 1.9) { const k = p2; hx = PORT[0] + 3 - k * 6; hy = PORT[1] - 3 + k * 6; }
  else if (t >= 1.9 && t < 3.7) { hx = sx - 9; hy = sy; finger = true; }
  if (hx !== null) {
    hx = Math.round(hx); hy = Math.round(hy);
    if (finger) { R(g, hx, hy - 1, 3, 2, '#141418'); R(g, hx + 2, hy - 4, 6, 5, '#141418'); R(g, hx + 7, hy - 4, 26, 4, '#2b2b30'); R(g, hx + 7, hy - 4, 2, 4, '#e8e2d0'); } // l'index tendu, la main, la manche
    else { line(g, hx, hy, hx + 4, hy - 6, '#c9c9c9'); R(g, hx, hy, 1, 1, RED); R(g, hx + 3, hy - 9, 6, 4, '#141418'); R(g, hx + 8, hy - 7, 14, 4, '#141418'); R(g, hx + 8, hy - 8, 14, 1, '#2b2b30'); R(g, hx + 20, hy - 8, 30, 6, '#2b2b30'); R(g, hx + 18, hy - 8, 2, 6, '#e8e2d0'); }
  }
  vignette(g, 'rgba(10,14,30,A)', 0.3);
}
