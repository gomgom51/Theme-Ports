// Les prix de la page Marchés sur la carte (choix du propriétaire, 2027-01-01) : elle pâlit comme pour les contrats (ui/mapoffers.js)
// et chaque port montré sur l'ardoise (ui/marketslate.js) porte son étiquette. Le mouvement dit le côté : les ondes
// SORTENT du port où l'on achète (la marchandise part) et SE REFERMENT sur celui où l'on vend (elle arrive). Sous embargo : étiquette crème au bord rouge. Le meilleur port hors de vue
// attend au bord, en flèche. Les mêmes étiquettes servent à la page « Ports » (jours de mer, ui/portsearch.js) et à celle d'un port
// (où revendre, où va un contrat, ui/portslate.js) : still, la carte ne bouge pas ; from, le port de la page, qui garde son nom.
import { tr } from '../i18n.js';
import { PORTS } from '../data/ports.js';
import { darkMode } from './darkmode.js';
import { flagImage } from './flags.js';
import { fitOffers, placeTags, tagFonts } from './mapoffers.js';
import { mapSize } from './mapships.js';
import { reducedMotion } from './motion.js';

// Une seule couleur : un seul côté se voit à la fois, l'interrupteur de l'ardoise dit lequel (propriétaire, 2027-01-02, qui a refusé
// l'orange des achats). tag : l'étiquette, l'anneau et l'onde de jour, le bouton choisi (css .mk-toggle) ; night : anneau et onde en mode sombre.
const BLUE = { tag: '#1f5fae', night: '#86bdff' };
const WORD = { buy: 'Achat', sell: 'Vente' };
const PRICE = {
  period: 2.6, reach: 30, // secondes d'une onde, et jusqu'où elle va autour du port
  pop: 220, step: 55, // à l'ouverture, les étiquettes se posent une à une, la meilleure d'abord (ms)
  place: 600, // ms entre deux recherches de place (l'interface peut bouger)
  nib: 13, // la pointe d'une étiquette en flèche
};
const PAPER = '#fbf8f1', EMBARGO = '#b8322a';
const at = (map, o) => map.toScreen(PORTS[o.to].lon, PORTS[o.to].lat);
export const priceInk = () => (darkMode() ? BLUE.night : BLUE.tag);

// prices : { id, still, from, list: [{ to, side, sum, emb, ice, top }], on, t0 }, le meilleur en premier ; on : le port de la ligne sous le pointeur.
export function drawPrices(map, g, prices, sans) {
  const u = mapSize().ui, now = performance.now(), { spots, edges, seen } = settle(map, g, prices, u, sans, now);
  seen.forEach((o, i) => rings(g, at(map, o), o, u, o.to === prices.on ? 1.5 : o.top ? 1.25 : 1, now / 1000 + i * 0.34));
  for (const t of spots) leader(g, at(map, t.o), t, u);
  for (const t of [...spots, ...edges].sort((a, b) => (a.o.to === prices.on) - (b.o.to === prices.on))) {
    const i = prices.list.indexOf(t.o), e = reducedMotion() ? 1 : Math.min(1, (now - prices.t0 - i * PRICE.step) / PRICE.pop);
    if (e <= 0) continue;
    const s = (1 - 0.5 * (1 - e) ** 3) * (t.o.to === prices.on ? 1.18 : 1), cy = t.y + t.h / 2;
    const cx = t.nib ? (t.nib < 0 ? t.x - PRICE.nib * u : t.x + t.w + PRICE.nib * u) : t.x + t.w / 2; // une flèche grandit depuis sa pointe
    g.save();
    g.globalAlpha = e; g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
    drawPrice(g, t, u, sans);
    g.restore();
  }
}

