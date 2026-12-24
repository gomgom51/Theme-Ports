// Le bureau de la compagnie, repeint en profondeur (choix du propriétaire, 2026-12-24 : « Repainted in depth ») : dix pièces
// peintes d'avance (web/img/office/, tools/office-rooms/), une par niveau et une par niveau sur la liste noire, leurs fenêtres
// transparentes (la vue : officeview.js). Le jeu pose dessus ce qui est au joueur : son emblème, la maquette de son plus beau
// navire, ses hauts faits, ses trophées, ses méfaits, et l'auditeur des actionnaires (officeauditor.js).
// officePicture() rend la pièce à deux pixels d'image par pixel du dessin (1568 × 504) : le panneau et les films la mettent à
// leur taille. Où se posent les choses : officerooms.js (écrit avec les pièces).
import { ramp } from './pixelship.js';
import { shipOf } from './livingstage.js';
import { logoMarkup, emblemInk, isLightColor, shade } from './logos.js';
import { honourSVG, DEED_ART } from './trophyart.js';
import { RECORD_IDS, EVIL_IDS, DEEDS, recordWeight } from '../sim/honours.js';
import { OFFICE_ROOMS } from './officerooms.js';
import { paintAuditor, AUDITOR } from './officeauditor.js';

export const OFFICE = { w: 784, h: 252, k: 2 }; // la pièce, en pixels du dessin ; k : pixels de l'image par pixel du dessin

// ---------- Images chargées à part (emblème, trophées) ----------
let version = 0, listener = null, bumpT = 0;
export const officeArtVersion = () => version;
export function onOfficeArt(fn) { listener = fn; }
const bump = () => { if (bumpT) return; bumpT = setTimeout(() => { bumpT = 0; version++; listener?.(); }, 30); };
const svgImage = (svg, done) => {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => done(null);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};
const logoAlpha = new Map(); // id → Uint8Array 64 × 64, 'loading' ou null
export function logoMask(id, size) { // aussi pour le fauteuil du joueur au conseil (councilscene.js)
  const a = logoAlpha.get(id);
  if (a === undefined) {
    logoAlpha.set(id, 'loading');
    svgImage(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128" color="#000">${logoMarkup(id)}</svg>`, (img) => {
      if (!img) { logoAlpha.set(id, null); return; }
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, 64, 64);
      const d = g.getImageData(0, 0, 64, 64).data, m = new Uint8Array(4096);
      for (let i = 0; i < 4096; i++) m[i] = d[i * 4 + 3];
      logoAlpha.set(id, m); bump();
    });
    return null;
  }
  if (!(a instanceof Uint8Array)) return null;
  let x0 = 64, y0 = 64, x1 = -1, y1 = -1;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (a[y * 64 + x] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min(size / bw, size / bh);
  const w = Math.max(1, Math.round(bw * k)), h = Math.max(1, Math.round(bh * k));
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = [];
    for (let x = 0; x < w; x++) {
      const sx0 = x0 + (x * bw) / w, sx1 = x0 + ((x + 1) * bw) / w, sy0 = y0 + (y * bh) / h, sy1 = y0 + ((y + 1) * bh) / h;
      let s = 0, n = 0;
      for (let yy = Math.floor(sy0); yy < Math.ceil(sy1); yy++) for (let xx = Math.floor(sx0); xx < Math.ceil(sx1); xx++) { s += a[yy * 64 + xx]; n++; }
      row.push(s / Math.max(1, n) > 105);
    }
    rows.push(row);
  }
  return rows;
}
// Les pièces, leurs vues et le juke-box découpé (web/img/office/).
const files = new Map(); // nom → Image, 'loading' ou null
export function officeFile(name) {
  let v = files.get(name);
  if (v === undefined) {
    v = 'loading'; files.set(name, v);
    const img = new Image();
    img.onload = () => { files.set(name, img); bump(); };
    img.onerror = () => { files.set(name, null); };
    img.src = `img/office/${name}.webp`;
  }
  return v instanceof Image ? v : null;
}
const keyOf = (tier, shadow) => `${tier + 1}${shadow ? 'b' : ''}`;
const hasTable = (held) => !!held && ((held.evil || []).length > 0 || !!held.table); // la table des méfaits n'est dressée que pour un méfait exposé (table : le film du premier, elle l'attend déjà)
/** Charge d'avance les images d'un bureau : il s'ouvre alors sans attendre. */
export function warmOffice(tier, shadow, held = null) {
  const key = keyOf(tier, shadow), t = hasTable(held) ? 't' : '';
  return [officeFile(key + t), officeFile(`vue-${key}`), officeFile(`juke-${key}${t}`)];
}

