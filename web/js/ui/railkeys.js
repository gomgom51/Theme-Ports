// Les sept touches du panneau de commande (choix du propriétaire, 2027-01-02 : « white keys ») : la touche blanche en relief des
// boutons de vitesse, un dessin à l'encre noire et une seule petite partie en couleur, celle de sa lumière (« only one part on the
// button is with a bit of color from the light of the button, the rest is drawn in black »). Enfoncée, elle devient bleu marine et
// s'éclaire. Rien ici ne lit la partie : ui/rail.js pose ces dessins et dit lesquels sont allumés.
// La touche se compte en points, comme ui/railart.js : 1 point = 2 pixels de l'écran en 2560 × 1440. Ce qu'elle montre est peint au
// demi-point : cinq dessins et la bulle du conseiller (ui/keyart.js), la maison de la compagnie (ui/railoffice.js), le visage du conseiller.
import { mix } from './advisorkit.js';
import { cutImage } from './portraits.js';
import { OFFICE_ART, drawOffice } from './railoffice.js';
import { canvas } from './railart.js';
import { KEY_ART, keyArt } from './keyart.js';
import { rgb } from './pixmath.js';

export const KEY = { w: 46, h: 39 }; // une touche entière
// La lumière d'une touche enfoncée, et son halo sur la tôle.
const LIGHT = { alerts: '#ff6a55', fleet: '#7cc8ff', broker: '#ffe9b8', office: '#ffd58a', markets: '#9be87c', ports: '#a45cff', advisor: '#d8ecff' };
export const HALO = { alerts: '#ff5a43', fleet: '#8fd4ff', broker: '#ffffff', office: '#e4ebef', markets: '#a8f08a', ports: '#a45cff', advisor: '#ffffff' };
// La petite partie en couleur : ce qu'on entend de la cloche, la mer, l'étiquette du prix, la flèche, le soleil, la bulle du conseiller. Le
// Bureau a la couleur de la compagnie.
const SPOT = { alerts: '#d02a1c', fleet: '#2384cc', broker: '#ecc04a', markets: '#2f9e4f', ports: '#8b4fee', advisor: '#4aa3da' };
// Les encres : le trait, trois gris, le blanc, puis le trait posé à même la touche. Le jour sur la touche blanche, la nuit (mode sombre) ou
// allumée sur la touche bleu marine.
const DAY = ['#1c2a33', '#4a5861', '#87939a', '#bcc5c8', '#ffffff', '#1c2a33'], NIGHT = ['#0b1826', '#39536d', '#7d93a8', '#c3cfd9', '#f3f0e6', '#f3f0e6'];
const glowing = (L) => ['#0b1826', mix('#16304a', L, 0.35), mix('#1e3a55', L, 0.8), mix(L, '#ffffff', 0.55), '#ffffff', '#ffffff'];
const shades = (c, edge) => [mix(c, '#06121c', edge), mix(c, '#06121c', 0.28), c, mix(c, '#ffffff', 0.32), mix(c, '#ffffff', 0.66), '#ffffff'].map(rgb); // la couleur, du foncé au clair
// Un dessin de ui/keyart.js, avec les encres de la touche ; ring : la cloche sonne.
function art(k, inks, color, { ring, lit }) {
  const c = canvas(KEY_ART.w, KEY_ART.h), [I, D, M, L, W, S] = inks;
  keyArt(c.getContext('2d'), k, { ink: rgb(I), S: rgb(S), T: [I, D, M, L, mix(L, W, 0.6), W].map(rgb), C: shades(color, lit ? 0.85 : 0.55), ring });
  return c;
}
const FACE = { day: ['#fffdf6', '#efe7d3', '#b3a78c', '#ffffff'], night: ['#2a4461', '#1f344b', '#0f1d2d', 'rgba(255, 255, 255, 0.14)'], lit: ['#1a334b', '#2d5479', '#10253a', 'rgba(255, 255, 255, 0.35)'] }; // haut, bas, tranche, filet de lumière

