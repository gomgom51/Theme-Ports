// La table-écran du QG stratégique (choix du propriétaire, 2026-12-24 : « make the table cooler ») : la carte du monde en traits de
// lumière sur l'écran bleu profond, vue en biais comme la table, avec les vrais navires de la partie (les vôtres en cyan, ceux des
// concurrents en losanges à leurs couleurs), les ports, et le balayage du radar qui part de votre port d'attache et rallume chaque
// navire en passant. La compagnie du dossier choisi est verrouillée : des crochets ambre autour de ses navires et de son port.
// Tout est peint au pixel du dessin (ROOM), dans le trou que la pièce peinte (web/img/office/qg-*.webp) laisse à l'écran.
import { LAND_COARSE } from '../data/world.js';
import { PORTS } from '../data/ports.js';
import { BAYER } from './pixel.js';

// La pièce, en pixels du dessin. L'image (web/img/office/qg-*.webp) commence `up` lignes au-dessus de la ligne 0 (le haut du mur, montré
// quand le panneau est haut), le bord proche de l'écran y est à la ligne `edge`, et elle finit à la ligne `end` (notre côté : les
// pieds de la table et le sol, sans sièges : nous sommes debout). far : la première ligne où un papier peut se poser, sous le bord ; h : la plus longue table possible ; k : pixels de l'image par pixel du dessin.
export const ROOM = { w: 784, h: 1000, k: 2, up: 115, far: 188, edge: 606, end: 900 };
export const RADAR = { turn: 9, trail: 0.24, ring: 0.6 }; // s par tour ; traîne, en part de tour ; m entre deux cercles

// La vue de la pièce (tools/office-rooms/war.py) : l'œil, l'inclinaison, la focale en pixels, l'horizon ; l'écran, en mètres.
const EYE = [0, 4.77, -4.16], TILT = Math.atan2(4.01, 4.46), FOC = 897, CX = ROOM.w / 2, CY = 309;
const TOP = 0.762, HALF = 2.694, FAR = 1.844;
const SN = Math.sin(TILT), CS = Math.cos(TILT);
const onScreen = (x, z) => { const dy = TOP - EYE[1], dz = z - EYE[2], d = -SN * dy + CS * dz; return [CX + (x * FOC) / d, CY - ((CS * dy + SN * dz) * FOC) / d]; };
// La carte sur la table (Mercator) : la longueur de la table = le tour du monde, le nord au fond ; l'équateur un peu au-dessus du milieu,
// pour que l'Asie tombe dans le creux que les papiers laissent à droite.
const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(82, lat)) * Math.PI) / 360));
const MX = (HALF - 0.1) / 180, MZ = (MX * 180) / Math.PI, Z0 = 0.07;
const spot = (lon, lat) => [lon * MX, Z0 + MZ * merc(lat)];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const pack = (r, g, b) => ((255 << 24) | (Math.max(0, Math.min(255, b)) << 16) | (Math.max(0, Math.min(255, g)) << 8) | Math.max(0, Math.min(255, r))) >>> 0;
const C = Object.fromEntries(Object.entries({ mid: '#123c80', base: '#0a2656', deep: '#051632', grid: '#16417c', major: '#22589c', land: '#1a5594', coast: '#53b4ec', cyan: '#4fc8f5', bright: '#d6f6ff', amber: '#ffc24a', rim: '#8fdcff' }).map(([k, v]) => [k, rgb(v)]));

