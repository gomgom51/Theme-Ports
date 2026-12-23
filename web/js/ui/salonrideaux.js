// Les quatre rideaux du salon naval, au grain des grands films (ui/bigfilm.js) ; ils se relaient, un par an (choix du
// propriétaire, 2026-12-23 : « all these animations deserve to be taking turns in the game ») ; ui/salonrideau.js les joue.
//  - hull : une étrave rivetée ; son disque de franc-bord tourne, la vapeur fuse, les deux bords coulissent ;
//  - boxes : un mur de conteneurs aux emblèmes des compagnies, une ancre peinte en travers ; les rangs filent un sur deux ;
//  - sail : une grande voile carrée au numéro du port hôte ; les gabiers la carguent, puis la vergue l'emporte ;
//  - velvet : le velours d'un grand théâtre, une ancre brodée d'or partagée entre les deux pans, tiré à l'italienne.
// Une peinture : paint(g, t, k, o) ; t : secondes ; k : 0 fermé, 1 ouvert et parti ; o = { w, h, year, flag, companies,
// shut (secondes depuis la fermeture), wide }. wide : tout l'écran, le titre de la cérémonie est écrit sous l'emblème.
import { R, hash, clamp01, rgb, BAYER, puff } from './pixel.js';
import { dark, human, keep, lite, sheet, shine, smooth, span, wire } from './bigfilm.js';
import { digits } from './bigsmall.js';
import { logoMask } from './officepx.js';
import { isLightColor } from './logos.js';

const u32 = (hex) => { const [r, v, b] = rgb(hex); return ((255 << 24) | (b << 16) | (v << 8) | r) >>> 0; };
const shade = (a) => (Math.round(a) << 24) >>> 0; // une ombre : noir, opacité 0 à 255
const ramp = (cols) => cols.map(u32);
const pick = (cols, l) => cols[l < 0 ? 0 : Math.min(cols.length - 1, Math.round(l))];
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
// Un sinus par table : les étoffes en demandent plusieurs par pixel et par image.
const SIN = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 4096 * 2 * Math.PI));
const sn = (a) => SIN[Math.floor(a * 651.8986) & 4095], cs = (a) => sn(a + Math.PI / 2);

const wipe = (g, o) => { g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, o.w, o.h); };
const buffer = (w, h) => keep(`salonbuf${w}|${h}`, () => { const c = sheet(w, h, () => {}), q = c.getContext('2d'), im = q.createImageData(w, h); return { c, q, im, px: new Uint32Array(im.data.buffer) }; });
// Une ombre portée le long d'un bord vertical (d : 1 vers la droite, -1 vers la gauche).
const cast = (g, x, y, h, d, w) => { for (let i = 0; i < w; i++) { g.globalAlpha = 0.3 * (1 - i / w) ** 1.5; R(g, d > 0 ? x + i : x - 1 - i, y, 1, h, '#000000'); } g.globalAlpha = 1; };
// Le choc de la fermeture.
const shake = (o) => (o.shut < 0.28 ? Math.sin(o.shut * 70) * 3 * (1 - o.shut / 0.28) : 0);

