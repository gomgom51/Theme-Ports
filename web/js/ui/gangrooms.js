// Les quatre arrière-salles de « La flotte fantôme » (ui/roadlot.js shadowRoad ; propriétaire, 2027-01-01 : « it looks like a groceries list, which
// kinda breaks the vibe of this playstyle ») : dans chaque pays sous embargo, le grand patron, peint (web/img/gangs/, 245 sur 245, un point par pixel de
// l'écran en 2560 sur 1440). Il vous tourne le dos et regarde par sa fenêtre, chaque étoile éclaire la salle ; de la famille, il est assis et vous
// accueille à la façon de son pays (« there's a huge difference of culture in the way that you greet someone as a partner in these 4 countries »).
// Sur sa table, ce qu'il attend encore de vous : des colis, des enveloppes pour les services, des caisses noires pour les affaires noires. Les films
// de gang gardent leurs patrons (ui/bigabroad.js).
import { sheet } from './bigfilm.js';
import { kraft, parcel, woodBox, brief } from './bigitems.js';
import { smallCompass } from './moralcompass.js';
import { stillPic, photo } from './stillpic.js';

// Ce qu'on voit d'une peinture : grande, toute la salle ; petite (un concurrent), autour de la tête. w, h : la fenêtre découpée en 2560 sur 1440 ; x (null : au
// milieu), y. Assis, la petite a sa propre peinture (assis-petit-*) : découpée dans la grande, elle perdrait le geste d'accueil.
const VIEW = { big: { w: 241, h: 245, x: null, y: 0 }, back: { w: 201, h: 142, x: 22, y: 10 }, seat: { w: 201, h: 142, x: 0, y: 0 } };
const LIGHT = [['#26223f', '#080613'], ['#6e668c', '#1d1930'], ['#a39bb2', '#37314a'], ['#d8d2dc', '#6a6478']]; // selon l'étoile : au milieu, puis dans les coins ; sans étoile, on devine à peine quelqu'un (« can you make it darker when there's no stars? »)
const ITEMS = {
  parcel: (g, x, y, s) => parcel(g, x, y, s),
  favour: (g, x, y, s) => kraft(g, x, y - 4.2 * s, s, 0.4),
  dark: (g, x, y, s) => woodBox(g, x - 5 * s, y - 8 * s, 10 * s, 8 * s, '#574c78'),
  any: (g, x, y, s) => brief(g, x, y, s * 0.9),
};
function wash(g, W, H, c) { g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
function room(g, W, H, f, lv, { kinds = [], angry = false, small = false } = {}) {
  const home = lv >= 4, pic = photo(`img/gangs/${!home ? 'dos' : small ? 'assis-petit' : 'assis'}-${f}.webp`); if (!pic) return; // pas encore là : la salle reste noire, stillpic.js la repeint à l'arrivée
  // À la taille d'origine, point pour point ; ailleurs, agrandie ou réduite pour remplir le cadre.
  const V = VIEW[!small ? 'big' : home ? 'seat' : 'back'], fit = Math.max(W / V.w, H / V.h), k = Math.abs(fit - 1) < 0.02 ? 1 : fit, w = Math.min(pic.width, W / k), h = Math.min(pic.height, H / k);
  const x = Math.min(pic.width - w, V.x ?? Math.round((pic.width - w) / 2)), y = Math.min(pic.height - h, V.y); g.imageSmoothingEnabled = k % 1 !== 0; g.imageSmoothingQuality = 'high'; g.drawImage(pic, x, y, w, h, 0, 0, W, H); g.imageSmoothingEnabled = false;
  if (!home) { const q = g.createRadialGradient(W / 2, H * 0.5, H * 0.1, W / 2, H * 0.5, Math.max(W, H) * 0.72); LIGHT[lv].forEach((c, i) => q.addColorStop(i, c)); wash(g, W, H, q); }
  if (angry) wash(g, W, H, '#ff7468'); // la vendetta : la salle au rouge
  if (small) return;
  const u = Math.max(2, Math.min(W / 92, H / 84)), base = H - Math.round(H * 0.042);
  kinds.forEach(({ k: kind, n }, i) => { const at = Math.round((W * (i + 0.5)) / kinds.length - 5 * u), few = Math.min(n, 3); for (let j = few - 1; j >= 0; j--) ITEMS[kind](g, at + Math.round((j - (few - 1) / 2) * 3 * u), base - Math.round(j * 1.6 * u), u); });
}
/** La salle du patron du pays f pour la compagnie c : lv, son étoile ; kinds, ce qui reste sur la table ([{ k, n }]) ; angry : la vendetta. */
export const gangRoom = (state, key, f, lv, o = {}) => stillPic(state, `gang-${key}-${f}`, `${lv}|${o.angry}|${(o.kinds || []).map((x) => `${x.k}${x.n}`)}`, (g, W, H) => room(g, W, H, f, lv, o));
/** Le petit compas de la barre du haut, immobile. */
export const stillCompass = (state, v, from, rest, win) => stillPic(state, 'gang-compass', `${v}|${from}|${rest}`, (g, W, H) => {
  const cv = sheet(W, H, () => {}); smallCompass(cv).frame(0, { v, from, rest, win, dark: false }, H / 34); g.drawImage(cv, 0, 0);
});
