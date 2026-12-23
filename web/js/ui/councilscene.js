// Le conseil maritime (choix du propriétaire, 2026-12-08 : « une assemblée de gens respectables du commerce maritime mondial »),
// en grand écran, trois films : vous choisissez (l'hémicycle vous regarde et s'occupe pendant que vous réfléchissez : la barbe
// pousse, l'écharpe s'allonge…) ; le vote (le marteau, les cartons qui montent en vague) ; la mesure d'un autre (le tampon, puis
// la feuille qui glisse jusqu'à vous le long de la grande table). Boîte à outils : bigfilm.js, bigcast.js.
import { LAND_COARSE } from '../data/world.js';
import { hash, clamp01, ease, R } from './pixel.js';
import { logoMask } from './officepx.js';
import { isLightColor } from './logos.js';
import { GW, GH, bigFilm, keep, sheet, grad, smooth, span, shine, oval, zed, human, SKINS, dark, lite, cloth, hanging, mine, logoOf, frame } from './bigfilm.js';
import { arm, beam, captain, COAT, eyes, shutEyes, harbour, onto, pop, profile, fade, cut } from './bigcast.js';

// ---------- Les murs : la carte marine, les fenêtres ----------
const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Dégradé tramé vertical entre deux couleurs, ligne par ligne.
function dither(g, x, y, w, h, c0, c1) {
  for (let j = 0; j < h; j++) {
    const f = h > 1 ? j / (h - 1) : 0;
    for (let i = 0; i < w; i += 4) {
      for (let k = 0; k < 4 && i + k < w; k++) {
        g.fillStyle = f * 16 > BAY[((y + j) & 3) * 4 + ((x + i + k) & 3)] ? c1 : c0;
        g.fillRect(x + i + k, y + j, 1, 1);
      }
    }
  }
}
// ---------- Planisphère (masque des terres, rendu une fois) ----------
function landMask(w, h, lat0 = 78, lat1 = -58) {
  return keep(`land-${w}-${h}`, () => {
  const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4;
  const g = c.getContext('2d'); g.fillStyle = '#000';
  const kx = c.width / 360, ky = c.height / (lat0 - lat1);
  g.beginPath();
  for (const ring of LAND_COARSE.split(';')) {
    const v = ring.split(','); let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) {
      x += +v[i]; y += +v[i + 1];
      const px = (x / 100 + 180) * kx, py = (lat0 - y / 100) * ky;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }
  g.fill('evenodd');
  const d = g.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let n = 0;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (d[((j * 4 + b) * c.width + i * 4 + a) * 4 + 3] > 100) n++;
    m[j * w + i] = n >= 6 ? 1 : 0;
  }
  return m;
  });
}
// Carte marine murale : océan sarcelle tramé, terres parchemin, côte foncée, graticule discret.
function chart(g, x, y, w, h, { sea0 = '#2c6670', sea1 = '#357682', land = '#d9c58f', coast = '#8a7448', grid = '#4a8c96' } = {}) {
  const m = landMask(w, h);
  dither(g, x, y, w, h, sea1, sea0);
  for (let i = 0; i < w; i += Math.round(w / 12)) P(g, x + i, y, 1, h, grid);
  for (let j = 0; j < h; j += Math.round(h / 6)) P(g, x, y + j, w, 1, grid);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!m[j * w + i]) continue;
    const edge = !m[j * w + i - 1] || !m[j * w + i + 1] || !m[(j - 1) * w + i] || !m[(j + 1) * w + i];
    P(g, x + i, y + j, 1, 1, edge ? coast : land);
  }
}
// Routes de commerce : arcs pointillés laiton qui s'allument tour à tour.
const ROUTES = [[[-74, 40], [0, 50]], [[4, 51], [104, 1]], [[104, 1], [140, 35]], [[-80, 9], [-118, 33]], [[30, 31], [55, 25]], [[18, -34], [115, -32]], [[-43, -23], [4, 51]], [[121, 31], [-122, 37]]];
function routes(g, x, y, w, h, t, all = 0, lat0 = 78, lat1 = -58) { // all : toutes allumées, de 0 à 1
  const toP = ([lo, la]) => [x + (lo + 180) / 360 * w, y + (lat0 - la) / (lat0 - lat1) * h];
  ROUTES.forEach(([a, b], k) => {
    const [x0, y0] = toP(a); let [x1, y1] = toP(b);
    if (Math.abs(x1 - x0) > w / 2) x1 += x1 > x0 ? -w : w;
    const lit = Math.max(all, clamp01(1 - Math.abs(((t * 0.35 + k / ROUTES.length) % 1) - 0.5) * 4));
    const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let s = 0; s <= n; s++) {
      if (s % 2) continue;
      const f = s / n, bx = x0 + (x1 - x0) * f, by = y0 + (y1 - y0) * f - Math.sin(f * Math.PI) * Math.hypot(x1 - x0, y1 - y0) * 0.12;
      if (bx < x || bx >= x + w) continue;
      P(g, bx, by, 1, 1, lit > 0.2 && f < lit * 1.2 ? '#ffe7a0' : '#c9a24a');
    }
    for (const [px, py] of [[x0, y0], [x1, y1]]) if (px >= x && px < x + w) { P(g, px - 1, py, 3, 1, '#f3e2b0'); P(g, px, py - 1, 1, 3, '#f3e2b0'); }
  });
}

