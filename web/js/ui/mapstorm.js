// Une tempête sur la carte : ses nuages vus de l'espace (ui/mapstormspace.js, choix du propriétaire 2026-12-23), ses éclairs, sa
// trajectoire prévue et son étiquette. Elle naît et meurt comme dans les règles (stormForceAt, sim/events.js) : des nuages
// épars se rassemblent, s'enroulent, la mer s'assombrit et l'œil s'ouvre en dernier ; à la fin il se referme, les nuages se
// déchirent et la mer s'éclaircit. Elle est dessinée aussi large que la zone où son vent souffle vraiment (règle n° 1).
// Sans carte graphique : les nuages d'avant (ui/mapstormflat.js). C'est un décor : la simulation ne le lit jamais.
import { tr } from '../i18n.js';
import { PORTS } from '../data/ports.js';
import { STORM_RAMP, stepStorm, isTropical } from '../sim/events.js';
import { HURRICANE } from '../sim/hurricanes.js';
import { reducedMotion } from './motion.js';
import { darkMode } from './darkmode.js';
import { mapSize } from './mapships.js';
import { mapInk } from './mapink.js';
import { freeSpot } from './mapnames.js';
import { nightAt } from './mapambient.js';
import { stormCloud } from './mapstormflat.js';
import { spaceClouds, SPAN } from './mapstormspace.js';

const LIFE = {
  least: 2, // secondes pour naître, et pour mourir, au moins : à la vitesse 3, les 18 heures de la simulation passent en 0,75 s
  rest: 0.6, // tant que la simulation garde la tempête, il en reste des traînées (un vent faible y souffle encore)
  tag: 0.4, // secondes pour que l'étiquette et la trajectoire apparaissent : elles préviennent dès le premier jour
};
// Combien une tempête tourne (choix du propriétaire, 2026-12-29 : « A. With the clock ») : avec les secondes, et avec les heures du
// jeu. Un cyclone fait un tour en 28 s à la vitesse 1, 20 s à la 2, 11 s à la 3, 36 s à l'arrêt : une tempête ne reste que quelques
// secondes à l'écran à la vitesse 3, un tour d'une durée fixe ne s'y voyait pas.
const TURN = {
  second: 10, hour: 1, // degrés par seconde, et par heure du jeu
  winter: 0.75, // une tempête d'hiver tourne d'un quart moins vite qu'un cyclone
  gap: 0.25, // secondes comptées entre deux images, au plus : après un film ou un onglet caché, elle reprend sans sauter
};
const TAU = Math.PI * 2, SANS = 'PdaIcons, Saira, system-ui, sans-serif'; // la police de la carte (ui/map.js)
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
// Ce que l'on voit d'une tempête née à born (0 : premiers nuages, 1 : adulte) et mourante à dying (1 : disparue) : quantité de
// nuages, part encore éparse (avant la spirale), déchirure, œil.
const lifeOf = (born, dying) => ({
  amount: smooth(0, 0.9, born) * (1 - smooth(0.15, 1, dying)), loose: 1 - smooth(0.05, 0.85, born),
  torn: smooth(0, 0.7, dying), eye: smooth(0.72, 1, born) * (1 - smooth(0, 0.35, dying)),
});
// Rayon de la zone de danger, en px de la carte. La carte étire l'est et l'ouest loin de l'équateur (un degré de longitude
// y garde sa largeur) : la zone, ronde sur le globe, y est plus large que haute, comme les terres.
const radius = (map, s) => Math.max(10, (s.radius * map.view.scale) / 60);
const stretch = (s) => 1 / Math.max(0.2, Math.cos((s.lat * Math.PI) / 180));

// Entre deux points [lon, lat], à la part k du chemin, par le plus court (de part et d'autre du 180e méridien).
const between = ([lon, lat], [lon1, lat1], k) => [lon + (((lon1 - lon + 540) % 360) - 180) * k, lat + (lat1 - lat) * k];

