// La première prise étouffée par la Mafia (sim/cover.js), à l'écran : dite avant chaque risque de fouille (l'offre d'un colis, le
// tableau d'un gang, le départ), et sur la fiche des gangs (couvert, mission due, ou comment l'obtenir). Cadre de la Mafia (.mafia-line).
import { h, money, date } from './dom.js';
import { COVER, COVER_JOBS, coverReady, coverOwed } from '../sim/cover.js';

export const COVER_TIP = `Une seule fois dans la partie, au port comme en mer : ni amende, ni vertu perdue, ni navire retenu, ni étoile perdue. En échange, une mission sous ${COVER.days} jours : ${COVER_JOBS}. Sinon, l'addition arrive : l'amende et la vertu de cette prise. Jamais couverts : les amendes d'embargo et les passagers de marque.`;
// Sous le prix d'une prise (colis ou cargaison noire) : cette fois, la Mafia l'étoufferait. Rien si la compagnie n'est pas couverte.
export const coverLine = (company) => (coverReady(company)
  ? h('div.mafia-line.cover-line', { title: COVER_TIP }, `✮ Première prise : la Mafia l'étouffe. Seule la marchandise serait perdue, contre une mission sous ${COVER.days} jours.`) : null);
// La fiche d'un gang, la page de la flotte fantôme : où en est la couverture (rien une fois la mission faite, ou l'addition payée).
export function coverNote(company) {
  const C = coverOwed(company);
  if (C) return h('div.mafia-line.alert', `✮ Vous devez une mission à la Mafia avant le ${date(C.until, true)} : ${COVER_JOBS}. Sinon, l'addition arrive : ${money(C.bill)} et vertu −${C.virtue}.`);
  if (company?.cover) return null;
  return coverReady(company)
    ? h('div.mafia-line', { title: COVER_TIP }, `✮ Couvert : la première fois qu'on trouve chez vous un colis ou une cargaison noire, la Mafia étouffe l'affaire, contre une mission sous ${COVER.days} jours.`)
    : h('div.mafia-line', { title: COVER_TIP }, '✮ Livrez un colis parti d\'une ville de gang : dès ✮1, la Mafia étouffera votre première prise.');
}