const PIL = '#3d5c72', BRASS = '#c9a24a', BRASSL = '#f0d88a', BRASSD = '#8a6a2a';
function archWindow(g, x, y, w, h, t, seed) {
  // Ciel de jour, mer, quais, grues et un cargo qui passe.
  const sky = keep(`win-sky-${w}-${h}`, () => sheet(w, h, (b) => {
    dither(b, 0, 0, w, Math.round(h * 0.62), '#7fb4dc', '#efe2c0');
    dither(b, 0, Math.round(h * 0.62), w, h - Math.round(h * 0.62), '#3f7f9a', '#2a5a72');
  }));
  g.save(); g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.clip();
  // Ciel bleu en haut, doré à l'horizon.
  g.drawImage(sky, x, y);
  const hz = y + Math.round(h * 0.62);
  // Grues et silhouettes du port
  for (let i = 0; i < 3; i++) {
    const cx = x + 6 + ((hash(seed, i) % (w - 12)) | 0);
    P(g, cx, hz - 22, 2, 22, '#6a7a86'); P(g, cx - 8, hz - 22, 22, 2, '#6a7a86'); P(g, cx + 12, hz - 20, 1, 10, '#6a7a86');
  }
  P(g, x, hz - 4, w, 4, '#5d6c76');
  // Cargo qui glisse
  const sx = x - 30 + ((t * 4 + seed * 37) % (w + 40));
  P(g, sx, hz + 4, 26, 3, '#3a2e2a'); P(g, sx + 2, hz + 7, 22, 1, '#7a2a24'); P(g, sx + 18, hz, 6, 4, '#e8e2d6'); P(g, sx + 3, hz + 1, 12, 3, '#c0702a');
  for (let i = 0; i < 5; i++) P(g, x + ((hash(seed, i + 9) % w) | 0), hz + 6 + (i * 5) % (h - Math.round(h * 0.62) - 6), 4, 1, '#7fb0c4');
  g.restore();
  // Meneaux et cadre
  P(g, x + w / 2 - 1, y, 2, h, '#1a2a38'); P(g, x, y + Math.round(h * 0.45), w, 2, '#1a2a38');
  g.strokeStyle = BRASSD; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 1, y + h); g.lineTo(x - 1, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 1, Math.PI, 0); g.lineTo(x + w + 1, y + h); g.stroke();
  P(g, x - 4, y + h, w + 8, 4, PIL); P(g, x - 4, y + h, w + 8, 1, '#5a7a90');
}

// ---------- Les délégués ----------
// Les gens du commerce maritime mondial : k, la peau ; puis leur tenue et leur coiffure, dessinées par-dessus human (bigfilm.js).
const CAST = [
  { k: 3, coat: '#2c4668', hair: '#1c1614', tie: '#c89a2c', afro: 1 }, { k: 0, coat: '#5a3044', hair: '#b8804c', long: 1, pearls: 1 }, { k: 4, coat: '#3c5a4c', hair: '#14141c', tie: '#b8322a', turban: '#d88a2c', beard: '#2a2420' },
  { k: 2, coat: '#4c4a5a', hair: '#c8c8c4', tie: '#2e6aa8', specs: 1, stache: '#c8c8c4' }, { k: 5, coat: '#1f2c4c', hair: '#14141c', navy: 1 }, { k: 1, coat: '#7a4a2c', hair: '#1c1614', veil: '#3c8c84' },
  { k: 0, coat: '#39424e', hair: '#8a4a28', tie: '#4f8a4a', beard: '#8a4a28' }, { k: 5, coat: '#8a3a3c', hair: '#14141c', bun: 1, pearls: 1 }, { k: 3, coat: '#e8e0cc', hair: '#1c1614', kufi: '#8a3a5a', stache: '#1c1614' },
  { k: 2, coat: '#4a3a5c', hair: '#5a3420', long: 1, specs: 1 }, { k: 4, coat: '#2f3a48', hair: '#2a2420', tie: '#d0703a', stache: '#2a2420' }, { k: 1, coat: '#36606c', hair: '#8c8c8c', bun: 1, specs: 1 },
];
// Un délégué, de face, les jambes cachées par son pupitre. look : où il regarde ; shut : les yeux clos ; mouth : 0 à 1 ; frown : 0 à 1.
function delegate(g, x, y, s, L, { look = [0, 0], shut = false, mouth = 0, frown = 0, arms = [0.25, 0.25], beard = 0 } = {}) {
  human(g, x, y, { s, k: L.k, coat: L.coat, hat: 'bare', hair: L.hair, beard: L.beard, arms, sing: mouth });
  const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c), H = L.hair, S = SKINS[L.k];
  if (L.navy) { P(-4, -17, 2, 1, '#e0b84c'); P(3, -17, 2, 1, '#e0b84c'); for (let j = 0; j < 3; j++) { P(-1.4, -15 + j * 2.2, 0.7, 0.7, '#e0b84c'); P(1.8, -15 + j * 2.2, 0.7, 0.7, '#e0b84c'); } } else P(-1, -17, 3, 2.6, '#f4f1ea');
  if (L.tie) P(0, -16.6, 1, 5, L.tie); if (L.pearls) for (let i = 0; i < 5; i++) P(-1.6 + i * 0.9, -16.8 + (i === 2 ? 0.7 : i % 2 ? 0.45 : 0), 0.6, 0.6, '#ffffff');
  if (L.afro) { P(-3.4, -26, 8, 4, H); P(-4.2, -24.6, 1.8, 4.6, H); P(3.6, -24.6, 1.8, 4.6, H); } if (L.long) { P(-3.4, -23.6, 1.4, 7.6, H); P(3, -23.6, 1.4, 7.6, H); } if (L.bun) P(-1, -26.2, 3, 2.6, H);
  if (L.turban) { P(-3, -25.4, 7, 3.2, L.turban); P(-2, -26.4, 5, 1.2, L.turban); P(-3, -23.4, 7, 0.7, dark(L.turban, 0.75)); P(0, -25.8, 1, 2.6, lite(L.turban, 0.35)); } if (L.kufi) { P(-2.6, -25.4, 6.2, 2.6, L.kufi); P(-2.6, -23.4, 6.2, 0.6, '#e8c860'); }
  if (L.veil) { const c = L.veil; P(-3, -25, 7, 2.8, c); P(-3.6, -23.4, 1.7, 6.6, c); P(2.9, -23.4, 1.7, 6.6, c); P(-2.6, -18, 6.2, 2.8, c); P(-2.6, -16, 6.2, 0.7, dark(c, 0.8)); }
  if (L.stache) P(-1.4, -19.7, 3.8, 0.9, L.stache); if (beard > 0) { const n = 2 + beard * 15; P(-2, -19.4, 5, 1.4, H); for (let j = 0; j < n; j++) P(-1.8 + j * 0.05, -18 + j, Math.max(1, 4.6 - j * 0.16), 1, j % 3 === 2 ? lite(H, 0.2) : H); if (mouth < 0.2) P(-0.4, -19, 1.8, 0.4, dark(S, 0.6)); }
  if (shut) shutEyes(g, x, y, s, S); else eyes(g, x, y, s, look[0], look[1]);
  if (L.specs) for (const e of [-2.3, 0.6]) { P(e, -22.5, 2.5, 0.5, '#20242c'); P(e, -20.1, 2.5, 0.5, '#20242c'); }
  if (frown > 0) for (const e of [-1, 1]) for (let j = 0; j < 4; j++) P((e < 0 ? -1.9 : 2.4) + (e < 0 ? j : -j) * 0.55, -23.1 + j * 0.24 * frown, 0.7, 0.6, dark(H, 0.8));
}
// Le carton de vote, au bout d'un bras levé.
function ballot(g, x, y, s, L, up, c) {
  const hx = x + 5.4 * s, hy = y - (13 + up * 12) * s; arm(g, x + 4 * s, y - 15 * s, hx, hy, 2.6 * s, lite(L.coat, 0.1), SKINS[L.k]); if (up < 0.2) return;
  R(g, hx - 3 * s, hy - 6.4 * s, 6 * s, 5.4 * s, dark(c, 0.7)); R(g, hx - 3 * s, hy - 6.4 * s, 6 * s, 4.9 * s, c); R(g, hx - 3 * s, hy - 6.4 * s, 6 * s, 0.6 * s, lite(c, 0.4)); for (let i = 0; i < 4; i++) R(g, hx + (-1.9 + i * 0.5) * s, hy + (-4.2 + i * 0.5) * s, 0.9 * s, 0.9 * s, '#ffffff'); for (let i = 0; i < 6; i++) R(g, hx + (-0.4 + i * 0.4) * s, hy + (-2.7 - i * 0.5) * s, 0.9 * s, 0.9 * s, '#ffffff');
}

