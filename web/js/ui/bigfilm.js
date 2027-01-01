// Le grand écran (choix du propriétaire 2026-12-22 : « I would love to see the big picture for our endings, and a few selected
// events ») : des films en pixels trois fois plus fins (600 × 336), la caméra qui bouge, la mer en plusieurs plans, le navire
// dans son dessin fin. Ici, la boîte à outils ; les films : bigendings.js (fins de partie), bigevents.js (événements), bigsmall.js (petites scènes).
import { hash, clamp01, ease, rgb, BAYER, R, puff, W, H } from './pixel.js';
import { shipLayer } from './pixelship.js';
import { SHIP_ART } from './shipshapes.js';
import { artOf } from './futureships.js';
import { logoMask } from './officepx.js';
import { isLightColor } from './logos.js';
import { mixc } from './fireart.js';

export const GW = 600, GH = 336;
export const smooth = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };
export const span = (t, a, b) => clamp01((t - a) / (b - a)); // 0 avant a, 1 après b
// Ce qui se peint une fois et se repose à chaque image : ciels, lueurs, nuages, quais, navires. Un film en garde 2 à 17 Mo ; les
// 76 films à la suite en laissaient 220 (revue de la vitesse, 2026-12-29). Au-delà de KEPT.mb, ce qui n'a pas
// servi depuis KEPT.idle secondes s'en va (letGo, une fois par seconde dans main.js) et se repeint au besoin.
const KEPT = { mb: 48, idle: 30 };
const mem = new Map(); // clé → { v, at : la dernière seconde où il a servi }
let clock = 0, until = Infinity, made = 0;
const LATER = {}; // lancé par keep : la suite du décor attend l'image suivante
export const keep = (k, f) => {
  let e = mem.get(k);
  if (!e) {
    if (made && performance.now() > until) throw LATER;
    mem.set(k, e = { v: f() });
    made++;
  }
  e.at = clock;
  return e.v;
};
// La première image d'un film peint tout son décor : jusqu'à 0,2 s où rien ne bougeait (tempête, incendie, saisie). rehearse(paint)
// la peint par morceaux, quelques ms à la fois : on la rappelle à chaque image jusqu'à ce qu'elle rende vrai, puis le film commence.
const SLICE = 8; // ms ; un morceau commencé se finit, et chaque appel en peint au moins un (sinon il n'avancerait jamais)
export function rehearse(paint) {
  until = performance.now() + SLICE;
  made = 0;
  try { paint(); } catch (e) { if (e === LATER) { stage = null; return false; } } finally { until = Infinity; } // la toile laissée en plan est à refaire
  return true; // une vraie erreur se verra quand le film se dessinera
}
export function letGo() {
  clock++;
  let mb = 0;
  for (const { v } of mem.values()) if (v?.getContext) mb += v.width * v.height * 4e-6;
  if (mb > KEPT.mb) for (const [k, e] of mem) if (clock - e.at > KEPT.idle) mem.delete(k);
}
export function sheet(w, h, f) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; f(g, c.width, c.height); return c; }
const bay = (x, y) => (BAYER[((y & 3) << 2) + (x & 3)] + 0.5) / 16;

// Le capitaine du film en cours, celui que le joueur a choisi : la rousse ou le vieux loup de mer, la couleur de son foulard, et l'heure du
// film pour ses cheveux. Ce qui joue un film le donne (`o.captain`, fait par skipperOf) ; captain() le lit (ui/bigcast.js).
export const skipper = { her: false, color: null, t: 0, at: null }; // at : où il vient d'être dessiné de face, pour que eyes() (bigcast.js) lui garde ses yeux de couleur
export const skipperOf = (c) => ({ her: /^her/.test(c?.mood || ''), color: c?.color });
// Un grand film : peint sur sa toile de 600 × 336, posé dans le cadre qui l'affiche quelle que soit sa finesse.
let stage = null;
export const bigFilm = (paint) => (g, t, o) => {
  stage ||= sheet(GW, GH, () => {});
  const b = stage.getContext('2d'); skipper.her = !!o?.captain?.her; skipper.color = o?.captain?.color || o?.color; skipper.t = Math.max(0, t); skipper.at = null;
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = false;
  paint(b, Math.max(0, t), o || {}); // un lecteur peut démarrer un rien avant 0
  const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(stage, 0, 0, W, H); g.imageSmoothingEnabled = was;
};

// ---------- Ciels, lumières ----------
// Dégradé tramé (4 × 4), rendu une fois.
export const grad = (cols, w, h, pow = 1) => keep(`g${cols}|${w}|${h}|${pow}`, () => sheet(w, h, (g) => {
  const C = cols.map(rgb), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) { const f = Math.pow(y / Math.max(1, h - 1), pow) * (C.length - 1), i = Math.min(C.length - 2, Math.floor(f)); for (let x = 0; x < w; x++) { const c = f - i > bay(x, y) ? C[i + 1] : C[i], o = (y * w + x) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; } }
  g.putImageData(img, 0, 0);
}));
// Une lueur en ellipse, en paliers tramés, dessinée une fois à sa taille ; shine la pose par addition.
const glowOf = (c, rx, ry) => keep(`l${c}|${rx}|${ry}`, () => sheet(rx * 2, ry * 2, (g, w, h) => {
  const [r, v, b] = rgb(c), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = Math.hypot((x - rx + 0.5) / rx, (y - ry + 0.5) / ry); if (q >= 1) continue; const a = Math.floor((1 - q) ** 2 * 9 + bay(x, y)) / 9, o = (y * w + x) * 4; img.data[o] = r; img.data[o + 1] = v; img.data[o + 2] = b; img.data[o + 3] = a * 255; }
  g.putImageData(img, 0, 0);
}));
export function shine(g, x, y, rx, ry, c, a, op = 'lighter') {
  if (a <= 0.01) return;
  g.save(); g.globalCompositeOperation = op; g.globalAlpha = Math.min(1, a); g.drawImage(glowOf(c, Math.round(rx), Math.round(ry)), Math.round(x - rx), Math.round(y - ry)); g.restore();
}
export function orb(g, x, y, r, c, edge = null) { // disque de pixels, bord d'une autre teinte
  x = Math.round(x); y = Math.round(y);
  for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.6)); if (edge) R(g, x - w, y + j, 2 * w + 1, 1, edge); const v = edge ? w - 1 - (Math.abs(j) > r - 2 ? 2 : 0) : w; if (v > 0) R(g, x - v, y + j, 2 * v + 1, 1, c); }
}
export function starry(g, t, n, w, h, x0 = 0, y0 = 0) {
  for (let i = 0; i < n; i++) { if ((hash(i, 3) + Math.floor(t * 1.7)) % 11 === 0) continue; const s = i % 19 ? 1 : 2; R(g, x0 + hash(i, 1) % w, y0 + hash(i, 2) % h, s, s, i % 6 ? ['#5b648c', '#8f9ac0', '#c9d3ea'][i % 3] : '#fff3c4'); }
}
// Un banc de nuages en volume : des boules éclairées d'un côté, en quatre teintes tramées, la base qui se dissout.
// pal : [lumière, corps, ombre, ventre] ; below : éclairé par-dessous (couchant).
export const bank = (seed, w, h, pal, { n = 26, below = false } = {}) => keep(`b${seed}|${w}|${h}|${pal}|${below}`, () => sheet(w, h, (g) => {
  const B = [], C = pal.map(rgb), base = h * 0.8, L = below ? [0.35, 0.75, 0.55] : [0.4, -0.72, 0.56], mounds = 2 + hash(seed, 3) % 3;
  for (let i = 0; i < n * 1.6; i++) {
    const u = (hash(i, seed) % 1000) / 1000, e = Math.sin(u * Math.PI) ** 0.7, m = 0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * mounds + seed)), r = h * (0.09 + 0.2 * e * m * ((hash(i, seed + 2) % 100) / 140 + 0.45));
    B.push([w * 0.08 + u * w * 0.84, base - r * 0.7 - ((hash(i, seed + 1) % 100) / 100) * h * 0.46 * e * m, r]);
  }
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let z = -1, l = 0;
    for (const [bx, by, r] of B) { const dx = (x - bx) / (r * 1.25), dy = (y - by) / r, q = dx * dx + dy * dy; if (q >= 1) continue; const zz = Math.sqrt(1 - q) * r; if (zz > z) { z = zz; l = dx * L[0] + dy * L[1] + Math.sqrt(1 - q) * L[2]; } }
    const d = bay(x, y), low = (y - base + h * 0.16) / (h * 0.2); if (z < 0 || low > 0.3 + d) continue;
    const tone = (below ? 0.2 : 0.12) + (0.75 - l) * 1.5 + (below ? (1 - y / base) * 1.3 : (y / base) * 1.1 - 0.35), c = C[Math.max(0, Math.min(3, Math.floor(tone + d)))], o = (y * w + x) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}));

