// Les quatre arrière-salles de « La flotte fantôme » (ui/roadlot.js shadowRoad ; propriétaire, 2027-01-01 : « it looks like a groceries list, which
// kinda breaks the vibe of this playstyle ») : dans chaque pays sous embargo, la salle et le grand patron des films de gang (ui/bigabroad.js).
// Inconnu, il n'est qu'une ombre devant sa fenêtre ; chaque étoile éclaire la salle ; de la famille, il sourit et le thé est servi. Sur sa
// table, ce qu'il attend encore de vous : des colis, des enveloppes pour les services, des caisses noires pour les affaires noires.
import { parlour, chief, brew } from './bigabroad.js';
import { GW, GH, sheet } from './bigfilm.js';
import { kraft, parcel, tea, woodBox, brief } from './bigitems.js';
import { smallCompass } from './moralcompass.js';
import { R } from './pixel.js';
import { stillPic } from './stillpic.js';

const SEEN = { IR: 480, VE: 480, RU: 128, KP: 480 }; // le milieu de la vue dans la salle du film : sa fenêtre
// La lumière selon l'étoile : au milieu, puis dans les coins ; ce qu'elle laisse paraître.
const LIGHT = [['#38325c', '#0e0b1c'], ['#6e668c', '#1d1930'], ['#a39bb2', '#37314a'], ['#d8d2dc', '#6a6478'], ['#ffffff', '#b8b0bc']];
const ITEMS = {
  parcel: (g, x, y, s) => parcel(g, x, y, s),
  favour: (g, x, y, s) => kraft(g, x, y - 4.2 * s, s, 0.4),
  dark: (g, x, y, s) => woodBox(g, x - 5 * s, y - 8 * s, 10 * s, 8 * s, '#3c3550'),
  any: (g, x, y, s) => brief(g, x, y, s * 0.9),
};
let hall = null, man = null; // deux toiles d'appoint
function dim(g, W, H, [near, far]) {
  const q = g.createRadialGradient(W / 2, H * 0.5, H * 0.1, W / 2, H * 0.5, Math.max(W, H) * 0.72); q.addColorStop(0, near); q.addColorStop(1, far);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
}
function room(g, W, H, f, lv, { kinds = [], angry = false, small = false } = {}) {
  hall ||= sheet(GW, GH, () => {}); const b = hall.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = false; parlour(b, 2, f);
  const x0 = Math.max(0, Math.min(GW - W, SEEN[f] - Math.round(W / 2))), y0 = small ? 40 : 4; g.drawImage(hall, x0, y0, W, H, 0, 0, W, H);
  // Le patron, derrière sa table ; en petit, sa tête et ses épaules.
  const s = small ? H / 17 : H / 31, feet = small ? H + 13.5 * s : H + 2.6 * s, table = small ? 0 : Math.round(H * 0.21);
  man = man?.width === W && man.height === H ? man : sheet(W, H, () => {}); const m = man.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H);
  chief(m, 2, W / 2 - s * 0.5, feet, s, f, { smile: lv >= 4, fine: true, hard: true });
  if (!lv) { m.globalCompositeOperation = 'source-in'; m.fillStyle = '#07060e'; m.fillRect(0, 0, W, H); }
  if (lv) g.drawImage(man, 0, 0);
  dim(g, W, H, LIGHT[lv]);
  if (!lv) { g.drawImage(man, 0, 0); for (const e of [-1.5, 1]) R(g, Math.round(W / 2 + (e - 0.5) * s), Math.round(feet - 21.5 * s), Math.round(1.5 * s), Math.max(1, Math.round(0.7 * s)), '#ffdf9a'); } // deux yeux dans le noir
  if (angry) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ff7468'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  if (small) return;
  const y = H - table, c = ['#2c1c18', '#38241b', '#442c1f', '#543624', '#64412a'][lv]; R(g, 0, y, W, table, c); R(g, 0, y, W, 3, '#8a5f3a'); R(g, 0, y + 3, W, 2, '#1a100c'); for (let i = 0; i < 9; i++) R(g, (i * 71) % W, y + 9 + ((i * 13) % Math.max(1, table - 12)), 26 + (i % 3) * 12, 1, 'rgba(0,0,0,.28)');
  const u = Math.max(2, Math.min(W / 92, H / 84)), base = H - Math.round(table * 0.2);
  kinds.forEach(({ k, n }, i) => { const x = Math.round((W * (i + 0.5)) / kinds.length - 5 * u), few = Math.min(n, 3); for (let j = few - 1; j >= 0; j--) ITEMS[k](g, x + Math.round((j - (few - 1) / 2) * 3 * u), base - Math.round(j * 1.6 * u), u); });
  if (lv >= 4) for (const e of [-1, 1]) tea(g, Math.round(W / 2 + e * W * 0.17), base - 2 * u, u * 1.5, brew(f));
}
/** La salle du patron du pays f pour la compagnie c : lv, son étoile ; kinds, ce qui reste sur la table ([{ k, n }]) ; angry : la vendetta. */
export const gangRoom = (state, key, f, lv, o = {}) => stillPic(state, `gang-${key}-${f}`, `${lv}|${o.angry}|${(o.kinds || []).map((x) => `${x.k}${x.n}`)}`, (g, W, H) => room(g, W, H, f, lv, o));
/** Le petit compas de la barre du haut, immobile. */
export const stillCompass = (state, v, from, rest, win) => stillPic(state, 'gang-compass', `${v}|${from}|${rest}`, (g, W, H) => {
  const cv = sheet(W, H, () => {}); smallCompass(cv).frame(0, { v, from, rest, win, dark: false }, H / 34); g.drawImage(cv, 0, 0);
});
