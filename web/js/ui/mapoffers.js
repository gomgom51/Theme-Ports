// « Que peut faire ce navire ? » (idée retenue par le propriétaire, 2026-12-22 : « brilliant »). Un de vos navires attend
// à quai, son onglet Contrats ouvert : la carte pâlit et montre ses contrats, un par ville, le meilleur d'abord. Chaque
// étiquette porte le bénéfice et la durée de la tuile du contrat (ui/panel-ship-contracts.js mapOffers, le même calcul), en rouge
// quand elle avertit (retard probable, embargo) ; un clic mène à la tuile. Les routes sont à l'encre : le vert et le rouge
// en tirets sont déjà des couleurs de compagnie, le sarcelle la route d'Appareiller.
import { tr } from '../i18n.js';
import { PORTS } from '../data/ports.js';
import { mapSize } from './mapships.js';
import { reducedMotion } from './motion.js';
import { mapInk } from './mapink.js';

const TAG = {
  names: 0.65, ships: 0.55, waters: 0.8, // opacité des noms des ports, des autres navires et des eaux des pirates pendant ce temps
  best: '#2c7a4b', warn: '#b8322a', plain: '#43525c', paper: '#fbf8f1', ink: '#1c2a33',
  place: 400, // millisecondes entre deux recherches de place des étiquettes (l'interface peut bouger)
};
export const FADE = { names: TAG.names, ships: TAG.ships, waters: TAG.waters };

export function fadeMap(map, g) { g.fillStyle = mapInk().veil; g.fillRect(0, 0, map.w, map.h); }

// offers : { ship, from, list: [{ id, to, points, money, days, icon, gold, warn, top }] }, le meilleur en premier. sans : la police.
export function drawOffers(map, g, offers, sans) {
  const u = mapSize().ui, { list, from } = offers, ink = mapInk();
  const at = (id) => map.toScreen(PORTS[id].lon, PORTS[id].lat);
  const end = map.preview?.points.at(-1); // la route survolée dans le panneau est déjà dessinée
  const flow = reducedMotion() ? 0 : -((performance.now() / 1000) * 18 * u) % (14 * u);
  for (const o of [...list].reverse()) {
    if (end && o.points.at(-1)[0] === end[0] && o.points.at(-1)[1] === end[1]) continue;
    const w = (o.top ? 4 : 2.2) * u;
    map.polyline(g, o.points, 0, ink.offerHalo, [], w + 2.4 * u, null);
    g.lineDashOffset = flow;
    map.polyline(g, o.points, 0, o.top ? ink.offerBest : ink.offer, [9 * u, 5 * u], w, null);
    g.lineDashOffset = 0;
  }
  const ring = (id, color, R) => {
    g.beginPath(); g.arc(...at(id), R * u, 0, Math.PI * 2);
    g.fillStyle = TAG.paper; g.fill(); g.lineWidth = 3.4 * u; g.strokeStyle = color; g.stroke();
  };
  ring(from, '#0f6f76', 8);
  for (const o of list) ring(o.to, '#14243a', o.top ? 7.5 : 6);
  for (const t of placeTags(map, g, offers, u, sans)) drawTag(g, t, u, sans);
}

const fonts = (k, u, sans) => [`800 ${Math.round(17 * k * u)}px ${sans}`, `600 ${Math.round(12.5 * k * u)}px ${sans}`];

// Une place par étiquette, près de sa ville : ni sur une autre étiquette, ni sur une ville des contrats, ni sous le panneau.
function placeTags(map, g, offers, u, sans) {
  const { cx, cy, scale } = map.view, key = `${cx}|${cy}|${scale}|${map.w}|${map.h}`, now = performance.now();
  if (offers.spots && offers.spotKey === key && now - offers.spotAt < TAG.place) return offers.spots;
  const used = [], hit = (b) => used.some((q) => b.x1 < q.x2 && b.x2 > q.x1 && b.y1 < q.y2 && b.y2 > q.y1);
  const at = (id) => map.toScreen(PORTS[id].lon, PORTS[id].lat), [sx, sy] = at(offers.from);
  used.push({ x1: sx - 60 * u, x2: sx + 60 * u, y1: sy - 46 * u, y2: sy + 12 * u }); // le navire et son nom
  for (const o of offers.list) { const [x, y] = at(o.to); used.push({ x1: x - 8 * u, x2: x + 8 * u, y1: y - 8 * u, y2: y + 8 * u }); }
  const spots = [], top = map.topInset() + 4 * u;
  for (const o of offers.list) {
    const [x, y] = at(o.to);
    if (x < 0 || x > map.w || y < 0 || y > map.h) continue;
    const k = o.top ? 1.12 : 0.92, [f1, f2] = fonts(k, u, sans);
    const sum = `${o.gold ? '★ ' : ''}${o.icon} ${tr(o.money)}`, where = [tr(PORTS[o.to].name), tr(o.days), o.warn ? tr(o.warn) : null].filter(Boolean).join(' · ');
    g.font = f1; const w1 = g.measureText(sum).width;
    g.font = f2; const w2 = g.measureText(where).width;
    const W = Math.max(w1, w2) + 20 * k * u, H = 45 * k * u, m = 13 * u;
    const tries = [[m, -H / 2], [-W - m, -H / 2], [-W / 2, -H - m], [-W / 2, m], [m, -H - 4], [-W - m, -H - 4], [m, 4], [-W - m, 4], [m, H * 0.7], [-W - m, H * 0.7], [m, -H * 1.8], [-W - m, -H * 1.8], [m, H * 1.7], [-W - m, H * 1.7]];
    const free = ([dx, dy]) => {
      const X = x + dx, Y = y + dy;
      return Y > top && !hit({ x1: X - 3, x2: X + W + 3, y1: Y - 3, y2: Y + H + 3 }) && ![[4, 4], [W - 4, 4], [4, H - 4], [W - 4, H - 4]].some(([a, b]) => map.covered(X + a, Y + b));
    };
    const [dx, dy] = tries.find(free) || tries[0];
    const t = { o, k, sum, where, x: x + dx, y: y + dy, w: W, h: H };
    used.push({ x1: t.x, x2: t.x + W, y1: t.y, y2: t.y + H });
    spots.push(t);
  }
  Object.assign(offers, { spots, spotKey: key, spotAt: now });
  return spots;
}