// ---------- La mer ----------
// La houle, un plan : crête en somme de sinus, colonnes de 2 px, écume ; light : { x, reach, k, c, hot } une lumière posée dessus.
export function swell(g, t, y0, { amp = 6, len = 60, sp = 0.9, body, top, crest, light = null, seed = 1, foam = 0.3, deep = 60, x0 = -12, x1 = GW + 12, shape = null, step = 2 }) {
  const c = light?.c || '#ff9a3a', hot = light?.hot || '#ffd9a0', warm = keep(`w${top}${c}`, () => mixc(top, c, 0.62)), mid = keep(`m${top}${body}`, () => mixc(top, body, 0.5));
  for (let x = x0; x < x1; x += step) {
    const a = shape ? shape(x) : Math.sin(x / len + t * sp + seed) * 0.6 + Math.sin(x / (len * 0.43) - t * sp * 1.4 + seed * 2.1) * 0.27 + Math.sin(x / (len * 0.19) + t * sp * 2.2 + seed) * 0.13;
    const y = Math.round(y0 - a * amp), near = light ? Math.max(0, 1 - Math.abs(x - light.x) / light.reach) * light.k : 0, b = bay((x >> 1) + 64, y), lip = 2 + Math.round(Math.max(0, a) * 4);
    g.fillStyle = body; g.fillRect(x, y, step, deep);
    g.fillStyle = near > 0.3 + b * 0.3 ? warm : top; g.fillRect(x, y, step, lip); g.fillStyle = mid; g.fillRect(x, y + lip, step, 3);
    if (a > 1 - foam) { g.fillStyle = near > 0.3 ? hot : crest; g.fillRect(x, y - 1, step, 1); }
    if (near > 0.12) for (let k = 0; k < 4; k++) { const h = hash((x >> 2) + 9 + k * 77, Math.floor(t * 7 + k * 1.7) + seed * 13); if ((h % 100) / 100 < near * 0.5) { g.fillStyle = h % 3 ? c : hot; g.fillRect(x - 2, y + 5 + (h >>> 8) % 22, 4 + (h >>> 5) % 6, 1); } }
  }
}
// Une eau calme (port, fleuve) : dégradé tramé et petites rides qui défilent, plus longues vers nous.
export function calm(g, t, y0, y1, cols, ripple, n = 120) {
  g.drawImage(grad(cols, GW, y1 - y0), 0, y0);
  for (let i = 0; i < n; i++) { const k = ((hash(i, 21) % 1000) / 1000) ** 1.4, y = y0 + 1 + k * (y1 - y0 - 2), w = 3 + (hash(i, 23) % 9) * (0.6 + k * 2), x = ((hash(i, 22) % (GW + 80)) + t * (3 + k * 9) * (i % 2 ? 1 : -0.6) + 9e3) % (GW + 80) - 40; R(g, x, y, w, 1, ripple[i % ripple.length]); }
}
// Le chemin de lumière d'un astre ou d'une lampe : des éclats qui s'élargissent vers nous.
export function path(g, t, x, y0, y1, w0, w1, cols, dens = 0.6, seed = 0) {
  for (let y = Math.round(y0); y < y1; y++) {
    const k = (y - y0) / Math.max(1, y1 - y0), half = w0 + (w1 - w0) * k, F = Math.floor(t * 5 + y * 0.6);
    for (let n = 0; n < 4; n++) { const h = hash(y * 7 + n + seed * 991, F); if ((h % 100) / 100 > dens * (1 - k * 0.45)) continue; const u = ((h >>> 7) % 200) / 100 - 1, w = 2 + (h >>> 15) % (3 + Math.round(k * 9)); R(g, x + u * Math.abs(u) ** 0.3 * half - w / 2, y, w, 1, cols[Math.min(cols.length - 1, Math.floor(Math.abs(u) * cols.length))]); }
  }
}
// Le reflet : l'image au-dessus de wl, retournée ligne à ligne dans l'eau, hachée par les rides. À appeler avant le premier plan.
let still = null; // copie de ce qui se reflète : lire le canvas ligne à ligne pendant qu'on y peint le recopierait en entier à chaque ligne
export function mirror(g, t, wl, y1, { a = 0.5, squash = 1, amp = 1, x0 = 0, x1 = GW, skip = 6 } = {}) {
  const c = g.canvas, w = x1 - x0, n = Math.min(wl, Math.ceil((y1 - wl) * squash) + 1);
  if (n < 1 || w < 1) return;
  still ||= document.createElement('canvas');
  if (still.width < w || still.height < n) { still.width = Math.max(still.width, Math.ceil(w)); still.height = Math.max(still.height, n); }
  const q = still.getContext('2d'); q.imageSmoothingEnabled = false;
  q.clearRect(0, 0, still.width, still.height); q.drawImage(c, x0, wl - n, w, n, 0, 0, w, n);
  g.save();
  for (let y = wl; y < y1; y++) {
    const k = y - wl, sy = Math.round(wl - 1 - k * squash); if (sy < 0) break;
    if (hash(y, Math.floor(t * 4 + y * 0.31)) % skip === 0) continue;
    const off = Math.round(Math.sin(y * 0.55 + t * 2.6) * (0.8 + k * 0.05) * amp + Math.sin(y * 0.21 - t * 1.7) * k * 0.03 * amp);
    g.globalAlpha = a * (1 - k / (y1 - wl) * 0.75);
    g.drawImage(still, 0, sy - wl + n, w, 1, x0 + off, y, w, 1);
  }
  g.restore();
}