const zAt = (y) => { const sy = CY - y; return EYE[2] + ((CS * FOC + SN * sy) * (TOP - EYE[1])) / (-SN * FOC + CS * sy); };
let plan = null; // ce qui ne change pas : la carte peinte, et l'angle de chaque pixel autour du port d'attache
function chart(home, edge) {
  if (plan?.home === home && plan.edge === edge) return plan;
  const { w, h } = ROOM, n = w * h, NEAR = zAt(edge), base = new Uint32Array(n), turn = new Uint8Array(n), on = new Uint8Array(n);
  // Les terres, en perspective.
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.beginPath();
  for (const ring of LAND_COARSE.split(';')) {
    const v = ring.split(','); let lon = 0, lat = 0;
    for (let i = 0; i < v.length; i += 2) { lon += +v[i]; lat += +v[i + 1]; const p = onScreen(...spot(lon / 100, lat / 100)); if (i) g.lineTo(...p); else g.moveTo(...p); }
    g.closePath();
  }
  g.fill('evenodd');
  const d = g.getImageData(0, 0, w, h).data, land = (i) => d[i * 4 + 3] > 110;
  const [hx, hz] = spot(PORTS[home].lon, PORTS[home].lat);
  const lons = 12, step = (v, k) => Math.floor(v / k);
  for (let y = 0; y < h; y++) {
    const sy = CY - (y + 0.5), dy = -SN * FOC + CS * sy, t = (TOP - EYE[1]) / dy, z = EYE[2] + (CS * FOC + SN * sy) * t;
    if (z > FAR + 0.03 || y >= edge) continue;
    const t2 = (TOP - EYE[1]) / (dy - CS), z2 = EYE[2] + (CS * FOC + SN * (sy - 1)) * t2; // la ligne d'en dessous
    const lat = (Math.atan(Math.exp((z - Z0) / MZ)) * 360) / Math.PI - 90, lat2 = (Math.atan(Math.exp((z2 - Z0) / MZ)) * 360) / Math.PI - 90;
    for (let x = 0; x < w; x++) {
      const X = (x + 0.5 - CX) * t, X2 = (x + 1.5 - CX) * t;
      if (Math.abs(X) > HALF + 0.03) continue;
      const i = y * w + x, e = Math.min(HALF - Math.abs(X), FAR - z, z - NEAR), r = Math.hypot(X / HALF, z / 2);
      let col = [0, 1, 2].map((k) => C.mid[k] + (C.base[k] - C.mid[k]) * Math.min(1, r * 0.95));
      const lay = (a, k) => { col = col.map((v, j) => v + (a[j] - v) * k); };
      if (e < 0.34) lay(C.deep, ((0.34 - e) / 0.34) * 0.75);
      const lo = X / MX, lo2 = X2 / MX;
      if (step(lo, 30) !== step(lo2, 30) || step(lat, 30) !== step(lat2, 30)) lay(C.major, 0.6);
      else if (step(lo, lons) !== step(lo2, lons) || step(lat, lons) !== step(lat2, lons)) lay(C.grid, 0.6);
      if (e > 0.1 && land(i)) {
        const edge = !land(i - 1) || !land(i + 1) || !land(i - w) || !land(i + w);
        if (edge) lay(C.coast, 0.85); else lay(C.land, (x + y) & 1 ? 0.62 : 0.4);
      }
      // la règle graduée tout autour, et un filet
      const along = HALF - Math.abs(X) < Math.min(FAR - z, z - NEAR) ? z : X, k = Math.abs((((along + 50) % 0.1) + 0.1) % 0.1 - 0.05), big = Math.abs((((along + 50) % 0.5) + 0.5) % 0.5 - 0.25);
      if (e < 0.1 && e > 0.02 && big > 0.244) lay(C.cyan, 0.9); else if (e < 0.065 && e > 0.02 && k > 0.0455) lay(C.cyan, 0.6);
      if (Math.abs(e - 0.1) < 0.005) lay(C.cyan, 0.5);
      if (e < 0.012) lay(C.rim, 0.55); // le bord du verre prend la lumière
      const rr = Math.hypot(X - hx, z - hz), ring = rr % RADAR.ring;
      if (rr > 0.3 && Math.min(ring, RADAR.ring - ring) < 0.005) lay(C.cyan, 0.38);
      const dith = ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * 7;
      base[i] = pack(...col.map((v) => (v + dith) * (y & 1 ? 0.9 : 1)));
      on[i] = 1; turn[i] = Math.floor(((Math.atan2(X - hx, z - hz) / (2 * Math.PI) + 1) % 1) * 256) & 255;
    }
  }
  const px = []; for (let i = 0; i < n; i++) if (on[i]) px.push(i);
  plan = { home, edge, base, turn, px: Uint32Array.from(px), hx, hz };
  return plan;
}

/** Ce qui bouge sur la table : les navires et les ports d'attache. o : { state, ctx, me, target }. */
export function tableUnits({ state, ctx, me, target }) {
  const out = [], live = (c) => c && !c.bankrupt && !c.absorbed, home = PORTS[state.companies[me].homePort], [hx, hz] = spot(home.lon, home.lat);
  const add = (lon, lat, o) => { const [x, z] = spot(lon, lat), [sx, sy] = onScreen(x, z); out.push({ x: Math.round(sx), y: Math.round(sy), a: (Math.atan2(x - hx, z - hz) / (2 * Math.PI) + 1) % 1, ...o }); };
  for (const id of Object.keys(PORTS)) add(PORTS[id].lon, PORTS[id].lat, { k: 'port' });
  for (const c of state.companies) if (live(c)) add(PORTS[c.homePort].lon, PORTS[c.homePort].lat, { k: 'home', own: c.id === me, lock: c.id === target, col: rgb(c.color) });
  for (const s of state.ships) {
    const c = state.companies[s.owner], p = live(c) && s.status === 'sea' && s.voyage ? ctx.shipPosition(s) : null;
    if (p) add(p.lon, p.lat, { k: 'ship', own: s.owner === me, lock: s.owner === target, col: rgb(c.color), h: p.heading || 0 });
  }
  return out;
}