const lum = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
const inkOf = (v, inks, cuts) => inks[cuts.findIndex((c) => v < c)] ?? inks[4];
// La maison à l'encre ; son pavillon, son enseigne ou sa porte à la couleur de la compagnie.
function office(tier, color, inks) {
  const c = canvas(OFFICE_ART.w, OFFICE_ART.h), g = c.getContext('2d'), seen = new Map();
  drawOffice(g, tier, color, (col) => seen.get(col) ?? seen.set(col, inkOf(lum(...rgb(col)), inks, [0.15, 0.46, 0.56, 0.66])).get(col));
  return c;
}
// Le visage à l'encre, clair ou foncé comme le sien : les gris se comptent d'après son teint.
function face(id, inks) {
  const img = cutImage(id), d = img.data, tones = inks.slice(0, 5).map(rgb), c = canvas(80, 80), all = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) all.push(lum(d[i], d[i + 1], d[i + 2]));
  const skin = Math.min(1, Math.max(0.55, all.sort((a, b) => a - b)[Math.floor(all.length * 0.72)] / 0.6)), cuts = [0.17, 0.4, 0.62, 0.83].map((v) => v * skin);
  for (let i = 0; i < d.length; i += 4) [d[i], d[i + 1], d[i + 2]] = inkOf(lum(d[i], d[i + 1], d[i + 2]), tones, cuts);
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
}
// Une touche. down : enfoncée ; lit : sa page est ouverte ; ring : une alerte attend ; dark : mode sombre ; color : la compagnie ;
// advisor : qui conseille ; office : le niveau du bureau, de 0 à 4.
export function key(k, { down, lit, ring, dark, color, advisor, office: tier }) {
  const W = KEY.w * 2, H = KEY.h * 2, c = canvas(W, H), g = c.getContext('2d'), [top, low, rim, edge] = FACE[lit ? 'lit' : dark ? 'night' : 'day'];
  const y = down ? 4 : 0, h = H - 7, L = LIGHT[k], inks = lit ? glowing(L) : dark ? NIGHT : DAY, spot = lit && SPOT[k] ? mix(mix(SPOT[k], L, 0.6), '#ffffff', k === 'markets' ? 0.7 : 0.35) : mix(SPOT[k] || color, '#ffffff', dark ? 0.22 : 0); // plus claire sur la touche bleu marine, encore plus sur sa lumière
  const box = (x, y0, w, t, r, fill) => { g.beginPath(); g.roundRect(x, y0, w, t, r); g.fillStyle = fill; g.fill(); };
  const fade = (G, ...stops) => { stops.forEach(([at, col]) => G.addColorStop(at, col)); return G; };
  g.imageSmoothingEnabled = false;
  box(0, y, W, H - y, 10, rim); // la tranche, puis le dessus
  box(1.5, y + 1.5, W - 3, h - 1.5, 9, fade(g.createLinearGradient(0, y, 0, y + h), [0, top], [1, low]));
  g.save(); g.clip();
  if (lit) { g.fillStyle = fade(g.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 54), [0, `${L}d0`], [0.45, `${L}6c`], [1, `${L}00`]); g.fillRect(0, 0, W, H); }
  if (down) { g.fillStyle = fade(g.createLinearGradient(0, y, 0, y + 9), [0, 'rgba(0, 0, 0, 0.45)'], [1, 'rgba(0, 0, 0, 0)']); g.fillRect(0, y, W, 9); } else { g.fillStyle = edge; g.fillRect(0, 1.5, W, 1.5); }
  const x0 = 8, y0 = y + 7;
  if (k === 'office') g.drawImage(office(tier, color, inks), x0, y0);
  else if (k === 'advisor') { g.drawImage(face(advisor, inks), 2, 0, KEY_ART.w, KEY_ART.h, x0, y0, KEY_ART.w, KEY_ART.h); g.drawImage(art(k, inks, spot, { lit }), x0 + 4, y0 - 4); } // la bulle dépasse du visage
  else g.drawImage(art(k, inks, spot, { ring, lit }), x0, y0);
  g.restore();
  return c;
}