// ---------- Navires ----------
const M = (type) => artOf(type)?.L || SHIP_ART[type]?.L || 180;
const stand = (o, i) => o.ships?.[i] || (i === 0 && o.ship) || { type: ['pc_panamax', 'vraquier_supramax', 'petrolier_mr', 'feeder'][i % 4], art: ['pc_panamax', 'vraquier_supramax', 'petrolier_mr', 'feeder'][i % 4], name: '', wear: 0.1, dmg: 0, laden: true, seed: `s${i}` };
// Le i-ème navire du film, longueur demandée (un caboteur reste plus court qu'un géant). Repères : bow = étrave à la flottaison.
// Le navire de la partie (o.ship) garde sa charge du moment ; ceux d'une fin de partie sont montrés chargés.
export function vessel(o, i, len, { name = true, laden = null, color = null, wear = null, ship = null, fit = true } = {}) {
  const s = ship || stand(o, i); laden ??= s === o.ship ? s.laden ?? true : true;
  const type = s.art || s.type, L = fit ? Math.round(len * Math.min(1, Math.max(0.55, 0.45 + M(type) / 420))) : len;
  const lay = shipLayer(type, { style: 'fine', len: L, color: color || o.color || s.color || '#c0392b', logo: s.logo || o.logo, name: name ? s.name || '' : '', wear: wear ?? s.wear ?? 0.1, dmg: s.dmg ?? 0, laden, seed: s.seed ?? type });
  const S = lay.S, n = S.bowX - S.sternX;
  return { img: lay.canvas, len: n, ox: lay.x0 - S.bowX, oy: lay.y0 - S.WL, key: `${type}|${L}|${color || o.color}|${wear ?? s.wear}|${laden}|${s.seed ?? type}|${name}`,
    x: (f) => -n * (1 - f), deck: (f) => S.deckAt(f) - S.WL, top: lay.y0 - S.WL, funnel: S.funnelTop ? [S.funnelTop[0] - S.bowX, S.funnelTop[1] - S.WL] : null,
    bridge: S.bridge ? { x: (S.bridge.x1 + S.bridge.x2) / 2 - S.bowX, y: S.bridge.top - S.WL, x1: S.bridge.x1 - S.bowX, x2: S.bridge.x2 - S.bowX } : null };
}
// Une image teintée, gardée : op 'multiply' (nuit, ombre), 'source-atop' (silhouette), 'screen' (brume, lointain).
export const tint = (img, key, c, a, op = 'multiply') => keep(`t${key}|${c}|${a}|${op}`, () => sheet(img.width, img.height, (g, w, h) => { g.drawImage(img, 0, 0); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); }));
// Un liseré de lumière sur le bord haut (et côté lumière) d'une image : contre-jour du couchant.
export const rim = (img, key, c, side = 1) => keep(`r${key}|${c}|${side}`, () => sheet(img.width, img.height, (g, w, h) => {
  g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h), a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d.data[(y * w + x) * 4 + 3]), [r, v, b] = rgb(c), out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a(x, y) && (!a(x, y - 1) || !a(x + side, y))) out.push((y * w + x) * 4);
  for (const o of out) { d.data[o] = r; d.data[o + 1] = v; d.data[o + 2] = b; } g.putImageData(d, 0, 0);
}));
// Tourne un dessin d'un angle a autour de son point (px, py), posé en (x, y) : trois glissements (rangées, colonnes, rangées) au
// pixel entier, donc un dessin qui bascule d'un bloc, sans trou, sans pixel doublé et sans déformation.
let turnA = null, turnB = null;
function turned(g, img, px, py, a, x, y) {
  const w = img.width, h = img.height, k = Math.tan(a / 2), s = Math.sin(a), m = Math.ceil(Math.abs(k) * Math.max(py, h - py)) + 1, W = w + 2 * m, d = Math.ceil(Math.abs(s) * (Math.max(px, w - px) + m)) + 1, H = h + 2 * d;
  const blank = (c) => { c ||= sheet(1, 1, () => {}); if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); } const q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.clearRect(0, 0, W, H); return [c, q]; };
  const runs = (n, off, put) => { let i0 = 0, d0 = off(0); for (let i = 1; i <= n; i++) { const e = i < n ? off(i) : null; if (e !== d0) { put(i0, i - i0, d0); i0 = i; d0 = e; } } };
  const [A, qa] = blank(turnA), [B, qb] = blank(turnB); turnA = A; turnB = B;
  runs(h, (i) => Math.round(-k * (i - py)), (i, n, e) => qa.drawImage(img, 0, i, w, n, m + e, i, w, n));
  runs(W, (i) => Math.round(s * (i - px - m)), (i, n, e) => qb.drawImage(A, i, 0, n, h, i, d + e, n, h));
  runs(H, (i) => Math.round(-k * (i - py - d)), (i, n, e) => g.drawImage(B, 0, i, W, n, x - px - m + e, y - py - d + i, W, n));
}
// Où tombe un point du navire (x depuis l'étrave, y depuis la flottaison) quand sail le fait basculer (turn).
export const onHull = (v, bx, wl, pitch) => { const c = Math.cos(pitch), s = Math.sin(pitch), m = v.len / 2; return (x, y) => [bx - m + (x + m) * c - y * s, wl + (x + m) * s + y * c]; };
// Pose le navire (étrave à la flottaison en bx, wl) ; pitch : pente, qui décale les colonnes (bon pour un léger tangage) ; turn : le
// navire bascule vraiment, d'un bloc, autour de son milieu (forte pente ; ses points : onHull) ; flip : cap à gauche.
export function sail(g, v, bx, wl, { img = v.img, pitch = 0, turn = false, flip = false } = {}) {
  bx = Math.round(bx); wl = Math.round(wl); const tn = Math.tan(pitch);
  if (flip) { g.save(); g.translate(bx, 0); g.scale(-1, 1); g.translate(-bx, 0); }
  if (!tn) g.drawImage(img, bx + v.ox, wl + v.oy);
  else if (turn) { const m = Math.round(v.len / 2); turned(g, img, -v.ox - m, -v.oy, pitch, bx - m, wl); }
  else { let c0 = 0, d0 = null; for (let c = 0; c <= img.width; c++) { const d = c < img.width ? Math.round(tn * (c + v.ox + v.len / 2)) : null; if (d !== d0) { if (d0 !== null) g.drawImage(img, c0, 0, c - c0, img.height, bx + v.ox + c0, wl + v.oy + d0, c - c0, img.height); c0 = c; d0 = d; } } }
  if (flip) g.restore();
}
// L'écume le long de la coque et la moustache d'étrave d'un navire en route.
export function foam(g, t, bx, wl, len, c = '#d5e2f0', k = 1) {
  for (let i = 0; i < 40 * k; i++) { const q = (t * 0.9 + i / (40 * k)) % 1; R(g, bx + 6 - q * 34 - i % 5, wl + 3 - Math.sin(q * Math.PI) * (4 + i % 5) * k, 2, 1, c); }
  for (let i = 0; i < len / 5; i++) if (hash(i, Math.floor(t * 6)) % 3) R(g, bx - 24 - i * 5 - (t * 30) % 5, wl + 1 + i % 2, 3, 1, c);
  for (let i = 0; i < 26 * k; i++) { const q = i / (26 * k); if (hash(i, Math.floor(t * 7)) % 3) R(g, bx - len - q * 70, wl + 1 + (i % 4), 5 - q * 3, 1, c); }
}