// ---------- L'hémicycle : la salle, trois rangs en arc, et vous au pupitre ----------
const bend = (x) => ((x - 300) / 300) ** 2;
const ROWS = [{ y: 150, s: 2.5, xs: [40, 98, 154, 208, 262, 338, 392, 446, 502, 560], deep: 26 }, { y: 200, s: 3.3, xs: [32, 106, 178, 246, 354, 422, 494, 568], deep: 30 }, { y: 256, s: 4.3, xs: [52, 136, 214, 386, 464, 548], deep: 60 }];
function hall(g, t, lit = 0) { // lit : les routes de la carte s'allument (la mesure est votée)
  g.drawImage(keep('co-wall', () => sheet(GW, GH, (q) => {
    q.drawImage(grad(['#22364a', '#2f4c62', '#2a4358'], GW, 190), 0, 0); R(q, 0, 0, GW, 6, '#16222e'); R(q, 0, 6, GW, 2, BRASS);
    for (const x of [8, 146, 440, 578]) { R(q, x, 8, 14, 176, '#446880'); R(q, x, 8, 3, 176, '#6488a0'); R(q, x + 11, 8, 3, 176, '#2c485c'); R(q, x - 2, 8, 18, 6, BRASS); R(q, x - 2, 8, 18, 1, BRASSL); }
    q.drawImage(grad(['#25453f', '#1a332f', '#122622'], GW, 150), 0, 186); for (let i = 0; i < 50; i++) { let x = hash(i, 41) % GW, y = 186 + hash(i, 42) % 150; for (let s = 0; s < 22; s++) { R(q, x, y, 1, 1, '#35605a'); x += hash(i, s) % 3; y += (hash(i, s + 50) % 3) - 1; } }
  })), 0, 0);
  archWindow(g, 28, 26, 50, 118, t, 1); archWindow(g, 88, 26, 50, 118, t, 2); archWindow(g, 462, 26, 50, 118, t, 3); archWindow(g, 522, 26, 50, 118, t, 4);
  const mx = 172, my = 16, mw = 256, mh = 114; R(g, mx - 7, my - 7, mw + 14, mh + 14, '#8a6a2a'); R(g, mx - 6, my - 6, mw + 12, mh + 12, BRASS); R(g, mx - 6, my - 6, mw + 12, 1, BRASSL); R(g, mx - 3, my - 3, mw + 6, mh + 6, '#3a2a1c'); g.drawImage(keep('co-chart', () => sheet(mw, mh, (q) => chart(q, 0, 0, mw, mh))), mx, my); routes(g, mx, my, mw, mh, t, lit); if (lit) shine(g, 300, 72, 190, 90, '#ffe08c', 0.3 * lit);
  for (const [x, d] of [[53, 1], [113, 1], [487, -1], [547, -1]]) shine(g, x + d * 30, 150, 60, 110, '#ffdca0', 0.16);
}
// Le devant d'un rang : le pupitre de noyer en arc, son filet de laiton, la lampe et le micro de chacun.
const bench = (g, r) => { const W = ROWS[r]; g.drawImage(keep(`co-bench${r}`, () => sheet(GW, W.deep + 40, (q) => {
  for (let x = 0; x < GW; x += 2) { const y = Math.round(bend(x) * 24); R(q, x, y, 2, 2, BRASSL); R(q, x, y + 2, 2, 5 + r, '#a86c42'); R(q, x, y + 7 + r, 2, 1, '#3a2014'); R(q, x, y + 8 + r, 2, W.deep, (x % 44) < 2 ? '#3e2418' : '#6c4028'); R(q, x, y + 11 + r, 2, 1, '#8c5a3c'); R(q, x, y + W.deep + 5, 2, 2, '#c89a4c'); R(q, x, y + W.deep + 7, 2, 40, '#142a28'); }
  for (const x of W.xs) { const y = Math.round(bend(x) * 24), s = W.s; R(q, x - 4.6 * s, y - 1, 5 * s, 2, '#f4efe0'); R(q, x - 4 * s, y + 9 + r, 8 * s, 3 * s, '#1f3a4a'); R(q, x - 4 * s, y + 9 + r, 8 * s, 1, BRASS); R(q, x - 2.6 * s, y + 9 + r + s, 5.2 * s, 0.8 * s, BRASSL); }
})), 0, W.y); };
const pick = (r, i) => CAST[(i * 5 + r * 4 + (r === 2 ? [10, 0, 9, 5, 6, 3][i] : 0)) % CAST.length];
// Ce que fait chacun en attendant : [rang, place] → son geste ; plus vous réfléchissez, plus ils s'occupent.
const WAIT = { hush: 1.5, watch: 5, tower: 7.5, knit: 8.5, yawn: 10, sleep: 11, beard: 9 };
const towerOf = (g, x, y, n, t, fall) => { for (let i = 0, k = 0; k < n && i < 4; i++) for (let j = 0; j < 4 - i && k < n; j++, k++) { const X = x + (j - (3 - i) / 2) * 15, Y = y - i * 13, f = fall * (20 + k * 4); g.globalAlpha = 1 - fall * 0.6; for (let q = 0; q < 12; q++) { R(g, X - q * 0.5 + f * (k % 2 ? 0.7 : -0.7), Y - 12 + q + Math.min(12 * i, f), 2, 1, k % 3 ? '#fff8e8' : '#e8b8a0'); R(g, X + q * 0.5 + f * (k % 2 ? 0.7 : -0.7), Y - 12 + q + Math.min(12 * i, f), 2, 1, '#e0d8c4'); } g.globalAlpha = 1; } };
function assembly(g, t, { vote = null, T = 0 } = {}) { // vote : la couleur des cartons, T : les secondes depuis l'appel
  ROWS.forEach((W, r) => {
    W.xs.forEach((x, i) => {
      const L = pick(r, i), s = W.s * (1 + bend(x) * 0.12), top = W.y + bend(x) * 24, id = r * 20 + i, toYou = [clamp01(Math.abs(300 - x) / 160) * Math.sign(300 - x), 0.7], blink = hash(id, Math.floor(t * 3)) % 17 === 0; let y = top + 9 * s, p = { look: toYou, shut: blink };
      if (vote) { // le vote : les cartons montent de gauche à droite ; deux boudent ; le dormeur se réveille le dernier
        const sleeper = r === 2 && i === 3, no = (r === 1 && i === 6) || (r === 0 && i === 3), at = sleeper ? 2.5 : 0.3 + x / 460 + (hash(id, 5) % 10) / 40, up = no ? 0 : smooth(span(T, at, at + 0.3)), rise = no ? 0 : smooth(span(T, 3.1 + (hash(id, 6) % 10) / 30, 3.6 + (hash(id, 6) % 10) / 30)); y -= rise * 3 * s + (rise === 1 ? Math.abs(Math.sin(t * 5 + id)) * s * 0.6 : 0);
        if (sleeper && T < 2.3) { p = { shut: true, look: [0, 1] }; y += 1.4 * s; } else if (no) p = { look: [Math.sin(t * 0.7) > 0 ? 1 : -1, -0.4], frown: 1 }; else if (rise > 0.5) p.mouth = Math.sin(t * 9 + id) > 0 ? 0.7 : 0.3; if (sleeper && T > 2.3 && T < 2.9) pop(g, x, y - 29 * s, 3, '#ffffff');
        delegate(g, x, y, s, L, { ...p, arms: up > 0 ? [0.25, null] : no ? [0.5, 0.5] : [0.25, 0.25] }); if (up > 0) ballot(g, x, y + (up === 1 ? Math.sin(t * 5 + id) * s * 0.5 : 0), s, L, up, vote); if (sleeper && T < 2.3) for (let j = 0; j < 2; j++) { const u = (t * 0.5 + j / 2) % 1; g.globalAlpha = 1 - u; zed(g, x + 14 + u * 14, y - 26 * s - u * 26, 2 + j, '#ffffff'); g.globalAlpha = 1; }
        return;
      }
      if (t < WAIT.hush) { const d = i % 2 ? -1 : 1; p = { look: [d, 0], shut: blink, mouth: hash(id, Math.floor(t * 7)) % 3 ? 0 : 0.7 }; } // ils bavardent encore
      else if (r === 2) {
        const w = t - WAIT.hush; if (w > 5) p.frown = Math.min(1, (w - 5) / 4);
        if (i === 0 && t > WAIT.beard) p.beard = Math.min(1, (t - WAIT.beard) / 34); // sa barbe pousse
        if (i === 1 && t > WAIT.watch && (t - WAIT.watch) % 7 < 2.6) { p.look = [0.6, 1]; p.arms = [0.25, null]; }
        if (i === 2 && t > WAIT.tower) p = { look: [0.8, 0.8], shut: false, arms: [0.25, 0.6 + Math.sin(t * 3) * 0.2] };
        if (i === 4 && t > WAIT.knit) p = { look: [Math.sin(t * 6) * 0.4, 1], shut: false, arms: [null, null] };
        if (i === 3 && t > WAIT.sleep) { p = { shut: true, mouth: Math.sin(t * 1.6) > 0.4 ? 0.4 : 0 }; y += (1.2 + Math.sin(t * 1.6) * 0.4) * s; }
        if (i === 5 && t > WAIT.watch - 1) p.arms = [0.7, 0.25];
      } else if (t > WAIT.yawn + r && (t * 0.8 + x / 130) % 9 < 1.4) p = { shut: true, mouth: 1, arms: [0.25, 0.25] }; // le bâillement fait le tour
      else if (hash(id, Math.floor(t / 3)) % 5 === 0) p.look = [hash(id, 2) % 2 ? 1 : -1, 0];
      delegate(g, x, y, s, L, p); if (r !== 2 || t < WAIT.hush) return;
      if (i === 1 && p.arms) { arm(g, x + 4 * s, y - 15 * s, x + 2.6 * s, y - 12.6 * s, 2.6 * s, lite(L.coat, 0.1), SKINS[L.k]); R(g, x + 3.6 * s, y - 14 * s, 2 * s, 2.4 * s, '#e8c050'); R(g, x + 4 * s, y - 13.6 * s, 1.2 * s, 1.4 * s, '#ffffff'); }
      if (i === 3 && t > WAIT.sleep) for (let j = 0; j < 3; j++) { const u = (t * 0.45 + j / 3) % 1; g.globalAlpha = 1 - u; zed(g, x + 16 + u * 18, y - 25 * s - u * 34, 2 + (j % 2), '#ffffff'); g.globalAlpha = 1; }
    });
    bench(g, r);
    if (r === 2 && !vote) { // ce qui se passe sur les pupitres du premier rang
      const at = (i) => [W.xs[i], W.y + bend(W.xs[i]) * 24];
      { const [x, y] = at(2), T2 = t - WAIT.tower, cyc = T2 % 17, n = Math.min(10, Math.floor(cyc / 1.3) + 1); if (T2 > 0) towerOf(g, x + 26, y, n, t, cyc > 15.6 ? (cyc - 15.6) / 1.4 : 0); }
      { const [x, y] = at(4), T3 = t - WAIT.knit, L = pick(2, 4); if (T3 > 0) { const h = Math.min(62, 6 + T3 * 2.2), a = Math.sin(t * 9) * 4; for (let j = 0; j < h; j++) R(g, x - 13 + Math.sin(j / 9 + t) * 0.8, y - 8 + j, 26, 1, Math.floor(j / 7) % 2 ? '#e8e0cc' : '#c8483c'); for (const d of [-1, 1]) { arm(g, x + d * 17, y - 26, x + d * 15, y - 9, 11, lite(L.coat, 0.08), SKINS[L.k]); beam(g, x + d * 16, y - 10, x - d * (6 + a), y - 26 + (d > 0 ? a : -a), 2, '#f0f0f4'); } } }
      { const [x, y] = at(5); if (t > WAIT.watch - 1) for (let j = 0; j < 4; j++) R(g, x - 34 + j * 5, y - 4 - (Math.floor(t * 9) % 4 === j ? 4 : 0), 4, 6, SKINS[pick(2, 5).k]); }
      { const [x, y] = at(0), b = (t - WAIT.beard) / 34, L = pick(2, 0); if (b > 0.35) { const h = Math.min(1, b - 0.35) * 70; for (let j = 0; j < h; j++) R(g, x - 5 + Math.sin(j / 8 + t) * 1, y + j, Math.max(4, 14 - j * 0.12), 1, j % 5 === 4 ? lite(L.hair, 0.2) : L.hair); } }
    }
  });
}
function rostrum(g, t, o, turn = 0, wave = 0) { // le pupitre, votre fanion, et vous : de dos ; turn : vous vous retournez vers nous
  const x = 300, y = 384, s = 6.6; oval(g, 300, 334, 150, 20, '#c9a24a'); oval(g, 300, 334, 146, 18, '#1c3a38'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; beam(g, 300, 334, 300 + Math.cos(a) * 140, 334 + Math.sin(a) * 17, 2, i % 2 ? '#efe2bd' : '#b78d3c'); }
  R(g, 236, 292, 128, 50, '#5a3422'); R(g, 230, 284, 140, 9, '#8c5a3a'); R(g, 230, 284, 140, 2, '#c08858'); R(g, 230, 293, 140, 2, BRASS); R(g, 242, 278, 26, 7, '#f4efe0'); R(g, 356, 240, 2, 46, BRASSL); cloth(g, 358, 240, 34, 23, mine(o), t, { logo: logoOf(o) });
  const think = turn === 0 && t > 6 && (t % 8) < 2.4; captain(g, x, y, s, { back: turn < 0.5, arms: [0.3, wave > 0 ? null : think ? null : 0.3] }); if (turn < 0.5) R(g, x, y - 25 * s, s, s, '#f0ece0'); // de dos, sans l'écusson
 
  if (wave > 0) arm(g, x + 4 * s, y - 15 * s, x + 7 * s, y - (15 + wave * 11) * s, 2.7 * s, lite(COAT, 0.12), SKINS[2]); else if (think) arm(g, x + 4 * s, y - 15 * s, x + 4.6 * s + Math.sin(t * 14) * 3, y - 24 * s, 2.7 * s, lite(COAT, 0.12), SKINS[2]); // il se gratte la casquette
  if (turn >= 0.5) { if (t % 3.7 < 0.16) shutEyes(g, x, y, s, SKINS[2]); else eyes(g, x, y, s, 0, 0); }
}
// Vous choisissez : la salle bavarde, vous levez la main, tout le monde se tait et vous regarde… et vous attend.
function choosing(g, t, o) {
  const z = 1 + 0.42 * (1 - smooth(span(t, 0.2, 2.6))), wave = smooth(span(t, 0.9, 1.2)) * (1 - smooth(span(t, 2, 2.4))), [c] = onto(0, (q) => { hall(q, t); assembly(q, t); rostrum(q, t, o, 0, wave); });
  g.drawImage(c, Math.round(300 - 300 * z), Math.round(210 - 210 * z), Math.round(GW * z), Math.round(GH * z));
}
// Le vote : deux coups de marteau, les cartons montent en vague, la salle se lève ; vous vous retournez vers nous.
const VO = { hits: [0.45, 0.95], cut: 1.5, turn: 5.6 };
function voting(g, t, o) {
  if (t < VO.cut) {
    const [c] = onto(1, (q) => { hall(q, t); assembly(q, 3); }), hit = VO.hits.map((h) => t - h), jolt = hit.some((d) => d >= 0 && d < 0.09) ? 4 : 0; g.drawImage(c, -330, -330 + jolt, GW * 2.1, GH * 2.1); fade(g, 0.42, '#0c1a24');
    R(g, 0, 250, GW, 90, '#8c5a3a'); R(g, 0, 250, GW, 4, '#c89468'); for (let i = 0; i < 40; i++) R(g, hash(i, 3) % GW, 260 + hash(i, 4) % 70, 20 + i % 40, 1, i % 2 ? '#a87048' : '#6c4028');
    oval(g, 250, 276, 78, 15, '#4a2818'); oval(g, 250, 268, 78, 15, '#a86c42', '#7c4a2c'); oval(g, 250, 267, 62, 10, '#c08452');
    const lift = Math.min(...VO.hits.map((h) => (t < h ? smooth(clamp01((h - t) / 0.2)) : smooth(clamp01((t - h - 0.05) / 0.2)))).map((v, i) => (i === 0 && t > 0.7 ? 1 : i === 1 && t <= 0.7 ? 1 : v))), a = lift * 0.75;
    g.drawImage(...(([m]) => [m, 0, 0])(onto(1, (q) => { q.translate(470, 226); q.rotate(a); q.drawImage(keep('co-gavel', () => sheet(360, 150, (k) => { R(k, 96, 58, 190, 15, '#8a4c2c'); R(k, 96, 58, 190, 4, '#c88454'); R(k, 34, 10, 74, 112, '#7a4024'); R(k, 34, 10, 14, 112, '#a86238'); R(k, 92, 10, 16, 112, '#542a18'); for (const y of [22, 100]) { R(k, 30, y, 82, 9, BRASS); R(k, 30, y, 82, 2, BRASSL); } R(k, 250, 46, 34, 38, SKINS[4]); for (let j = 0; j < 4; j++) R(k, 248, 46 + j * 10, 30, 8, lite(SKINS[4], 0.12)); R(k, 282, 42, 18, 46, '#f4f1ea'); R(k, 300, 36, 60, 60, '#1c2434'); })), -291, -72); })));
    for (const d of hit) if (d >= 0 && d < 0.22) { for (let i = 0; i < 9; i++) { const q = Math.PI + i * Math.PI / 8, r = 96 + d * 160; beam(g, 250 + Math.cos(q) * r, 262 + Math.sin(q) * r * 0.62, 250 + Math.cos(q) * (r + 22), 262 + Math.sin(q) * (r + 22) * 0.62, 5, '#fff6c0'); } }
    return;
  }
  const T = t - VO.cut, turn = smooth(span(t, VO.turn, VO.turn + 0.3)); hall(g, t, smooth(span(T, 2.6, 3.6))); assembly(g, t, { vote: o.vote, T }); rostrum(g, t, o, turn, 0);
}