// Suit les tempêtes de la partie, une fois par image, avant la mer (ui/mapsea.js) : leur vie avance avec les heures du jeu,
// jamais plus vite que LIFE.least, et elles tournent (m.turn, en radians) ; une tempête disparue de la simulation finit de se défaire. frac : l'heure entamée. La
// simulation ne déplace une tempête qu'à chaque heure : entre deux, elle glisse vers sa place suivante, comme les navires
// (sinon elle sautait, trois fois par seconde à la vitesse 1). m.s : la tempête telle qu'on la dessine ; m.sim : la vraie.
export function followStorms(map, frac) {
  const { state } = map, now = performance.now() / 1000, still = reducedMotion(), known = map.stormLives, first = known?.state !== state;
  const t = state.t + frac, K = first ? (map.stormLives = { state, at: now, t, all: new Map() }) : known, dt = now - K.at;
  const turned = still ? 0 : ((Math.min(dt, TURN.gap) * TURN.second + Math.max(0, Math.min(t - K.t, TURN.gap * 24)) * TURN.hour) * Math.PI) / 180; // 24 : heures par seconde, à la vitesse 3
  const go = (v, to, secs) => (still || first ? Math.max(v, to) : Math.min(Math.max(v, to), v + dt / secs));
  Object.assign(K, { at: now, t });
  for (const m of K.all.values()) m.live = false;
  for (const s of state.storms) {
    const m = K.all.get(s.id) || { born: 0, dying: 0, said: 0, turn: (s.id * 7.3) % TAU }, next = { ...s };
    stepStorm(next);
    const [lon, lat] = between([s.lon, s.lat], [next.lon, next.lat], frac);
    Object.assign(m, { s: { ...s, lon, lat }, sim: s, frac, live: true, born: go(m.born, clamp((t - s.born) / STORM_RAMP), LIFE.least), dying: go(m.dying, Math.min(LIFE.rest, clamp(1 - (s.until - t) / STORM_RAMP)), LIFE.least), said: go(m.said, 1, LIFE.tag) });
    K.all.set(s.id, m);
  }
  for (const [id, m] of K.all) {
    if (!m.live) { m.dying = go(m.dying, 1, LIFE.least); m.said -= dt / LIFE.tag; if (m.dying >= 1) { K.all.delete(id); continue; } }
    m.life = lifeOf(m.born, m.dying);
    m.turn += turned * (isTropical(m.s) ? 1 : TURN.winter);
  }
}
// Les tempêtes en vue : centre et rayon à l'écran, étirement, sens de rotation (inverse au sud). reach : ce qui compte autour, en rayons.
export function stormsInView(map, reach) {
  const out = [];
  for (const m of map.stormLives?.all.values() || []) {
    const { s } = m, [x, y] = map.toScreen(s.lon, s.lat), r = radius(map, s), wide = stretch(s), R = r * reach;
    if (x > -R * wide && y > -R && x < map.w + R * wide && y < map.h + R) out.push({ m, s, x, y, r, wide, dir: s.lat >= 0 ? -1 : 1 });
  }
  return out;
}

export function drawStorms(map, g) {
  const now = performance.now() / 1000, still = reducedMotion(), u = mapSize().ui;
  const views = stormsInView(map, SPAN).map((v) => ({ ...v, tropical: isTropical(v.s), cells: v.m.life.amount < 0.95 ? [] : flashes(v.s, now, still), sheet: null }));
  // Les feuilles d'abord, la plus ancienne en tête : chacune est repeinte à son tour, même quand la machine peine.
  for (const v of [...views].sort((p, q) => (p.m.sheet?.when || 0) - (q.m.sheet?.when || 0))) {
    const { m, s, r, wide, tropical, cells } = v;
    if (m.life.amount <= 0.01) continue;
    const eye = tropical && s.force >= HURRICANE.force ? Math.max(0.05, (2.4 * u) / r) * m.life.eye : 0;
    const night = darkMode() ? 1 : Math.round(nightAt(s.lon, s.lat) * 20) / 20;
    v.sheet = spaceClouds(m, { r: r * map.dpr, wide, eye, tropical, night, flashes: cells.map((f) => [f.x, f.y, f.light, f.size]), now, still });
  }
  for (const { m, s, x, y, r, wide, dir, tropical, cells, sheet } of views) {
    const { life } = m, force = Math.round(s.force); // la force décroît par fractions hors des tropiques (events.js)
    const hue = s.force >= 11 ? '214,58,50' : s.force >= 9 ? '230,126,20' : '214,170,30';
    let flat = false;
    if (life.amount > 0.01) {
      if (sheet) g.drawImage(sheet.cv, 0, 0, sheet.w, sheet.h, x - r * SPAN * wide, y - r * SPAN, 2 * r * SPAN * wide, 2 * r * SPAN);
      else {
        flat = true;
        g.save(); g.globalAlpha = life.amount; g.translate(x, y); g.scale(wide, 1);
        drawFlat(g, r, s, { now: still ? 0 : now, turn: m.turn, u, dpr: map.dpr, dir, tropical, hue });
        g.restore();
      }
      for (const f of cells) {
        const X = x + f.x * r * wide, Y = y + f.y * r;
        if (flat) glow(g, X, Y, f.size * r, f.light);
        if (f.bolt) bolt(g, X, Y, f, Math.max(10.5 * u, r * 0.28), Math.max(0.75 * u, r * 0.0076));
      }
    }
    if (m.said <= 0) continue;
    g.save(); g.globalAlpha = m.said;
    if (s.force >= HURRICANE.force) drawTrack(map, g, m, u);
    if (flat && r < 22) map.badge(g, x, y, String(force), `rgb(${hue})`); // dans le symbole météo
    else drawTag(map, g, s, { x, y, r, u, force, hue, side: r * wide, core: r * (tropical ? 0.32 : 0.2) });
    g.restore();
  }
}