/** La pièce lampes éteintes (o.off), chargée d'avance elle aussi ; null tant qu'elle n'est pas là. */
export const darkRoom = (tier, shadow, held = null) => officeFile(`noir-${keyOf(tier, shadow)}${hasTable(held) ? 't' : ''}`);

// ---------- Ce qui est au joueur ----------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// Trophées, preuves et médailles : les dessins vectoriels (trophyart.js), réduits à leur taille dans la pièce.
const honourImgs = new Map(); // clé → Image | 'loading' | null
const drawn = new Map(); // clé:taille → canevas
function vector(key, svg) {
  const v = honourImgs.get(key);
  if (v === undefined) {
    honourImgs.set(key, 'loading');
    svgImage(svg(), (im) => { honourImgs.set(key, im); if (im) bump(); });
    return null;
  }
  return v instanceof Image ? v : null;
}
// Les voiles très transparents (faisceau du phare, halo) disparaissent : posés sur la pièce, ils feraient une tache grise.
function crisp(c, min) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) if (d.data[i] < min) d.data[i] = 0;
  g.putImageData(d, 0, 0);
  return c;
}
function honourSprite(kind, id, h) {
  const img = vector(`${kind}:${id}`, () => honourSVG(kind, id, { size: 256 })), key = `${kind}:${id}:${h}`;
  if (!img) return null;
  let c = drawn.get(key);
  if (!c) {
    c = canvas(h * 0.75, h);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
    drawn.set(key, crisp(c, 100));
  }
  return c;
}
// Médaille d'un haut fait (comme .deed-medal de la page des victoires) : ruban bleu-blanc-rouge, disque d'or et son dessin,
// couchée sur la vitrine (tilt : vue d'en haut, elle est seulement plus basse).
function medalSprite(id, H, tilt) {
  const key = `deed:${id}:${H}`, w = Math.round(H * 0.8), art = Object.hasOwn(DEED_ART, id), emoji = DEEDS[id]?.icon || '★';
  let c = drawn.get(key);
  if (c) return c;
  const img = art ? vector(`deed:${id}`, () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${DEED_ART[id]()}</svg>`) : null;
  if (art && !img) return null;
  const font = `${Math.round(w * 0.5)}px PdaIcons, sans-serif`, fontOk = art || !document.fonts || document.fonts.check(font, emoji);
  if (!fontOk) document.fonts.load(font, emoji).then(bump, () => {});
  c = canvas(w, H * tilt);
  const g = c.getContext('2d'), rw = w * 0.45, rx = (w - rw) / 2, rh = H * 0.4, r = w * 0.45, cx = w / 2, cy = H - r - 0.5;
  g.scale(1, c.height / H);
  g.save(); g.beginPath(); g.moveTo(rx, 0); g.lineTo(rx + rw, 0); g.lineTo(rx + rw, rh); g.lineTo(cx, rh * 0.8); g.lineTo(rx, rh); g.closePath(); g.clip();
  ['#2c5d8a', '#f4f0e6', '#b5402f'].forEach((col, n) => { g.fillStyle = col; g.fillRect(rx + (n * rw) / 3, 0, rw / 3 + 0.5, rh); });
  g.restore();
  const disc = (y, R) => { g.beginPath(); g.arc(cx, y, R, 0, Math.PI * 2); };
  g.fillStyle = 'rgba(0, 0, 0, 0.3)'; disc(cy + Math.max(0.6, r * 0.06), r); g.fill();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 0, cx, cy, r * 1.05);
  gr.addColorStop(0, '#f8e08a'); gr.addColorStop(0.6, '#d9a92e'); gr.addColorStop(1, '#a8801c');
  g.fillStyle = gr; disc(cy, r); g.fill();
  g.strokeStyle = '#a8801c'; g.lineWidth = Math.max(1, r * 0.11); disc(cy, r - g.lineWidth / 2); g.stroke();
  if (img) { const z = r * 1.45; g.drawImage(img, cx - z / 2, cy - z / 2, z, z); }
  else { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, cx, cy + r * 0.06); }
  crisp(c, 60);
  if (fontOk) drawn.set(key, c);
  return c;
}
// L'écusson de la compagnie : disque à sa couleur, partagé en deux tons, emblème en pixels pleins. size : son diamètre, bord
// compris, en pixels du dessin. crest : posé sur un écu doré (le grand bureau du quatrième niveau).
function badge(g, cx, cy, size, color, logo, crest) {
  const { k } = OFFICE, P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(cx + x) * k, Math.round(cy + y) * k, w * k, h * k); };
  if (crest) {
    for (let y = -17; y <= 19; y++) {
      const w = y < 5 ? 16 : Math.round(16 * Math.sqrt(Math.max(0, 1 - ((y - 5) / 15) ** 2)));
      if (w < 1) continue;
      P(-w - 1, y, w * 2 + 2, 1, '#3a2210');
      if (y > -17 && y < 19) { P(-w, y, w * 2, 1, y < -14 ? '#ffe9a8' : '#d9a63e'); P(-w, y, 2, 1, '#ffe08a'); P(w - 2, y, 2, 1, '#9a6c22'); }
    }
    P(-19, -19, 4, 4, '#3a2210'); P(-18, -18, 2, 2, '#ffe08a'); P(15, -19, 4, 4, '#3a2210'); P(16, -18, 2, 2, '#d9a63e');
  }
  const R = size / 2, r = R - Math.max(1.5, size * 0.07), rim = ramp('#efe6d2'), field = ramp(color), dark = shade(color, isLightColor(color) ? -0.3 : -0.45);
  for (let y = -Math.ceil(R) - 1; y <= R + 1; y++) for (let x = -Math.ceil(R) - 1; x <= R + 1; x++) {
    const d = Math.hypot(x + 0.5, y + 0.5);
    if (d > R + 0.7) continue;
    P(x, y, 1, 1, d > R - 0.3 ? '#1c1a1c' : d > r ? (y < -R * 0.3 && x < R * 0.2 ? rim[4] : y > R * 0.4 ? rim[1] : rim[2]) : x + y * 0.6 > 1 ? dark : field[2]);
  }
  const m = logoMask(logo, Math.round(r * 1.32));
  if (m) {
    const ink = emblemInk(color), edge = isLightColor(color) ? '#fbf8f1' : '#121b21', mh = m.length, mw = m[0].length, x0 = -Math.floor(mw / 2), y0 = -Math.floor(mh / 2);
    for (const on of [false, true]) for (let y = -1; y <= mh; y++) for (let x = -1; x <= mw; x++) {
      if (on ? m[y]?.[x] : !m[y]?.[x] && (m[y + 1]?.[x] || m[y - 1]?.[x] || m[y]?.[x + 1] || m[y]?.[x - 1])) { g.globalAlpha = on ? 1 : 0.55; P(x0 + x, y0 + y, 1, 1, on ? ink : edge); }
    }
    g.globalAlpha = 1;
  }
  P(-r * 0.6, -r * 0.6, 1, 1, '#ffffff');
}
// La lumière de chaque pièce sur ce que le jeu y pose (rouge, vert, bleu) ; l'emblème, lui, garde ses couleurs.
const LIGHT = { 1: [0.94, 0.97, 1], 2: [1, 0.96, 0.92], 3: [1, 0.9, 0.8], 4: [1, 1, 1], 5: [1, 1, 1], b: [1, 0.9, 0.78] };
function lit(img, [r, g, b]) {
  if (r + g + b === 3) return img;
  const c = canvas(img.width, img.height), q = c.getContext('2d');
  q.drawImage(img, 0, 0);
  q.globalCompositeOperation = 'multiply'; q.fillStyle = `rgb(${r * 255},${g * 255},${b * 255})`; q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(img, 0, 0);
  return c;
}

// ---------- Où se posent les distinctions ----------
// Hauteur des trophées et des méfaits, en pixels du dessin, selon la place entre deux étagères (niveau 1 à 5).
const TALL = { record: [23, 23, 20, 23, 23], evil: [21, 21, 21, 19, 21] };
const MEDAL = { h: 33, tilt: 0.66 }; // une médaille, en pixels de l'image
// Place de chaque distinction tenue (ids) dans une vitrine de n places : la sienne (son rang dans RECORD_IDS ou EVIL_IDS)
// quand la vitrine l'a, sinon la première place libre. Le 9e record (« Tout l'avenir à bord ») n'a pas de place à lui :
// huit suffisent (choix du propriétaire 2026-12-20 : « nobody needs 9 places. No game goes above 5 trophies in the case »).
function slotsOf(kind, ids, n) {
  const all = kind === 'evil' ? EVIL_IDS : RECORD_IDS, out = new Map(), used = new Set();
  for (const id of ids) { const k = all.indexOf(id); if (k >= 0 && k < n) { out.set(id, k); used.add(k); } }
  for (const id of ids) {
    if (out.has(id)) continue;
    let k = 0;
    while (used.has(k)) k++;
    if (k < n) { out.set(id, k); used.add(k); }
  }
  return out;
}
// Un record qui compte pour deux (RECORDS.weight) trône plus grand dans la vitrine, à la même place (choix du propriétaire
// 2026-12-20 : « make this one … bigger (they count as 2) »), sans toucher l'étagère du dessus.
const DOUBLE_SIZE = 1.3;
function placeOf(tier, shadow, kind, id, ids) { // { x, y, h } : milieu, base et hauteur (pixels du dessin), ou null
  const list = OFFICE_ROOMS[keyOf(tier, shadow)]?.[kind === 'evil' ? 'evil' : 'trophies'] || [], at = list[slotsOf(kind, ids, list.length).get(id)];
  if (!at) return null;
  const h = TALL[kind === 'evil' ? 'evil' : 'record'][tier], gap = list[list.length - 1][1] - list[0][1];
  return { x: at[0], y: at[1], h: kind === 'record' && recordWeight(id) > 1 ? Math.min(h * DOUBLE_SIZE, gap - 3) : h };
}
/** Place d'un trophée (kind 'record') ou d'un méfait ('evil') dans un bureau. held : les autres distinctions du même genre déjà
 * exposées (une sans place à elle prend la première libre). */
export const honourSpot = (tier, shadow, kind, id, held = []) => placeOf(tier, shadow, kind, id, [...held.filter((x) => x !== id), id]);

// ---------- La pièce ----------
const TAG_LOOK = { deeds: ['brass', 'brass', 'brass', 'brass', 'steel'], trophies: ['paper', 'brass', 'brass', 'brass', 'steel'] };
/**
 * Le bureau d'une compagnie. o : tier (0..4), shadow (liste noire), watch (sous surveillance du pacte : l'auditeur), color, logo,
 * model { typeId, color, logo, name }, held { record: [ids], evil: [ids], deed: [ids], table }, off (lampes éteintes, pour le film
 * d'un nouveau bureau, bigoffice.js : la pièce dans le noir, et front, la découpe de ce qui est devant qui s'assoit au bureau).
 * Rend null tant que la pièce n'est pas chargée (onOfficeArt prévient), sinon { room (canevas, fenêtres transparentes), view (la
 * photo de la vue), at (sa place), juke { x, y, w, h, sprite }, spots (où survoler chaque distinction), plates (les plaques) } ;
 * places en pixels du dessin.
 */
export function officePicture(o) {
  const { tier, shadow = false, color = '#1e3a55', logo = 'ancre', model = null, held = null } = o, { w, h, k } = OFFICE;
  const key = keyOf(tier, shadow), A = OFFICE_ROOMS[key], [base, view, box] = warmOffice(tier, shadow, held);
  const night = o.off ? darkRoom(tier, shadow, held) : null;
  if (!base || !view || !box || (o.off && !night)) return null;
  const light = LIGHT[shadow ? 'b' : tier + 1], room = canvas(w * k, h * k), g = room.getContext('2d'), spots = [], plates = [];
  g.imageSmoothingEnabled = false;
  if (!night) g.drawImage(base, 0, 0, w * k, h * k); // sinon la pièce noire passe derrière, à la fin
  if (tier === 0) drips(g, A);
  for (const [x, y, size, crest] of A.badges || []) badge(g, x, y, size, color, logo, !!crest);
  if (model && A.ship) {
    const [x, y, len] = A.ship, s = shipOf(model.typeId, { style: 'fine', len: Math.round(len), laden: false, color: model.color, logo: model.logo, name: model.name, seed: model.name || model.typeId, wear: 0, dmg: 0 });
    g.drawImage(lit(s.d.a, light), Math.round(x - s.w / 2) * k, Math.round(y - s.h) * k, s.w * k, s.h * k);
  }
  if (o.watch) { paintAuditor(g, A.watch[0], A.watch[1], k, light); spots.push({ kind: 'watch', id: 'watch', x: A.watch[0] - AUDITOR.w / 2, y: A.watch[1] - AUDITOR.h, w: AUDITOR.w, h: AUDITOR.h }); }
  const put = (kind, id, img, x, y) => { // x : le milieu, y : la base
    const X = Math.round(x * k - img.width / 2), Y = Math.round(y * k) - img.height;
    if (kind !== 'deed') { g.fillStyle = 'rgba(8, 6, 10, 0.35)'; g.fillRect(X + 2, Y + img.height - 1, img.width - 2, 2); }
    g.drawImage(lit(img, light), X, Y);
    spots.push({ kind, id, img, x: X / k, y: Y / k, w: img.width / k, h: img.height / k });
  };
  if (held) {
    (held.deed || []).forEach((id, n) => { const at = A.deeds[n], img = at && medalSprite(id, MEDAL.h, MEDAL.tilt); if (img) put('deed', id, img, at[0], at[1] + (MEDAL.h * MEDAL.tilt) / k / 2); });
    for (const kind of ['record', 'evil']) for (const id of held[kind] || []) {
      const at = placeOf(tier, shadow, kind, id, held[kind]), img = at && honourSprite(kind, id, Math.round(at.h * k));
      if (img) put(kind, id, img, at.x, at.y);
    }
  }
  plates.push({ kind: 'deed', x: A.deedTag[0], y: A.deedTag[1], look: shadow ? 'brass' : TAG_LOOK.deeds[tier] }, { kind: 'record', x: A.trophyTag[0], y: A.trophyTag[1], look: shadow && tier ? 'brass' : TAG_LOOK.trophies[tier] });
  if (hasTable(held)) plates.push({ kind: 'evil', x: A.evilTag[0], y: A.evilTag[1], look: 'evil' });
  if (night) return unlit(room, night, model && A.ship);
  const [x, y] = A.juke, sprite = canvas(box.width, box.height), q = sprite.getContext('2d');
  q.drawImage(box, 0, 0);
  q.globalCompositeOperation = 'destination-out'; // un méfait posé devant le juke-box reste devant
  for (const s of spots) if (s.img) q.drawImage(s.img, s.x - x, s.y - y, s.w, s.h);
  return { room, view, at: A.view, spots, plates, juke: { x, y, w: box.width, h: box.height, sprite } };
}
// Lampes éteintes : ce que le jeu a posé (things) s'assombrit, la pièce noire vient dessous. noir-*.webp : la pièce, et sous elle
// la découpe du bureau ; la maquette (ship : sa place), posée devant lui, s'y ajoute.
const DIM = [0.2, 0.25, 0.4];
function unlit(things, img, ship) {
  const { w, h, k } = OFFICE, room = lit(things, DIM), g = room.getContext('2d'), front = canvas(w * k, h * k), q = front.getContext('2d');
  g.imageSmoothingEnabled = q.imageSmoothingEnabled = false;
  g.globalCompositeOperation = 'destination-over'; g.drawImage(img, 0, 0, w, h, 0, 0, w * k, h * k);
  q.drawImage(img, 0, h, w, h, 0, 0, w * k, h * k);
  if (ship) { const [x, y, len] = ship, X = (x - len / 2 - 4) * k, W = (len + 8) * k; q.drawImage(things, X, 0, W, y * k, X, 0, W, y * k); }
  return { room, front };
}
// Le cagibi : la bouilloire fume, le ciré goutte, le toit fuit dans le seau.
function drips(g, A) {
  const { k } = OFFICE, P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x) * k, Math.round(y) * k, w * k, h * k); };
  for (let i = 0; i < 9; i++) P(A.steam[0] + Math.sin(i * 0.9) * (1 + i * 0.3), A.steam[1] - 2 - i * 2, 1 + (i % 3 === 0), 1, `rgba(236, 240, 240, ${0.62 - i * 0.06})`);
  for (const [x, y0, y1] of A.drip) for (const u of [0.12, 0.44, 0.83]) { P(x, y0 + (y1 - y0) * u, 1, 2, '#bfe0ee'); }
  const [x, y] = A.leak;
  for (const u of [0.06, 0.3, 0.52, 0.71, 0.93]) P(x, 48 + (y - 48) * u, 1, 3, '#cfe6f0');
  for (const e of [-3, 3]) P(x + e, y - 2, 1, 1, '#cfe6f0');
}
/** L'image d'une pièce entière, sa vue comprise (la photo) : le fond du panneau, les films. */
export function withView(p) {
  const { w, h, k } = OFFICE, c = canvas(w * k, h * k), g = c.getContext('2d'), [x, y, vw, vh] = p.at;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#17130f'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(p.view, x * k, y * k, vw * k, vh * k);
  g.drawImage(p.room, 0, 0);
  return c;
}