function rings(g, [x, y], o, u, big, T) {
  const near = 9 * u, far = PRICE.reach * big * u, ink = priceInk();
  g.strokeStyle = ink; g.lineWidth = 3.4 * u;
  for (const k of reducedMotion() ? [] : [0, 0.5]) {
    const f = (T / PRICE.period + k) % 1, q = o.side === 'buy' ? f : 1 - f; // vers le dehors, ou vers le port
    g.globalAlpha = Math.min(1, 1.25 * (1 - q), f * 6, (1 - f) * 6);
    g.beginPath(); g.arc(x, y, near + (far - near) * q, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
  g.beginPath(); g.arc(x, y, 8.5 * u, 0, Math.PI * 2); g.fillStyle = PAPER; g.fill();
  g.lineWidth = 4 * u; g.strokeStyle = o.emb ? EMBARGO : ink; g.stroke();
  g.beginPath(); g.arc(x, y, 3.6 * u, 0, Math.PI * 2); g.fillStyle = BLUE.tag; g.fill();
}

// Une étiquette posée loin de son port (la place était prise) : un trait les relie, sinon elle semble parler d'un autre.
function leader(g, [px, py], { o, x, y, w, h }, u) {
  const nx = Math.max(x, Math.min(px, x + w)), ny = Math.max(y, Math.min(py, y + h)), d = Math.hypot(nx - px, ny - py);
  if (d < 20 * u) return;
  g.beginPath(); g.moveTo(px + ((nx - px) * 10 * u) / d, py + ((ny - py) * 10 * u) / d); g.lineTo(nx, ny);
  g.lineWidth = 5 * u; g.strokeStyle = darkMode() ? 'rgba(6,16,30,0.7)' : 'rgba(251,248,241,0.9)'; g.stroke();
  g.lineWidth = 2.6 * u; g.strokeStyle = o.emb ? EMBARGO : priceInk(); g.stroke();
}

// Ce qui se voit, et où. Un port caché (hors de l'écran, sous un panneau) n'a pas d'étiquette, sauf le meilleur et celui de la ligne
// sous le pointeur : la leur attend au bord de la carte, en flèche. Cherché de nouveau quand la vue bouge, sinon de temps en temps.
function settle(map, g, prices, u, sans, now) {
  const { cx, cy, scale } = map.view, key = `${cx}|${cy}|${scale}|${map.w}|${map.h}|${prices.on}`, old = prices.set;
  if (old?.key === key && now - old.at < PRICE.place) return old;
  for (const o of prices.list) {
    o.sumText = [WORD[o.side], o.sum].filter(Boolean).map((w) => tr(w)).join(' '); // sans côté : des jours de mer, ou la paie d'un contrat
    o.where = [tr(PORTS[o.to].name), o.emb ? tr('embargo') : null, o.ice ? tr('glaces') : null].filter(Boolean).join(' · ');
  }
  const right = map.visibleRight(), top = map.topInset() + 10 * u, m = 12 * u;
  const seen = prices.list.filter((o) => { const [x, y] = at(map, o); return x > m && x < right - m && y > top && y < map.h - m && !map.covered(x, y); });
  const spots = placeTags(map, g, { list: seen }, u, sans), edges = [];
  for (const o of prices.list) {
    if (seen.includes(o) || !(o.top || o.to === prices.on)) continue;
    const t = edgeTag(map, g, o, u, sans, { right, top, used: [...spots, ...edges] });
    if (t) edges.push(t);
  }
  return (prices.set = { key, at: now, seen, spots, edges });
}

// La flèche d'un port hors de vue : contre le bord de son côté, à sa hauteur, ou au plus près si la place est prise.
function edgeTag(map, g, o, u, sans, { right, top, used }) {
  const k = o.top ? 1.12 : 0.92, [f1, f2] = tagFonts(k, u, sans), [px, py] = at(map, o), left = px < right / 2, nib = PRICE.nib * u;
  g.font = f1; const w1 = g.measureText(o.sumText).width;
  g.font = f2; const w = Math.max(w1, g.measureText(o.where).width + 21 * k * u) + 20 * k * u, h = 45 * k * u;
  const x = left ? 22 * u : right - w - 34 * u, x1 = left ? x - nib : x, x2 = left ? x + w : x + w + nib, y1 = top + 8 * u, y2 = map.h - h - 24 * u;
  const clear = (y) => y >= y1 && y <= y2 && !used.some((q) => x1 < q.x + q.w + 4 && x2 > q.x - 4 && y < q.y + q.h + 4 && y + h > q.y - 4)
    && [x1, (x1 + x2) / 2, x2].every((a) => [0, h / 2, h].every((b) => !map.covered(a, y + b)));
  const want = Math.max(y1, Math.min(py - h / 2, y2));
  for (let d = 0; d < y2 - y1; d += 10 * u) for (const y of [want - d, want + d]) if (clear(y)) return { o, k, x, y, w, h, nib: left ? -1 : 1 };
  return null;
}

function drawPrice(g, { o, k, x, y, w, h, nib }, u, sans) {
  const [f1, f2] = tagFonts(k, u, sans);
  const shape = () => {
    g.beginPath();
    if (!nib) { g.roundRect(x, y, w, h, 5 * u); return; }
    const near = nib < 0 ? x : x + w, far = nib < 0 ? x + w : x;
    g.moveTo(far, y); g.lineTo(near, y); g.lineTo(near + PRICE.nib * u * nib, y + h / 2); g.lineTo(near, y + h); g.lineTo(far, y + h); g.closePath();
  };
  g.save();
  g.shadowColor = 'rgba(20,30,45,0.45)'; g.shadowBlur = 8 * u; g.shadowOffsetY = 2 * u;
  shape(); g.fillStyle = o.emb ? PAPER : BLUE.tag; g.fill();
  g.restore();
  shape(); g.lineWidth = 2 * u; g.strokeStyle = o.emb ? EMBARGO : PAPER; g.stroke();
  const tx = x + 10 * k * u, fw = 16 * k * u, fh = 11 * k * u, cy = y + h * 0.73, flag = flagImage(PORTS[o.to].flag);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = o.emb ? BLUE.tag : '#fff'; g.font = f1; g.fillText(o.sumText, tx, y + h * 0.33);
  if (flag.complete && flag.naturalWidth) {
    g.drawImage(flag, tx, cy - fh / 2, fw, fh);
    g.lineWidth = 0.8 * u; g.strokeStyle = 'rgba(20,36,58,0.45)'; g.strokeRect(tx, cy - fh / 2, fw, fh);
  }
  g.fillStyle = o.emb ? EMBARGO : '#fff'; g.font = f2; g.fillText(o.where, tx + fw + 5 * k * u, cy);
}

// À l'ouverture, et pour une autre marchandise ou l'autre côté : la carte glisse vers les meilleurs ports, comme pour les contrats.
export const fitPrices = (map, { list }) => { if (list.length) fitOffers(map, { from: list[0].to, list, edge: 30 }); };
// L'étiquette sous le point (x, y) : { o, nib }, ou undefined. nib : le port est hors de vue.
export const priceAt = (prices, x, y) => [...(prices?.set?.edges || []), ...(prices?.set?.spots || [])].find((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
