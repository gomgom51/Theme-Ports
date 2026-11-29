// Plaque du port, dans l'en-tête de son panneau (choix du propriétaire) : le port à contre-jour, dans les
// couleurs de l'intro (les mêmes que les icônes d'équipage). À gauche sa taille, du phare (petit port) à la
// ville et ses tours (port géant) ; à droite, le coin chantier dit si l'on peut y réparer : mer vide (aucun
// chantier), bateau sur ber (petit chantier), navire sur tins (chantier naval), portique au-dessus du bassin
// (grand chantier). Les gerbes de soudure veulent toujours dire « réparations ». Plaque à pans coupés, pour
// ne pas se confondre avec les sceaux ronds de l'équipage ni avec les médailles des victoires.
import { h } from './dom.js';
import { SKY as SKY0, SEA, DARK as D, LIT } from './intro.js';

const SKY = [...SKY0, '#fde7a8']; // + le ciel pâle juste au-dessus de l'horizon
const CREAM = '#fbf3dc', SUN = '#fffbe8', WINDOW = '#f2b45e'; // étincelle, soleil blanc, fenêtres de l'entrepôt (intro)
const W = 96, H = 60, HZ = 47, G = 52.5, CUT = 7; // grille, horizon, quai, pans coupés

const r = (x, y, w, hh) => `M${x} ${y}h${w}v${hh}h${-w}Z`;
const f = (d) => `<path d="${d}" fill="${D}"/>`;
const l = (d, w) => `<path d="${d}" fill="none" stroke="${D}" stroke-width="${w}" stroke-linejoin="round"/>`;
const lit = (x, y, w, hh, c = LIT) => `<path d="${r(x, y, w, hh)}" fill="${c}"/>`;
const OUTLINE = `M${CUT} 0H${W - CUT}L${W} ${CUT}V${H - CUT}L${W - CUT} ${H}H${CUT}L0 ${H - CUT}V${CUT}Z`;

// ---------- Éléments ----------
// Phare : tour effilée, galerie, lanterne allumée, toit.
const lighthouse = (x, h0, s = 1) => {
  const top = G - h0;
  return f(`M${x - 3.6 * s} ${G}L${x - 2.2 * s} ${top + 6 * s}H${x + 2.2 * s}L${x + 3.6 * s} ${G}Z`) +
    f(r(x - 3.4 * s, top + 4.4 * s, 6.8 * s, 1.9 * s)) + f(r(x - 2.2 * s, top - 0.4 * s, 4.4 * s, 5 * s)) +
    lit(x - 1.3 * s, top + 0.5 * s, 2.6 * s, 3.2 * s) + f(`M${x - 2.9 * s} ${top - 0.2 * s}L${x} ${top - 3.6 * s}L${x + 2.9 * s} ${top - 0.2 * s}Z`) +
    l(`M${x} ${top - 3.4 * s}V${top - 5.2 * s}`, 1.6);
};
// Entrepôt à toit en dents de scie (l'intro), fenêtres allumées.
const warehouse = (x, w, h0) => {
  const teeth = Math.round(w / 6);
  let d = `M${x} ${G}V${G - h0}`, win = '';
  for (let i = 0; i < teeth; i++) {
    d += `L${x + (i + 1) * w / teeth} ${G - h0 - 3.4}V${G - h0}`;
    win += lit(x + i * w / teeth + 1.8, G - h0 + 2.2, 1.8, 1.8, WINDOW);
  }
  return f(`${d}V${G}Z`) + win;
};
// Grue de quai à flèche (l'intro) : mât, flèche, contrepoids, câble et crochet.
const jibCrane = (x, h0, reach) => {
  const top = G - h0;
  return f(r(x - 1.1, top, 2.2, h0)) + l(`M${x - 5} ${top + 1}L${x + reach} ${top + 1}`, 2) +
    l(`M${x} ${top - 3}L${x + reach * 0.85} ${top + 0.4}M${x} ${top - 3}L${x - 4.4} ${top + 0.4}`, 1.6) +
    f(r(x - 6, top + 1.6, 2.6, 3)) + l(`M${x + reach * 0.82} ${top + 1}V${top + h0 * 0.42}`, 1.6) +
    f(r(x + reach * 0.82 - 1.6, top + h0 * 0.42, 3.2, 1.8)) + f(`M${x - 3} ${G}L${x - 1} ${G - 4}H${x + 1}L${x + 3} ${G}Z`);
};
// Portique à conteneurs : jambes, entretoise, poutre, cabine, flèche relevée.
const gantry = (x, h0) => {
  const top = G - h0;
  return l(`M${x - 5} ${G}L${x - 4} ${top + 5}M${x + 5} ${G}L${x + 4} ${top + 5}`, 2.2) + l(`M${x - 4.6} ${G - h0 * 0.34}H${x + 4.6}`, 1.7) +
    f(r(x - 6.5, top + 3.6, 13, 3.4)) + f(r(x - 3, top + 0.4, 4.6, 3.4)) +
    l(`M${x + 4} ${top + 4}L${x + 6.5} ${top - 12}`, 2.4) + l(`M${x - 0.6} ${top + 0.6}L${x + 6.2} ${top - 10.4}`, 1.6);
};
// Pile de conteneurs : blocs pleins, un joint de ciel entre les rangées.
const stack = (x, w, rows) => {
  let s = '';
  for (let i = 0; i < rows; i++) s += f(r(x + (i % 2) * 1.2, G - 3.6 * (i + 1) + 0.5, w - (i % 2) * 2.4, 3.1));
  return s;
};
// Cuve ronde à toit bombé.
const tank = (x, w, h0) => f(`M${x} ${G}V${G - h0}Q${x + w / 2} ${G - h0 - w * 0.28} ${x + w} ${G - h0}V${G}Z`);
// Tours de la ville, fenêtres allumées.
const skyline = (towers) => towers.map(([x, w, h0, win = []]) => f(r(x, G - h0, w, h0)) +
  win.map(([dx, dy]) => lit(x + dx, G - h0 + dy, 1.4, 1.4)).join('')).join('');
