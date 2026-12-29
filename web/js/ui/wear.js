// Les plaques usées : aux trois premiers niveaux du bureau, l'argent et la date sont sur du vieux papier, jauni, piqué, avec un rond
// de tasse ou un coin plié ici et là (demande du propriétaire, 2026-12-29 : « could you make the money and date tiles a bit worn
// from level 1 to 3? » ; son choix, « Old paper »). Moins usées à chaque niveau, comme neuves au niveau 4. Les chiffres restent nets.
// Une carte usée est imprimée une seule fois, puis recopiée : ui/drum.js la pose à la place du papier neuf.
import { leaf } from './flap.js';

const WEAR = {
  by: [1, 0.64, 0.32], // l'usure à chaque niveau du bureau, de 0 (neuve) à 1 ; au-delà, neuve
  kinds: 4,            // un même signe a autant de cartes différentes, d'une place à l'autre
  keep: 160,           // cartes gardées
  ring: 0.22, fold: 0.28, // part des cartes qui ont un rond de tasse, un coin plié
};
export const wearAt = (tier) => WEAR.by[tier] ?? 0;

// Le hasard d'une carte, toujours le même : elle garde ses taches d'une partie et d'un niveau à l'autre.
function dice(seed) {
  let s = seed >>> 0;
  return (a, b) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(', ')})`;
const NEW = [[255, 250, 236], [240, 230, 207]], OLD = [[243, 226, 184], [220, 194, 144]]; // haut et bas d'une carte
const FADED = [90, 74, 54];

const cards = new Map();
export const forgetCards = () => cards.clear();
// La carte d'un signe. age : son usure ; place : son rang dans la rangée ; w, tall : sa taille, en px de l'interface ; q : pixels
// par px ; ink : son encre ('#rrggbb'), un peu passée ; font : sa police ; write(g) : écrit le signe. Un pixel de plus à droite, pour
// l'arrondi.
export function wornCard(age, sign, place, { w, tall, q }, ink, font, write) {
  const id = [sign, place % WEAR.kinds, age, w.toFixed(2), tall, q, ink, font].join('|');
  let el = cards.get(id);
  if (el) return el;
  if (cards.size >= WEAR.keep) cards.clear();
  el = document.createElement('canvas');
  el.width = Math.ceil(w * q) + 1; el.height = Math.round(tall * q);
  const g = el.getContext('2d'), W = w + 1 / q;
  const at = dice([...sign].reduce((s, c) => s * 131 + c.codePointAt(0), 7919) + (place % WEAR.kinds) * 104729), yes = (part) => at(0, 1) < part;
  const yellow = age * at(0.27, 0.9), ring = yes(WEAR.ring), fold = yes(WEAR.fold), right = yes(0.5);
  g.setTransform(q, 0, 0, q, 0, 0);
  // Le papier, jauni par endroits.
  const base = g.createLinearGradient(0, 0, 0, tall);
  NEW.forEach((c, i) => base.addColorStop(i, mix(c, OLD[i], yellow)));
  g.fillStyle = base; g.fillRect(0, 0, W, tall);
  for (let i = 0; i < 4; i++) {
    const x = at(-2, w + 2), y = at(0, tall), r = at(6, 15), a = age * at(0.06, 0.2), G = g.createRadialGradient(x, y, 0, x, y, r);
    for (const [stop, part] of [[0, 1], [0.55, 0.6], [1, 0]]) G.addColorStop(stop, `rgba(150, 98, 34, ${a * part})`);
    g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  if (ring) { g.strokeStyle = `rgba(122, 74, 24, ${0.34 * age})`; g.lineWidth = 0.9; g.beginPath(); g.arc(at(-4, w + 4), at(4, tall - 4), at(8, 13), 0, 7); g.stroke(); }
  leaf(g, W, tall);
  g.font = font; g.fillStyle = mix([1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16)), FADED, age * 0.35);
  write(g);
  g.fillStyle = 'rgba(240, 226, 192, 0.7)'; // l'encre manque par petits points
  for (let i = 0; i < 5 * age; i++) { g.beginPath(); g.arc(at(2, w - 2), at(8, tall - 8), at(0.3, 0.65), 0, 7); g.fill(); }
  // Par-dessus l'encre : les bords salis, les piqûres, le coin plié.
  for (const [x0, y0, x1, y1] of [[0, 0, 3.2, 0], [w, 0, w - 3.2, 0], [0, 0, 0, 3.4], [0, tall, 0, tall - 4]]) {
    const G = g.createLinearGradient(x0, y0, x1, y1);
    G.addColorStop(0, `rgba(112, 66, 18, ${0.28 * age})`); G.addColorStop(1, 'rgba(112, 66, 18, 0)');
    g.fillStyle = G; g.fillRect(0, 0, W, tall);
  }
  for (let i = 0; i < 7 * age; i++) { g.fillStyle = `rgba(112, 62, 18, ${at(0.3, 0.62)})`; g.beginPath(); g.arc(at(1, w - 1), at(2, tall - 2), at(0.35, 1), 0, 7); g.fill(); }
  if (fold) {
    const d = at(5, 7.5) * (0.35 + 0.65 * age), x = right ? w : 0, to = right ? -d : d;
    const corner = (color, ...points) => { g.fillStyle = color; g.beginPath(); for (const [px, py] of points) g.lineTo(px, py); g.fill(); };
    corner('rgba(66, 46, 20, 0.55)', [x, tall], [x + to, tall], [x, tall - d]);
    corner('#ead9ae', [x + to, tall], [x, tall - d], [x + to * 0.82, tall - d * 0.82]);
    g.strokeStyle = 'rgba(80, 52, 18, 0.6)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + to, tall); g.lineTo(x, tall - d); g.stroke();
  }
  cards.set(id, el);
  return el;
}
