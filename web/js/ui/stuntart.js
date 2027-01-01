// Les quatre exploits de « Compagnie légendaire » en images (ui/stunts.js ; propriétaire, 2027-01-01 : « the stunt part feels a bit left behind »).
// Chacune montre où vous en êtes : la photo, votre port le plus rempli, et en blanc les navires qui manquent ; le soleil, la nuit sur le
// monde, et un soleil levé sur chaque mer où vous êtes à quai ; le tour, la route de votre navire sur une vieille carte ; la bagarre, les deux
// équipages du film (ui/bigpower.js), et les vainqueurs une fois gagnée.
import { PORTS } from '../data/ports.js';
import { shipsOf } from '../sim/core.js';
import { stuntState } from '../sim/stunts.js';
import { Duo, R as dice } from './livingstage.js';
import { paintShore } from './harbourlooks.js';
import { HarbourScene } from './livingharbour.js';
import { gameShip, metres } from './livingsea.js';
import { shipStyle } from './pixelship.js';
import { sceneView } from './quays.js';
import { stillPic } from './stillpic.js';
import { shapes, tilePath } from './tilekit.js';
import { drawFilm, filmCanvas } from './scenes.js';
import { R } from './pixel.js';

// ---------- La photo de famille : un port, huit places ----------
const PLACES = 8;
const ghost = (d) => { const c = document.createElement('canvas'); c.width = d.w; c.height = d.h; const g = c.getContext('2d'); g.drawImage(d.a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, d.w, d.h); return c; };
class PhotoScene extends HarbourScene {
  want = () => (shipStyle() === 'chunky' ? 200 : 250);
  constructor(app, company) { super(app, company.homePort); this.company = company; }
  build(st) { const { W, H } = st; this.WL = H - Math.round(H * 0.12); this.HZ = this.WL - Math.round(H * 0.3); this.layer = new Duo(W, H); this.cranes = []; this.lamps = []; this.at = null; }
  berth(st) {
    const { app, company: c, HZ, WL } = this, { state } = app, { W, H } = st, x = stuntState(state, c, 'photo'), port = this.port = x.port || c.homePort;
    if (this.at !== port) { this.at = port; this.back = new Duo(W, H); paintShore(this.back, HZ, port, Math.round(W * 0.5), Math.min(1, H / 130), Math.min(1.4, H / 100)); }
    const all = shipsOf(state, c.id), here = x.done != null ? all : all.filter((s) => s.port === port && (s.status === 'port' || s.status === 'laidup')), rest = all.filter((s) => !here.includes(s)), list = [...here, ...rest, ...all, ...all, ...all].slice(0, PLACES), step = W / 4;
    const big = [...list.keys()].sort((a, b) => metres(list[b]) - metres(list[a])), far = new Set(big.slice(4)); // les petits derrière
    let a = 0, b = 0;
    this.ships = big.map((i) => { const s = list[i], back = far.has(i), k = back ? 0.72 : 1, p = gameShip(state, s, step * k * (0.72 + (metres(s) / 400) * 0.46), true), n = back ? a++ : b++;
      return { a: p, x: Math.round(step * (n + 0.5) + (back ? step * 0.12 : 0) - p.w / 2), y: back ? HZ + Math.round((WL - HZ) * 0.35) : WL, back, g: i < here.length || x.done != null ? null : ghost(p.d) }; }).sort((p, q) => q.back - p.back);
  }
  frame(st, dt, hourAt) {
    if (!this.layer || this.layer.w !== st.W || this.layer.h !== st.H) { this.build(st); this.berth(st); } else if (Math.abs(st.t - this.shipsAt) > 1) this.berth(st);
    this.shipsAt = st.t; this.read(st, dt, hourAt);
    const { HZ, WL } = this, { W, t } = st, d = st.scene; st.env.glow = 0; this.bolt(st); st.cam = 0; st.begin(); d.img(this.back, 0, 0);
    this.ships.forEach((s, i) => { const y = s.y + 1 - s.a.h + Math.round(Math.sin(t * 0.7 + i * 2) * 0.6); if (!s.g) { d.img(s.a.d, s.x, y); return; } d.g.globalAlpha = 0.6; d.g.drawImage(s.g, s.x, y); d.g.globalAlpha = 1; });
    st.refl.img(d, 0, 0, { flip: WL + 0.5 }); this.gulls(d, t, W); st.end({ HZ, WL, ...this.lights(st.env.hour, W) });
  }
}