// Force, et nom quand la place le permet : sous le centre pour laisser voir l'œil, ou là où aucun nom de port ne passe
// (au-dessus, sur les côtés, puis hors des nuages).
function drawTag(map, g, s, { x, y, r, u, force, hue, side, core }) {
  const text = r >= 46 ? `${tr(s.name)} · ${force}` : String(force);
  g.font = `700 ${Math.round(11 * u * 2) / 2}px ${SANS}`;
  const low = Math.min(r * 0.6, core + 16), w = g.measureText(tr(text)).width / 2 + 7;
  const at = freeSpot(x, y, w, 10 * u, [[0, low], [0, -Math.min(r * 0.75, core + 26)], [-side * 0.8, 0], [side * 0.8, 0], [0, r], [0, -r], [0, r + 14 * u], [0, r + 30 * u], [-side - w, 8 * u], [side + w, 8 * u]], map.labelBoxes || []);
  map.badge(g, ...at, text, `rgb(${hue})`);
}

// ---------- Éclairs ----------
// À la force 11 et plus (choix du propriétaire, 2026-12-14 ; blancs depuis le 2026-12-23) : deux foyers, trois à 12, chacun à
// son rythme, un double éclat dans les nuages et un trait qui se ramifie. Un seul, immobile, sans animations (motion.js).
// Rend { x, y, size } en rayons, light (0 à 1), bolt : le trait se voit, a : sa direction, rnd : son hasard.
function flashes(s, now, still) {
  const out = [];
  if (s.force < 11) return out;
  for (let c = 0; c < (still ? 1 : s.force >= 12 ? 3 : 2); c++) {
    const t = now * 0.42 + s.id * 0.37 + c * 0.391, beat = still ? 0 : Math.floor(t), ph = (t - beat) / 0.42; // ph : secondes depuis l'éclair
    const light = still ? 0.9 : ph < 0.07 ? 1 : ph < 0.13 ? 0.35 : ph < 0.2 ? 0.95 : ph < 0.62 ? 0.95 * (1 - (ph - 0.2) / 0.42) ** 1.6 : 0;
    if (light < 0.02) continue;
    let seed = (((beat * 5 + c) * 613 + s.id * 17 + 3) % 2147483646) + 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), a = rnd() * TAU, d = 0.24 + rnd() * 0.34;
    out.push({ light, bolt: still || ph < 0.3, x: Math.cos(a) * d, y: Math.sin(a) * d, a: a + 1.2 + rnd() * 0.8, size: 0.22 + rnd() * 0.1, rnd });
  }
  return out;
}
// Le trait, centré en (x, y), de longueur len et d'épaisseur w : blanc, liseré d'un blanc à peine bleu, deux branches.
function bolt(g, x, y, { a, light, rnd }, len, w) {
  const dx = Math.cos(a) * len, dy = Math.sin(a) * len, px = -Math.sin(a), py = Math.cos(a), n = 7, x0 = x - dx / 2, y0 = y - dy / 2;
  const main = Array.from({ length: n + 1 }, (_, i) => { const j = i % n ? (rnd() - 0.5) * len * 0.26 : 0; return [x0 + (dx * i) / n + px * j, y0 + (dy * i) / n + py * j]; });
  const branch = (i, side) => {
    const out = [main[i]];
    for (let k = 0; k < 3; k++) { const [u, v] = out[k]; out.push([u + (dx / n) * 0.8 + px * side * len * (0.09 + 0.06 * rnd()), v + (dy / n) * 0.8 + py * side * len * (0.09 + 0.06 * rnd())]); }
    return out;
  };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'miter'; g.globalAlpha = Math.min(1, light + 0.15); g.shadowColor = 'rgb(206,224,255)';
  for (const [k, line] of [[1, main], [0.55, branch(2, 1)], [0.55, branch(4, -1)]]) {
    g.beginPath(); line.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.shadowBlur = 9 * k; g.strokeStyle = 'rgba(232,240,255,0.9)'; g.lineWidth = w * 2.3 * k; g.stroke();
    g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = w * k; g.stroke();
  }
  g.restore();
}
function glow(g, x, y, R, light) { // le nuage blanchit autour du trait (vus de l'espace, les nuages le font eux-mêmes)
  const w = g.createRadialGradient(x, y, 0, x, y, R);
  w.addColorStop(0, `rgba(250,250,255,${(0.6 * light).toFixed(3)})`); w.addColorStop(0.5, `rgba(240,243,255,${(0.24 * light).toFixed(3)})`); w.addColorStop(1, 'rgba(240,243,255,0)');
  g.fillStyle = w; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
}