// ---------- Les emblèmes peints ----------
// Un masque (0 ou 1 par pixel) tiré d'un tracé du canvas.
const mask = (key, w, h, draw) => keep(`salonmask${key}|${w}|${h}`, () => {
  const d = sheet(w, h, (g) => { g.fillStyle = g.strokeStyle = '#000'; draw(g, w, h); }).getContext('2d').getImageData(0, 0, w, h).data;
  const m = Uint8Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3] > 120 ? 1 : 0));
  return { m, w, h, at: (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? m[(y | 0) * w + (x | 0)] : 0) };
});
// La grande ancre : organeau, jas, verge, pattes ; des ponts de pochoir si stencil.
const anchorMask = (s, stencil = false) => mask(`anchor${stencil}`, s, s, (g, w) => {
  g.scale(w / 100, w / 100);
  g.lineWidth = 6; g.beginPath(); g.arc(50, 12, 8, 0, 7); g.stroke();
  g.fillRect(46, 19, 8, 70); g.fillRect(27, 27, 46, 7); g.fillRect(24, 25, 5, 11); g.fillRect(71, 25, 5, 11);
  g.lineWidth = 9; g.beginPath(); g.arc(50, 52, 37, 0.2, Math.PI - 0.2); g.stroke();
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(50 + d * 49, 66); g.lineTo(50 + d * 42, 44); g.lineTo(50 + d * 27, 62); g.closePath(); g.fill(); }
  g.beginPath(); g.moveTo(42, 86); g.lineTo(50, 98); g.lineTo(58, 86); g.fill();
  if (!stencil) return;
  g.globalCompositeOperation = 'destination-out';
  g.fillRect(40, 38, 20, 3); g.fillRect(40, 76, 20, 3);
  g.translate(50, 52);
  for (const a of [0.75, Math.PI - 0.75]) { g.save(); g.rotate(a); g.fillRect(28, -1.6, 18, 3.2); g.restore(); }
});
// Des lettres de pochoir ; tant que la police n'est pas arrivée, la clé change et rien ne reste en mémoire sous la bonne.
const STENCIL = (px) => `700 ${px}px "Stardos Stencil"`;
const inked = () => document.fonts.check(STENCIL(64));
const textMask = (str, px) => mask(`text${str}${px}${inked()}`, Math.round(str.length * px * 0.72), Math.round(px * 1.1), (g, w, h) => { g.font = STENCIL(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, w / 2, h / 2 + px * 0.05); });
const stamp = (g, m, x, y, c) => { g.fillStyle = c; for (let j = 0; j < m.h; j++) { let run = 0; for (let i = 0; i <= m.w; i++) { if (i < m.w && m.m[j * m.w + i]) run++; else if (run) { g.fillRect(x + i - run, y + j, run, 1); run = 0; } } } };
// L'emblème d'une compagnie, gardé dès qu'il est chargé.
const emblems = new Map();
const emblem = (id) => { if (!emblems.get(id)) emblems.set(id, logoMask(id, 26)); return emblems.get(id); };
// Avant la cérémonie : demander la police et les emblèmes.
export function warmCurtains(companies) { document.fonts.load(STENCIL(64)).catch(() => {}); companies.forEach((c) => emblem(c.logo)); }

