// Équipage à contre-jour (choix du propriétaire, 2026-11-29) : une silhouette sombre de l'intro fait son métier sur
// un disque de ciel en bandes, une heure du jour par spécialité ; pont, garde-corps et anneau dans la même ombre.
// Montrées en grand à gauche des cartes (.crew-pic) : spécialités et capitaine (onglet Équipage), niveaux d'équipage
// (onglet Escale : l'équipage s'étoffe, 1, 2, 3 personnes, puis les vieux briscards). En ligne, seule la couleur se lit.
import { rect, circ } from './icons.mjs';
import { SKY, SEA, D, CREAM, SUN, MOON } from './dusk.mjs';

const R = 28, CX = 32, CY = 31, HZ = 49.4, DECK = 53.6;
let n = 0;
// Traits et pleins de la silhouette, d'une seule teinte.
const l = (d, w) => `<path d="${d}" fill="none" stroke="${D}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const f = (d) => `<path d="${d}" fill="${D}"/>`;
const o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${D}"/>`;
// Casque de chantier tourné vers la droite (dôme + visière).
const hardhat = (x, y) => f(`M${x - 5.2} ${y + 0.6}Q${x - 5} ${y - 6.4} ${x + 0.2} ${y - 6.6}Q${x + 5.4} ${y - 6.4} ${x + 5.6} ${y - 1.2}L${x + 8.2} ${y}Q${x + 8.4} ${y + 1.4} ${x + 7} ${y + 1.4}H${x - 4.6}Z`);
// Botte tournée vers la droite, posée sur le pont.
const boot = (x) => f(`M${x - 3.4} 55V51.8Q${x - 3} 50.2 ${x - 0.8} 50.4L${x + 3.8} 51.4Q${x + 4.8} 52.2 ${x + 4.2} 55Z`);
// Le disque : ciel en bandes, astre posé derrière la tête ou le buste (la silhouette ressort), mince bande de mer
// (jambes et outils restent sur le ciel clair), garde-corps et pont du navire.
function sky(bands, { sun, moon, stars, rail = true } = {}) {
  const id = 'cs' + (++n), top = CY - R, h = (HZ - top) / bands.length;
  let s = `<clipPath id="${id}"><path d="${circ(CX, CY, R)}"/></clipPath><path d="${circ(CX, CY, R)}" fill="${SKY[bands[0]]}"/><g clip-path="url(#${id})">`;
  bands.forEach((b, i) => { s += `<path d="${rect(0, top + i * h - 0.2, 64, h + 0.4)}" fill="${SKY[b]}"/>`; });
  if (stars) s += stars.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.9" fill="${CREAM}"/>`).join('');
  if (moon) s += `<circle cx="${moon[0]}" cy="${moon[1]}" r="${moon[2]}" fill="${MOON}"/>`;
  s += `<path d="${rect(0, HZ, 64, 20)}" fill="${SEA[moon ? 2 : 0]}"/>`;
  if (sun) {
    const [x, y, r, c] = sun;
    s += y + r <= HZ ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>` : `<path d="M${x - r} ${HZ}A${r} ${r} 0 0 1 ${x + r} ${HZ}Z" fill="${c}"/><path d="M${x - 6} ${HZ + 1.4}H${x + 6}" stroke="${c}" stroke-width="1.3"/>`;
  }
  if (rail) s += `<path d="M0 46.2H64M7 46.2V54M19 46.2V54M45 46.2V54M57 46.2V54" stroke="${D}" stroke-width="1.7"/>`;
  return s + `<path d="${rect(0, DECK, 64, 12)}" fill="${D}"/></g>`;
}
// Silhouette découpée au bord extérieur de l'anneau : les pieds se fondent dans le pont et l'anneau.
const figure = (body) => { const id = 'cf' + (++n); return `<clipPath id="${id}"><path d="${circ(CX, CY, R + 1.5)}"/></clipPath><g clip-path="url(#${id})">${body}</g>`; };
const ring = () => `<path d="${circ(CX, CY, R)}" fill="none" stroke="${D}" stroke-width="3"/>`;
const seal = (bands, opts, body, over = '') => sky(bands, opts) + figure(body) + ring() + over;
// Bulle de parole claire, posée sur l'anneau.
function bubble(x, y, w, h, tx, ty) {
  const d = `M${x + 4} ${y}H${x + w - 4}Q${x + w} ${y} ${x + w} ${y + 4}V${y + h - 4}Q${x + w} ${y + h} ${x + w - 4} ${y + h}H${tx + 4}L${tx} ${ty}L${tx + 0.6} ${y + h}H${x + 4}Q${x} ${y + h} ${x} ${y + h - 4}V${y + 4}Q${x} ${y} ${x + 4} ${y}Z`;
  return `<path d="${d}" fill="${CREAM}" stroke="${D}" stroke-width="2.4" stroke-linejoin="round"/>` +
    [-1, 0, 1].map((i) => `<circle cx="${x + w / 2 + i * 4.6}" cy="${y + h / 2}" r="1.6" fill="${D}"/>`).join('');
}

// Personnage en repère local : pieds sur y = 0, tourné vers la droite, 40 de haut ; placé et mis à l'échelle sur le pont.
const at = (x, s, body, flip = false) => `<g transform="translate(${x} ${DECK}) scale(${flip ? -s : s} ${s})">${body}</g>`;
const lboot = (x) => f(`M${x - 3.4} 1.4V-1.8Q${x - 3} -3.4 ${x - 0.8} -3.2L${x + 3.8} -2.2Q${x + 4.8} -1.4 ${x + 4.2} 1.4Z`);
// Jambes écartées : le ciel passe entre elles.
const legs = (a = -3.6, b = 3.6) => l(`M-1.6 -15.6L${a} -0.4`, 6) + l(`M1.6 -15.6L${b} -0.4`, 6) + lboot(a) + lboot(b);
const torso = (lean = 0.8) => l(`M0 -16L${lean} -28.6`, 9.4);
const head = (x = 1.8, y = -34.6) => o(x, y, 4.7);
const hat = { // coiffes, posées sur une tête en (1.8, -34.6)
  hard: f('M-3.4 -34Q-3.2 -41 2 -41.2Q7.2 -41 7.4 -35.8L10 -34.6Q10.2 -33.2 8.8 -33.2H-2.8Z'),
  cap: f('M-3.2 -36.4Q-3 -41.8 2 -42Q6.6 -41.8 7 -37.8L10.4 -37Q10.6 -35.8 9.4 -35.8H-2.6Z'),
};

// Clé plate, mâchoire ouverte vers le haut.
const spanner = (x, y, r = 3.4) => `<path d="M${x + r * 0.5} ${y - r * 0.87}A${r} ${r} 0 1 1 ${x - r * 0.5} ${y - r * 0.87}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="butt"/>`;
export const CREW = {
  // Combattants : en fente, fusil épaulé.
  crew_combat: () => seal([4, 5, 5, 6], { sun: [24, 56, 12, SKY[8]] },
    l('M22 38L11 53.4', 6) + l('M26 38L35 44L37 53.4', 6) + boot(11.6) + boot(37.4) +
    l('M24 37.6L30.6 25', 9.4) + o(34.4, 19.4, 4.7) + hardhat(34.6, 18.6) +
    f('M26.6 23.2L33 21.4L34 26.6L28.2 28.2Z') + f('M32.4 20.4H46.6V24.6H32.4Z') + l('M46 22.2H58.4', 2.2) + f('M38.4 24L41.6 24L42.6 29.4L39.6 29.8Z') +
    l('M30.4 25.6L36.6 26', 4.6) + l('M31.6 25L38 29L44.4 23.6', 4.6)),
  // Spécialistes de l'entretien : debout, frotte le pont au balai-brosse ; mousse en bulles claires.
  crew_entretien: () => seal([7, 8, 9, 9], { sun: [16, 56, 11, SUN] },
    l('M24 38L20 53.4', 6) + l('M27.6 38L31 53.4', 6) + boot(19.8) + boot(30.8) +
    l('M25.2 37.6L27.4 25', 9.4) + o(29.6, 18.8, 4.7) + hardhat(29.8, 18) +
    l('M30.6 27.4L50.4 51', 2.6) + f('M42.6 48.6Q42.6 46.4 44.8 46.4H55.8Q58 46.4 58 48.6V50.8H42.6Z') + l('M44.6 50.6V53M47.4 50.6V53M50.2 50.6V53M53 50.6V53M55.8 50.6V53', 1.4) +
    l('M26.6 26L31.4 32.4L35.4 33.2', 4.6) + l('M28.6 25.6L35.4 36L40.4 39', 4.6) +
    [[54.6, 41.6, 2.2], [50.2, 38.6, 1.6], [56.6, 36.4, 1.3], [58.2, 44, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}" stroke="${D}" stroke-width="1.3"/>`).join('')),
  // Mécaniciens experts : à genou, serre une vanne à volant ; casque antibruit.
  crew_mecanique: () => seal([5, 6, 6, 7], { sun: [46, 33, 10.5, SKY[9]] },
    l('M22.6 40.6L19.6 52.4L10 52.4', 6) + l('M25 40.6L34 41.4L34.2 52.6', 6) + boot(34.4) +
    l('M23.4 40L28.2 28.6', 9.6) + o(31.2, 22.6, 4.7) +
    l('M26.4 21.6Q27 16.6 31.2 16.4Q35.4 16.6 35.8 21', 1.8) + f('M26 20.6Q24.6 20.8 24.6 23Q24.6 25.6 26.4 25.6H27.6V20.6Z') +
    l('M46 53V40', 3.6) + `<circle cx="46" cy="34" r="7.4" fill="none" stroke="${D}" stroke-width="2.6"/>` + l('M46 26.6V41.4M38.6 34H53.4', 1.8) + o(46, 34, 2.2) +
    l('M28.6 29.4L35 30.4L40 28.4', 4.4) + l('M27.6 30L33 36.4L39.6 38.6', 4.4)),
  // Contrebandiers : pas de loup au clair de lune, colis sous le bras, doigt sur la bouche ; bonnet de quart.
  crew_contrebande: () => seal([0, 1, 2, 3], { moon: [33, 23, 11.5], stars: [[12, 14], [18, 9], [50, 12], [54, 22], [14, 26], [44, 7]] },
    l('M23 38.6L16.6 45.4L11.6 52.6', 6) + l('M25.4 38.6L33.4 42L35 53.4', 6) + f('M8.2 55L9.2 51.6Q10.4 50 12.6 51L14.6 52.4Q15.4 53.4 14.6 55Z') + boot(35) +
    l('M24 38L31.4 27.4', 9.6) + o(35.2, 21.6, 4.7) + f('M30.2 21Q30 14.6 35.4 14.4Q40.6 14.6 40.6 20.2L39.6 21Z') + o(35.4, 13.8, 1.6) +
    f('M10.6 27.6L22 26L23.4 35.6L12 37.2Z') + l('M28.4 28.4L22.4 31.4L17.6 30', 4.4) +
    l('M32 28L37.8 30.4L39.4 24.4', 4.2) + l('M39.4 24.4L40.2 19.8', 1.8)),
  // Logisticiens : le signaleur guide le conteneur suspendu, bras levé, talkie-walkie à la main.
  crew_logistique: () => seal([6, 7, 8, 8], { sun: [22, 56, 12, SUN] },
    l('M44 5V12.4M36.4 16.2L44 11.4L53.6 16.2', 1.6) + l('M42.6 11.4Q44 9.6 45.4 11.4', 1.6) +
    f('M34.4 16.2H55.4V27.6H34.4Z') + `<path d="M38.4 18V25.8M42.6 18V25.8M46.8 18V25.8M51 18V25.8" stroke="#6a4782" stroke-width="1.1"/>` +
    l('M20 38L16.4 53.4', 6) + l('M23.6 38L26.8 53.4', 6) + boot(16.4) + boot(26.8) +
    l('M21.6 37.6L22.4 25', 9.4) + o(24, 18.8, 4.7) + hardhat(24.2, 18) +
    l('M25.4 24.4L29.6 15.4L31 7.4', 4.4) + l('M20.2 26L17.6 33.4L19 39.4', 4.4) + f(rect(16.6, 37.4, 4.6, 7, 1)) + l('M17.8 37.6V33.4', 1.2)),
  // Beaux parleurs : l'officière argumente paume ouverte, tablette sous le bras ; bulle claire.
  crew_negociation: () => seal([3, 5, 6, 8], { sun: [22, 56, 10, SKY[9]] },
    l('M26 38.4L24.2 53.4', 6) + l('M29.4 38.4L32.4 53.4', 6) + boot(24.2) + boot(32.4) +
    f('M23 38.6Q22.6 30 24.4 26.4Q26.4 23.4 29.6 23.4Q32.8 23.6 33.6 27Q34.6 32 32.4 38.6Z') + o(30.4, 18.4, 4.7) + f('M25.6 19Q25.4 13.2 30.6 13.2Q34.8 13.4 35.4 17Q32.6 15.6 29.6 16.4Q28.4 18 28.6 21Z') + o(25.2, 14.6, 2.9) +
    f('M18.4 30.4L24.6 29.6L25.8 39.6L19.6 40.4Z') +
    l('M32 26.6L36.6 31.6L42 29.4', 4.4) + f('M41 30.6Q40.4 27.4 41.4 25.4Q42 24.4 43 24.8L43.6 23Q44.4 22.2 45.2 23L45.4 24.8Q46.8 24.6 46.8 26Q46.6 29.4 44.2 31Q41.8 31.8 41 30.6Z'),
    bubble(38.6, 6.4, 18.4, 11.4, 39.2, 22)),
  // Vieux briscards : le vieux de la vieille, assis sur une bitte d'amarrage, pipe au bec ; bonnet et barbe.
  crew_briscard: () => seal([2, 3, 5, 7], { sun: [46, 56, 10, SKY[9]] },
    f('M13 53.6V43.4H29V53.6Z') + f(rect(11.4, 41, 19.2, 3.2, 1.4)) +
    l('M21.6 40.4L29.6 42L29.4 53', 5.6) + boot(29.6) + l('M23 40L33 40.6L34.4 53', 6.2) + boot(34.6) +
    f('M18.4 41.6Q17.4 33 19.2 28.8Q21.2 25.2 25 25Q28.6 25.2 29.4 28.8Q30.4 34 28.6 41.6Z') + o(25.6, 19.6, 4.8) +
    f('M20.6 19.2Q20.4 12.6 25.8 12.4Q31 12.6 31 18.6L30 19.4Z') + f(rect(20, 17.2, 11.6, 2.8, 1.2)) +
    f('M23.8 21Q24.4 26.8 28.4 26.4Q31.4 25.6 30.8 20.4Q29 22.6 23.8 21Z') +
    l('M30 23L34.4 24.6', 1.6) + f('M33.8 21.4H37.2V25.4Q37.2 26.6 36 26.6H35Q33.8 26.6 33.8 25.4Z') +
    l('M23.4 27.6L26.8 34.6L31.8 38.6', 4.4) + l('M26 27.6L29.6 33L35.2 27.8', 4.4),
    `<path d="M35.6 20Q33.4 17.2 35.8 14.8Q38.2 12.4 36 9.4M38.4 19Q37.6 17.4 39 16" fill="none" stroke="${CREAM}" stroke-width="1.8" stroke-linecap="round"/>`),
  // Capitaine (🧑‍✈️) : le commandant de face, poings sur les hanches, casquette et barbe, un grand soleil derrière lui.
  capitaine: () => seal([1, 2, 3, 4], { sun: [32, 27, 14.5, SKY[7]] },
    l('M28.4 38L25.4 53.4', 6.4) + l('M35.6 38L38.6 53.4', 6.4) + f('M20.4 55V52Q20.8 50.4 23 50.4H27.6Q28.6 51.4 28.4 55Z') + f('M35.6 55Q35.4 51.4 36.4 50.4H41Q43.2 50.4 43.6 52V55Z') +
    f('M22.6 26.4Q23 23.4 27 23L32 22.4L37 23Q41 23.4 41.4 26.4L39.4 39.6H24.6Z') +
    l('M24.4 25L17.6 31.4L25.4 35.6', 4.6) + l('M39.6 25L46.4 31.4L38.6 35.6', 4.6) +
    o(32, 16.6, 4.9) + f('M27 17.4Q27.4 23.6 32 23.8Q36.6 23.6 37 17.4Q34.8 19.6 32 19.6Q29.2 19.6 27 17.4Z') +
    f('M25.4 13.4Q25.8 8.4 32 8Q38.2 8.4 38.6 13.4Q38.8 14.6 37.4 14.6H26.6Q25.2 14.6 25.4 13.4Z') + f('M26.4 14H37.6Q38.2 16.2 36 16.4H28Q25.8 16.2 26.4 14Z')),
  // Niveaux d'équipage (CREW_LEVELS, onglet Escale).
  // Équipage de base : le minimum réglementaire, un matelot seul, une aussière lovée à la main.
  crew_niv0: () => seal([5, 6, 7, 8], { sun: [44, 56, 11, SKY[9]] },
    at(26, 1, legs(-5, 5) + torso(0.6) + head() + hat.hard +
      l('M0.4 -26.6L-4.8 -20.6L-6.4 -14.6', 4.4) + l('M1.2 -26.6L7.6 -22.8L12.6 -24.2', 4.4) +
      `<ellipse cx="14" cy="-17.6" rx="3.6" ry="6.6" fill="none" stroke="${D}" stroke-width="1.8"/><ellipse cx="15.4" cy="-17" rx="3.2" ry="6.2" fill="none" stroke="${D}" stroke-width="1.6"/><ellipse cx="16.8" cy="-17.6" rx="3.4" ry="6.6" fill="none" stroke="${D}" stroke-width="1.6"/>` + l('M17.4 -11.2Q19 -5 21.4 -3', 1.6))),
  // Équipage confirmé : l'officier (casquette) scrute à la jumelle, le matelot (casque) montre le danger.
  crew_niv1: () => seal([6, 7, 8, 9], { sun: [32, 56, 12, SUN] },
    at(19, 0.9, legs(-4.6, 4) + l('M0 -16L0.6 -28.6', 8.8) + head() + hat.cap +
      l('M0.4 -27.4L-2.6 -32L5.4 -35', 3.8) + l('M1.2 -26.6L7.6 -27.6L8.4 -33.2', 3.8) +
      f(rect(5.6, -38.4, 8.4, 2.6, 1.2)) + f(rect(5.6, -35.4, 8.4, 2.6, 1.2)) + `<circle cx="13.6" cy="-37.1" r="0.8" fill="${SKY[9]}"/>`) +
    at(44, 0.8, legs(-5, 5) + l('M0 -16L0.4 -28.2', 10) + head(1.4) + hat.hard +
      l('M0.4 -26.6L-4.4 -21.2L-5.2 -15', 4.4) + l('M1 -27L8.6 -31.4L15.4 -33.4', 4.4))),
  // Équipage chevronné : le chef mécanicien, clé sur l'épaule, entre l'officière (tablette) et le capitaine (poings sur les hanches).
  crew_niv2: () => seal([7, 8, 9, 9], { sun: [32, 29, 13.5, SUN] },
    at(14.6, 0.78, legs(-4.4, 3.8) + l('M0 -16L0.4 -28.6', 8.6) + head(1.6) + f('M-3 -36.4Q-3.2 -42 1.8 -42Q6.8 -42 6.4 -36.8Q4 -38.2 1 -37.4Z') + o(-3.2, -39.4, 2.6) +
      l('M0.4 -26.6L-3.4 -20.4L-3 -15', 3.8) + l('M0.8 -26.6L6.4 -23.6L10 -25.6', 3.8) + f(rect(8, -31.4, 5, 7, 1))) +
    at(32, 0.86, legs(-5, 5) + l('M0 -16L0 -28.6', 9.6) + head(0.4) + f('M-4.8 -34Q-4.6 -41 0.4 -41.2Q5.4 -41 5.6 -34Z') + f(rect(-5.6, -35.6, 11.6, 2.2, 1.1)) +
      l('M-1.6 -26.4L-7 -21.4L-4.4 -16.2', 4.2) + l('M1.6 -26.4L7.4 -30.4L4.8 -38.6', 4.2) +
      l('M5.8 -37.6L-3.4 -49', 2.8) + spanner(-5.2, -51.6, 3.6)) +
    at(49.6, 0.8, legs(-4.6, 4.6) + f('M-5.4 -27.6Q-5 -30.2 -1.6 -30.4H1.6Q5 -30.2 5.4 -27.6L3.6 -15.4H-3.6Z') + head(0) + f('M-4.6 -36.6Q-4.4 -41.8 0 -42Q4.6 -41.8 4.8 -36.6Z') + f(rect(-5.4, -37.2, 10.8, 2.2, 1.1)) + f('M-3.8 -33.6Q-3.4 -28.4 0 -28.4Q3.4 -28.4 3.8 -33.6Q2 -32 0 -32Q-2 -32 -3.8 -33.6Z') +
      l('M-4 -28.6L-10 -22.4L-3.6 -18.4', 3.8) + l('M4 -28.6L10 -22.4L3.6 -18.4', 3.8))),
  // Équipage de vieux briscards : à la nuit tombante, l'un assis la pipe au bec, l'autre accoudé, tasse en main ; une lanterne.
  crew_niv3: () => seal([1, 2, 4, 6], { sun: [44, 56, 10, SKY[7]], stars: [[16, 12], [24, 7], [42, 9], [50, 15]] },
    f('M13 53.6V45H25V53.6Z') + f(rect(11.6, 43, 14.8, 2.8, 1.2)) +
    at(19.4, 0.84, f('M-4.4 -14Q-5.4 -22 -3.6 -26Q-1.6 -29.6 2 -29.8Q5.6 -29.6 6.4 -26Q7.4 -21 5.6 -13.6Z') + l('M2 -13L11.6 -11.6L11.4 0', 5.6) + lboot(11.6) +
      head(2.4, -35) + f('M-2.4 -35.4Q-2.6 -41.6 2.6 -41.8Q7.6 -41.6 7.6 -35.6Z') + f(rect(-2.9, -37.4, 11, 2.8, 1.2)) + f('M0.4 -34Q1 -28.4 4.8 -28.8Q7.6 -29.6 7.2 -34.4Q5.4 -32.4 0.4 -34Z') +
      l('M6.6 -32.2L10.8 -30.8', 1.6) + f('M10.2 -34.4H13.4V-30.6Q13.4 -29.4 12.2 -29.4H11.4Q10.2 -29.4 10.2 -30.6Z') +
      l('M1.6 -26.2L5 -19.6L9.6 -16.6', 4.2)) +
    at(42, 0.86, legs(-3.8, 4.6) + l('M0 -16L0.8 -28.6', 9.6) + head(-0.4, -34.6) + f('M-5.2 -35Q-5.4 -41.6 -0.2 -41.8Q4.8 -41.6 4.8 -35Z') + f(rect(-5.8, -37, 11.4, 2.8, 1.2)) + f('M-6.2 -33.2Q-5.6 -27.4 -2 -27.8Q1 -28.6 0.4 -33.6Q-1.8 -31.6 -6.2 -33.2Z') +
      l('M-0.4 -26.6L-5.6 -21.4L-8.2 -26.2', 4.2) + f(rect(-11.6, -31, 4.6, 5.4, 1)) + l('M1.6 -26.6L8.4 -18.4L10.4 -9', 4.2)) +
    f(rect(51.2, 37.4, 5.6, 1.6, 0.7)) + `<circle cx="54" cy="41.6" r="3.2" fill="${SKY[8]}"/>` + f(rect(51.4, 44.4, 5.2, 1.8, 0.6)) + l('M54 35.4V37.4', 1.2),
    `<path d="M31.2 20.4Q29 17.6 31.4 15.2Q33.8 12.8 31.6 9.8M34 19.6Q33.2 18 34.6 16.6" fill="none" stroke="${CREAM}" stroke-width="1.6" stroke-linecap="round"/>`),
};
