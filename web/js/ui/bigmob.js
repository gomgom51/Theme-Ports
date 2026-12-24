// La bande et ses affaires, en grand écran : le patron au feutre à ruban ambre, ses gros bras, la berline, les camions, le colis, le
// chien des garde-côtes ; le quai de nuit et la coque vue de près. Pour bigshade.js et bigdark.js.
import { R } from './pixel.js';
import { dark, SKINS, human, steam, lite, oval, shine, grad, GW, starry, orb, tint, calm, GH, keep, sheet, vessel, mine } from './bigfilm.js';
import { parcelSprite } from './parcelart.js';
import { far, hullOf, painted, eyes } from './bigcast.js';

export const AMBER = '#d99a2b';
const part = (g, x, y, s, d = 1) => (a, b, w, h, c) => R(g, d > 0 ? x + a * s : x - (a + w) * s, y + b * s, w * s, h * s, c);
// Le feutre : calotte basse et pincée, bord qui plonge devant, ruban ; jamais de mèches sur les côtés.
export const felt = (P, c, ribbon) => { P(-2.4, -26.4, 5.8, 3, c); P(-1.6, -27, 1.8, 0.8, c); P(1, -27, 1.8, 0.8, c); P(-2.4, -26.4, 1.4, 3, dark(c, 0.7)); P(-2.6, -24.2, 6.2, 1.2, ribbon); P(-4.4, -23.2, 9.4, 0.9, dark(c, 0.8)); P(3.4, -22.6, 2, 0.8, dark(c, 0.6)); };
// Le patron, le même dans tous les films : long manteau au col relevé, feutre noir à ruban ambre, col blanc et cravate noire, barbe de
// trois jours ; grin : son sourire, une dent en or ; bare : tête nue. Ses yeux à demi fermés : lids, après lui.
export const BOSS = '#dcaa80', BOSS_COAT = '#30303a';
export function boss(g, t, x, y, s, p = {}) {
  const S = BOSS, c = BOSS_COAT; human(g, x, y, { s, k: 0, coat: c, legs: '#1b1b1f', hat: 'bare', ...p, skin: S, hair: S }); const P = part(g, Math.round(x), Math.round(y), s), q = p.back ? 1 : 0; if (p.back) P(-2, -23, 5, 5, '#3a2a20'); P(-5, -9, 11, 6, c); P(-5, -9, 2, 6, '#22222a');
  if (!q) { P(0, -9, 1, 6, '#1c1c22'); P(-2, -17.6, 5, 2, '#f0ece0'); P(-0.6, -17, 2.2, 1.4, '#14141a'); P(-0.2, -16, 1.4, 6, '#14141a'); P(-4, -18.6, 2, 3, '#3c3c48'); P(3, -18.6, 2, 3, '#4a4a58'); P(-2, -19.8, 5, 2.4, '#b88a66'); for (let i = 0; i < 7; i++) P(-1.8 + (i * 1.9) % 4.6, -19.6 + (i % 3) * 0.7, 0.4, 0.4, '#8c6448'); P(0.2, -21.4, 1, 1.8, '#c08e68'); if (p.grin) { P(-1.4, -19.4, 4, 1.5, '#4a2018'); P(-1.1, -19.3, 3.4, 1, '#f8f0dc'); P(1.2, -19.3, 0.9, 1, '#ffc830'); } else P(-0.8, -18.9, 3, 0.6, '#5a2a1a'); }
  if (p.bare) { P(-2.4, -24, 5.8, 2.2, '#2a1a12'); P(-2.4, -24, 1, 4, '#2a1a12'); P(2.6, -24, 0.9, 4, '#2a1a12'); } else felt(P, '#1c1c24', AMBER); if (!q && p.smoke !== false) { P(2, -18.9, 3, 0.7, '#f4f0e4'); P(5, -18.9, 0.8, 0.8, Math.sin(t * 3) > -0.3 ? '#ff8a3a' : '#c8402e'); steam(g, t, x + 5.5 * s, y - 20 * s, { n: 5, rise: 20, drift: 4, r0: 1, r1: 5, c: '#8c94a4' }); }
}
export const lids = (g, x, y, s, dx = 0, dy = 0) => { eyes(g, x, y, s, dx, dy); for (const e of [-1.7, 0.8]) { R(g, x + e * s, y - 22.2 * s, 2 * s, 0.9 * s, '#a87c5a'); R(g, x + e * s, y - 21.4 * s, 2 * s, Math.max(1, 0.3 * s), '#3a2418'); } };
// ses yeux fermés, calmes : deux traits qui tombent vers les tempes, les sourcils détendus (le soupir de biggang.js, le non de bigshade.js)
export const shutEyes = (g, x, y, s) => { const X = Math.round(x + 0.6 * s), E = Math.round(y - 20.6 * s); for (const d of [-1, 1]) { R(g, X + d * 7 - 6, E - 9, 12, 14, BOSS); for (let i = 0; i < 3; i++) R(g, X + d * (4 + i * 4) - 2, E - 2 + i, 4, 3, '#1c100e'); R(g, X + d * 8 - 4, E - 8, 8, 1, '#8a5e44'); } };
export function trench(g, x, y, s, p = {}) { // l'homme des quais : imperméable mastic, chapeau brun, lunettes noires
  const S = SKINS[4], c = '#b89c6c'; human(g, x, y, { s, k: 4, coat: c, legs: '#4a3c30', hat: 'bare', ...p, skin: S, hair: S }); const P = part(g, Math.round(x), Math.round(y), s); P(-5, -9, 11, 6, c); P(-5, -9, 2, 6, '#947a50'); P(0, -9, 1, 6, '#947a50'); P(-4, -11, 9, 1.2, '#6a4c30'); P(0, -11.2, 1.6, 1.6, '#e0c070'); P(-4, -18.8, 2.2, 3, '#a88c5c'); P(3, -18.8, 2.2, 3, '#ccb080'); P(-2.4, -21.6, 5.8, 1.7, '#0a0a0e'); P(-1.8, -21.4, 1, 0.5, '#6a7080'); P(1.4, -21.4, 1, 0.5, '#6a7080'); felt(P, '#6a4a34', '#3a281c');
}
export function goon(g, x, y, s, p = {}) { // un gros bras : crâne ras, lunettes noires, costume
  const S = SKINS[p.k ?? 0]; human(g, x, y, { s, k: 0, coat: '#1a1a20', legs: '#121216', hat: 'bare', ...p, skin: S, hair: S }); const P = part(g, Math.round(x), Math.round(y), s); if (p.back) return; P(-1, -17, 3, 3, '#f0ece0'); P(0, -17, 1, 4, '#8c2430'); P(-2.4, -21.6, 5.8, 1.7, '#08080a'); P(-1.8, -21.4, 1, 0.5, '#5a6070'); P(1.4, -21.4, 1, 0.5, '#5a6070'); P(-5, -17, 1, 3, '#1a1a20'); P(5, -17, 1, 3, '#24242c');
}
export function sedan(g, x, y, s, { d = -1, on = 1, c = '#101014' } = {}) { // la berline noire, de profil ; y : le sol
  const P = part(g, x, y, s, d), hi = lite(c, 0.16); P(-24, -13, 48, 8, c); P(-23, -14, 46, 1, hi); P(-13, -21, 26, 8, c); P(-11, -22, 22, 1, hi); P(-11, -20, 10, 6, '#2c3850'); P(1, -20, 10, 6, '#2c3850'); P(-10, -20, 3, 6, '#46587c'); P(2, -20, 3, 6, '#46587c'); P(-24, -6, 48, 1, '#8c929c'); P(0, -13, 0.6, 7, '#000000'); P(-25, -7, 3, 2, '#b8bcc4'); P(22, -7, 3, 2, '#b8bcc4');
  for (const a of [-15, 15]) { const X = d > 0 ? x + a * s : x - a * s; oval(g, X, y - 4 * s, 5 * s, 4.6 * s, '#050507'); oval(g, X, y - 4 * s, 2.2 * s, 2 * s, '#a8aeb8'); } P(22, -12, 2, 3, on ? '#fff6c8' : '#8c8c84'); P(-24, -12, 1.4, 3, '#c8302c'); if (on) { const X = d > 0 ? x + 24 * s : x - 24 * s; shine(g, X, y - 10 * s, 26 * s, 12 * s, '#fff0b0', 0.55 * on); }
}
export function lorry(g, x, y, s, { d = -1, on = 1, box = '#8a4a2c', cab = '#c8ccd0' } = {}) { // un camion et sa remorque-conteneur ; x : l'avant
  const P = part(g, x, y, s, -d); P(0, -21, 11, 17, cab); P(0, -21, 11, 1, lite(cab, 0.4)); P(1, -19, 6, 7, '#2c3850'); P(1, -19, 2, 7, '#46587c'); P(0, -7, 1.4, 3, '#8c929c'); P(12, -26, 50, 21, box); for (let i = 0; i < 16; i++) P(13.4 + i * 3, -24.6, 1, 18, dark(box, 0.8)); P(12, -26, 50, 1, lite(box, 0.3)); P(11, -5, 51, 2, '#1c1c22');
  for (const a of [4, 18, 24, 50, 56]) { const X = d < 0 ? x + a * s : x - a * s; oval(g, X, y - 2.6 * s, 3 * s, 2.7 * s, '#060608'); oval(g, X, y - 2.6 * s, 1.2 * s, 1.1 * s, '#8c929c'); } P(-0.6, -10, 1.4, 2.4, on ? '#fff6c8' : '#8c8c84'); if (on) shine(g, x, y - 9 * s, 22 * s, 11 * s, '#fff0b0', 0.55 * on);
}
// Un colis, posé en (x, y), bas et milieu. look : l'allure de celui de l'offre (parcelLook, ui/parcelart.js), le même dessin que sur sa carte,
// agrandi d'un nombre entier ; sans elle (vieille note, vieille partie), le paquet brun.
const parcelDots = (s) => Math.max(1, Math.round(s * 0.3));
export const parcelBox = (s, look) => { if (!look) return [10 * s, 8.4 * s]; const c = parcelSprite(look), k = parcelDots(s); return [c.width * k, c.height * k]; }; // sa largeur et sa hauteur : la main se place dessus
export const parcel = (g, x, y, s, look) => {
  if (look) { const c = parcelSprite(look), k = parcelDots(s); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - c.width * k / 2), Math.round(y - c.height * k), c.width * k, c.height * k); return; }
  R(g, x - 5 * s, y - 7 * s, 10 * s, 7 * s, '#b8864a'); R(g, x - 5 * s, y - 7 * s, 10 * s, s, '#dcac6c'); R(g, x + 4 * s, y - 7 * s, s, 7 * s, '#8a5f30'); R(g, x - 0.5 * s, y - 7 * s, s, 7 * s, '#f0e2bc'); R(g, x - 5 * s, y - 4 * s, 10 * s, s, '#f0e2bc'); R(g, x - 2 * s, y - 8.4 * s, 1.6 * s, 1.4 * s, '#f0e2bc'); R(g, x + 0.6 * s, y - 8.4 * s, 1.6 * s, 1.4 * s, '#f0e2bc');
};
export function hound(g, x, y, s, t, { d = 1, walk = false, sniff = 0, up = 0, cap = 0, vest = '#2c5a9c' } = {}) { // le chien des garde-côtes ; sniff : le nez au sol ; up : il regarde en l'air ; sinon assis
  const P = part(g, x, y, s, d), C = '#a86c38', L = '#c88c50', D = '#5c3820', k = walk ? Math.sin(t * 16) : 0;
  if (walk) { for (const [a, q] of [[-7, k], [-4, -k], [4, k], [7, -k]]) P(a, -5 + Math.max(0, q), 2, 5 - Math.max(0, q), a % 2 ? D : C); P(-8, -11, 17, 6, C); P(-8, -11, 17, 1, L); P(-3, -11.5, 9, 6, vest); P(-10, -14 + Math.sin(t * 20) * 1, 2, 5, C); } else { P(-7, -5, 9, 5, C); P(-6, -9, 8, 5, C); P(-4, -13, 8, 6, C); P(-1, -18 - up, 6, 8, C); P(3, -9, 2.4, 9, L); P(0, -8, 2.4, 8, C); P(-3, -13, 7, 5, vest); P(-10, -3 + Math.sin(t * 14) * 0.8, 4, 1.6, C); }
  const hx = walk ? 8 : 2, hy = walk ? -17 + sniff * 9 : -20 - up; P(hx, hy, 7, 7, C); P(hx, hy, 7, 1, L); P(hx + 6, hy + 3 - up * 1.4, 5, 3.4, L); P(hx + 10, hy + 2.6 - up * 1.4, 1.6, 1.6, '#14161c'); P(hx - 1, hy + 0.6, 2.4, 6, D); P(hx + 3.6, hy + 1.6 - up * 0.6, 1.8, 1.8, '#ffffff'); P(hx + 4.4, hy + 1.8 - up * 1, 0.9, 0.9, '#14161c'); if (up > 0.5) P(hx + 7, hy + 5.4, 2, 2.4, '#e0607c');
  if (cap) { P(hx - 1, hy - 4, 9, 3, '#f0ece0'); P(hx - 1, hy - 1, 9, 1, '#1a2440'); P(hx + 4, hy - 3, 1, 1, '#f2cf4a'); }
}
// Le quai de nuit : ciel, ville endormie, eau noire, pavés sombres. mood : 'night' ou 'dusk'.
export function darkQuay(g, t, y = 262, { hz = 178, moon = [506, 54], stars = 130 } = {}) {
  g.drawImage(grad(['#050a1a', '#0b1430', '#182648', '#2c3c62'], GW, hz), 0, 0); starry(g, t, stars, GW, hz - 30); if (moon) { orb(g, moon[0], moon[1], 15, '#f4f0dc', '#d8d4c0'); shine(g, moon[0], moon[1], 90, 70, '#a8b8e8', 0.22); } g.drawImage(tint(far('dusk'), 'mobfar', '#141c3c', 0.62, 'source-atop'), -20, hz - 90); calm(g, t, hz, GH, ['#1c2c50', '#122040', '#0a142c'], ['#46608c', '#2c4470'], 90);
  g.drawImage(keep(`mob-quay${y}`, () => sheet(GW, GH - y, (c) => { c.drawImage(grad(['#4c4a5c', '#34323f', '#201f2a'], GW, GH - y), 0, 0); R(c, 0, 0, GW, 4, '#7c788c'); R(c, 0, 4, GW, 2, '#24222e'); for (let r = 0, yy = 12; yy < GH - y; r++, yy += 8 + r * 2) { R(c, 0, yy, GW, 1, '#242330'); for (let x = (r % 2) * 20 - 10; x < GW; x += 38 + r * 8) R(c, x, yy, 1, 8 + r * 2, '#242330'); } })), 0, y);
}
export const streetLamp = (g, x, y, h, k = 1) => { R(g, x - 3, y - h, 6, h, '#1c1e28'); R(g, x - 3, y - h, 2, h, '#3a3e4c'); R(g, x - 8, y - 6, 16, 6, '#1c1e28'); R(g, x - 13, y - h - 6, 26, 6, '#1c1e28'); R(g, x - 9, y - h, 18, 6, k > 0.2 ? '#ffe4a0' : '#5c5a50'); if (k > 0) { shine(g, x, y - h + 4, 60, 50, '#ffc868', 0.7 * k); shine(g, x, y + 8, 120, 26, '#ffc060', 0.4 * k); } };
export const NIGHT = '#8494c0'; // la nuit sur une coque
export const nightShip = (v, a = 0.75) => tint(v.img, v.key, NIGHT, a);
// La coque de votre navire de tout près : son bordé, son nom, la lisse à la hauteur y ; night : assombrie.
export function wall(g, o, y, { night = 1, x0 = -10, x1 = GW + 10, nameX = 470, w = 340, rail = true } = {}) {
  const v = vessel(o, 0, 250), c = dark(hullOf(v), night ? 0.55 : 1), C = dark(mine(o), night ? 0.8 : 1); R(g, x0, y, x1 - x0, GH - y, c); R(g, x0, y, x1 - x0, 5, night ? '#a8acb8' : '#f4f0e4'); R(g, x0, y + 5, x1 - x0, 10, C); R(g, x0, y + 15, x1 - x0, 3, dark(c, 0.6)); for (let x = x0 + 40; x < x1; x += 84) { R(g, x, y + 18, 1, GH, dark(c, 0.7)); for (let j = y + 30; j < GH; j += 14) R(g, x - 4, j, 2, 2, lite(c, 0.12)); } painted(g, o.ship?.name || '', nameX, y + 34, w); if (rail) railing(g, y, x0, x1, night);
}
export const railing = (g, y, x0, x1, night = 1) => { const a = night ? '#9ca0b0' : '#f4f0e4', b = night ? '#6c7084' : '#c4c0b4'; R(g, x0, y - 30, x1 - x0, 4, a); R(g, x0, y - 15, x1 - x0, 2, b); for (let x = x0 + 14; x < x1; x += 46) R(g, x, y - 30, 4, 31, a); };