// ---------- Gens ----------
// Un morceau de personnage, en unités de s depuis ses pieds (x, y : entiers). Il descend jusqu'au début du suivant : aux tailles qui ne
// tombent pas rond, l'arrondi laissait un trait de décor en travers du cou ou de la casquette.
export const block = (g, x, y, s, a, b, w, h, c) => { const top = Math.round(y + b * s); R(g, x + a * s, top, w * s, Math.max(h * s, Math.round(y + (b + h) * s) - top), c); };
export const SKINS = ['#e8b98f', '#a86f4c', '#f0c8a0', '#8d5a3b', '#c68a5e', '#e0aa80'];
export const dark = (c, k = 0.7) => keep(`d${c}${k}`, () => mixc(c, '#0c0a14', 1 - k));
export const lite = (c, k = 0.3) => keep(`h${c}${k}`, () => mixc(c, '#fff4dc', k));
export function limb(g, x0, y0, x1, y1, w, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - w / 2), Math.round(y0 + (y1 - y0) * i / n - w / 2), w, w); }
// Au-dessus de FINE pixels par unité, chacun a son visage et ses habits, en demi-blocs posés sur les gros (choix du propriétaire, 2026-12-30 :
// « rework most of the characters this way ») ; plus petit, les blocs seuls. P : (x, y, l, h, couleur) en unités de s, l'axe du corps à 0,5.
export const FINE = 2.4, CROWN = ['#f0ece0', '#1a2440', '#f2cf4a'];
const INK = '#14161c', IRIS = '#2c1c18';
// La casquette d'officier : la coiffe qui déborde, le bandeau et son galon ; de face, l'écusson et la visière vernie. tall : une coiffe plus haute (ce qu'il cache dessous).
export function officerCap(P, { crown: [W, N, G] = CROWN, back = false, tall = 0 } = {}) {
  P(-2.4, -26 - tall, 5.8, 0.6, W); P(-3.6, -25.5 - tall, 8.2, 1.4 + tall, W); if (tall) P(-3.6, -25.5 - tall, 1.4, tall, dark(W, 0.84)); P(-3, -24.2, 7, 0.4, dark(W, 0.72)); P(-3.6, -25.5, 1.4, 1.4, dark(W, 0.84)); P(2.6, -25.5 - tall, 1.2, 0.6, lite(W, 0.6));
  P(-2.6, -23.9, 6.2, 1.2, N); P(-2.6, -23.2, 6.2, 0.4, dark(G, 0.8)); if (back) { P(-2.6, -22.8, 6.2, 0.5, dark(N, 0.7)); return; }
  P(-0.1, -25.2, 1.2, 1.6, G); P(-0.1, -25.2, 0.6, 0.6, lite(G, 0.6)); P(0.3, -23.9, 0.8, 0.4, dark(G, 0.62)); P(-3, -22.8, 7, 0.7, INK); P(1.8, -22.8, 1.6, 0.35, '#6a7088');
}
const HATS = {
  cap: (P, C, back) => { const D = dark(C, 0.6); P(-2.2, -25.3, 5.4, 0.6, C); P(-3, -24.8, 7, 1.9, C); P(-3, -24.8, 1.2, 1.9, dark(C, 0.8)); P(1, -25, 1.8, 0.5, lite(C, 0.25)); P(0.2, -25.7, 0.6, 0.5, D); if (back) { P(-3, -23, 7, 0.6, D); return; } P(-0.8, -24.4, 0.3, 1.4, dark(C, 0.8)); P(1.6, -24.4, 0.3, 1.4, dark(C, 0.8)); P(-3.2, -23, 7.4, 0.9, D); P(-1.8, -23, 4, 0.35, lite(D, 0.2)); },
  beanie: (P, C) => { P(-1.6, -25.7, 4.2, 0.6, C); P(-2.4, -25.2, 5.8, 2.2, C); P(-2.4, -25.2, 1, 2.2, dark(C, 0.8)); for (let i = 0; i < 3; i++) P(-0.9 + i * 1.4, -25.2, 0.3, 2, dark(C, 0.8)); const F = lite(C, 0.22); P(-3, -23.2, 7, 1.3, F); for (let i = 0; i < 5; i++) P(-2.5 + i * 1.4, -23.2, 0.4, 1.3, dark(F, 0.84)); },
  helmet: (P, C) => { P(-1.6, -25.8, 4.2, 0.6, C); P(-2.6, -25.3, 6.2, 0.8, C); P(-3, -24.6, 7, 1.8, C); P(-3, -24.6, 1.1, 1.8, dark(C, 0.82)); P(-2.6, -25.3, 0.8, 0.8, dark(C, 0.82)); P(0, -26, 1, 3.1, lite(C, 0.45)); P(0.9, -25.6, 0.3, 2.6, dark(C, 0.82)); P(-4, -23, 9, 0.7, lite(C, 0.3)); P(-3.6, -22.4, 8.2, 0.4, dark(C, 0.66)); },
  sou: (P, C) => { P(-1.8, -25.6, 4.6, 0.6, C); P(-2.8, -25.1, 6.6, 2.2, C); P(-2.8, -25.1, 1, 2.2, dark(C, 0.8)); P(0.3, -25.5, 0.4, 2.6, dark(C, 0.8)); P(1.4, -25, 1.4, 0.4, lite(C, 0.35)); P(-4, -23, 9, 0.6, C); P(-4.4, -22.5, 9.8, 0.5, dark(C, 0.72)); },
};
// Les cheveux de qui va tête nue ; hair de la couleur de la peau : un crâne nu. long : ils tombent sur les épaules.
function hairOn(P, H, back, long, bald) {
  const D = dark(H, 0.78), L = lite(H, 0.22); if (bald) { P(-1.4, -24, 3.8, 0.6, H); P(-2, -23.5, 5, 0.8, H); P(1, -23.6, 1, 0.4, L); return; }
  P(-1.4, -24.9, 3.8, 0.6, H); P(-2.4, -24.4, 5.8, back ? 3.4 : 1.5, H); P(-0.4, -24.6, 2.4, 0.5, L); P(-2.4, -24.4, 0.7, 1.5, D); if (!back) { P(-1.2, -23.1, 0.9, 0.5, H); P(1.7, -23.1, 1.3, 0.5, H); }
  for (const e of [-3, 3]) { P(e, -23.8, 1, long ? 5.4 : 2.8, H); if (long) P(e + (e < 0 ? -0.3 : 0.4), -19.4, 0.9, 1.6, H); } P(-3, -23.8, 0.4, long ? 5.4 : 2.8, D);
}
// La tête, de face ou de dos : le visage (le blanc des yeux, les sourcils, le nez, la bouche), la barbe, la coiffure ou le couvre-chef.
function head(P, { skin, hair, hat, hatC, beard, sing, back, crown, skirt }) {
  const D = dark(skin, 0.84), bald = hair === skin, long = skirt && hat === 'bare';
  if (back) { P(-2, -23, 5, 4.6, hair); P(-2, -23, 0.7, 4.6, dark(hair, 0.78)); for (const e of [-0.7, 0.8, 2]) P(e, -22.4, 0.4, 3, dark(hair, 0.84)); P(-1.5, -18.6, 4, 0.7, hair); P(-1, -18, 3, 1, skin); for (const e of [-2.5, 3]) P(e, -21.4, 0.5, 1.3, D); } else {
    const B = beard || (bald ? dark(skin, 0.45) : hair), M = mixc(skin, '#8a3028', 0.55);
    P(-2, -23, 5, 4.9, skin); P(-1.5, -18.2, 4, 0.6, skin); P(-1, -17.7, 3, 0.7, dark(skin, 0.72)); P(-2, -23, 0.7, 4.4, D); P(-2.5, -21.4, 0.5, 1.3, D); P(3, -21.4, 0.5, 1.3, skin);
    for (const e of [-1.5, 1]) { P(e, -21.6, 1.5, 1.2, '#ffffff'); P(e + 0.4, -21.6, 0.8, 1.2, IRIS); P(e - 0.2, -22.1, 1.8, 0.5, dark(B, 0.8)); }
    for (const e of [-1.7, 1.9]) P(e, -20.2, 0.8, 0.5, mixc(skin, '#e0604c', 0.28)); P(0.2, -21, 0.7, 1.2, dark(skin, 0.9)); P(0, -20.3, 1.1, 0.6, dark(skin, 0.78));
    if (beard) { const L = lite(beard, 0.28); P(-2.2, -21.6, 0.6, 2.6, beard); P(2.6, -21.6, 0.6, 2.6, beard); P(-2.2, -19.3, 5.4, 1.4, beard); P(-1.6, -17.9, 4.2, 0.8, beard); P(-2.2, -19.3, 0.7, 1.4, dark(beard, 0.8)); P(-1.3, -19.7, 3.6, 0.6, L); P(-1.6, -19.3, 1, 0.5, L); P(1.6, -19.3, 1, 0.5, L); }
    if (sing > 0.15) { P(-0.7, -19.1, 2.4, sing > 0.6 ? 1.5 : 0.8, '#5a1a18'); if (sing > 0.6) P(-0.4, -19.1, 1.8, 0.4, '#f4ece0'); } else P(-0.3, -18.9, 1.6, 0.4, beard ? '#6a3028' : M);
  }
  if (HATS[hat]) { if (!bald && !back) for (const e of [-2.4, 2.8]) P(e, -22.4, 0.6, long ? 3 : 1.2, hair); HATS[hat](P, hatC, back); } else if (hat === 'officer') { if (!bald && !back) for (const e of [-2.4, 2.8]) P(e, -22.4, 0.6, 1.2, hair); officerCap(P, { crown, back }); } else if (hat !== 'none') hairOn(P, hair, back, long, bald);
}
// Les habits : le col, la patte de boutonnage, les poches ; de dos, la couture. k : trois coupes, pour qu'une équipe ne soit pas faite de jumeaux.
function clothes(P, coat, k, back, scarf) {
  const D = dark(coat, 0.62), M = dark(coat, 0.8), L = lite(coat, 0.16);
  if (back) { P(-2, -17, 5, 0.6, L); P(0.3, -16.4, 0.4, 8.4, D); P(-1.8, -14.6, 4.6, 0.4, M); return; }
  if (!scarf) { P(0.3, -17, 0.4, 9, D); P(-1.7, -17, 1.7, 0.9, L); P(1, -17, 1.7, 0.9, L); P(-1.7, -16.1, 1.2, 0.4, M); P(1.5, -16.1, 1.2, 0.4, M); }
  if (k % 3 === 0) for (const e of [-1.9, 1.2]) { P(e, -13.4, 1.7, 0.4, D); P(e, -13, 1.7, 1.4, M); } else if (k % 3 === 1) { for (let i = 0; i < 3; i++) P(0.9, -14.6 + i * 2.1, 0.5, 0.5, lite(coat, 0.5)); P(-1.9, -10.6, 1.7, 0.4, D); P(1.5, -10.6, 1.5, 0.4, D); } else { P(-2, -14.4, 2.2, 0.4, D); P(0.8, -14.4, 2.2, 0.4, D); P(1.3, -13.4, 1.4, 0.4, M); }
}
// Une personne de face ou de dos, debout en (x, pieds y), haute de 22 px × s. arms : [gauche, droite], angles depuis le bas
// (0 le long du corps, 3.1 vers le ciel, > 0 : vers l'extérieur) ; hold : [gauche, droite], ce que tient la main (fonction
// (g, x, y, s) ou null) ; flat : une seule teinte (ombre chinoise) avec son liseré rim ; sing : 0 à 1, la bouche.
// Le galon d'une manche : un trait en travers de l'avant-bras, près de la main.
const stripe = (g, ex, ey, hx, hy, s, c) => { const n = Math.hypot(hx - ex, hy - ey) || 1, a = (hx - ex) / n, b = (hy - ey) / n, q = Math.max(1, Math.round(0.5 * s)); for (let j = -s; j < s; j += q) R(g, hx - a * 1.9 * s - b * (j + q / 2) - q / 2, hy - b * 1.9 * s + a * (j + q / 2) - q / 2, q, q, c); };
export function human(g, x, y, { s = 1, k = 0, coat = '#3b4b63', legs = '#2a2f38', skin = SKINS[k % 6], hat = 'cap', hatC = '#2a2f38', arms = [0.15, 0.15], hold = [null, null], back = false, beard = null, flat = null, rimC = null, side = 1, sing = 0, skirt = false, hair = ['#3a2418', '#1a1a1a', '#6a4a2a', '#8a8a8a', '#a8683a'][k % 5], step = 0, kick = null, scarf = null, crown = CROWN, under = null, cuff = null, fine = s >= FINE && !flat } = {}) {
  x = Math.round(x); y = Math.round(y);
  const P = (px, py, w, h, c) => block(g, x, y, s, px, py, w, h, flat || c), D = dark(coat), Lt = lite(coat, 0.18);
  const leg = (d) => { const a = kick?.[d]; if (!a) { P(d ? 1 : -3, -8, 3, 8 - (step === d + 1 ? 1 : 0), legs); if (fine) P(d ? 1 : -3, -7, 0.6, 6, dark(legs, 0.8)); P(d ? 1 : -4, -1, 4, 1, '#14161c'); if (fine) P(d ? 1.6 : -3.4, -1, 2.6, 0.35, '#3c404c'); return; } // kick : [gauche, droite], la jambe lancée de côté, en radians
    const e = d ? 1 : -1, hx = x + (d ? 2.5 : -1.5) * s, hy = y - 7.5 * s, fx = hx + e * Math.sin(a) * 6.5 * s, fy = hy + Math.cos(a) * 6.5 * s; limb(g, hx, hy, fx, fy, Math.round(3 * s), flat || legs); R(g, fx - 1.8 * s, fy - 1.8 * s, 3.6 * s, 3.6 * s, flat || '#14161c'); };
  leg(0); leg(1);
  if (skirt) { P(-4, -10, 8, 5, D); P(-5, -6, 10, 2, D); if (fine) for (let i = 0; i < 4; i++) P(-3.4 + i * 2.2, -9, 0.4, 5, dark(coat, 0.52)); }
  P(-4, -17, 9, 10, coat); P(-4, -17, 2, 10, side < 0 ? Lt : D); P(3, -17, 2, 10, side < 0 ? D : Lt); P(-4, -8, 9, 1, D);
  if (fine) clothes(P, coat, k, back, scarf); else if (!back && !scarf) P(0, -17, 1, 9, D);
  if (scarf) { P(-3, -18, 7, 2, scarf); if (fine) { P(-3, -18, 7, 0.5, lite(scarf, 0.25)); P(-3, -16.5, 7, 0.5, dark(scarf, 0.7)); } } under?.(); // under : ce qui passe derrière les bras
  arms.forEach((a, i) => { if (a == null) return; // les bras : épaule, coude, main (null : pas de bras, il est dessiné à part)
    const d = i ? 1 : -1, sx = x + (d > 0 ? 4 : -3) * s, sy = y - 15.5 * s, ex = sx + d * Math.sin(a) * 5 * s, ey = sy + Math.cos(a) * 5 * s, b = a + (a > 1.2 ? 0.35 : -0.1) * (a > 1.2 ? 1 : 1), hx = ex + d * Math.sin(b) * 4 * s, hy = ey + Math.cos(b) * 4 * s;
    limb(g, sx, sy, ex, ey, 3 * s, flat || (i ? Lt : D)); limb(g, ex, ey, hx, hy, Math.max(2, 2 * s), flat || coat); if ((cuff || fine) && !flat) stripe(g, ex, ey, hx, hy, s, cuff || dark(coat, 0.6)); R(g, hx - s, hy - s, 2 * s, 2 * s, flat || skin);
    hold[i]?.(g, Math.round(hx), Math.round(hy), s, flat);
  });
  if (fine) head(P, { skin, hair, hat, hatC, beard, sing, back, crown, skirt }); else {
    P(-2, -23, 5, 6, back ? hair : skin); P(-1, -18, 3, 1, back ? skin : dark(skin, 0.8));
    if (!back) { P(-1, -21, 1, 1, '#20161a'); P(1, -21, 1, 1, '#20161a'); if (sing > 0.15) P(-1, -19, 3, sing > 0.6 ? 2 : 1, '#5a1a18'); if (beard) { P(-2, -19, 5, 2, beard); P(-1, -17, 3, 1, beard); if (sing > 0.3) P(0, -19, 1, 1, '#5a1a18'); } }
    if (hat === 'cap') { P(-3, -25, 7, 2, hatC); P(-3, -23, 7, 1, dark(hatC, 0.6)); } else if (hat === 'beanie') { P(-2, -25, 5, 3, hatC); P(-3, -23, 7, 1, lite(hatC, 0.25)); } else if (hat === 'officer') { P(-3, -26, 7, 3, crown[0]); P(-3, -23, 7, 1, crown[1]); P(0, -25, 1, 1, crown[2]); } else if (hat === 'helmet') { P(-3, -25, 7, 3, hatC); P(-4, -23, 9, 1, lite(hatC, 0.3)); } else if (hat === 'sou') { P(-3, -25, 7, 2, hatC); P(-4, -23, 9, 1, dark(hatC, 0.8)); } else if (hat !== 'none') { P(-2, -24, 5, 2, hair); P(-3, -23, 1, 4, hair); P(3, -23, 1, 4, hair); }
  }
  if (rimC && flat) { const q = side > 0, X = (v) => x + v * s; R(g, q ? X(3) - 1 : X(-2), y - 23 * s, 1, 5 * s, rimC); R(g, X(-2), y - (hat === 'bare' ? 23 : 25) * s - 1, 5 * s, 1, rimC); R(g, q ? X(2) : X(-4), y - 17 * s - 1, 3 * s, 1, rimC); R(g, q ? X(5) - 1 : X(-4), y - 17 * s, 1, 3 * s, rimC); } // à contre-jour : un filet sur la tête et l'épaule
  else if (rimC) { const q = side > 0; R(g, x + (q ? 5 * s - 1 : -4 * s), y - 16 * s, 1, 8 * s, rimC); R(g, x + (q ? 4 * s - 1 : -3 * s), y - 8 * s, 1, 7 * s, rimC); R(g, x + (q ? 3 * s - 1 : -2 * s), y - (hat === 'bare' ? 23 : 22) * s, 1, 5 * s, rimC); if (hat === 'bare') R(g, x - 2 * s, y - (fine ? 24.4 : 23) * s, 5 * s, 1, rimC); else R(g, x + (q ? 4 * s - 1 : -3 * s), y - (fine ? 24.6 : 25) * s, 1, (fine ? 2 : 3) * s, rimC); }
}
export const handFlag = (c, t, k = 0) => (g, x, y, s) => { R(g, x, y - 14 * s, 1, 16 * s, '#c8b890'); cloth(g, x + 1, y - 14 * s, 12 * s, 8 * s, c, t, { k, seed: k }); };

