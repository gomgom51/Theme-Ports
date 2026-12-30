// La mer vivante (choix du propriétaire, 2026-12-22) : l'image d'un navire en mer suit son voyage. À gauche s'éloigne la
// côte du port quitté, à droite vient celle du port d'arrivée, et entre les deux les caps que la route double (Gibraltar,
// Le Cap, l'Etna…). La pluie et les éclairs ne viennent que d'une vraie tempête sur le navire (weatherAt), les glaces et
// l'aurore que d'un passage du Nord-Est fermé. Les navires au loin sont ceux du jeu qui croisent tout près.
import { weatherAt } from '../sim/events.js';
import { iceOpen } from '../sim/ice.js';
import { skipOf } from '../sim/hurricanes.js';
import { haversineNm } from '../sim/routing.js';
import { hasCargo } from '../sim/core.js';
import { clamp01 } from './pixel.js';
import { shipStyle } from './pixelship.js';
import { artKey } from './futureships.js';
import { SHIP_ART } from './shipshapes.js';
import { wearOf } from './shipart.js';
import { Duo, F, lerp, nightAt, puffs, R, shipOf } from './livingstage.js';
import { SEAMARKS, paintMark, paintShore } from './harbourlooks.js';
import { rnd } from './pixmath.js';

const HULL = 4; // la rangée de vagues où flotte le navire, sur huit
const SPAN = { min: 80, max: 320, share: 0.12 }; // milles avant (et après) une côte où elle se voit
const NEAR = 160; // milles : un autre navire de la partie se voit à l'horizon

// Le dessin d'un navire de la partie (fenêtres comprises) à `len` pixels ; sans nom quand il est loin.
export function gameShip(state, ship, len, far = false, nameFrom) {
  const c = state.companies[ship.owner], age = (state.t - ship.builtT) / (24 * 365);
  return shipOf(artKey(ship.type, ship.gen, ship.opts, ship.look, ship.paint), {
    style: shipStyle(), len: Math.max(12, Math.round(len)), laden: hasCargo(ship), color: c.color, logo: c.logo, name: far ? '' : ship.name, nameFrom, seed: ship.id + ship.name,
    wear: Math.round(wearOf(ship.type, ship.condition, age) * 10) / 10, dmg: Math.round((100 - ship.condition) / 10) / 10,
  });
}
export const metres = (ship) => SHIP_ART[ship.type]?.L || 150;
// Le même, réduit si ses grues ou ses mâts dépassent `room` pixels de haut (le colis lourds sortait du cadre). Il garde son
// nom en style fin ; en gros pixels, la mer couvrirait le bas des lettres.
export function fittedShip(state, ship, len, room) {
  const s = gameShip(state, ship, len);
  return s.h > room ? gameShip(state, ship, (len * room) / s.h, false, shipStyle() === 'chunky' ? undefined : 120) : s;
}

// L'image en tête de la fiche d'un navire, en mer (ici) ou à son quai (livingharbour.js) : même finesse, même taille, même
// ligne d'eau, pour qu'il ne change pas d'allure en arrivant au port (choix du propriétaire, 2026-12-22).
export const sheetWant = () => (shipStyle() === 'chunky' ? 230 : 380); // largeur du dessin, en pixels
export const sheetLine = (H) => lerp(Math.round(H * 0.56) + 1, H + 6, (HULL / 7) ** 1.35);
export function sheetShip(state, ship, W, H) {
  const least = Math.min(shipStyle() === 'chunky' ? 141 : 190, W * 0.66); // assez long pour porter son nom
  return fittedShip(state, ship, Math.max(least, W * (0.44 + (metres(ship) / 400) * 0.36)), Math.floor(sheetLine(H)) - 1);
}

export class SeaScene {
  want = sheetWant;
  constructor(app, ship) { Object.assign(this, { app, ship, coasts: new Map(), seen: null, near: [], nearAt: -9, was: {} }); }