// ---------- Le velours ----------
// Une cordelière tire chaque pan vers le haut et le côté, les plis courent vers elle, puis il s'efface.
const REDS = ramp(['#22040a', '#3c0710', '#5c0c16', '#7f131d', '#a31d26', '#c42f33', '#df4c45', '#f27a63']);
const GOLDS = ramp(['#4a2c0c', '#7c5418', '#b08228', '#dcae48', '#f8de8c', '#fff6cc']);
const FOLDS = 11;
const waveMask = () => mask('wave', 34, 22, (g) => { g.lineWidth = 3; g.beginPath(); g.moveTo(-2, 19); g.bezierCurveTo(8, 19, 7, 3, 19, 3); g.bezierCurveTo(29, 3, 29, 14, 21, 14); g.bezierCurveTo(16, 14, 16, 8, 21, 8.5); g.stroke(); g.beginPath(); g.moveTo(14, 19); g.bezierCurveTo(24, 19, 30, 19, 37, 19); g.stroke(); });
// L'or brodé à s pixels du bord et d du bas : frange, galons, vagues, cordon, ancre dans son cercle ; 0 : du velours.
// Le galon du bord s'interrompt sous le titre (plain).
function braid(s, y, x, d, cy, A, W, plain) {
  if (d < 11) return ((x + (y >> 2)) % 3 === 0 ? -1.4 : 0) + 0.6;
  if (d < 15) return 1.4;
  if (d > 20 && d < 42 && W.at(s % 34, 42 - d)) return 1;
  if (d > 45 && d < 48) return 0.4;
  if (s < 12 && plain) return 0;
  if (s < 7) return (y + (s | 0)) % 7 < 2 ? -0.9 : 0.9;
  if (s > 10 && s < 12) return 0.3;
  if (A.at(75 - s, y - cy + 76)) return 0.9;
  const r2 = s * s + (y - cy) ** 2;
  if (r2 <= 9604 || r2 >= 12321) return 0;
  const r = Math.sqrt(r2);
  return r < 105 ? (Math.sin(Math.atan2(y - cy, s) * 62 + r * 0.9) > -0.2 ? 0.9 : -1) : r > 109 ? 0.2 : 0;
}
function velvet(g, t, k, o) {
  const { w: CW, h: CH } = o, HW = Math.ceil(CW / 2), cy = o.wide ? 180 : 168;
  const a = smooth(k / 0.7), b = smooth(span(k, 0.55, 1)), { c, q, im, px } = buffer(HW, CH), A = anchorMask(150), W = waveMask();
  px.fill(0);
  // Le bord de chaque pan, ligne par ligne, adouci : droit fermé, pris à la hauteur ty par la cordelière.
  const ty = CH * (0.62 - 0.14 * a), top = HW * (1 - 0.12 * a) * (1 - b) + 1, tx = (HW + (34 - HW) * a) * (1 - b), r0 = Math.round(26 * (1 - a) + 5);
  const raw = Array.from({ length: CH }, (_, y) => (y <= ty ? tx + (top - tx) * (1 - (y / ty) ** 2.6) : tx + a * 26 * (1 - b) * smooth((y - ty) / (CH - ty))));
  const edge = raw.map((_, y) => { let n = 0, v = 0; for (let j = -r0; j <= r0; j++) if (raw[y + j] !== undefined) { v += raw[y + j]; n++; } return v / n; });
  for (let y = 0; y < CH; y++) {
    const e = edge[y], E = Math.min(HW, Math.round(e));
    if (E < 2) continue;
    const high = y < 46 ? (46 - y) / 46 * 2.4 : 0, foot = y > CH - 130 ? (y - CH + 130) / 130 * 1.5 : 0, near = Math.max(0, 1 - Math.abs(y - ty) / 70) * a;
    for (let x = 0; x < E; x++) {
      const m = x / e, u = m * FOLDS * 6.283 + 1.1 * sn(m * 9.1) + 0.35 * sn(y * 0.011 + m * 14 + t * 1.3) + a * 0.5 * sn(y * 0.03 + m * 5), cu = cs(u), su = Math.max(0, sn(u)) ** 5;
      const hem = CH - 1 - a * m * m * 78 + cu * 2.2 + (a > 0 ? sn(t * 9 + m * 8) * 2 * a * (1 - b) : 0);
      if (y > hem) continue;
      const gold = braid((1 - m) * HW, y, x, hem - y, cy, A, W, o.wide && y > 294 && y < 412);
      px[y * HW + x] = gold ? pick(GOLDS, 2.3 + gold + cu * 1.35 + su - high * 0.7 + foot * 0.4) : pick(REDS, 2.75 + cu * 2 + su * 1.5 - high + foot - near * 1.1 * (1 - m) + bay(x, y) * 0.9);
    }
    const sh = Math.round(a * 16);
    for (let i = 0; i < sh; i++) if (E + i < HW && !px[y * HW + E + i]) px[y * HW + E + i] = shade(70 * (1 - i / sh));
  }
  q.putImageData(im, 0, 0);
  g.drawImage(c, 0, 0);
  g.save(); g.translate(CW, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore();
  // La cordelière et son gland, là où le pan est tiré.
  if (a > 0.25 && b < 0.98) for (const d of [0, 1]) {
    const X = (x, w = 1) => (d ? CW - x - w : x), y = Math.round(ty), w = Math.round(tx + 5), gx = w - 6, sw = Math.round(Math.sin(t * 6) * 2) * (d ? -1 : 1);
    for (let i = 0; i < w; i++) { const Y = y - 4 + Math.round(Math.sin(i / Math.max(8, w) * 3.1) * 6); R(g, X(i), Y, 1, 7, i % 5 < 2 ? '#7c5418' : '#dcae48'); R(g, X(i), Y + 1, 1, 2, i % 5 < 2 ? '#b08228' : '#fff6cc'); }
    R(g, X(gx, 8), y, 8, 9, '#f8de8c'); R(g, X(gx, 8), y + 9, 8, 2, '#7c5418');
    for (let i = 0; i < 12; i++) R(g, X(gx - 2 + i + sw), y + 11, 1, 20 + (i % 3), i % 2 ? '#dcae48' : '#b08228');
  }
  // La rampe : une lueur chaude au pied du velours.
  if (k < 0.5) for (let i = 0, n = Math.round(CW / 75); i < n; i++) shine(g, (i + 0.5) / n * CW, CH, 46, 40, '#ffb060', 0.32 * (1 - k * 2));
}

// ---------- La grande voile ----------
// Une voile carrée à contre-jour, l'ancre et le numéro peints dessus comme en régate. Les cargues remontent la toile en
// festons, puis la vergue monte et l'emporte.
const CANVAS = ramp(['#6a5238', '#8f7250', '#b3956c', '#d0b48a', '#e4cea6', '#f2e4c4', '#fbf4e0', '#fffdf4']);
const PAINT = ramp(['#0c1830', '#122544', '#1a3560', '#25477c', '#35609a', '#4a78b0']);
const LETTERS = { NL: 'NED', DE: 'GER', FR: 'FRA', CA: 'CAN', SG: 'SGP', JP: 'JPN' }; // les pays hôtes (SHOW.ports), comme sur les voiles olympiques
const LINES = 6;
const COATS = ['#24406a', '#a8342c', '#e8e2d2', '#24406a', '#2f6a56', '#a8342c'], HATS = [['beanie', '#a8342c'], ['cap', '#22304a'], ['beanie', '#24406a'], ['bare', '#000000'], ['beanie', '#e0a83c'], ['cap', '#e8e2d2']];
function sail(g, t, k, o) {
  const { w: CW, h: CH } = o, CX = CW >> 1, ay = o.wide ? 118 : 102, lift = smooth(span(k, 0.8, 1)) * 96, kk = smooth(span(k, 0.03, 0.82)), { c, q, im, px } = buffer(CW, CH);
  const A = anchorMask(150, true), N = o.wide ? null : textMask(`${LETTERS[o.flag] || 'INT'} ${String(o.year).slice(2)}`, 64), nx = N ? Math.round(CX - N.w / 2) : 0, slack = o.shut < 0.6 ? (1 - o.shut / 0.6) * Math.sin(o.shut * 26) : 0;
  const drawn = (j) => clamp01(kk + Math.sin(j * 2.4) * 0.05 * Math.sin(kk * 3.14)), foot = (k0) => CH + 12 - k0 * (CH - 24); // ce qu'une cargue a remonté, et où pend la toile
  px.fill(0);
  for (let x = 0; x < CW; x++) {
    const f = x / CW * LINES - 0.5, j = Math.floor(f), fr = f - j, q0 = drawn(j + smooth(fr)), sag = Math.sin(Math.PI * fr);
    const bot = foot(q0) + sag * (Math.sin(Math.PI * q0) * 44 + 7 * q0) - sag * (1 - q0) * 6 + slack * 6 * sag, bunch = q0 > 0.01 ? Math.min(bot - 14, 10 + 44 * q0) : 0;
    const belly = Math.sin(Math.PI * x / CW), seam = (x + 28) % 57;
    for (let y = 12; y < Math.min(CH, bot); y++) {
      const Y = Math.round(y - lift), d = bot - y;
      if (Y < 0) continue;
      let l, painted = 0;
      if (d < bunch) { // la toile ramassée sous la cargue
        l = 3.9 + (1.35 + 0.55 * sn(d * 0.13 + j * 2.1 + fr * 3)) * sn(d * (0.4 + 0.12 * sag) + fr * 2.2 + j * 1.7 + sn(x * 0.05) * 0.8) + 0.5 * sn(d * 1.1 + fr * 5) - (d > bunch - 9 ? (d - bunch + 9) * 0.28 : 0) - (1 - sag) * 0.8;
        if (d < 4) l = (x + y) % 4 < 2 ? 1.2 : 3.2;
      } else {
        const wx = x + sn(y * 0.02 + t * 1.6) * 3 * belly;
        l = 4.6 + belly * 1.1 * sn(Math.PI * y / CH) + 0.65 * sn(wx * 0.022 + y * 0.014 - t * 1.9) + 0.4 * sn(wx * 0.055 - y * 0.03 + t * 1.1) + (slack ? slack * sn(y * 0.05 + x * 0.03) * 1.2 : 0);
        if (seam < 1) l -= 1.7; else if (seam < 2) l += 0.7; else if ((seam === 4 || seam === 54) && y % 5 < 2) l -= 1.1;
        for (const by of [58, 84]) { if (y >= by && y < by + 8) l -= 0.75; if (y === by || y === by + 7) l -= 0.7; }
        if (d < bunch + 14) l -= (bunch + 14 - d) * 0.16;
        if (y < 34) l -= (34 - y) * 0.09;
        painted = A.at(wx - CX + 75, y - ay) || N?.at(wx - nx, y - 262);
      }
      px[Y * CW + x] = painted ? pick(PAINT, l - 2.6 + bay(x, y) * 0.8) : pick(CANVAS, l + bay(x, y) * 0.8);
    }
    if (q0 > 0.02) for (let i = 0; i < 14; i++) { const Y = Math.round(bot - lift) + i; if (Y >= 0 && Y < CH) px[Y * CW + x] = shade(64 * (1 - i / 14)); }
  }
  q.putImageData(im, 0, 0);
  g.drawImage(c, 0, 0);
  // Les garcettes de ris, qui se balancent.
  for (const by of [66, 92]) if (by <= foot(kk) - 10 - 44 * kk) for (let i = 0, n = Math.round(CW / 28.6); i < n; i++) { const x = (i + 0.5) / n * CW, sw = Math.sin(t * 2.2 + i * 0.8) * 2 + slack * 5; wire(g, x, by - lift, x + sw, by + 17 - lift, '#7c5c34'); R(g, x - 1, by - 1 - lift, 3, 2, '#5a4024'); }
  // Les cargues, puis la vergue et ses gabiers sur le marchepied.
  for (let j = 0; j < LINES; j++) { const x = Math.round((j + 0.5) / LINES * CW); for (let y = 10 - lift; y < Math.min(CH, foot(drawn(j)) - lift); y += 2) { R(g, x, y, 2, 1, '#5a4024'); R(g, x, y + 1, 2, 1, '#d8bc84'); } }
  const yy = -lift, haul = k > 0.02 && k < 0.95;
  R(g, 0, yy, CW, 15, '#6a4322'); R(g, 0, yy + 1, CW, 3, '#b07c44'); R(g, 0, yy + 4, CW, 4, '#8e5e30'); R(g, 0, yy + 12, CW, 3, '#3c2412');
  for (let i = 0; i < CW / 11; i++) R(g, hash(i, 71) % CW, yy + 5 + hash(i, 72) % 7, 14 + hash(i, 73) % 26, 1, '#5a3819');
  for (let x = -2; x < CW; x += 57) { R(g, x, yy, 7, 16, '#22262e'); R(g, x + 1, yy, 1, 16, '#7c8894'); }
  for (let x = 8; x < CW; x += 19) { R(g, x, yy, 2, 17, '#e8d4a4'); R(g, x + 2, yy, 1, 17, '#8a6c40'); }
  for (let i = 0; i < 5; i++) {
    const x = Math.round((i + 1) / 6 * CW), y = yy + 51, pull = haul ? Math.sin(t * 13 + i) * 0.35 : Math.sin(t * 1.3 + i * 2) * 0.06, [hat, hatC] = HATS[i];
    wire(g, x - 56, yy + 14, x, y + 1, '#3c2412'); wire(g, x, y + 1, x + 56, yy + 14, '#3c2412');
    human(g, x, y, { s: 1.6, k: i, coat: COATS[i], legs: '#e4dcc8', back: true, hat, hatC, arms: [2.5 + pull, 2.5 - pull] });
  }
}

// ---------- Le mur de conteneurs ----------
// Les rangs filent un sur deux à gauche et à droite, la fresque se découpe avec eux ; refermé, le mur claque, la
// poussière tombe.
const RH = 44, FORTY = 206, TWENTY = 102, FREIGHT = ['#a8402c', '#2a5a94', '#c8862a', '#2f7a58', '#7a3a5a', '#3a6a7a', '#8a5a34'];
const wall = (o) => keep(`salonwall${o.companies.map((c) => `${c.color}${c.logo}${emblem(c.logo) ? 1 : 0}`)}|${o.year}|${o.w}|${o.h}|${inked()}`, () => {
  const { w: CW } = o, CX = CW >> 1, ay = o.wide ? 62 : 46, A = anchorMask(236, true), year = String(o.year), YX = [CX - 214, CX + 214], Y = o.wide ? [] : [year.slice(0, 2), year.slice(2)].map((s) => textMask(s, 128));
  // Là où la fresque est peinte, ou le titre écrit : ni emblème, ni numéro.
  const over = (r, y0, y1) => (r + 1) * RH > y0 && r * RH < y1;
  const busy = (x0, x1, r) => (over(r, ay, ay + 236) && x1 > CX - 126 && x0 < CX + 126)
    || (o.wide ? over(r, 300, 415) && x1 > CX - 400 && x0 < CX + 400 : over(r, ay + 62, ay + 200) && YX.some((x) => x1 > x - 82 && x0 < x + 82));
  return Array.from({ length: Math.ceil(o.h / RH) }, (_, r) => {
    const off = [0, 118, 52, 160, 30, 88, 140, 66][r % 8], crates = [];
    let w = 0;
    while (w < off + CW + 4) { const L = hash(r * 7 + crates.length, 41) % 4 === 0 ? TWENTY : FORTY; crates.push([w, L]); w += L + 2; }
    const img = sheet(w, RH, (q) => {
      R(q, 0, 0, w, RH, '#0c0e16');
      crates.forEach(([x, L], i) => {
        const co = o.companies[(r * 3 + i * 2 + (r >> 1)) % o.companies.length], own = L === FORTY && (r + i) % 3 !== 1, c = own ? co.color : FREIGHT[hash(r + 3, i + 9) % FREIGHT.length], ink = isLightColor(c) ? dark(c, 0.35) : '#f4f0e4', at = x - off;
        R(q, x, 0, L, RH, c);
        if (own && !busy(at + 12, at + 46, r)) emblem(co.logo)?.forEach((row, j) => row.forEach((v, n) => { if (v) R(q, x + 16 + n, 9 + j, 1, 1, ink); }));
        if (!busy(at + L - 46, at + L - 6, r)) { digits(q, x + L - 42, 7, 1, String(10000 + hash(r * 31 + i, 77) % 89999), ink); R(q, x + L - 42, 19, 22, 1, ink); R(q, x + L - 42, 22, 15, 1, ink); }
      });
      // La fresque, avant les ondulations de la tôle.
      stamp(q, A, off + CX - 118, ay - r * RH, '#fbf6e6');
      Y.forEach((m, i) => stamp(q, m, off + YX[i] - Math.round(m.w / 2), ay + 62 - r * RH, '#fbf6e6'));
      crates.forEach(([x, L], i) => {
        const wash = (a, x0, y0, w0, h0, c) => { q.globalAlpha = a; R(q, x0, y0, w0, h0, c); q.globalAlpha = 1; };
        for (let xx = x + 6; xx < x + L - 6; xx += 6) { wash(0.34, xx, 4, 2, RH - 8, '#0c0a14'); wash(0.16, xx + 2, 4, 1, RH - 8, '#ffffff'); }
        wash(0.28, x, 0, L, 1, '#ffffff'); wash(0.28, x, 3, L, 1, '#000000'); wash(0.45, x, RH - 5, L, 5, '#0c0a14');
        wash(0.45, x, 0, 4, RH, '#0c0a14'); wash(0.45, x + L - 4, 0, 4, RH, '#0c0a14'); wash(0.25, x + 4, 0, 1, RH, '#ffffff');
        for (const cx of [x, x + L - 6]) for (const cy of [0, RH - 5]) { R(q, cx, cy, 6, 5, '#3a3e48'); R(q, cx, cy, 6, 1, '#8a929e'); R(q, cx + 2, cy + 2, 2, 2, '#0c0e14'); }
        for (let n = 0; n < 4; n++) wash(0.3, x + 8 + hash(r * 9 + i, n + 50) % (L - 16), 4, 1, 6 + hash(i, n + r) % 18, '#5a2410'); // coulures
      });
    });
    return { img, off, w };
  });
});
function boxes(g, t, k, o) {
  const { w: CW, h: CH } = o, rows = wall(o), n = rows.length, jx = Math.round(shake(o));
  rows.forEach(({ img, off, w }, r) => {
    const q = clamp01((k - r * 0.315 / (n - 1)) / 0.66), gone = q * q * (2.2 - 1.2 * q), left = r % 2 === 0, y = r * RH;
    const x = Math.round(left ? -off - gone * (w - off + 14) : -off + gone * (CW + off + 14)) + jx;
    if (gone > 0) cast(g, left ? x + w : x, y, RH, left ? 1 : -1, 14);
    g.drawImage(img, x, y);
    // Des étincelles là où les rangs frottent.
    if (gone > 0.02 && gone < 0.75) for (let i = 0; i < 7; i++) {
      const at = t * 5 + i * 0.37 + r, f = at % 1, sx = hash(i + Math.floor(at) * 5, r + 90) % CW;
      if (left ? sx > x + w : sx < x) continue;
      g.globalAlpha = 1 - f; R(g, sx + (left ? 1 : -1) * f * 22, y + RH - 1 + f * f * 14 - f * 6, 2, 2, f < 0.4 ? '#fff6c0' : '#ff9a30'); g.globalAlpha = 1;
    }
  });
  // La lumière tombe d'en haut, de deux lampes de quai.
  if (k < 0.3) {
    const f = 1 - k / 0.3;
    g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.07 * f;
    for (let i = 0, n = o.wide ? 10 : 8; i < n; i++) R(g, 0, CH - 24 * i, CW, 24 * i, '#080a18');
    if (o.wide) { g.globalAlpha = 0.35 * f; R(g, 0, 296, CW, 122, '#080a18'); }
    g.restore();
    for (const x of [0.25, 0.75]) shine(g, CW * x, -10, 230, 170, '#ffe0a0', 0.3 * f);
  }
  if (o.shut < 0.8) for (let i = 0; i < 40; i++) { const f = o.shut / 0.8; puff(g, hash(i, 101) % CW, (i % n) * RH + 2 + f * 16, 3 + f * 5, '#c8bca4', '#e8dcc4', 0.35 + f * 0.65); }
}

// ---------- L'étrave ----------
// Une étrave rivetée vue de face, sa flottaison, ses ancres au bossoir. Au milieu, le disque de franc-bord tient les deux
// moitiés tant que sa barre est couchée ; de part et d'autre, P et A (Port d'Attache), comme les lettres d'une société de
// classification.
const DR = 60, STEEL = '#24567a', scale = (b) => ramp([dark(b, 0.42), dark(b, 0.56), dark(b, 0.7), dark(b, 0.85), b, lite(b, 0.12), lite(b, 0.24), lite(b, 0.4)]);
const plating = (CW, CH, dy, wl, wide) => keep(`salonhull${CW}|${CH}|${inked()}`, () => sheet(CW, CH, (q) => {
  // Les tôles : de longues virures qui remontent vers les bords, la lumière sur l'arête du milieu.
  const CX = CW >> 1, im = q.createImageData(CW, CH), px = new Uint32Array(im.data.buffer), above = scale(STEEL), below = scale('#a8362a'), line = scale('#ddd3bf'), L = 236;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const dx = Math.abs(x + 0.5 - CX), v = y + 40 * (dx / CX) ** 2, w = v - wl, r = Math.floor((v + 30) / 64), rv = v + 30 - r * 64, at = dx + (r % 2 ? 150 : 32), pu = at % L;
    let l = 4.9 - 3 * dx / CX - (w < 0 ? -0.15 - 0.5 * w / wl : w / 118 * 1.7) + (hash(r, Math.floor(at / L) + 210) % 3 - 1) * 0.22;
    if (rv < 1.2) l -= 2.4; else if (rv < 2.4) l += 1.3; else if (pu < 1) l -= 1.9; else if (pu < 2) l += 0.9; // les joints
    else if ((Math.abs(rv - 7) < 1 || Math.abs(rv - 58) < 1) && dx % 12 < 2) l += rv % 1 < 0.5 ? 1.5 : 1.2; // les rivets
    else if ((Math.abs(rv - 8.6) < 0.8 || Math.abs(rv - 59.6) < 0.8) && dx % 12 < 2) l -= 1.5;
    else if ((Math.abs(pu - 6) < 1 || Math.abs(pu - L + 6) < 1) && rv % 12 < 2) l += 1.2;
    const side = w < -6 ? above : w < 7 ? line : below;
    px[y * CW + x] = pick(side, l + bay(x, y) * 0.7 + (side === line ? 0.8 : 0));
  }
  q.putImageData(im, 0, 0);
  for (const s of [-1, 1]) {
    // L'ancre dans son écubier, et ses coulures de rouille.
    const A = anchorMask(104), ax = CX + s * Math.min(262, CX - 66), ay = dy - 22;
    for (let i = 0; i < 7; i++) { const x = ax - 26 + i * 9 + hash(i, s + 5) % 5, n = 40 + hash(i, 122 + s) % 60; for (let j = 0; j < n; j++) { q.globalAlpha = 0.4 * (1 - j / n); R(q, x, ay + 48 + j, 2 + (i % 2), 1, '#7a3414'); } }
    for (let j = -62; j <= 62; j++) { const w = Math.round(60 * Math.sqrt(1 - (j / 63) ** 2)); q.globalAlpha = 0.5; R(q, ax - w - 3, ay + j, w * 2 + 6, 1, j < 0 ? '#050a12' : '#ffffff'); q.globalAlpha = 1; R(q, ax - w, ay + j, w * 2, 1, j < -30 ? '#07101c' : j < 10 ? '#0b1726' : '#102034'); }
    stamp(q, A, ax - 50, ay - 48, '#04070c'); stamp(q, A, ax - 52, ay - 52, '#8d98a4');
    q.save(); q.beginPath(); q.rect(ax - 60, ay - 60, 120, 62); q.clip(); stamp(q, A, ax - 52, ay - 52, '#b9c3cc'); q.restore();
    stamp(q, anchorMask(104, true), ax - 52, ay - 51, '#a3aeb8');
    const letter = textMask(s < 0 ? 'P' : 'A', 92);
    stamp(q, letter, CX + s * 118 - Math.round(letter.w / 2), dy - 50, '#f8f2e2');
    if (!wide) for (let n = 0; n < 4; n++) digits(q, CX + s * 30 - 5, wl + 14 + n * 27, 2, String(7 - n), '#f8f2e2'); // le tirant d'eau
  }
}));
// La demi-lune du disque (s : 0 à gauche, 1 à droite de cx), partagée le long de sa barre quand celle-ci est debout.
function disc(g, s, cx, cy, turn) {
  const ca = Math.cos(turn), sa = Math.sin(turn);
  for (let j = -DR - 6; j <= DR + 6; j++) for (let i = s ? 0 : -DR - 6; i < (s ? DR + 7 : 0); i++) {
    const r = Math.hypot(i + 0.5, j), u = i * ca + j * sa, v = j * ca - i * sa, li = (-i - j * 1.4) / (r + 1), white = Math.abs(v) < 6 || (r > 40 && r < 50);
    if (r > DR + 6) continue;
    let c;
    if (r > DR + 2) c = li > 0.5 ? '#0a1420' : '#06090f';
    else if (r > DR - 3) c = li > 0.6 ? '#f8e2a0' : li > -0.4 ? '#c89a3c' : '#7a5418';
    else if (Math.abs(v) < 1) c = '#0a1626';
    else if (white) c = li > 0 ? '#fffaf0' : '#ded4c0';
    else if (r > 52 && r < 56 && Math.abs(Math.sin(Math.atan2(v, u) * 8)) < 0.22) c = '#c89a3c';
    else c = r > DR - 6 ? '#0a1626' : li > 0.7 ? '#35618a' : li > -0.6 ? '#2a5074' : '#1e3c5a';
    R(g, cx + i, cy + j, 1, 1, c);
  }
}
function hull(g, t, k, o) {
  const { w: CW, h: CH } = o, CX = CW >> 1, dy = o.wide ? 172 : 140, wl = dy + 96, P = plating(CW, CH, dy, wl, o.wide);
  const turn = smooth(span(k, 0, 0.3)) * Math.PI / 2, z = span(k, 0.34, 1), open = Math.round(z * z * (2.4 - 1.4 * z) * (CX + 31)), crack = span(k, 0.22, 0.4), jx = Math.round(shake(o) * 0.7);
  if (open === 0 && crack > 0) R(g, CX - 1, 0, 3, CH, '#fff6d8');
  for (const s of [0, 1]) {
    const w = s ? CW - CX : CX, x = (s ? CX + open : -open) + jx, e = s ? x : x + w;
    if (open > 0) cast(g, s ? e - 12 : e + 12, 0, CH, s ? -1 : 1, 20);
    g.drawImage(P, s ? CX : 0, 0, w, CH, x, 0, w, CH);
    if (open > 0) { // la tranche de la tôle, son joint rayé
      const ex = s ? e - 12 : e;
      R(g, ex, 0, 12, CH, '#e8b030');
      for (let y = 0; y < CH; y++) for (let i = 0; i < 12; i++) if ((y + i) % 24 < 12) R(g, ex + i, y, 1, 1, '#1a1c22');
      R(g, s ? ex : ex + 10, 0, 2, CH, '#fff0c0'); R(g, s ? ex + 11 : ex, 0, 1, CH, '#3a2a10');
    } else { g.globalAlpha = 0.7; R(g, s ? e : e - 1, 0, 1, CH, '#04060c'); g.globalAlpha = 1; }
    disc(g, s, e, dy, turn);
  }
  // La lumière qui passe, la vapeur qui fuse, les reflets de l'eau sur la carène.
  const f = crack * (1 - span(k, 0.5, 0.75)), jet = span(k, 0.2, 0.3) * (1 - span(k, 0.62, 0.9));
  if (f > 0) { shine(g, CX + jx, CH / 2, 60 + open * 0.5, CH * 0.75, '#ffe2a0', 0.75 * f); shine(g, CX + jx, CH / 2, 16 + open * 0.3, CH * 0.8, '#fff6dc', 0.8 * f); }
  if (jet > 0) for (let i = 0; i < 60; i++) { const q = (t * 1.5 + i / 60) % 1, s = i % 2 ? 1 : -1, y = [0.03, 0.22, 0.61, 0.78, 0.95][i % 5] * CH; shine(g, CX + s * (open + 6 + q * 110), y - q * 26 + (hash(i, 130) % 11), 16 + q * 40, 11 + q * 26, '#f4f7f8', (1 - q) * jet * 0.95, 'source-over'); }
  if (k < 0.4) {
    g.save(); g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 60; i++) { g.globalAlpha = Math.max(0, 0.12 + 0.12 * Math.sin(t * 2.3 + i * 1.7)); R(g, hash(i, 140) % CW + Math.sin(t * 0.9 + i) * 14, wl + 8 + hash(i, 141) % (CH - wl - 10), 14 + hash(i, 142) % 26, 1, '#ffd8b0'); }
    g.restore();
  }
}

// ---------- Le tour de chacun ----------
// open : l'ouverture à l'entrée ; shut, again : la fermeture et la réouverture entre deux actes ; lead : l'attente avant
// que la page commence à paraître (ms) ; pale : une toile claire, le titre plein écran s'y écrit en bleu.
const RIDEAUX = [
  { paint: hull, open: 2300, shut: 750, again: 1700, lead: 800 },
  { paint: boxes, open: 1900, shut: 700, again: 1400, lead: 350 },
  { paint: sail, open: 2000, shut: 700, again: 1500, lead: 350, pale: true },
  { paint: velvet, open: 2000, shut: 750, again: 1500, lead: 350 },
];
export const curtainOfYear = (year) => { const c = RIDEAUX[year % RIDEAUX.length]; return { ...c, paint: (g, t, k, o) => { wipe(g, o); if (k < 1) c.paint(g, t, k, o); } }; };