// ---------- Pavillons, tentures ----------
// Une étoffe qui flotte vers la droite (rev : vers la gauche), plis éclairés, l'emblème de la compagnie au centre.
export function cloth(g, x, y, w, h, c, t, { logo = null, k = 0, seed = 0, rev = false, wind = 1, pal = null } = {}) {
  w = Math.round(w); h = Math.round(h); if (w < 2 || h < 2) return;
  const m = logo && h >= 10 ? logoMask(logo, Math.round(h * 0.66)) : null, ink = isLightColor(c) ? '#1c1a20' : '#ffffff', inkD = isLightColor(c) ? '#0c0a10' : '#d4d0dc', mx = m ? Math.round((w - m[0].length) / 2) : 0, my = m ? Math.round((h - m.length) / 2) : 0;
  const A = Math.max(1, h * 0.07) * wind, T = [dark(c, 0.62), dark(c, 0.82), c, lite(c, 0.16), lite(c, 0.32)];
  for (let i = 0; i < w; i++) {
    const p = t * 5.2 - i * (0.16 + 3.2 / (w + 12)) + k, e = Math.min(1, i / (w * 0.35)), dy = Math.round(Math.sin(p) * A * e + (i / w) * h * 0.05), l = Math.cos(p) * e, col = T[Math.max(0, Math.min(4, Math.round(2 + l * 1.9)))], px = Math.round(x) + (rev ? -1 - i : i), top = Math.round(y) + dy;
    if (pal) pal.forEach((pc, n) => { g.fillStyle = l < -0.4 ? dark(pc, 0.8) : l > 0.6 ? lite(pc, 0.15) : pc; if (pal.vertical) { if (Math.floor(i / w * pal.length) === n) g.fillRect(px, top, 1, h); } else g.fillRect(px, top + Math.round(h * n / pal.length), 1, Math.ceil(h / pal.length)); });
    else { g.fillStyle = col; g.fillRect(px, top, 1, h); g.fillStyle = T[Math.max(0, Math.round(1 + l))]; g.fillRect(px, top + h - 1, 1, 1); }
    if (m) { const q = (rev ? w - 1 - i : i) - mx; if (q >= 0 && q < m[0].length) { g.fillStyle = l < -0.35 ? inkD : ink; for (let j = 0; j < m.length; j++) if (m[j][q]) g.fillRect(px, top + my + j, 1, 1); } }
  }
}
// Une tenture qui pend (déroulée de k), pointes en bas, plis verticaux, l'emblème.
export function hanging(g, x, y, w, h, c, t, { logo = null, k = 1, tails = true, trim = null } = {}) {
  const hh = Math.round(h * k); if (hh < 2) return;
  const m = logo ? logoMask(logo, Math.round(w * 0.62)) : null, ink = isLightColor(c) ? '#1c1a20' : '#ffffff', T = [dark(c, 0.62), dark(c, 0.8), c, lite(c, 0.14)];
  for (let i = 0; i < w; i++) {
    const l = Math.sin(i * 0.42 + Math.sin(t * 1.1) * 0.6), cut = tails && k > 0.96 ? Math.round(Math.abs(((i / w * 2) % 1) - 0.5) * 2 * w * 0.16) : 0, sw = Math.round(Math.sin(t * 1.6 + i * 0.09) * 1.5 * k);
    R(g, x + i, y, 1, hh - cut + sw, T[Math.max(0, Math.min(3, Math.round(1.6 + l * 1.5)))]); if (trim) R(g, x + i, y + hh - cut + sw - 3, 1, 2, trim);
    if (m) { const q = i - Math.round((w - m[0].length) / 2), y0 = Math.round(h * 0.4 - m.length / 2); if (q >= 0 && q < m[0].length) for (let j = 0; j < m.length && y0 + j < hh - 2; j++) if (m[j][q]) R(g, x + i, y + y0 + j, 1, 1, ink); }
  }
  if (k < 0.99) { R(g, x - 1, y + hh, w + 2, 4, T[1]); R(g, x - 1, y + hh + 1, w + 2, 1, T[3]); } // le rouleau qui descend
}