  // Les côtes du voyage, dans l'ordre : { nm : où la route passe au plus près, paint }.
  plan() {
    const { app, ship } = this, r = app.ctx.shipRoute(ship);
    if (!r || this.route === r) return;
    this.route = r; this.coasts.clear();
    const total = r.cum.at(-1), v = ship.voyage, list = [{ nm: 0, port: v.from }, { nm: total, port: v.to }];
    for (const m of SEAMARKS) {
      let best = Infinity, nm = 0;
      r.points.forEach(([lon, lat], i) => { // la route est faite de points serrés près des côtes
        const [a, b] = i ? r.points[i - 1] : [lon, lat], n = Math.max(1, Math.ceil((r.cum[i] - (i ? r.cum[i - 1] : 0)) / 40));
        for (let j = 1; j <= n; j++) { const d = haversineNm(a + (lon - a) * (j / n), b + (lat - b) * (j / n), m.at[0], m.at[1]); if (d < best) { best = d; nm = i ? r.cum[i - 1] + (r.cum[i] - r.cum[i - 1]) * (j / n) : 0; } }
      });
      if (best <= m.nm) list.push({ nm, mark: m });
    }
    this.list = list; this.span = Math.max(SPAN.min, Math.min(SPAN.max, total * SPAN.share));
  }
  coast(st, c, HZ, k) {
    const key = c.port || c.mark.at.join();
    let d = this.coasts.get(key);
    if (!d || d.w !== st.W || d.h !== st.H) {
      d = new Duo(st.W, st.H);
      if (c.port) paintShore(d, HZ, c.port, Math.round(st.W * 0.5), k, k * 1.25, true); else paintMark(d, HZ, c.mark, Math.round(st.W * 0.5), k);
      this.coasts.set(key, d);
    }
    return d;
  }
  // Ce que dit la partie : position, temps, glaces, navires proches ; adouci d'une image à l'autre.
  read(st, dt, hourAt) {
    const { app, ship, was } = this, { state, ctx } = app;
    if (ship.status !== 'sea' || !ship.voyage) return false;
    const pos = ctx.shipPosition(ship);
    if (!pos) return false;
    this.plan();
    const soft = (k, v, speed = 1.6) => (was[k] = was[k] == null || !dt ? v : was[k] + (v - was[k]) * Math.min(1, dt * speed));
    const w = weatherAt(state, pos.lon, pos.lat, skipOf(ship)), storm = clamp01((w.force - 5) / 5);
    const open = clamp01(Math.min(ship.voyage.progress, this.route.cum.at(-1) - ship.voyage.progress) / 400); // le large
    const drift = rnd(Math.floor(pos.lon / 7) * 57 + Math.floor(pos.lat / 7)); // un ciel par coin de mer
    const cold = Math.abs(pos.lat) > 62, shut = cold && pos.lat > 0 && !iceOpen(state, 'nsr');
    this.nm = soft('nm', ship.voyage.progress, 3);
    if (Math.abs(this.nm - ship.voyage.progress) > 900) this.nm = was.nm = ship.voyage.progress;
    this.storm = soft('storm', storm); this.ice = soft('ice', shut ? 1 : 0); this.lat = pos.lat;
    const cover = soft('cover', lerp(0.12 + drift * 0.5, 1, storm)), swell = soft('swell', lerp(0.6 + open * (1.2 + drift * 2.6), 15, storm)) * (1 - this.ice * 0.8);
    Object.assign(st.env, { hour: hourAt(pos.lon, pos.lat, state.t), cover, swell: swell * Math.min(1, st.H / 150), wind: 0.2 + drift * 0.3 + this.storm * 0.6, rain: this.storm > 0.15 ? this.storm : 0, fog: 0.03, gloom: this.storm * 0.5 * (1 - 0.65 * nightAt(hourAt(pos.lon, pos.lat, state.t))), aurora: shut ? 1 : 0, snow: 0, white: this.ice > 0.5 ? 1 : 0, wave: 0.6, band: HULL - 1 });
    if (st.t - this.nearAt > 2 || st.t < this.nearAt) {
      this.nearAt = st.t;
      this.near = state.ships.filter((s) => s !== ship && s.status === 'sea' && s.voyage).map((s) => { const p = ctx.shipPosition(s); return p && { s, d: haversineNm(p.lon, p.lat, pos.lon, pos.lat), east: Math.sign(((p.lon - pos.lon + 540) % 360) - 180) || 1 }; })
        .filter((o) => o && o.d < NEAR).sort((a, b) => a.d - b.d).slice(0, 3);
    }
    return true;
  }
  frame(st, dt, hourAt) {
    if (!this.read(st, dt, hourAt)) return;
    const { W, H, t, env } = st, d = st.scene, k = Math.min(1, H / 150), HZ = Math.round(H * 0.56), { storm } = this;
    st.cam = (t * 9) % 4000;
    const bolt = rnd(Math.floor(t * 1.4)) > 0.62 ? Math.exp(-((t * 1.4) % 1) * 7) * (Math.floor(t * 20) % 3 ? 1 : 0.4) : 0;
    env.flash = storm > 0.6 ? bolt * 0.5 : 0;
    const n = nightAt(env.hour), lit = clamp01(n + env.rain * 0.45 + env.cover * 0.15 + storm * 0.4);
    env.glow = lit;
    st.begin();
    // Les côtes glissent : l'une part à gauche, la suivante entre à droite. La mer sans côte reste libre à l'horizon.
    let shore = 1;
    for (const c of this.list) {
      const x = Math.round(((c.nm - this.nm) / this.span) * (W + 30));
      shore = Math.min(shore, Math.abs(x) / W);
      if (Math.abs(x) < W) d.img(this.coast(st, c, HZ, k), x, 0);
    }
    this.near.forEach((o, i) => {
      const len = Math.max(14, metres(o.s) * 0.22 * k), s = gameShip(this.app.state, o.s, len, true), x = Math.round(W * (0.5 + o.east * (0.16 + 0.3 * (o.d / NEAR)) + (i - 1) * 0.1) - s.w / 2 + Math.sin(t * 0.05 + i) * 6), y = HZ + 2 - s.h;
      d.g.globalAlpha = 0.76; d.img(s.d, x, y); d.g.globalAlpha = 1;
    });
    if (this.ice > 0.02) for (let i = 0; i < 26; i++) { const deep = R(i * 3), y = HZ + 2 + deep ** 1.4 * (H - HZ), w = (4 + R(i) * 16) * (0.4 + deep), x = ((R(i * 7) * (W + 60) - t * (2 + deep * 7)) % (W + 60) + W + 60) % (W + 60) - 30; if (R(i * 11) < this.ice) { F(d, x, y, w, 1 + deep * 2, '#eaf2f8', 0.7 + deep * 0.3); F(d, x + 1, y + 1 + deep * 2, w - 1, 1, '#9db8cc', 0.7 + deep * 0.3); } }
    this.hull(st, d, HZ, k, lit);
    // Au large par beau temps chaud : des dauphins, de temps en temps. Près des côtes : des mouettes.
    const calm = env.swell < 6 && Math.abs(this.lat) < 48;
    if (calm && shore > 0.7 && n < 0.5 && Math.floor(t / 24) % 3 === 1) this.dolphins(d, t, HZ, H, k);
    if (n < 0.6 && storm < 0.3 && shore < 0.8) for (let j = 0; j < 5; j++) { const X = this.sx + 20 * k + j * 31 * k + Math.sin(t * 0.4 + j * 2) * 26 * k, Y = this.y0 - 6 * k + Math.sin(t * 0.7 + j * 1.7) * 7 * k - (j % 3) * 5 * k, f = Math.sin(t * 6 + j) > 0 ? 1 : 0; F(d, X, Y, 2, 1, '#f4f4ee'); F(d, X - 2, Y - f, 2, 1, '#eceee9'); F(d, X + 2, Y - f, 2, 1, '#d8dcd8'); }
    const h = env.hour, up = clamp01((h - 5.6) / 14.2), moonQ = ((h + 5) % 24) / 11;
    const sun = h > 5.4 && h < 20.3 ? [W * (0.1 + 0.74 * up), HZ + 7 * k - Math.sin(up * Math.PI) * HZ * 0.86, 10 * k] : [0, 0, 0];
    const moon = h > 20 || h < 5.2 ? [W * (0.92 - 0.5 * moonQ), HZ * 0.62 - Math.sin(clamp01(moonQ) * Math.PI) * HZ * 0.4, 7 * k] : [0, 0, 0];
    st.end({ HZ, WL: H, sun, moon });
  }
  // Le navire monte et penche avec la houle ; la mer passe devant sa coque.
  hull(st, d, HZ, k, lit) {
    const { W, H, t, env } = st, { ship } = this, s = sheetShip(this.app.state, ship, W, H);
    const wave = (x) => { const f = HULL, X = x + Math.round(st.cam); return (Math.sin(X * (0.034 - f * 0.0022) + t * (1.15 + f * 0.06) + f * 2.1) * 0.62 + Math.sin(X * (0.071 - f * 0.004) - t * (0.8 + f * 0.05) + f * 4.7) * 0.28 + Math.sin(X * 0.013 + t * 0.5 + f) * 0.35) * env.swell * (0.12 + (f / 7) * 0.95); };
    const yb = sheetLine(H), sx = Math.round(W * 0.5 - s.w * 0.5), rise = (wave(sx + s.w * 0.2) + wave(sx + s.w * 0.5) + wave(sx + s.w * 0.8)) / 3;
    const steep = 0.14 * Math.min(1, 150 / s.w), tilt = Math.max(-steep, Math.min(steep, ((wave(sx + s.w * 0.85) - wave(sx + s.w * 0.15)) / (s.w * 0.7)) * 0.8)), y0 = Math.round(yb + rise * 0.8 + 1 + Math.min(3, env.swell * 0.3) - s.h), lean = (x) => Math.round((x - s.w / 2) * tilt);
    this.sx = sx; this.y0 = y0;
    let from = 0, cur = null; // penché par tranches entières : les pixels restent carrés
    for (let x = 0; x <= s.w; x++) { const o = x < s.w ? lean(x) : null; if (o !== cur) { if (cur !== null) d.img(s.d, sx + from, y0 + cur, { sx: from, sw: x - from }); from = x; cur = o; } }
    if (s.fun) puffs(d, sx + s.fun[0], y0 + s.fun[1] + lean(s.fun[0]), t, { n: 11, dx: -(24 + env.wind * 52) * k, dy: -(20 - env.wind * 13) * k, r1: 6 * k, seed: 2 });
    const bowX = sx + s.bow - 4 * k, bowY = y0 + s.h - 3 + lean(s.bow), dip = Math.max(0, tilt * 9 + env.swell * 0.05 - 0.1);
    for (let j = 0; j < 12 + dip * 60; j++) { const q = (t * 1.6 + rnd(j * 3)) % 1, sp = 0.4 + rnd(j * 5 + 1); F(d, bowX + (rnd(j) - 0.35) * 14 * k * (1 + q * (1 + dip)) * sp, bowY - Math.sin(q * Math.PI) * (3 + dip * 26) * k * sp, rnd(j * 9) > 0.7 ? 2 : 1, 1, '#eef5f6'); }
    if (lit > 0.05) {
      const [tx, ty] = s.top;
      st.light(sx + tx, y0 + ty + 2 + lean(tx), 34 * k + 6, [0.46 * lit, 0.37 * lit, 0.22 * lit], 1); // la passerelle
      st.light(sx + s.bow - 8 * k, y0 + s.h * 0.35 + lean(s.bow), 20 * k + 3, [0.75 * lit, 0.75 * lit, 0.68 * lit], 1); // le feu de l'étrave
      st.light(sx + s.stern, y0 + s.h * 0.6 + lean(s.stern), 9 * k + 2, [0.5 * lit, 0.08 * lit, 0.05 * lit], 1);
    }
  }
  dolphins(d, t, HZ, H, k) {
    for (let j = 0; j < 4; j++) {
      const q = (t * 0.42 + j * 0.19) % 1.7;
      if (q > 1) continue;
      const X = d.w * 0.8 + j * 12 * k + q * 24 * k, Y = HZ + (H - HZ) * (0.5 + (j % 2) * 0.16) - Math.sin(q * Math.PI) * 14 * k, sl = Math.cos(q * Math.PI);
      for (let z = -5; z <= 5; z++) { const y = Y - z * sl * 0.7 + z * z * 0.05, th = Math.abs(z) > 3 ? 1 : 2; F(d, X + z, y, 1, th, '#4d6474'); if (th > 1) F(d, X + z, y + 2, 1, 1, '#c9d6da'); }
      F(d, X - 1, Y - 2, 2, 2, '#3f5463');
    }
  }
}