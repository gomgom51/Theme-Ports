// Le défi de l'été en pleine mer (sim/trident/, doc 19) ; ce qui se voit sur les ports est dans ui/maptrident.js. Tant que le défi court :
//   la grande course : un voilier par compagnie, à sa couleur, le vôtre plus grand avec le chemin qu'il suit ; les trois chemins
//     numérotés quand il faut choisir (ou par le bouton de la fenêtre, ui.roadsShown) ;
//   l'appel : une bouée et le nombre de personnes ;
//   la route des baleines : chaque groupe là où il a été vu lundi, une flèche vers où il allait, et les points choisis pour vos
//     navires avec leurs 100 milles autour ;
//   la mallette : sur le navire qui la porte (à quai : ui/maptrident.js) ;
//   la bouteille à la mer : chaque bouteille, un trait pointillé jusqu'à son départ pour les vôtres.
// Un clic ouvre la fenêtre du défi (handlers.onSummer) ; le survol dit ce que c'est (seaTip). Viser un point : map.aim (ui/aim.js).
import { TRIDENT } from '../data/trident.js';
import { live } from '../sim/trident/kit.js';
import { enteredShips } from '../sim/trident/enter.js';
import { bottlesOf } from '../sim/trident/ducks.js';
import { openCalls } from '../sim/trident/call.js';
import { podName, podWay } from '../sim/trident/whales.js';
import { nextSpot } from '../sim/trident/detour.js';
import { boatAt, choiceLeg, LEGS } from '../sim/trident/race.js';
import { shipById } from '../sim/core.js';
import { makeRoute, pointAlong } from '../sim/routing.js';
import { formatDate } from '../sim/util.js';
import { num } from '../sim/format.js';
import { tr } from '../i18n.js';
import { mapSize } from './mapships.js';
import { reducedMotion } from './motion.js';
import { boxed, INK, LIGHT, paper, small, suitcase, word } from './maptrident.js';

export const ROADS = ['#c26a16', '#2f6fb0', '#7b4fa0']; // les trois chemins d'une étape : sur la carte et dans la fenêtre
const NM = 60; // milles par degré

// Ce que la mer montre pour cette compagnie : { marks : [{ k, lon, lat, … }], roads : [{ points, i, on }], lines, rings }, ou null.
function seaMarks(map) {
  const { state, ui } = map, now = state && live(state), X = now?.data, me = ui?.activeCompany, S = { marks: [], roads: [], lines: [], rings: [] };
  if (!now) return null;
  if (now.game === 'race') {
    const leg = choiceLeg(state, now, me), b = X.boats[me], next = b && Math.min(LEGS - 1, b.leg + 1);
    if (b && b.done == null && (leg != null || ui.roadsShown)) for (const [i, r] of X.legs[leg ?? next].entries()) S.roads.push({ points: r.points, i, on: b.pick === i });
    if (b?.leg >= 0 && b.done == null) { const r = X.legs[b.leg][b.road]; S.lines.push({ route: makeRoute(r.points), k: (state.t - b.t0) / (b.eta - b.t0), color: state.companies[me].color }); }
    for (const [cid, o] of Object.entries(X.boats)) {
      if (state.companies[cid].bankrupt || o.leg < 0 || o.done != null) continue;
      const p = boatAt(state, now, +cid);
      S.marks.push({ k: 'boat', lon: p.lon, lat: p.lat, own: +cid === me, cid: +cid, color: state.companies[cid].color, left: Math.sin(p.heading) < 0, leg: o.leg + 1 });
    }
  }
  if (now.game === 'call') for (const c of openCalls(now)) S.marks.push({ k: 'call', lon: c.lon, lat: c.lat, n: c.n, people: c.people, days: Math.ceil((c.until - state.t) / 24) });
  if (now.game === 'whales') {
    for (const p of X.pods) { const w = podWay(p); S.marks.push({ k: 'whale', lon: p.seen.lon, lat: p.seen.lat, id: p.id, t: p.seen.t, ux: w.ux, uy: w.uy }); }
    for (const s of enteredShips(state, now, me)) { const at = nextSpot(s); if (at) S.rings.push({ lon: at.lon, lat: at.lat, color: state.companies[me].color }); }
  }
  if (now.game === 'brief' && X.holder != null) { const s = shipById(state, X.holder); if (s?.status === 'sea') S.on = { id: s.id, name: s.name }; }
  if (now.game === 'ducks') {
    for (const b of X.bottles) S.marks.push({ k: 'bottle', lon: b.lon, lat: b.lat, own: b.cid === me, cid: b.cid, n: b.n, nm: b.nm, land: !!b.land, color: state.companies[b.cid].color });
    for (const b of bottlesOf(now, me)) S.lines.push({ from: [b.lon0, b.lat0], to: [b.lon, b.lat], color: state.companies[me].color });
  }
  return S;
}