// ---------- Ciel animé ----------
export function gull(g, x, y, s, t, c = '#f4f4f4') { const f = Math.sin(t * 7) , u = Math.round(f * 2 * s); x = Math.round(x); y = Math.round(y); R(g, x - s, y, 2 * s, s, c); for (let i = 1; i <= 3 * s; i++) { const dy = Math.round(-u * Math.sin(i / (3 * s) * 2.2)); R(g, x - s - i, y + dy, 1, s, c); R(g, x + s + i - 1, y + dy, 1, s, c); } }
export function flock(g, t, n, x, y, vx, vy = -2, c = '#f4f4f4', s = 1) { for (let i = 0; i < n; i++) gull(g, x + vx * t + (hash(i, 51) % 90) - 45, y + vy * t + (hash(i, 52) % 40) - 20 + Math.sin(t * 0.8 + i) * 4, s + (i % 4 === 0 ? 1 : 0), t + i * 0.7, c); }
export function burst(g, t, x, y, r, cols, seed = 0) { // une fusée : elle monte, éclate, retombe en braises
  if (t < 0 || t > 2.6) return;
  if (t < 0.6) { const k = ease(t / 0.6), yy = GH + (y - GH) * k; for (let i = 0; i < 9; i++) R(g, x + (i % 3) - 1, yy + i * 4, 1, 3, i < 3 ? '#fff4d0' : '#ffb050'); return; }
  const k = (t - 0.6) / 2, e = ease(k * 1.5), F = Math.floor(t * 18);
  shine(g, x, y, r * 1.5, r * 1.5, cols[0], 0.6 * (1 - k));
  for (let i = 0; i < 96; i++) { const a = i * 2.39996 + seed, q = Math.sqrt((i + 0.5) / 96), v = r * e * (0.45 + q * 0.6), px = x + Math.cos(a) * v, py = y + Math.sin(a) * v + k * k * r * 0.5; if (k > 0.5 && hash(i, F) % 3 === 0) continue; const c = k < 0.12 ? '#ffffff' : cols[i % cols.length]; for (let j = 0; j < 3; j++) { g.globalAlpha = (1 - k) * (1 - j * 0.3); R(g, px - Math.cos(a) * j * 3 * (1 - k), py - Math.sin(a) * j * 3 * (1 - k), j ? 1 : 2, j ? 1 : 2, c); } }
  g.globalAlpha = 1;
}
export function confetti(g, t, cols, n = 90, y0 = 0) { for (let i = 0; i < n; i++) { const x = (hash(i, 61) % GW) + Math.sin(t * 1.8 + i) * 12, y = y0 + ((hash(i, 62) % GH) + t * (26 + hash(i, 63) % 34)) % (GH - y0), f = Math.floor(t * 6 + i) % 3; R(g, x, y, f ? 3 : 1, f === 2 ? 1 : 2, cols[i % cols.length]); } }
export function downpour(g, t, n, { c = '#8fa3b8', a = 0.5, slant = 0.35, speed = 420, len = 9, y1 = GH } = {}) { g.save(); g.globalAlpha = a; g.fillStyle = c; for (let i = 0; i < n; i++) { const y = ((hash(i, 12) % (y1 + 40)) + t * speed * (0.8 + (i % 5) * 0.1)) % (y1 + 40) - 20, x = ((hash(i, 11) % (GW + 240)) - y * slant + 9e3) % (GW + 240) - 120; for (let j = 0; j < len; j += 2) g.fillRect(Math.round(x - j * slant), Math.round(y + j), 1, 2); } g.restore(); }
export function steam(g, t, x, y, { n = 10, life = 1.6, rise = 26, drift = 8, r0 = 2, r1 = 9, c = '#e8edf0', k = 1 } = {}) { for (let i = 0; i < n; i++) { const q = (t / life + i / n) % 1; puff(g, x + drift * q * life + Math.sin(i * 2 + t) * 2 * q, y - rise * q * life, r0 + (r1 - r0) * q, c, null, 1 - k * (1 - q)); } }