// ---------- La grande table : la mesure d'un autre glisse jusqu'à vous ----------
const TB = { stamp: 0.75, cut: 1.7, slide: 2, stop: 3.6, grab: 3.7, flag: 2.3 }, HZT = 128;
const sheetOf = (g, x, y, w, h, c, logo, k = 1) => { // l'ordre du conseil : l'en-tête, trois lignes, le tampon à l'emblème
  R(g, x - w / 2 + 3, y + 4, w, h, '#142c28'); R(g, x - w / 2, y, w, h, '#f8f4e6'); R(g, x - w / 2, y, w, h * 0.1, '#1e3264'); R(g, x - w / 2, y + h * 0.1, w, Math.max(1, h * 0.02), BRASS); for (let i = 0; i < 3; i++) R(g, x - w * 0.38, y + h * (0.18 + i * 0.08), w * (i === 2 ? 0.44 : 0.76), Math.max(1, h * 0.022), '#a8a498');
  if (k <= 0) return; const r = h * 0.24, cy = y + h * 0.69; oval(g, x, cy, r * 1.16, r * 1.16, c); oval(g, x, cy, r * 1.02, r * 1.02, '#f8f4e6'); oval(g, x, cy, r * 0.92, r * 0.92, c); const m = logo && r > 6 ? logoMask(logo, Math.round(r * 1.16)) : null, ink = isLightColor(c) ? '#1c1a20' : '#ffffff'; if (m) m.forEach((row, j) => row.forEach((v, i) => { if (v) R(g, Math.round(x - row.length / 2) + i, Math.round(cy - m.length / 2) + j, 1, 1, ink); }));
};
// Un délégué de profil, assis dans son fauteuil (y : ses pieds) ; d : 1 vers la droite ; toUs : il se tourne vers nous. La table, peinte
// par-dessus, cache ses genoux ; ses avant-bras viennent après elle, posés sur le tapis.
const SIT = 10.6; // de combien le plateau est au-dessus des pieds : à mi-buste, donc des gens assis
const forearm = (g, x, y, s, d, L) => { const P = (a, b, w, h, c) => R(g, Math.round(d > 0 ? x + a * s : x - (a + w) * s), Math.round(y + b * s), Math.round(w * s), Math.round(h * s), c); P(0.4, -13.4, 2.6, 3.4, lite(L.coat, 0.06)); P(1.6, -12.4, 5.6, 2.4, lite(L.coat, 0.12)); P(1.6, -10.4, 7, 0.5, '#1c4038'); P(6.6, -12.2, 0.7, 2, '#f4f1ea'); P(7.2, -12, 2, 1.7, SKINS[L.k]); };
function sideOn(g, x, y, s, d, L, t, id, toUs) {
  const P = (a, b, w, h, c) => R(g, Math.round(d > 0 ? x + a * s : x - (a + w) * s), Math.round(y + b * s), Math.round(w * s), Math.round(h * s), c), H = L.hair, S = SKINS[L.k];
  P(-7, -18.4, 3, 13, '#1d4a4c'); P(-7, -18.4, 3, 1, BRASS); P(-7, -18.4, 0.8, 13, '#2f6a6c'); P(-7, -6, 11, 2, '#2f6a6c'); P(-7, -4.2, 11, 0.8, BRASS); P(-6.6, -3.4, 1.2, 4, '#3a2416'); P(2.4, -3.4, 1.2, 4, '#3a2416'); // le fauteuil : dossier, assise, pieds
  if (toUs) { const X = x + d * 0.4 * s, Y = y + 1; g.save(); g.beginPath(); g.rect(0, 0, GW, y - 8 * s); g.clip(); delegate(g, X, Y, s, L, { look: [d * 0.6, 0.5], shut: hash(id, Math.floor(t * 3)) % 19 === 0, arms: [0.25, 0.25] }); g.restore(); P(-3.8, -8.4, 8.6, 3.6, dark(L.coat, 0.8)); P(-3.8, -8.4, 8.6, 0.7, lite(L.coat, 0.1)); return; }
  P(-3.6, -16.6, 7, 11, L.coat); P(-3.6, -16.6, 1.6, 11, dark(L.coat, 0.75)); P(-3.2, -9, 9.6, 3.2, dark(L.coat, 0.8)); P(4, -6.4, 2.4, 6, dark(L.coat, 0.7)); P(1.8, -16.8, 1.6, 2.6, '#f4f1ea'); P(-1.4, -17.6, 3, 1.4, S); profile(g, x, y, s, d, S, 0);
  P(-2.9, -24.8, 5.4, 1.9, H); P(-3.2, -24, 1.8, L.long || L.veil ? 8 : 5, H); if (L.afro) { P(-4, -26, 6.6, 3.4, H); P(-4.4, -24.6, 2.6, 5.6, H); } if (L.bun) P(-4.8, -24.6, 2.4, 2.6, H); if (L.turban) { P(-3.2, -25.8, 6.4, 3.4, L.turban); P(-3.2, -23.4, 6.4, 0.7, dark(L.turban, 0.75)); } if (L.kufi) P(-2.8, -25.6, 5.6, 2.8, L.kufi); if (L.veil) { P(-3.4, -25.4, 6, 2.8, L.veil); P(-3.6, -24, 2.8, 8.4, L.veil); P(-2, -18.4, 4, 2.4, L.veil); } if (L.beard) P(-0.4, -19, 3, 2.4, L.beard); if (L.stache) P(1.4, -19.6, 1.9, 0.8, L.stache);
}
function chamber(g, t, o) {
  const c = o.color || '#c0392b', edgeAt = (y) => 26 + (y - 168) * 1.32;
  g.save(); g.beginPath(); g.rect(178, 30, 244, 134); g.clip(); g.translate(0, -56); harbour(g, t, 'day'); g.restore();
  g.drawImage(keep('co-room', () => sheet(GW, GH, (q) => {
    const W = (x0, x1, d) => { for (let x = x0; x < x1; x += 2) { const u = Math.abs(x - 300) / 300, h = (u - 0.4) * 110; R(q, x, 0, 2, 176 + h, d); R(q, x, 176 + h, 2, 3, BRASS); R(q, x, 134 + h * 0.6, 2, 2, '#1c3040'); } }; W(0, 180, '#2c4a60'); W(420, 600, '#284458'); R(q, 178, 0, 244, 32, '#24394c'); R(q, 178, 160, 244, 20, '#24394c'); R(q, 178, 30, 244, 3, BRASS); R(q, 178, 160, 244, 3, BRASS); for (const x of [178, 238, 299, 360, 419]) R(q, x, 32, 3, 130, '#1a2a38'); R(q, 178, 74, 244, 2, '#1a2a38');
    for (const [x, w, y, h] of [[118, 44, 60, 58], [30, 64, 44, 84]]) for (const d of [-1, 1]) { const X = d < 0 ? x : 600 - x - w; R(q, X - 3, y - 3, w + 6, h + 6, BRASS); const m = landMask(w, h); R(q, X, y, w, h, '#2c6670'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j * w + i]) R(q, X + i, y + j, 1, 1, '#d9c58f'); }
    for (let x = 0; x < GW; x += 2) { const u = Math.abs(x - 300) / 300, y = 179 + Math.max(0, u - 0.4) * 110; for (let k = 0; k < 4; k++) R(q, x, y + (GH - y) * k / 4, 2, (GH - y) / 4 + 1, ['#4c3424', '#42301f', '#382818', '#2e2014'][k]); } for (let i = -9; i <= 9; i++) beam(q, 300 + i * 18, 180, 300 + i * 150, GH, 1, '#241810');
  })), 0, 0);
  const k = smooth(span(t, TB.flag, TB.flag + 0.7)); R(g, 262, 14, 76, 4, BRASS); hanging(g, 266, 18, 68, Math.max(8, Math.round(78 * Math.max(0.1, k))), c, t, { logo: k > 0.9 ? o.logo : null, trim: BRASSL }); // la tenture de la compagnie qui a eu sa voix
  delegate(g, 300, 190, 2.6, CAST[7], { look: [0, 0.6], arms: [0.3, t > TB.stop && t < TB.stop + 2.4 ? 2.6 + Math.sin(t * 11) * 0.3 : 0.3] });
  const u = span(t, TB.slide, TB.stop), z = 1 - (1 - u) ** 2, yp = 172 + z * z * 40, hp = 7 + z * z * 104, seats = [[186, 1.9], [208, 2.7], [242, 3.9], [296, 5.7]], CX = [[0, 8, 5, 3], [10, 2, 9, 6]], each = (f) => seats.forEach(([y, s], i) => { for (const d of [1, -1]) f(300 - d * (edgeAt(y) + 4.4 * s), y, s, d, CAST[CX[d > 0 ? 0 : 1][i]], i * 2 + (d > 0 ? 0 : 1)); });
  each((x, y, s, d, L, id) => sideOn(g, x, y + SIT * s, s, d, L, t, id, t > TB.slide && yp > y - 6));
  g.drawImage(keep('co-table', () => sheet(GW, GH, (q) => { for (let y = 166; y < GH; y++) { const w = edgeAt(y), b = 2 + (y - 166) * 0.05; R(q, 300 - w, y, w * 2, 1, '#6c4028'); R(q, 300 - w, y, 1 + b * 0.4, 1, BRASSL); R(q, 300 + w - b * 0.4, y, b * 0.4 + 1, 1, BRASS); R(q, 300 - w + b * 2, y, (w - b * 2) * 2, 1, y % 4 ? '#2a5a4e' : '#265246'); } R(q, 274, 166, 52, 2, BRASSL); })), 0, 0); shine(g, 300, 214, 170, 60, '#d8f0ff', 0.22);
  if (t >= TB.slide) sheetOf(g, 300, yp, hp * 0.98, hp * 0.96, c, o.logo);
  each((x, y, s, d, L) => forearm(g, x, y + SIT * s, s, d, L));
  const hold = smooth(span(t, TB.grab, TB.grab + 0.4)); if (hold > 0) for (const d of [-1, 1]) { const x = 300 + d * (60 + (1 - hold) * 40), y = 304 + (1 - hold) * 70; beam(g, x + d * 34, GH + 30, x + d * 6, y + 16, 34, COAT); beam(g, x + d * 13, y + 30, x + d * 7, y + 18, 34, '#f2cf4a'); beam(g, x + d * 11, y + 24, x + d * 6, y + 13, 33, COAT); R(g, x - 13, y - 12, 26, 22, SKINS[2]); R(g, x - (d > 0 ? 24 : -8), y - 12, 16, 8, lite(SKINS[2], 0.15)); for (let j = 0; j < 3; j++) R(g, x - (d > 0 ? 13 : 13), y - 6 + j * 6, 26, 1, dark(SKINS[2], 0.82)); }
}
function stamping(g, t, o) { // le tampon tombe : BAM
  const c = o.color || '#c0392b', hit = t - TB.stamp, up = t < TB.stamp ? 1 - ease(clamp01((t - 0.35) / 0.4)) ** 3 : smooth(clamp01((hit - 0.25) / 0.35)), jolt = hit >= 0 && hit < 0.12 ? (Math.floor(t * 60) % 2 ? 5 : -3) : 0; g.save(); g.translate(0, jolt);
  R(g, 0, -8, GW, GH + 16, '#265246'); for (let y = 0; y < GH; y += 4) R(g, 0, y, GW, 1, '#2a5a4e'); R(g, 0, 300, GW, 44, '#6c4028'); R(g, 0, 300, GW, 3, BRASSL); shine(g, 300, 130, 330, 200, '#ffe8c0', 0.3);
  sheetOf(g, 300, 20, 330, 270, c, o.logo, hit >= 0 ? 1 : 0); const y = 206 - up * 190; if (hit >= 0 && hit < 0.3) for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, r = 96 + hit * 220; beam(g, 300 + Math.cos(a) * r, 206 + Math.sin(a) * r * 0.8, 300 + Math.cos(a) * (r + 24), 206 + Math.sin(a) * (r + 24) * 0.8, 6, '#fff6c0'); }
  if (up < 0.99 || hit < 0) { oval(g, 300, y + 4, 80, 26, dark(c, 0.6)); R(g, 220, y - 24, 161, 28, '#7a4024'); R(g, 220, y - 24, 14, 28, '#a86238'); oval(g, 300, y - 24, 80, 26, '#a86238', '#8a4c2c'); R(g, 280, y - 100, 41, 78, '#8a4c2c'); R(g, 280, y - 100, 9, 78, '#c88454'); oval(g, 300, y - 108, 33, 27, '#a86238', '#7a4024'); beam(g, 420, y - 190, 330, y - 116, 44, '#8a3a3c'); beam(g, 352, y - 136, 338, y - 122, 46, '#f4f1ea'); oval(g, 306, y - 112, 32, 23, SKINS[5], dark(SKINS[5], 0.85)); for (let j = 0; j < 4; j++) oval(g, 284 + j * 12, y - 98 + Math.abs(j - 1.5) * 2, 7, 12, SKINS[5], dark(SKINS[5], 0.85)); }
  g.restore();
}
function table(g, t, o) { if (t < TB.cut) stamping(g, t, o); else chamber(g, t, o); cut(g, t, TB.cut); }

const VIEWS = { hemicycle: (g, t, o) => (o.vote ? voting : choosing)(g, t, o), table };
export const paintCouncil = bigFilm((g, t, o) => { VIEWS[VIEWS[o.view] ? o.view : 'hemicycle'](g, t, o); if (o.vote && o.view !== 'table') cut(g, t, VO.cut); frame(g, 0.42); });
