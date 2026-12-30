// Les équipages qui restent quand leur navire s'en va (sim/crewmove.js), dits là où le joueur décide : une ligne dans la fenêtre de vente (où ils
// vont), une dans la fiche d'un navire à acheter (qui monte à bord). Rien à régler : le jeu les place seul (choix du propriétaire, 2026-12-30).
import { crewFor, crewNext, crewOn, sameKind } from '../sim/crewmove.js';
import { BRISCARD_LEVEL, SKILLS, pointsEarned, rank, SKILL_IDS } from '../sim/crew.js';
import { h } from './dom.js';
import { crewPic } from './intel.js';

const line = (text, sub) => h('div.crew-next', [crewPic('🧑‍✈️'), h('div', [h('b', text), h('div.small.muted', sub)])]);
// Ce qu'ils savent faire : leurs spécialités et leur niveau ; sinon les points qu'ils ont encore à placer.
function knows(crew) {
  const ids = SKILL_IDS.filter((id) => rank(crew, id)), n = pointsEarned(crew);
  return ids.length ? ids.map((id, i) => [i ? ' · ' : null, h('span', SKILLS[id].name), ` ${rank(crew, id)}`]).flat() : n === 1 ? '1 point à placer' : `${n} points à placer`;
}
// Fenêtre de vente : null si l'équipage n'a encore rien appris.
export function crewAfterSale(state, ship) {
  const next = crewNext(state, ship);
  if (!next) return null;
  const { crew, to } = next, cap = crew.captain;
  return line(to ? cap ? `Le capitaine ${cap} et son équipage passent sur le ${to.name}.` : `L'équipage passe sur le ${to.name}.`
    : cap ? `Le capitaine ${cap} et son équipage attendent votre prochain navire.` : 'L\'équipage attend votre prochain navire.', knows(crew));
}
// Fiche d'un navire à acheter : null si personne n'attend.
export function crewOnBuying(company, typeId) {
  const ship = { type: typeId }, crew = crewFor(company, ship);
  if (!crew) return null;
  const had = pointsEarned(crew), on = crewOn(crew, ship), now = pointsEarned(on);
  const other = crew.crew === BRISCARD_LEVEL && on.crew !== BRISCARD_LEVEL ? `Un autre genre de navire, points gardés : ${now} sur ${had}. Capitaine à la barre : à regagner.` : `Un autre genre de navire, points gardés : ${now} sur ${had}.`;
  return line(crew.captain ? `Le capitaine ${crew.captain} et son équipage monteront à bord.` : `L'équipage du ${crew.ship} montera à bord.`,
    sameKind(crew.type, typeId) ? knows(crew) : other);
}