// ---------- Le monde en petit ----------
const LAT = [66, -50]; // du nord de l'Europe au cap Horn
const spot = (W, H) => (lon, lat) => [Math.round(((lon + 180) / 360) * W), Math.round(((LAT[0] - lat) / (LAT[0] - LAT[1])) * H)];
// Les terres, sans dégradé au bord : sea, land, coast, trois couleurs.
function world(g, W, H, sea, land, coast, low = null) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d', { willReadFrequently: true }), k = W / 360, v = H / (LAT[0] - LAT[1]);
  q.setTransform(1, 0, 0, v / k, 0, 0); q.fill(tilePath(shapes(false).rings, [-180, 180, -LAT[0], -LAT[1], 2], k, -180 * k, -LAT[0] * k, true));
  const im = q.getImageData(0, 0, W, H), on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && im.data[(y * W + x) * 4 + 3] > 120;
  R(g, 0, 0, W, H, sea);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (on(x, y)) R(g, x, y, 1, 1, on(x, y - 1) && on(x - 1, y) ? (low && !on(x, y + 1) ? low : land) : coast); else if (low && on(x, y - 1)) R(g, x, y, 1, 1, low); }
}
const SUNS = { eur: [2, 52], afr: [20, 2], moy: [50, 25], ias: [92, 12], aeo: [134, 8], ame: [-78, 14] }, ORDER = ['eur', 'afr', 'moy', 'ias', 'aeo', 'ame'];
function sunMap(g, W, H, seas) {
  world(g, W, H, '#0b1630', '#22385a', '#3a5780', '#08101f'); const at = spot(W, H), u = Math.max(5, Math.round(W / 34));
  for (let i = 0; i < 40; i++) R(g, (i * 97) % W, (i * 53) % H, 1, 1, '#2a3d63');
  seas.forEach(({ on }, i) => { if (!on) return; const [x, y] = at(...SUNS[ORDER[i]]), q = g.createRadialGradient(x, y, 1, x, y, u * 4.6); q.addColorStop(0, 'rgba(255,214,120,.95)'); q.addColorStop(0.4, 'rgba(255,170,70,.42)'); q.addColorStop(1, 'rgba(255,140,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - u * 5, y - u * 5, u * 10, u * 10); g.globalCompositeOperation = 'source-over'; });
  seas.forEach(({ on }, i) => {
    const [x, y] = at(...SUNS[ORDER[i]]), r = on ? Math.round(u * 0.8) : Math.round(u * 0.66);
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = Math.hypot(a, b); if (d > r + 0.3) continue; if (on) R(g, x + a, y + b, 1, 1, d > r - 1 ? '#f2b04a' : a + b < 0 ? '#fff6cf' : '#ffe08a'); else R(g, x + a, y + b, 1, 1, d > r - 1.1 ? '#b9c8e2' : '#16264a'); }
    if (on) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; for (let d = r + 2; d < r + 2 + u * 0.45; d++) R(g, Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1, '#ffd774'); }
  });
}
const CAPES = [[104, 1], [60, -22], [19, -37], [-20, -38], [-66, -49], [-110, -38], [-170, -24], [150, -43], [112, -30], [104, 1]]; // l'exemple, en pâle : trois caps, aucun canal
function tourMap(g, W, H, state, route, x) {
  world(g, W, H, '#ead9ae', '#c79d62', '#7a5632', '#dcc692'); const at = spot(W, H);
  for (let i = 1; i < 6; i++) { const X = Math.round((i / 6) * W); for (let y = 0; y < H; y += 3) R(g, X, y, 1, 1, 'rgba(122,86,50,.28)'); } for (let i = 1; i < 4; i++) { const Y = Math.round((i / 4) * H); for (let X = 0; X < W; X += 3) R(g, X, Y, 1, 1, 'rgba(122,86,50,.28)'); }
  const line = (pts, c, on, off, w = 1) => { let n = 0; for (let i = 1; i < pts.length; i++) { let [a, b] = pts[i - 1]; const [c1, d1] = pts[i]; let dl = c1 - a; if (Math.abs(dl) > 180) dl -= Math.sign(dl) * 360; const s = Math.max(1, Math.ceil((Math.abs(dl) * W) / 360 + (Math.abs(d1 - b) * H) / 116)); for (let k = 0; k < s; k++, n++) { if (n % (on + off) >= on) continue; const lon = ((((a + (dl * k) / s + 180) % 360) + 360) % 360) - 180, [X, Y] = at(lon, b + ((d1 - b) * k) / s); R(g, X, Y, w, w, c); } } };
  const full = x.done != null, legs = x.ship ? x.stops.slice(1).map((p, i) => route(x.stops[i], p)?.points).filter(Boolean) : [];
  line(CAPES, full ? '#b3261e' : 'rgba(160,50,36,.7)', full ? 5 : 2, full ? 2 : 3, full ? 2 : 1); legs.forEach((p) => line(p, '#b3261e', 5, 2, 2));
  for (const p of x.ship ? x.stops : []) { const [X, Y] = at(PORTS[p].lon, PORTS[p].lat); R(g, X - 2, Y - 2, 5, 5, '#fff8e6'); R(g, X - 1, Y - 1, 3, 3, '#b3261e'); }
  if (x.ship) { const e = PORTS[x.stops.at(-1)], [X, Y] = at(e.lon, e.lat), p = gameShip(state, x.ship, Math.round(W * 0.16), true); g.drawImage(p.d.a, Math.max(1, Math.min(W - p.w - 1, X - Math.round(p.w / 2))), Math.max(1, Y - p.h - 3)); }
  const cx = Math.round(W * 0.075), cy = Math.round(H * 0.77), r = Math.round(H * 0.13); // la rose des vents
  for (let i = 0; i < 4; i++) for (let d = 0; d < r; d++) { const w = Math.max(0, Math.round((1 - d / r) * r * 0.3)), [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; R(g, cx + dx * d - (dy ? w : 0), cy + dy * d - (dx ? w : 0), dy ? w : 1, dx ? w : 1, i ? '#7a5632' : '#b3261e'); R(g, cx + dx * d, cy + dy * d, dy ? w + 1 : 1, dx ? w + 1 : 1, i ? '#a57c48' : '#d8564a'); }
}

// ---------- La bagarre ----------
function fight(g, W, H, mine, rival, won) {
  const { canvas, g: f } = filmCanvas(); drawFilm(f, 'brawl', won ? 8 : 1.25, { variant: 'win', color: mine, rivalColor: rival });
  const [x, y, w] = won ? [100, 160, 330] : [110, 160, 360], k = H / W; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(canvas, x, Math.min(y, 336 - w * k), w, w * k, 0, 0, W, H);
}

/** L'image d'un exploit pour la compagnie c, dans un cadre qui la taille. */
export function stuntPicture(app, c, k) {
  const { state } = app, x = stuntState(state, c, k), fleet = shipsOf(state, c.id);
  if (k === 'photo') return sceneView(app, 'stunt-photo', [x.port, x.n, x.done, shipStyle(), c.color, ...fleet.map((s) => `${s.id}${s.port || ''}`)].join(), () => new PhotoScene(app, c)).cv;
  if (k === 'soleil') return stillPic(state, 'stunt-sun', x.seas.map((s) => (s.on || x.done != null ? 1 : 0)).join(''), (g, W, H) => sunMap(g, W, H, x.seas.map((s) => ({ on: s.on || x.done != null }))));
  if (k === 'tour') return stillPic(state, 'stunt-tour', `${x.done}|${x.ship?.id}|${x.stops}|${shipStyle()}`, (g, W, H) => tourMap(g, W, H, state, (a, b) => app.ctx.route(a, b), x));
  const foe = state.companies.find((o) => o.id !== c.id && !o.bankrupt && !o.absorbed);
  return stillPic(state, 'stunt-fight', `${x.done}|${c.color}|${foe?.color}`, (g, W, H) => fight(g, W, H, c.color, foe?.color || '#b8502a', x.done != null));
}

// ---------- Le quai des trophées ----------
// Le bord de votre quai, au premier plan de la page « Compagnie légendaire » (ui/roadlot.js) : le dallage où les dix trophées tiennent debout, et le
// mur de pierre dessous, où pendent leurs plaques.
/** Le quai des trophées, qui remplit son cadre. */
export const quayStone = (state) => stillPic(state, 'legend-quay', '', (g, W, H) => {
  const u = Math.max(1, Math.round(W / 487)), F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * u, y * u, w * u, h * u); }, w = Math.ceil(W / u), h = Math.ceil(H / u), top = 9;
  F(0, 0, w, top, '#b4ae9e'); F(0, 0, w, 1, '#8f8a7d'); for (let x = 0; x < w; x++) for (let y = 1; y < top - 2; y++) if (dice(x * 13 + y * 7) > 0.93) F(x, y, 2, 1, dice(x + y * 9) > 0.5 ? '#c6c0b0' : '#9f9989');
  for (let x = 11; x < w; x += 34) for (let y = 1; y < top - 2; y++) F(x - Math.round(y * 0.6), y, 1, 1, '#98927f'); // les joints des dalles, en fuite
  F(0, top - 2, w, 2, '#d3cdbd'); F(0, top, w, 1, '#5f5b52');
  for (let y = top + 1, r = 0; y < h; y += 11, r++) for (let x = -(r % 2) * 15; x < w; x += 30) { // le mur, pierre par pierre
    const k = dice(x * 3 + r * 31), c = k > 0.66 ? '#8f8b81' : k > 0.33 ? '#86827a' : '#7c7970';
    F(x, y, 29, 10, c); F(x, y, 29, 1, '#a19c90'); F(x, y + 9, 29, 1, '#6a675f'); F(x + 29, y, 1, 11, '#57544c'); F(x, y + 10, 30, 1, '#57544c');
    for (let i = 0; i < 5; i++) F(x + 2 + Math.floor(dice(x + i * 7 + r) * 24), y + 2 + Math.floor(dice(x * 5 + i + r * 3) * 6), 2, 1, i % 2 ? '#9a968b' : '#716e66');
  }
});