// ---------- Trajectoire prévue ----------
// La marche exacte de l'œil dans la simulation (stepStorm), heure par heure, jusqu'à trois jours ou la fin de la tempête, à
// partir de l'œil dessiné (l'heure entamée : m.frac) ; un
// losange par jour, une flèche au bout. Elle s'interrompt autour des ports, pour ne barrer ni leur anneau ni celui d'un siège.
function drawTrack(map, g, { sim: s0, frac }, u) {
  const { t } = map.state, hours = Math.min(72, Math.max(0, s0.until - t)), ink = mapInk();
  if (hours < 6) return;
  const memo = (map.stormPaths ||= new WeakMap());
  let k = memo.get(s0);
  if (!k || k.t !== t) {
    const c = { ...s0 }, pts = [[c.lon, c.lat]];
    for (let h = 0; h < hours + 1; h++) { stepStorm(c); pts.push([c.lon, c.lat]); } // une heure de plus que la fin, qui tombe rarement à l'heure pile
    memo.set(s0, (k = { t, pts }));
  }
  // Jamais au-delà du dernier point : l'heure entamée peut valoir 0,9999999999999999, et 72 plus elle font alors 73.
  const at = (h) => { const i = Math.min(Math.floor(h), k.pts.length - 2); return map.toScreen(...between(k.pts[i], k.pts[i + 1], h - i)); };
  const end = Math.min(hours, s0.until - t - frac), xy = [];
  for (let h = 0; h < end; h += 3) xy.push(at(h + frac));
  xy.push(at(end + frac));
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.rect(-50, -50, map.w + 100, map.h + 100);
  for (const p of Object.values(PORTS)) {
    const [px, py] = map.toScreen(p.lon, p.lat);
    if (px < -40 || py < -40 || px > map.w + 40 || py > map.h + 40) continue;
    g.moveTo(px + 17 * u, py); g.arc(px, py, 17 * u, 0, TAU, true);
  }
  g.clip('evenodd');
  // Une tempête qui passe le bord du monde continue tout droit, hors de l'écran : chaque point au plus près du précédent
  // (toScreen le ramène de l'autre côté de la carte, et le trait la barrait d'un bord à l'autre).
  const turn = 360 * map.view.scale;
  for (let i = 1; i < xy.length; i++) xy[i][0] -= turn * Math.round((xy[i][0] - xy[i - 1][0]) / turn);
  const path = () => { g.beginPath(); xy.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); };
  path(); g.lineWidth = 4.2 * u; g.strokeStyle = `rgba(${ink.trackHalo},0.8)`; g.stroke();
  path(); g.lineWidth = 2 * u; g.strokeStyle = `rgba(${ink.track},0.78)`; g.stroke();
  // Flèche au bout.
  const [ax, ay] = xy[xy.length - 1], [bx, by] = xy[xy.length - 2], an = Math.atan2(ay - by, ax - bx), L = 9 * u;
  g.beginPath(); g.moveTo(ax + Math.cos(an) * 3 * u, ay + Math.sin(an) * 3 * u);
  g.lineTo(ax - Math.cos(an - 0.5) * L, ay - Math.sin(an - 0.5) * L); g.lineTo(ax - Math.cos(an + 0.5) * L, ay - Math.sin(an + 0.5) * L); g.closePath();
  g.fillStyle = `rgba(${ink.track},0.85)`; g.fill();
  // Un losange par jour (24 h, 48 h), le numéro du jour dedans.
  g.font = `800 ${Math.round(8.5 * u)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let d = 1; d * 8 < xy.length - 1; d++) {
    const [px, py] = xy[d * 8], q = 6.4 * u;
    g.beginPath(); g.moveTo(px, py - q); g.lineTo(px + q, py); g.lineTo(px, py + q); g.lineTo(px - q, py); g.closePath();
    g.fillStyle = 'rgba(28,42,51,0.95)'; g.fill(); g.lineWidth = 1.4 * u; g.strokeStyle = 'rgba(251,248,241,0.95)'; g.stroke();
    g.fillStyle = '#fbf8f1'; g.fillText(String(d), px, py + 0.5 * u);
  }
  g.restore();
}

// ---------- Sans carte graphique ----------
// Les nuages d'avant (ui/mapstormflat.js, choix du propriétaire 2026-12-16), autour de (0, 0). Sous la force d'un ouragan : un
// halo teinté selon la force ; à partir d'elle, la mer assombrie et la pluie sur la zone de danger, sans trait de bord.
// Petite à l'écran : le symbole météo du cyclone (deux crochets) ou de la tempête (deux arcs).
function drawFlat(g, r, s, { now, turn, u, dpr, dir, tropical, hue }) {
  const wild = s.force >= HURRICANE.force;
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.1), [ink, a, b, mid] = wild ? ['38,62,104', 0.3, 0.15, 0.6] : [hue, 0.36, 0.16, 0.55];
  halo.addColorStop(0, `rgba(${ink},${a})`); halo.addColorStop(mid, `rgba(${ink},${b})`); halo.addColorStop(1, `rgba(${ink},0)`);
  g.fillStyle = halo; g.beginPath(); g.arc(0, 0, r * 1.1, 0, TAU); g.fill();
  if (r < 22) {
    const rot = dir * now * (tropical ? 0.45 : 0.25) + s.id * 7.3; // jamais d'après sa place : elle change sans cesse
    g.strokeStyle = `rgb(${hue})`; g.lineCap = 'round'; g.lineWidth = tropical ? 2.6 : 1.8;
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let i = 0; i <= 10; i++) { const v = i / 10, rho = 7 + v * (tropical ? 8 : 6), th = rot + k * Math.PI - dir * v * 1.7; g.lineTo(rho * Math.cos(th), rho * Math.sin(th)); }
      g.stroke();
    }
    return;
  }
  if (wild) { // la pluie : de fines hachures obliques sous les bandes
    let seed = s.id * 613 + 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.beginPath();
    for (let i = 0; i < Math.round(r * 1.6); i++) {
      const th = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.9, px = Math.cos(th) * d, py = Math.sin(th) * d, l = (3 + rnd() * 4) * u;
      g.moveTo(px, py); g.lineTo(px - l * 0.45, py + l);
    }
    g.strokeStyle = 'rgba(48,66,96,0.36)'; g.lineWidth = 1.1 * u; g.stroke();
  }
  // Les nuages, qu'on fait tourner (turn : comme ceux vus de l'espace, TURN), leur ombre dessous. Bras à 92 % du rayon : les paquets détachés restent dans la zone de danger.
  const R0 = r * 0.92, cl = stormCloud(s, R0 * dpr, dir, tropical), size = (cl.size * R0) / cl.R, spin = dir * turn, off = Math.max(1.5, r * 0.03);
  for (const [cv, dx, dy] of [[cl.shadow, off, off * 1.3], [cl.canvas, 0, 0]]) { g.save(); g.translate(dx, dy); g.rotate(spin); g.drawImage(cv, -size / 2, -size / 2, size, size); g.restore(); }
}
