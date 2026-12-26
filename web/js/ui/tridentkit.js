// La boîte à outils des deux films du trident (tridentfilm.js, tridentgala.js) : une toile de 640 × 360 gros pixels, posée sur la toile qui
// l'affiche à une taille entière, et les mots écrits par-dessus à la finesse de l'écran.
import { hash, clamp01, R } from './pixel.js';
import { sheet, keep, smooth, span } from './bigfilm.js';
import { bareImage, shownStyle } from './portraits.js';

export const FW = 640, FH = 360;
export const INK = '#120b1e', CREAM = '#fff5dc', GOLD = '#ffd877';
export const HOSTS = ['petruta', 'grace', 'leo', 'max', 'viktor', 'augustin'];
export const HUE = { leo: '#4a8ed8', petruta: '#3a9a68', grace: '#d8b48a', max: '#d8443c', viktor: '#7a54c0', augustin: '#c08a34' };
export const DEEP = { leo: '#17305e', petruta: '#0f3a2c', grace: '#5a2440', max: '#5a1420', viktor: '#261650', augustin: '#4a2a12' };
export const NAMES = { leo: 'Leo', petruta: 'Petruța', grace: 'Grace', max: 'Max', viktor: 'Viktor', augustin: 'Augustin' };
export const back = (k) => { k = clamp01(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }; // dépasse un peu, puis revient
export const out3 = (k) => 1 - (1 - clamp01(k)) ** 3;
export const in3 = (k) => clamp01(k) ** 3;
// L'horloge d'une scène calée sur la chanson : P = [[seconde du film, seconde du dessin], …], tout droit entre deux points, à vitesse normale après le dernier.
export const pace = (P) => (t) => { const i = P.findIndex(([a]) => t < a); if (i < 0) { const [a, b] = P.at(-1); return b + t - a; } const [a, b] = P[i - 1] || [0, 0], [c, d] = P[i]; return b + (d - b) * (t - a) / (c - a); };
export const mix = (a, b, k) => a + (b - a) * k;
export { smooth, span, clamp01, hash, R, sheet, keep };

// ---------- La toile et les mots ----------
let stage = null;
// paint(g, t, say) peint les gros pixels ; say(mots, x, y, options) écrit par-dessus, dans le même repère.
export function playOn(paint) {
  return (out, t) => {
    stage ||= sheet(FW, FH, () => {});
    const g = stage.getContext('2d'), k = out.canvas.width / FW, words = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
    paint(g, Math.max(0, t), (s, x, y, o = {}) => words.push([s, x, y, o]));
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = 'source-over'; out.imageSmoothingEnabled = false; out.drawImage(stage, 0, 0, FW * k, FH * k);
    for (const w of words) write(out, k, ...w);
  };
}
const FACE = { stencil: ['700', '"Stardos Stencil", serif'], plain: ['600', 'Saira, sans-serif'], bold: ['700', 'Saira, sans-serif'] };
function write(g, k, s, x, y, { size = 20, a = 'center', c = CREAM, edge = INK, w = 0.24, font = 'stencil', alpha = 1, zoom = 1, turn = 0, drop = 0.07 } = {}) {
  if (!s || alpha <= 0 || zoom <= 0.02) return;
  const [weight, family] = FACE[font]; g.save(); g.translate(x * k, y * k); g.rotate(turn); g.scale(zoom, zoom); g.globalAlpha = Math.min(1, alpha); g.font = `${weight} ${size * k}px ${family}`; g.textAlign = a; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.strokeStyle = edge; g.fillStyle = edge; g.lineWidth = size * k * w; g.strokeText(s, 0, 0); if (drop) { g.strokeText(s, 0, size * k * drop); } }
  g.fillStyle = c; g.fillText(s, 0, 0); g.restore();
}
// Des mots qui s'écrivent : la largeur est celle de la phrase finie, elle ne bouge pas en s'écrivant.
const ruler = () => keep('ruler', () => sheet(4, 4, () => {}).getContext('2d'));
export function widthOf(s, size, font = 'stencil') { const g = ruler(), [w, f] = FACE[font]; g.font = `${w} ${size * 4}px ${f}`; return g.measureText(s).width / 4; }
export function typed(say, s, n, x, y, o = {}) { if (n > 0) say(s.slice(0, n), Math.round(x - widthOf(s, o.size || 20, o.font) / 2), y, { ...o, a: 'left' }); }