// ---------- Terre et port ----------
export function lattice(g, x0, y0, x1, y1, w, c, c2 = c) { // poutre en treillis
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 1.4))), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  wire(g, x0 + nx, y0 + ny, x1 + nx, y1 + ny, c); wire(g, x0 - nx, y0 - ny, x1 - nx, y1 - ny, c);
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, s = i % 2 ? 1 : -1; wire(g, x0 + dx * a + nx * s, y0 + dy * a + ny * s, x0 + dx * b - nx * s, y0 + dy * b - ny * s, c2); }
}
export function wire(g, x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); g.fillStyle = c; let px = null, py = 0, run = 0; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (px !== null && y === py && x === px + run) { run++; continue; } if (px !== null) g.fillRect(px, py, run, 1); px = x; py = y; run = 1; } if (px !== null) g.fillRect(px, py, run, 1); }
// Portique à conteneurs (jambes en x et x + 34·s, posé en gy) ; up : flèche levée de 0 à 1 ; trolley, hoist : chariot (0 à 1) et câble.
export function crane(g, x, gy, s, c, { up = 0, trolley = null, hoist = 0.4, load = null, t = 0, lamp = null } = {}) {
  const d = dark(c, 0.7), h = 92 * s, w = 34 * s, top = gy - h, B = 86 * s, q = Math.max(2, Math.round(3 * s));
  for (const lx of [x, x + w]) { R(g, lx, top, q, h, c); R(g, lx + q - 1, top, 1, h, d); R(g, lx - 2, gy - 3, q + 4, 3, '#23262e'); }
  R(g, x, top + h * 0.45, w, q - 1, d); wire(g, x, gy - 6, x + w, top + h * 0.46, d); wire(g, x + w, gy - 6, x, top + h * 0.46, d); R(g, x - 26 * s, top - q, 26 * s + w + q, q + 1, c); R(g, x - 26 * s, top + 1, 26 * s + w + q, 1, d); R(g, x - 24 * s, top - 9 * s, 15 * s, 8 * s, d); R(g, x - 24 * s, top - 9 * s, 15 * s, 1, c);
  const ax = x + w * 0.62, ay = top - 32 * s, a = up * 1.22, bx = x + w + q + Math.cos(a) * B, by = top - Math.sin(a) * B;
  R(g, ax, ay, q - 1, 32 * s, c); wire(g, x, top - q, ax, ay, d); lattice(g, x + w + q, top - 1, bx, by, 4 * s, c, d); wire(g, ax, ay, x + w + (bx - x - w) * 0.9, top + (by - top) * 0.9 - 2, d); wire(g, ax, ay, x + w + (bx - x - w) * 0.5, top + (by - top) * 0.5 - 2, d); wire(g, ax, ay, x - 24 * s, top - 9 * s, d);
  if (trolley != null && up < 0.1) { const tx = x + w * 0.4 + trolley * (B + w * 0.4), ty = top + 4 + hoist * h * 0.8; R(g, tx - 4 * s, top + 2, 9 * s, 3 * s, '#2a2f38'); R(g, tx - 2 * s, top + 4, 1, ty - top - 4, '#2a2f38'); R(g, tx + 2 * s, top + 4, 1, ty - top - 4, '#2a2f38'); R(g, tx - 7 * s, ty, 15 * s, 2, '#d0a030'); if (load) crateBox(g, tx - 9 * s, ty + 2, 19 * s, 9 * s, load); }
  if (lamp) for (const [lx, ly] of [[ax, ay - 1], [bx, by - 1]]) if (Math.floor(t * 1.4 + x) % 2) { R(g, lx - 1, ly - 1, 2, 2, '#ff4a3a'); shine(g, lx, ly, 7, 7, '#ff3a2a', 0.5); }
}
export function crateBox(g, x, y, w, h, c) { R(g, x, y, w, h, c); R(g, x, y, w, 1, lite(c, 0.3)); R(g, x, y + h - 1, w, 1, dark(c, 0.6)); for (let i = 2; i < w - 1; i += 3) R(g, x + i, y + 2, 1, h - 3, dark(c, 0.8)); }
// Une façade de port (maison étroite à pignon, entrepôt), dans la teinte c ; lit : la part de fenêtres allumées.
export function house(g, x, y, w, h, seed, c, { lit = 0.6, roof = '#4a2c28', glass = '#26303e', warm = '#ffd27a', kind = seed % 3 } = {}) {
  const d = dark(c, 0.72), top = y - h; R(g, x, top, w, h, c); R(g, x + w - 3, top, 3, h, d); R(g, x, top, 1, h, lite(c, 0.2));
  if (kind === 0) for (let i = 0; i <= w / 2; i++) { R(g, x + i, top - i * 0.8, 1, i * 0.8 + 1, i < 2 ? roof : c); R(g, x + w - 1 - i, top - i * 0.8, 1, i * 0.8 + 1, d); R(g, x + i, top - i * 0.8 - 2, 1, 3, roof); R(g, x + w - 1 - i, top - i * 0.8 - 2, 1, 3, dark(roof, 0.7)); } // pignon
  else if (kind === 1) { for (let i = 0; i < 9; i++) R(g, x - 2 + i, top - i, w + 4 - i * 2, 1, i % 3 ? roof : dark(roof, 0.7)); R(g, x + w * 0.7, top - 16, 5, 9, d); } // croupe, cheminée
  else for (let i = 0; i < 4; i++) { R(g, x + i * 4, top - 3 - i * 4, w - i * 8, 4, c); R(g, x + i * 4, top - 4 - i * 4, w - i * 8, 1, '#e8dcc0'); } // pignon à redents
  const nx = Math.max(2, Math.floor(w / 13)), gap = w / nx; for (let r = 0, wy = top + 7; wy < y - 20; wy += 15, r++) for (let i = 0; i < nx; i++) { const on = (hash(seed * 31 + r * 7 + i, 5) % 100) / 100 < lit, wx = x + gap * i + gap / 2 - 3; R(g, wx - 1, wy - 1, 8, 10, lite(c, 0.4)); R(g, wx, wy, 6, 8, on ? warm : glass); R(g, wx + 2, wy, 1, 8, lite(c, 0.4)); R(g, wx, wy + 3, 6, 1, lite(c, 0.4)); }
  R(g, x + w * 0.5 - 5, y - 16, 10, 16, dark(roof, 0.8)); R(g, x + w * 0.5 - 4, y - 15, 8, 4, lit > 0.2 ? warm : glass);
}
export function lampPost(g, x, y, h, c = '#ffe0a0', body = '#2a2a34', a = 0.7) { R(g, x, y - h, 2, h, body); R(g, x - 2, y - 3, 6, 3, body); R(g, x - 3, y - h - 2, 8, 2, body); R(g, x - 2, y - h - 8, 6, 6, c); R(g, x - 3, y - h - 10, 8, 2, body); shine(g, x + 1, y - h - 5, 34, 34, c, a); }
export function lighthouse(g, x, y, h, on = 0, glass = '#fff2b0') { const w = Math.round(h * 0.2); for (let j = 0; j < h; j++) { const q = w * (0.72 + 0.28 * j / h), band = Math.floor(j / (h / 5)) % 2; R(g, x - q / 2, y - h + j, q, 1, band ? '#c23a2c' : '#f2efe6'); R(g, x + q / 2 - 3, y - h + j, 3, 1, band ? '#8e2a22' : '#c4c4c8'); } R(g, x - w * 0.55, y - h - 2, w * 1.1, 3, '#2c3038'); R(g, x - w * 0.3, y - h - 12, w * 0.6, 10, on ? glass : '#9ab0c0'); R(g, x - w * 0.4, y - h - 15, w * 0.8, 3, '#2c3038'); R(g, x - 1, y - h - 19, 2, 4, '#2c3038'); }

