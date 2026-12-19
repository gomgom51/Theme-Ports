// Ancres de note du Salon naval (le jury note chaque navire de 0 à 5 ancres, plus l'ancre « Coup de cœur du jury ») :
// une ancre dessinée exprès, plus trapue que l'ancre maîtresse du logo (`anchorShapes`, réservée à la marque), lisible
// à 16-20 px : organeau, jas droit, verge, bras en arc, pattes en pelle, diamant rond. Remplie d'une matière, cernée
// d'un ton sombre de cette matière (un trait d'encre la noircit à 20 px). Pas d'or pour la note : l'or reste à la
// réputation ★ et aux honneurs ; seule l'ancre du coup de cœur est dorée, avec une flamme de pavois, et se place à
// part, après un blanc. Pas de cœur rouge : le prix du défilé est 💚.
// Écrit web/img/salon/{ancre,ancre-vide,ancre-favori}.svg : node tools/icons/salon.mjs
import fs from 'fs';
import path from 'path';

// La finition des ancres pleines : choix du propriétaire (samples 2026-12-19 : argent poli, bronze marine, cristal).
const FINITION = 'argent';

// Silhouette, boîte 0 0 100 100. grow > 0 : la même, épaissie de grow de chaque côté (le contour, dessiné derrière).
function forme(fill, grow = 0) {
  const F = `fill="${fill}"`;
  const j = grow ? ` stroke="${fill}" stroke-width="${grow * 2}" stroke-linejoin="round"` : '';
  const patte = 'M9 47L29 55L19 71Z';
  return `<circle cx="50" cy="13" r="8" fill="none" stroke="${fill}" stroke-width="${7.5 + grow * 2}"/>`
    + `<rect x="25" y="25" width="50" height="9" rx="2" ${F}${j}/>`
    + `<rect x="43.5" y="20" width="13" height="64" ${F}${j}/>`
    + `<path d="M17 58C20 77 33 87 50 87S80 77 83 58" fill="none" stroke="${fill}" stroke-width="${11 + grow * 2}"/>`
    + `<circle cx="50" cy="86" r="7.5" ${F}${j}/>`
    + `<path d="${patte}" ${F}${j}/><path d="${patte}" ${F}${j} transform="translate(100 0) scale(-1 1)"/>`;
}

// Matières : un dégradé en biais, un reflet en travers et un éclat le long de la verge.
const metal = (stops, reflet, eclat) => (u) => `<linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1">`
  + stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('') + '</linearGradient>'
  + `<rect width="100" height="100" fill="url(#${u}g)"/><path d="M0 52L100 22L100 30L0 60Z" fill="${reflet}" opacity=".75"/>`
  + `<path d="M46 22H50V80H46Z" fill="${eclat}" opacity=".8"/>`;
const MATIERES = {
  argent: { fond: metal([[0, '#f4f7f8'], [0.45, '#c9d1d5'], [0.75, '#9aa6ad'], [1, '#76828a']], '#fff', '#fff'), trait: '#46525a' },
  bronze: { fond: metal([[0, '#e7a56a'], [0.5, '#b4683a'], [1, '#7a3f20']], '#f6c99a', '#f3c08e'), trait: '#55290f' },
  // Cristal : facettes bleu pâle. Proche des bleus du brise-glace 🧊 : se lit comme de la glace près d'un nom de navire.
  cristal: {
    fond: () => '<rect width="100" height="100" fill="#cfeaf4"/><path d="M0 0L60 0L30 40Z" fill="#e9f7fb"/>'
      + '<path d="M60 0L100 0L100 30L55 45Z" fill="#b5dbea"/><path d="M0 40L30 40L55 45L20 70L0 70Z" fill="#a7d2e4"/>'
      + '<path d="M55 45L100 30L100 65L70 75Z" fill="#dff2f8"/><path d="M0 70L20 70L50 100L0 100Z" fill="#c1e2ee"/>'
      + '<path d="M20 70L55 45L70 75L50 100Z" fill="#8cc3d9"/><path d="M70 75L100 65L100 100L50 100Z" fill="#b0d8e8"/>'
      + '<path d="M46 22H50V80H46Z" fill="#fff" opacity=".9"/>',
    trait: '#2c6a8a',
  },
  or: { fond: metal([[0, '#fff0a8'], [0.45, '#f0bf3a'], [1, '#a8700e']], '#fff8d0', '#fff8d0'), trait: '#6e4806' },
  // Ancre vide : pâle, mais son contour tient 3,7:1 sur le papier des fiches (2 ancres vides restent visibles à 16 px).
  vide: { fond: () => '<rect width="100" height="100" fill="#ece4d2"/>', trait: '#8f8266', ow: 2.6 },
};
// La flamme de pavois du coup de cœur, au bout du jas : bleu et jaune des pavillons de la médaille « Grand pavois ».
const FLAMME = '<path d="M75 29.5L99 22L92 31L99 40L75 33.5Z" fill="#2b5e9e" stroke="#6e4806" stroke-width="2.6" stroke-linejoin="round"/>'
  + '<path d="M75 29.5L99 22L95 26.5L75 31.5Z" fill="#f2c230"/>';

function ancre(id, m, extra = '') {
  const { fond, trait, ow = 3.4 } = MATIERES[m];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -2 102 104" width="25.5" height="26"><defs><mask id="${id}">${forme('#fff')}</mask></defs>`
    + `${forme(trait, ow)}<g mask="url(#${id})">${fond(id)}</g>${extra}</svg>`;
}

export const SALON_SVG = {
  ancre: ancre('salon-a', FINITION),
  'ancre-vide': ancre('salon-v', 'vide'),
  'ancre-favori': ancre('salon-f', 'or', FLAMME),
};

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../web/img/salon');
  fs.mkdirSync(out, { recursive: true });
  for (const [k, s] of Object.entries(SALON_SVG)) fs.writeFileSync(path.join(out, `${k}.svg`), s);
  console.log(`${Object.keys(SALON_SVG).length} ancres dans web/img/salon/ (finition ${FINITION})`);
}