function drawTag(g, { o, k, sum, where, x, y, w, h }, u, sans) {
  const [f1, f2] = fonts(k, u, sans), box = () => { g.beginPath(); g.roundRect(x, y, w, h, 5 * u); };
  g.save();
  g.shadowColor = 'rgba(20,30,45,0.35)'; g.shadowBlur = 7 * u; g.shadowOffsetY = 2 * u;
  box(); g.fillStyle = o.top ? TAG.best : TAG.paper; g.fill();
  g.restore();
  box(); g.lineWidth = 2 * u; g.strokeStyle = o.top ? TAG.paper : o.warn ? TAG.warn : TAG.plain; g.stroke();
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = o.top ? '#fff' : TAG.best; g.font = f1; g.fillText(sum, x + 10 * k * u, y + h * 0.33);
  g.fillStyle = o.top ? 'rgba(255,255,255,0.92)' : o.warn ? TAG.warn : TAG.ink; g.font = f2; g.fillText(where, x + 10 * k * u, y + h * 0.73);
}

// L'onglet s'ouvre : la carte glisse pour montrer le navire et ses contrats entre les opportunités et le panneau, le
// meilleur d'abord, autant qu'il en tient sans dézoomer plus que le monde. Rien ne bouge s'ils sont déjà tous en vue.
export function fitOffers(map, { from, list }) {
  const u = mapSize().ui, right = map.visibleRight(), pad = 70 * u, y0 = map.topInset() + 70 * u, y1 = map.h - 40 * u;
  const opps = document.querySelector('.opps')?.getBoundingClientRect(); // la colonne des opportunités, dépliée
  const left = opps?.height > 120 * u ? opps.right : 0;
  const w = right - left - 2 * pad, h = y1 - y0 - 2 * pad, { scale } = map.view, P = PORTS[from];
  if (w < 200 * u) return; // panneau presque plein écran : rien à cadrer
  const near = (lon) => P.lon + ((((lon - P.lon + 540) % 360) + 360) % 360) - 180; // le plus court autour du globe
  let box = { x1: P.lon, x2: P.lon, y1: -P.lat, y2: -P.lat };
  for (const o of list) {
    const lon = near(PORTS[o.to].lon), y = -PORTS[o.to].lat;
    const b = { x1: Math.min(box.x1, lon), x2: Math.max(box.x2, lon), y1: Math.min(box.y1, y), y2: Math.max(box.y2, y) };
    if ((b.x2 - b.x1) * map.minScale <= w && (b.y2 - b.y1) * map.minScale <= h) box = b;
  }
  const to = Math.max(map.minScale, Math.min(scale, w / Math.max(1, box.x2 - box.x1), h / Math.max(1, box.y2 - box.y1)));
  const seen = [[box.x1, box.y1], [box.x2, box.y2]].every(([lon, y]) => { const [sx, sy] = map.toScreen(lon, -y); return sx > left + pad / 2 && sx < right - pad / 2 && sy > y0 && sy < y1; });
  if (seen && to === scale) return;
  map.glideTo((box.x1 + box.x2) / 2 + (map.w / 2 - (left + right) / 2) / to, (box.y1 + box.y2) / 2 + (map.h / 2 - (y0 + y1) / 2) / to, to);
}

// Le contrat dont l'étiquette est sous le point (x, y) de la carte, ou undefined.
export const offerAt = (offers, x, y) => offers?.spots?.find((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h)?.o;