// ---------- Panneaux en biais ----------
// Un parallélogramme de w × h, le haut décalé de `lean` vers la droite ; masque en escalier, un pas par ligne.
const cutShape = (w, h, lean, grow = 0) => keep(`cut${w}|${h}|${lean}|${grow}`, () => sheet(w, h, (g) => { g.fillStyle = '#000'; for (let y = grow; y < h - grow; y++) { const o = Math.round(lean > 0 ? lean * (1 - y / h) : -lean * (y / h)); g.fillRect(o + grow, y, w - Math.abs(lean) - grow * 2, 1); } }));
const pad = new Map(); const scratch = (w, h, n) => { const k = `${w}|${h}|${n}`; if (!pad.has(k)) pad.set(k, sheet(w, h, () => {})); return pad.get(k); };
export function slab(g, x, y, w, h, lean, paint, { rim = CREAM, ink = INK } = {}) {
  const c = scratch(w, h, 0), q = c.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.imageSmoothingEnabled = false; q.clearRect(0, 0, w, h);
  q.save(); paint(q); q.restore(); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(cutShape(w, h, lean, 5), 0, 0);
  x = Math.round(x); y = Math.round(y);
  const edge = (c1, grow) => g.drawImage(keep(`edge${c1}|${w}|${h}|${lean}|${grow}`, () => sheet(w, h, (z) => { z.drawImage(cutShape(w, h, lean, grow), 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = c1; z.fillRect(0, 0, w, h); })), x, y);
  edge(ink, 0); edge(rim, 2); g.drawImage(c, x, y);
}
// Le fond d'une bande : la couleur de la personne, des traits de vitesse, une trame de points aux bords.
export function rush(g, t, w, h, hue, deep, dir = 1, n = 26) {
  R(g, 0, 0, w, h, deep); const im = keep(`tone${hue}|${w}|${h}`, () => sheet(w, h, (q) => { q.fillStyle = hue; for (let y = 0; y < h; y += 4) for (let x = (y >> 2) % 2 * 2; x < w; x += 4) { const k = 1 - Math.abs(y / h - 0.5) * 2, r = k * 2.9; if (r > 0.5) q.fillRect(x, y, Math.min(4, Math.round(r + 0.6)), Math.min(4, Math.round(r + 0.6))); } })); g.drawImage(im, 0, 0);
  for (let i = 0; i < n; i++) { const sp = 500 + hash(i, 31) % 700, l = 40 + hash(i, 32) % 170, y = hash(i, 33) % h, x = ((hash(i, 34) % 1600 + t * sp) % (w + 420)) - 210; g.globalAlpha = 0.16 + (hash(i, 35) % 30) / 100; R(g, dir > 0 ? x : w - x - l, y, l, 1 + hash(i, 36) % 2, i % 3 ? hue : CREAM); } g.globalAlpha = 1;
}
// Un éclat de bande dessinée (« Moi ! ») : pointes, encre, crème.
export const burst = (r, seed = 1, c = CREAM) => keep(`burst${r}|${seed}|${c}`, () => sheet(r * 3, r * 2.2, (g, w, h) => {
  const N = 26, P = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, q = i % 2 ? 0.72 : 0.92 + (hash(i, seed) % 100) / 1250; return [Math.cos(a) * q, Math.sin(a) * q]; });
  const inside = (x, y) => { let on = false; for (let i = 0, j = N - 1; i < N; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) on = !on; } return on; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x - w / 2) / (w / 2), v = (y - h / 2) / (h / 2); if (inside(u, v)) { const s = inside(u * 1.13, v * 1.17); g.fillStyle = s ? c : INK; g.fillRect(x, y, 1, 1); } }
}));
// ---------- Portraits ----------
const faces = new Map();
export function face(id, st = {}) { const style = shownStyle(), n = style === 'chunky' ? 80 : 160, k = `${style}|${id}|${st.mouth}|${st.blink}|${st.lift}|${st.dy}|${st.gy}`; if (faces.size > 400) faces.clear(); if (!faces.has(k)) faces.set(k, sheet(n, n, (g) => g.putImageData(bareImage(id, st, n), 0, 0))); return faces.get(k); }
// Le gros plan de 80 pixels de côté, cadré par le jeu lui-même (ui/portraits.js).
const nears = new Map();
export function near(id, st = {}) { const k = `${shownStyle()}|${id}|${st.mouth}|${st.blink}|${st.lift}|${st.dy}`; if (nears.size > 300) nears.clear(); if (!nears.has(k)) nears.set(k, sheet(80, 80, (g) => g.putImageData(bareImage(id, st, 80), 0, 0))); return nears.get(k); }
export function closeUp(g, id, st, x, y) { g.drawImage(near(id, st), Math.round(x), Math.round(y)); }