const SHAPES = { // au pixel : '#' le corps, 'o' le bord clair
  foe: ['...o...', '..o#o..', '.o###o.', 'o#####o', '.o###o.', '..o#o..', '...o...'],
  own: ['...o...', '..o#o..', '..o#o..', '.o###o.', '.o###o.', 'o##.##o', 'oo...oo'],
};
/** Peint l'écran dans buf (Uint32, ROOM.w × ROOM.h) à l'instant t (s), jusqu'à la ligne edge ; ce qui n'est pas l'écran reste transparent. */
export function paintTable(buf, home, units, t, edge = ROOM.edge) {
  const { w, h } = ROOM; if (plan?.edge !== edge) buf.fill(0);
  const P = chart(home, edge), { base, turn, px } = P, at = ((t / RADAR.turn) % 1 + 1) % 1, now = Math.floor(at * 256);
  // Le balayage : un front vif, une traîne qui s'éteint.
  const glow = new Uint8Array(256), tail = RADAR.trail * 256;
  for (let i = 0; i < 256; i++) { const back = (now - i + 256) & 255; glow[i] = back === 0 ? 150 : back < tail ? Math.round(62 * (1 - back / tail) ** 1.6) : 0; }
  for (let j = 0; j < px.length; j++) {
    const i = px[j], b = base[i], k = glow[turn[i]];
    if (!k) { buf[i] = b; continue; }
    const r = b & 255, g = (b >>> 8) & 255, u = (b >>> 16) & 255;
    buf[i] = (0xff000000 | ((u + (((245 - u) * k) >> 8)) << 16) | ((g + (((200 - g) * k) >> 8)) << 8) | (r + (((90 - r) * k) >> 8))) >>> 0;
  }
  const put = (x, y, c, a = 1) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x, b = base[i]; if (!b) return;
    const o = buf[i], m = (s, v) => ((o >>> s) & 255) * (1 - a) + v * a;
    buf[i] = pack(m(0, c[0]), m(8, c[1]), m(16, c[2]));
  };
  const beat = t % 1.6 < 1.15;
  for (const u of units) {
    const since = ((at - u.a + 1) % 1) * RADAR.turn, hot = Math.max(0, 1 - since / 2.6), { x, y } = u; // s depuis le passage du radar
    if (u.k === 'port') { put(x, y, C.cyan, 0.45 + 0.5 * hot); continue; }
    if (u.k === 'home') {
      for (let i = -2; i <= 2; i++) for (const [a, b] of [[i, -2], [i, 2], [-2, i], [2, i]]) put(x + a, y + b, u.own ? C.cyan : u.col, 0.95);
      put(x, y, C.bright); if (u.own) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, y + b, C.cyan);
    } else {
      const S = u.own ? SHAPES.own : SHAPES.foe, m = (S.length - 1) / 2, cs = Math.cos(u.h), sn = Math.sin(u.h), k = 0.72 + 0.28 * hot;
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
        const [p, q] = u.own ? [Math.round(a * cs + b * sn), Math.round(-a * sn + b * cs)] : [a, b], ch = S[q + m]?.[p + m];
        if (ch && ch !== '.') put(x + a, y + b, ch === 'o' ? (u.own ? C.bright : u.col.map((v) => v + (255 - v) * 0.7)) : u.own ? C.cyan : u.col, k);
      }
      if (since < 0.9) { const R = 4 + since * 9; for (let i = 0; i < 40; i++) { const f = (i / 40) * 2 * Math.PI; put(Math.round(x + Math.cos(f) * R), Math.round(y + Math.sin(f) * R * 0.7), u.own ? C.cyan : u.col, 0.5 * (1 - since / 0.9)); } } // l'écho
    }
    if (u.lock && beat) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < 4; i++) { put(x + sx * (8 - i), y + sy * 7, C.amber); put(x + sx * 8, y + sy * (7 - i), C.amber); }
  }
  return buf;
}