// Petit bateau de pêche au large.
const fishingBoat = (x, y = HZ + 1.4) => f(`M${x} ${y - 3}H${x + 14}L${x + 12} ${y + 0.6}H${x + 2}Z`) + f(r(x + 7.4, y - 7, 4, 4)) +
  l(`M${x + 4} ${y - 3}V${y - 11}`, 1.6) + l(`M${x + 4} ${y - 10.4}L${x + 10} ${y - 3.4}`, 1.2);
// Navire hors de l'eau sur ses tins : coque, château arrière, cheminée, tins dessous.
const hullOnBlocks = (x, len, h0, keel) => {
  const bow = x + len, top = keel - h0, posts = Math.max(2, Math.round(len / 8));
  let s = f(`M${x} ${top}H${bow - 4}L${bow + 2} ${top - 1.6}L${bow - 1.6} ${keel}H${x + 4}L${x + 1.4} ${keel - h0 * 0.4}L${x} ${keel - h0 * 0.4}Z`) +
    f(r(x + 1, top - 6, Math.max(5, len * 0.24), 6.2)) + f(r(x + 2, top - 8.6, 2.4, 3));
  for (let i = 0; i < posts; i++) s += f(r(x + 5 + i * (len - 11) / (posts - 1), keel - 0.2, 2.4, G - keel + 0.4));
  return s;
};
// Petit bateau sur son ber (petit chantier).
const boatOnStand = (x) => f(`M${x} ${G - 7}H${x + 11}Q${x + 10.6} ${G - 4.4} ${x + 8.8} ${G - 3.6}H${x + 2.2}Q${x + 0.4} ${G - 4.4} ${x} ${G - 7}Z`) +
  f(r(x + 2.4, G - 10, 3.8, 3.2)) + l(`M${x + 2.6} ${G - 3.8}L${x + 1} ${G}M${x + 8.4} ${G - 3.8}L${x + 10} ${G}`, 1.6);
// Portique de chantier (goliath) : deux jambes, poutre épaisse, chariot et crochet.
const goliath = (x0, x1, h0) => {
  const top = G - h0, tx = x0 + (x1 - x0) * 0.56;
  return f(r(x0, top, x1 - x0, 4)) + l(`M${x0 + 1.4} ${top + 3}L${x0 + 2.6} ${G}M${x1 - 1.4} ${top + 3}L${x1 - 2.6} ${G}`, 2.6) +
    f(r(tx, top + 3.6, 4.6, 2.6)) + l(`M${tx + 2.3} ${top + 6}V${top + 11}`, 1.4) + f(r(x0 - 1, G - 2.2, 6, 2.2)) + f(r(x1 - 5, G - 2.2, 6, 2.2));
};
// Gerbe de soudure : un point chaud et de courtes étincelles qui retombent (pas l'étoile ✨, qui veut dire « neuf »).
const spark = (x, y, k = 1) => {
  const rays = [[-150, 4.2], [-115, 5], [-80, 4.6], [-45, 3.8], [-10, 3]].map(([a, len]) => {
    const t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    return `M${(x + c * 1.6 * k).toFixed(2)} ${(y - s * 1.6 * k).toFixed(2)}L${(x + c * len * k).toFixed(2)} ${(y - s * len * k).toFixed(2)}`;
  }).join('');
  return `<path d="${rays}" stroke="${LIT}" stroke-width="${1.15 * k}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${1.5 * k}" fill="${CREAM}"/>` +
    [[x + 4.8 * k, y + 4.4 * k], [x - 2.6 * k, y + 5.6 * k]].map(([a, b]) => `<circle cx="${a.toFixed(2)}" cy="${b.toFixed(2)}" r="${0.65 * k}" fill="${LIT}"/>`).join('');
};

