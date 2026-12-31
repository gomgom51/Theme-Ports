// Les équipages qui restent quand leur navire s'en va (sim/crewmove.js), dits là où le joueur décide : une ligne dans la fenêtre de vente (où ils
// vont), une dans la fiche d'un navire à acheter (qui monte à bord). Le jeu les place seul ; un bouton sur la ligne permet de faire autrement, « an
// option to fire them on the first, and keep them on the bench on the second » (choix du propriétaire, 2026-12-30). La ligne dit toujours ce qui
// va se passer, le bouton propose l'inverse. `pick` garde le choix pour l'action : `fire` (sim/actions.js sellShip), `bench` (buyUsedShip, orderNewShip, takeYardDeal).
import { crewAtDelivery, crewFor, crewNext, crewOn, sameKind } from '../sim/crewmove.js';
import { BRISCARD_LEVEL, SKILLS, pointsEarned, rank, SKILL_IDS } from '../sim/crew.js';
import { h } from './dom.js';
import { crewPic } from './intel.js';

// `usual` et `other` : [ce qui se passe, le détail, le bouton qui mène à l'autre].
function line(pick, key, usual, other) {
  const box = h('div.crew-next');
  const draw = () => {
    const [text, sub, act] = pick[key] ? other : usual;
    box.replaceChildren(crewPic('🧑‍✈️'), h('div', [h('b', text), h('div.crew-pick', [h('span.small.muted', sub), h('button.btn.small.ghost', { type: 'button', onclick: () => { pick[key] = !pick[key]; draw(); } }, act)])]));
  };
  draw();
  return box;
}
// Ce qu'ils savent faire : leurs spécialités et leur niveau ; sinon les points qu'ils ont encore à placer.
function knows(crew) {
  const ids = SKILL_IDS.filter((id) => rank(crew, id)), n = pointsEarned(crew);
  return ids.length ? ids.map((id, i) => [i ? ' · ' : null, h('span', SKILLS[id].name), ` ${rank(crew, id)}`]).flat() : n === 1 ? '1 point à placer' : `${n} points à placer`;
}
// Fenêtre de vente : null si l'équipage n'a encore rien appris.
export function crewAfterSale(state, ship, pick) {
  const next = crewNext(state, ship);
  if (!next) return null;
  const { crew, to } = next, cap = crew.captain;
  return line(pick, 'fire', [to ? cap ? `Le capitaine ${cap} et son équipage passent sur le ${to.name}.` : `L'équipage passe sur le ${to.name}.`
    : cap ? `Le capitaine ${cap} et son équipage attendent votre prochain navire.` : 'L\'équipage attend votre prochain navire.', knows(crew), 'Les renvoyer'],
  [cap ? `Le capitaine ${cap} et son équipage quittent la compagnie.` : 'L\'équipage quitte la compagnie.', knows(crew), 'Les garder']);
}
// Fiche d'un navire à acheter, ou à commander (`days` : ils monteront à la livraison) : null si personne n'attend.
export function crewOnBuying(state, company, typeId, pick, { days = 0 } = {}) {
  const ship = { type: typeId }, crew = days ? crewAtDelivery(state, company, ship, state.t + days * 24) : crewFor(company, ship);
  if (!crew) return null;
  const had = pointsEarned(crew), on = crewOn(crew, ship), now = pointsEarned(on);
  const other = crew.crew === BRISCARD_LEVEL && on.crew !== BRISCARD_LEVEL ? `Un autre genre de navire, points gardés : ${now} sur ${had}. Capitaine à la barre : à regagner.` : `Un autre genre de navire, points gardés : ${now} sur ${had}.`;
  const cap = crew.captain;
  return line(pick, 'bench', [days ? cap ? `Le capitaine ${cap} et son équipage monteront à bord à la livraison.` : `L'équipage du ${crew.ship} montera à bord à la livraison.`
    : cap ? `Le capitaine ${cap} et son équipage monteront à bord.` : `L'équipage du ${crew.ship} montera à bord.`,
    sameKind(crew.type, typeId) ? knows(crew) : other, 'Les laisser à terre'],
  [cap ? `Le capitaine ${cap} et son équipage restent à terre.` : `L'équipage du ${crew.ship} reste à terre.`, 'Un équipage neuf monte à bord.', 'Les faire monter']);
}