// ---------- Le dessin, une fois par copie du monde (map.eachCopy) ----------
// D'abord, avant les copies : ce qu'il y a à montrer.
export function planSummer(map, on) { map.summer = on ? seaMarks(map) : null; map.summerSpots = []; }
const near = (lon, ref) => lon + 360 * Math.round((ref - lon) / 360);
// Sous les navires : les chemins, les traits, les cercles.
export function drawSummerUnder(map, g) {
  const S = map.summer, u = mapSize().ui;
  if (S) {
    for (const r of [...S.roads].sort((a, b) => a.on - b.on)) {
      map.polyline(g, r.points, 0, LIGHT, [], (r.on ? 7 : 5.4) * u);
      map.polyline(g, r.points, 0, ROADS[r.i], r.on ? [] : [8 * u, 5 * u], (r.on ? 3.8 : 2.8) * u);
    }
    for (const l of S.lines) {
      if (l.route) map.polyline(g, l.route.points, l.route.nm * Math.max(0, Math.min(1, l.k)), l.color, [2 * u, 5 * u], 2.4 * u, l.route);
      else map.polyline(g, [l.from, [near(l.to[0], l.from[0]), l.to[1]]], 0, l.color, [2 * u, 5 * u], 1.8 * u);
    }
    for (const r of S.rings) ring(map, g, r, r.color, 0.9);
  }
  const aim = map.aim?.at ? map.aim : map.aimed; // sous la souris, ou le point choisi pendant qu'on lit ce qu'il coûte (ui/aim.js)
  if (aim) ring(map, g, aim.at, INK, 1, aim.ring);
}
// Un cercle de tant de milles autour d'un point : large vers les pôles, comme la carte.
function ring(map, g, at, color, a, nm = TRIDENT.whales.near) {
  const [x, y] = map.toScreen(at.lon, at.lat), u = mapSize().ui, ry = (nm / NM) * map.view.scale, rx = ry / Math.max(0.3, Math.cos((at.lat * Math.PI) / 180));
  g.save(); g.globalAlpha = a;
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(251,248,241,0.22)'; g.fill();
  g.lineWidth = 4 * u; g.strokeStyle = LIGHT; g.stroke(); g.lineWidth = 2 * u; g.strokeStyle = color; g.setLineDash([6 * u, 4 * u]); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(x - 5 * u, y); g.lineTo(x + 5 * u, y); g.moveTo(x, y - 5 * u); g.lineTo(x, y + 5 * u); g.lineWidth = 1.8 * u; g.stroke();
  g.restore();
}
// Au-dessus des navires : les marques elles-mêmes, et les numéros des chemins.
export function drawSummerOver(map, g) {
  const S = map.summer;
  if (!S) return;
  const u = mapSize().ui, at = (m, x, y, k, fn) => { if (x < -40 || x > map.w + 40 || y < -40 || y > map.h + 40) return; g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round'; fn(); g.restore(); map.summerSpots.push({ x, y, r: 14 * k, m }); };
  for (const r of S.roads) { // le numéro, là où les chemins s'écartent le plus
    const route = makeRoute(r.points), p = pointAlong(route, route.nm * (0.42 + 0.08 * r.i)), [x, y] = map.toScreen(p.lon, p.lat);
    at({ k: 'road', i: r.i }, x, y, u * (r.on ? 1.25 : 1.05), () => { disc(g, 10.5, ROADS[r.i]); word(g, String(r.i + 1), 0, 0.6, 14, '#fff'); });
  }
  const rank = (m) => (m.own ? 2 : m.k === 'call' ? 1 : 0);
  for (const m of [...S.marks].sort((a, b) => rank(a) - rank(b))) {
    const [x, y] = map.toScreen(m.lon, m.lat);
    if (m.k === 'boat') at(m, x, y, u * (m.own ? 1.35 : 1), () => { if (m.left) g.scale(-1, 1); boat(g, m.color); });
    else if (m.k === 'call') at(m, x, y, u * 1.25, () => { waves(g); buoy(g); word(g, String(m.people), 0, 0.6, 11.5, '#fff'); });
    else if (m.k === 'whale') at(m, x, y, u * 1.25, () => { way(g, m); whale(g); });
    else at(m, x, y, u * (m.own ? 1.2 : 0.95), () => { if (m.land) g.globalAlpha = 0.7; bottle(g, m.color); });
  }
  if (S.on) for (const p of map.shipScreenPos) if (p.id === S.on.id && !p.marked) { p.marked = true; at({ k: 'case', name: S.on.name }, p.x, p.y - 22 * u, u * 1.2, () => suitcase(g)); }
}
const disc = (g, r, color) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = LIGHT; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(); g.fillStyle = color; g.fill(); };
// Un appel : deux ronds s'élargissent autour de la bouée (immobile sans les animations).
function waves(g) {
  const t = reducedMotion() ? 0.45 : (performance.now() / 2200) % 1;
  for (const k of [t, (t + 0.5) % 1]) { g.beginPath(); g.arc(0, 0, 11 + k * 15, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = `rgba(196,54,44,${0.75 * (1 - k)})`; g.stroke(); }
}
function buoy(g) {
  disc(g, 10.5, '#fffdf4');
  g.save(); g.beginPath(); g.arc(0, 0, 10.5, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#d23c30'; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 12, a, a + 0.78); g.fill(); }
  g.restore();
  g.beginPath(); g.arc(0, 0, 6.8, 0, Math.PI * 2); g.fillStyle = '#29516b'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
}
const HULL = new Path2D('M-11 4.5H11L7.5 10H-7Z'), MAIN = new Path2D('M-1.4 -12V2.6H-9.6Q-3.4 -3 -1.4 -12Z'), JIB = new Path2D('M1.4 -10.4Q3.6 -3 9.4 2.6H1.4Z');
function boat(g, color) { for (const [p, c] of [[HULL, '#fbf6e9'], [MAIN, color], [JIB, color]]) boxed(g, p, c); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill(JIB); }
const TAIL = new Path2D('M0 10C-2.6 6 -2.8 1.6 -1.6 -2C-5 -1 -10.4 -3.2 -11.4 -9C-6.6 -9.4 -2 -7.8 0 -4.6C2 -7.8 6.6 -9.4 11.4 -9C10.4 -3.2 5 -1 1.6 -2C2.8 1.6 2.6 6 0 10Z');
function whale(g) { boxed(g, TAIL, '#3c7396'); g.strokeStyle = '#eaf5fb'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-9, 10.5); g.quadraticCurveTo(-4.5, 7.6, 0, 10.5); g.quadraticCurveTo(4.5, 13.4, 9, 10.5); g.stroke(); }
// Vers où le groupe allait quand on l'a vu.
function way(g, m) {
  const a = Math.atan2(-m.uy, m.ux), draw = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(15, 0); g.lineTo(27, 0); g.moveTo(22.5, -4.5); g.lineTo(27, 0); g.lineTo(22.5, 4.5); g.stroke(); };
  g.save(); g.rotate(a); draw(6, LIGHT); draw(3, '#3c7396'); g.restore();
}
const GLASS = new Path2D('M-2.4 -11H2.4V-5.5Q6 -3.6 6 0V8.4Q6 10.4 4 10.4H-4Q-6 10.4 -6 8.4V0Q-6 -3.6 -2.4 -5.5Z');
function bottle(g, color) {
  g.rotate(0.5); boxed(g, GLASS, '#5fae8d');
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-4.6, -0.5, 1.8, 8.6);
  g.fillStyle = color; g.fillRect(-2, 0.4, 6.4, 7); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.9; g.strokeRect(-2, 0.4, 6.4, 7);
  g.fillStyle = '#a9773c'; g.fillRect(-2.6, -13, 5.2, 3.4);
}