// ---------- Cadre ----------
// Assombrit les coins ; bar : la hauteur des volets noirs, haut et bas, leur filet de laiton.
export function frame(g, a = 0.5, bar = 0) {
  g.drawImage(keep(`v${a}`, () => sheet(GW, GH, (q) => { const r = q.createRadialGradient(GW / 2, GH / 2, GH * 0.42, GW / 2, GH / 2, GW * 0.62); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, `rgba(2,2,8,${a})`); q.fillStyle = r; q.fillRect(0, 0, GW, GH); })), 0, 0);
  if (bar > 0) { R(g, 0, 0, GW, bar, '#05060a'); R(g, 0, GH - bar, GW, bar, '#05060a'); R(g, 0, bar, GW, 1, '#6a5426'); R(g, 0, GH - bar - 1, GW, 1, '#6a5426'); }
}

// Une ellipse de pixels (lo : la teinte du bas) ; un « z » de sommeil.
export const oval = (g, x, y, rx, ry, c, lo = null) => { for (let j = -Math.round(ry); j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); R(g, x - w, y + j, w * 2 + 1, 1, lo && j > ry * 0.35 ? lo : c); } };
export const zed = (g, x, y, s, c) => { R(g, x, y, 5 * s, s, c); for (let i = 1; i < 4; i++) R(g, x + (4 - i) * s, y + i * s, s, s, c); R(g, x, y + 4 * s, 5 * s, s, c); };

// ---------- Ce que partagent les films de fin ----------
export const GOLD = '#f2cf4a', IRON = '#17181e';
export const mine = (o) => o.color || '#2f8f2a', logoOf = (o) => o.logo || 'ancre'; // la couleur et l'emblème de la compagnie du film
export const beat = (t, bpm = 132) => Math.abs(Math.sin(t * Math.PI * bpm / 120)); // le pied qui frappe
export const DAYCLOUD = ['#fff6e4', '#eef0f0', '#c4d2de', '#9cb2c8'], GOLDCLOUD = ['#ffe6b0', '#e8a878', '#b0707a', '#7a4c70'];
export const COATS = ['#3b4b63', '#6a3a2a', '#2a5a4a', '#7a6a3a', '#5a3a5a', '#8a4a2a'];