// ---------- Les cinq tailles (partie gauche) : bandes du ciel, soleil, bout du quai, dessin ----------
// Le ciel fonce quand le port grandit : du doré du petit port au crépuscule du port géant.
const SIZES = {
  1: { bands: [7, 8, 9, 9], sun: [30, 12, SUN], quay: 44, draw: () => // le phare, sa cabane, une jetée, un pêcheur au large
    f(`M8 ${G}V${G - 7}H19V${G}Z`) + f(`M6.4 ${G - 6.6}L13.5 ${G - 12.6}L20.6 ${G - 6.6}Z`) + f(r(16, G - 12.6, 2, 4)) + lit(10.4, G - 5, 2, 2, WINDOW) +
    lighthouse(32, 30, 1.05) + f(r(44, G, 18, 1.8)) + l(`M48 ${G + 1}V${H}M56 ${G + 1}V${H}`, 1.6) + fishingBoat(66) },
  2: { bands: [5, 6, 7, 8], sun: [36, 13, SKY[8]], quay: 58, draw: () => // le port de l'intro : entrepôt, grue, phare au bout de la jetée
    warehouse(3, 20, 8) + jibCrane(31, 27, 16) + lighthouse(54, 22, 0.8) },
  3: { bands: [4, 5, 6, 7], sun: [30, 14, SKY[8]], quay: 62, draw: () => // cuves, entrepôt, deux grues, conteneurs
    tank(2, 9, 8) + tank(11.5, 7, 6) + warehouse(19, 14, 7) + jibCrane(37, 28, 14) + jibCrane(51, 24, 10) + stack(42, 8, 2) },
  4: { bands: [3, 4, 5, 6], sun: [27, 15, SKY[7]], quay: 62, draw: () => // portiques à conteneurs, piles, cuve
    tank(2, 9, 9) + stack(12, 10, 3) + gantry(31, 27) + gantry(48, 24) + stack(38, 6, 2) },
  5: { bands: [1, 2, 3, 5], sun: [30, 16, SKY[7]], quay: 62, draw: () => // la ville et ses tours, trois portiques, piles hautes
    skyline([[2, 6, 20, [[1.2, 3], [3.4, 7], [1.2, 11]]], [9, 5, 27, [[1.6, 4], [1.6, 12], [1.6, 18]]], [15, 4, 16], [20, 6, 23, [[1.2, 5], [3.4, 13]]]]) +
    l(`M11.5 ${G - 27}V${G - 32}`, 1.6) + gantry(30, 29) + gantry(44, 27) + gantry(57, 25) + stack(36, 6, 3) + stack(49.5, 5, 2) },
};
// ---------- Le coin chantier (partie droite), selon PORTS[].repair : leur taille grandit avec le niveau ----------
const YARD = [
  null,
  () => boatOnStand(74) + spark(84.4, G - 7.6, 0.85),
  () => hullOnBlocks(63.5, 28, 10.5, G - 4.2) + spark(80, G - 10),
  () => hullOnBlocks(64, 27, 9, G - 4.6) + goliath(61, 94, 40) + spark(80, G - 10) + spark(71, G - 18.6, 0.85),
];

// Le dessin (sans le cadre), gardé par combinaison taille × chantier : le panneau est refait toutes les 1,2 s.
const bodies = new Map();
function body(size, repair) {
  const key = `${size}-${repair}`;
  if (bodies.has(key)) return bodies.get(key);
  const S = SIZES[size] || SIZES[1], yard = YARD[repair];
  const bh = HZ / S.bands.length, [sx, sr, sc] = S.sun;
  let s = S.bands.map((b, i) => `<path d="${r(0, i * bh - 0.2, W, bh + 0.4)}" fill="${SKY[b]}"/>`).join('');
  s += `<path d="M${sx - sr} ${HZ}A${sr} ${sr} 0 0 1 ${sx + sr} ${HZ}Z" fill="${sc}"/><path d="${r(0, HZ, W, H - HZ)}" fill="${SEA[0]}"/>`;
  s += `<path d="M${sx - 7} ${HZ + 1.6}H${sx + 7}M${sx - 4} ${HZ + 3.4}H${sx + 4}" stroke="${sc}" stroke-width="1.2"/>`; // reflet
  s += f(r(0, G, yard ? W : S.quay, H - G)) + S.draw();
  s += yard ? yard() : f(r(S.quay - 1.6, G - 1.6, 2.4, 1.6)); // sans chantier : la mer libre et une bitte au bout du quai
  bodies.set(key, s);
  return s;
}

let uid = 0;
// La plaque d'un port : élément prêt à poser, sa légende en mots au survol (title).
export function portPlaque(P, title) {
  const id = `pp${++uid}`; // le panneau peut exister en double pendant son glissement : un id par plaque
  return h('span.port-plaque', {
    title, role: 'img', 'aria-label': title,
    html: `<svg viewBox="-2 -2 100 64" aria-hidden="true"><clipPath id="${id}"><path d="${OUTLINE}"/></clipPath>` +
      `<g clip-path="url(#${id})">${body(P.size, P.repair)}</g><path d="${OUTLINE}" fill="none" stroke="${D}" stroke-width="3" stroke-linejoin="round"/></svg>`,
  });
}