// ---------- Le toucher et le survol ----------
export const summerAt = (map, x, y) => (map.summerSpots || []).filter((s) => Math.hypot(s.x - x, s.y - y) <= s.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]?.m || null;
// Ce que dit une marque au survol : { text, color, ink, draw } (ui/portmarks.js showPortTip).
export function seaTip(state, m) {
  const co = m.cid != null ? state.companies[m.cid].name : null, pic = (fn, k = 0.95) => (g, w) => { paper(g, w); small(fn, k)(g, w); };
  if (m.k === 'boat') return { text: tr(m.own ? `Votre voilier : étape ${m.leg} sur ${LEGS}` : `Le voilier de ${co} : étape ${m.leg} sur ${LEGS}`), color: m.color, ink: INK, draw: pic((g) => boat(g, m.color)) };
  if (m.k === 'road') return { text: tr(`Chemin ${m.i + 1}`), color: ROADS[m.i], ink: INK, draw: pic((g) => { disc(g, 8, ROADS[m.i]); word(g, String(m.i + 1), 0, 0.6, 12, '#fff'); }) };
  if (m.k === 'call') return { text: tr(m.days > 1 ? `Un appel au secours : ${m.people} personnes, encore ${m.days} jours` : `Un appel au secours : ${m.people} personnes, dernier jour`), color: '#b23a30', ink: '#8c2a22', draw: pic(buoy) };
  if (m.k === 'whale') return { text: tr(`${podName(m.id)}, là où on les a vues le ${formatDate(m.t, true)}`), color: '#3c7396', ink: '#285572', draw: pic(whale) };
  if (m.k === 'case') return { text: tr(`La mallette de Viktor, à bord du ${m.name}`), color: '#80590a', ink: '#80590a', draw: pic(suitcase) };
  return { text: tr(m.own ? (m.land ? `Votre bouteille numéro ${m.n} s'est échouée, à ${num(m.nm)} milles de son départ` : `Votre bouteille numéro ${m.n}, à ${num(m.nm)} milles de son départ`) : `Une bouteille de ${co}, à ${num(m.nm)} milles de son départ`), color: m.color, ink: INK, draw: pic((g) => bottle(g, m.color), 0.8) };
}
