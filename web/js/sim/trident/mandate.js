// La parole de Grace : pendant un an après sa nuit du Trident, le Conseil maritime confie ses contrats à la compagnie gagnante
// (choix du propriétaire, 2026-12-30 : « What if it allowed you to unlock Sea council contracts […] only reachable for 1 year, that are
// paying more than the usual contracts, and that are also making you win more trust and virtue when done »). Avant, son prix ne changeait
// que le cap moral, et ne valait rien en début de partie.
//  L'offre : taillée pour chaque navire libre, dans chaque port où il peut charger une marchandise propre (sim/prospect.js
//   councilContract), payée TRIDENT.council.pay fois le fret d'habitude. Personne d'autre ne la voit (sim/economy.js cargoOpen), et ni
//   la confiance ni la liste noire ne la ferment.
//  Un seul contrat à la fois par compagnie : les autres navires le voient fermé, avec la raison (sim/actions.js contractBlock).
//  À l'heure : de la confiance et de la vertu en plus de ce que rapporte toute livraison (sim/game.js deliverContract).
//  La cargaison confidentielle (« one very lucrative contract that is a secret contract? (we do not know what we transport, it's confidential) »,
//   le propriétaire, même jour) : une fois dans l'année, après `sealed.after` contrats du Conseil livrés à l'heure. Elle attend chaque navire libre,
//   dans tous les ports où il passe, jusqu'à ce que l'un d'eux signe ; le même prix pour tous. Son nom et son poids restent noircis partout, et
//   le code lui-même ne les connaît pas (GOODS.scelle). Une à deux semaines après l'arrivée, une nouvelle curieuse de cette ville : à chacun de deviner.
// L'état : company.mandate, { until, done, pay, signed } ou null (pay : ce que paie la confidentielle ; signed : elle est prise, il n'y en a
// qu'une). Le contrat : c.council, et c.sealed pour la confidentielle. Pas mesuré en partie : les nombres sont des propositions montrées au propriétaire.
import { TRIDENT } from '../../data/trident.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { GOODS, isCleanGood, isSealed } from '../../data/goods.js';
import { earnTrust, earnVirtue, ownShips, portName, standing, tellPlayer } from '../core.js';
import { money, tonnes } from '../format.js';
import { HOURS_PER_DAY, formatDate } from '../util.js';

const D = HOURS_PER_DAY, M = TRIDENT.council, S = M.sealed, YEAR = M.days * D;

// bag : le dixième que donnerait Max ce soir-là (prizes.js tenth).
// Le sceau rompu (elsewhere.js) : le Conseil rouvre ses contrats, jamais plus sa cargaison confidentielle.
export const giveMandate = (state, company, bag) => { company.mandate = { until: state.t + YEAR, done: 0, pay: Math.round((bag * S.share) / 1e5) * 1e5, signed: !!company.sealBroken }; };
export const mandateOn = (state, company) => !!company && !company.bankrupt && (company.mandate?.until ?? 0) > state.t;
// Le contrat du Conseil déjà à bord d'un navire de la compagnie, ou null : tant qu'il court, pas d'autre.
export const councilAboard = (state, cid) => state.contracts.find((c) => c.council && c.takenBy !== null && c.takenCo === cid) || null;
export const councilWait = (state, cid) => { const c = councilAboard(state, cid); return c ? `Le Conseil maritime attend d'abord votre livraison à ${portName(c.councilTo || c.to)}.` : null; };
// La confidentielle attend : assez de livraisons, et personne ne l'a encore signée.
export const sealedReady = (state, company) => mandateOn(state, company) && company.mandate.done >= S.after && !company.mandate.signed;
// Un navire vient de la signer (sim/actions.js acceptContract) : elle n'attend plus ailleurs.
export function sealedSigned(state, company, c) {
  if (company.mandate) company.mandate.signed = true;
  state.contracts = state.contracts.filter((x) => x === c || !x.sealed || x.reservedFor !== company.id || x.takenBy !== null);
}
// Le délai de la confidentielle, en heures, à la vitesse de service du navire.
export const sealedLeg = (ship, nm) => Math.round((nm / (24 * SHIP_TYPES[ship.type].speed)) * 1.35 + 4) * D;
// Le poids d'une cargaison, pour l'écran : noirci quand il est confidentiel.
export const loadText = ({ good, qty }) => (isSealed(good) ? '███ t' : tonnes(qty));
// La nouvelle qui suit, dans la ville d'arrivée ({p}). Jamais de lien dit avec la compagnie ni avec le Conseil, jamais la même sorte d'objet.
const AFTER_NEWS = [
  '{p} : un tableau disparu depuis soixante ans est de nouveau au mur. Le musée ne dit pas comment.',
  '{p} : l\'horloge du vieux port, muette depuis quarante ans, a sonné midi. Personne ne sait qui a trouvé la pièce.',
  '{p} : on a joué ce soir sur un violon que l\'on croyait brûlé. La salle est restée debout.',
  '{p} : la bibliothèque retrouve sur son perron un livre emprunté en 1911. L\'amende était dans l\'enveloppe.',
  '{p} : un pommier que l\'on disait perdu depuis un siècle pousse dans le jardin botanique. Le jardinier sourit, et se tait.',
  '{p} : deux familles fâchées depuis trois générations ont dîné ensemble. On parle d\'un paquet arrivé par la mer.',
];
// Ce que gagne la compagnie à la prochaine livraison à l'heure : le même calcul que earnTrust et earnVirtue, pour l'écrire avant de signer.
// useful : la vertu qu'une marchandise utile ajoute déjà, comptée dans le même signe.
export function councilGain(company, useful = 0, sealed = false) {
  const s = standing(company), step = (base, now) => base * (1 - now / 110);
  return sealed ? { trust: step(S.trust, s.confidence), virtue: 0 } : { trust: step(M.trust, s.confidence), virtue: step(M.virtue + useful, s.virtue) };
}
export function councilDelivered(state, company, c, late, rng, notes) {
  if (c.sealed) (state.aftermath ??= []).push({ due: state.t + rng.int(...S.news) * D, port: c.to, key: 'conseil', text: rng.pick(AFTER_NEWS), company: company.id, delivered: state.t, dark: false, calm: true }); // sim/dark.js aftermathDaily
  if (!c.council || late) return;
  if (company.mandate) company.mandate.done++;
  earnTrust(company, c.sealed ? S.trust : M.trust, 'Conseil maritime');
  if (!c.sealed) earnVirtue(company, M.virtue, 'Conseil maritime');
  if (company.mandate?.done !== S.after || !sealedReady(state, company)) return;
  const { pay, until } = company.mandate;
  tellPlayer(state, company, 'info', `Le Conseil maritime a une cargaison confidentielle à vous confier, une seule fois : ${money(pay)}. Elle attend chacun de vos navires libres, dans tous les ports sans embargo, jusqu'au ${formatDate(until)}.`, notes);
}
// L'année finie : dit une fois au joueur, avec ce qu'il a livré.
export function mandateDaily(state, notes) {
  for (const c of state.contracts) if (c.sealed && c.takenBy === null) c.deadline = state.t + c.leg; // le délai court à partir de la signature
  for (const c of state.companies) {
    if (!c.mandate || c.mandate.until > state.t) continue;
    const n = c.mandate.done;
    c.mandate = null;
    if (c.human && !c.bankrupt) notes.push({ kind: 'info', company: c.id, text: `L'année du Conseil maritime est finie : il ne vous garde plus de contrats. Livrés à l'heure : ${n}.` });
  }
}
// Un navire qui peut charger une marchandise propre, donc servir le Conseil.
const CLEAN_HOLDS = new Set(Object.entries(GOODS).filter(([g, G]) => !G.future && isCleanGood(g)).flatMap(([, G]) => G.holds));
const serves = (ship) => SHIP_TYPES[ship.type].holds.some((h) => CLEAN_HOLDS.has(h));
// Ce que cette année vaudrait à une compagnie de l'ordinateur : le supplément du Conseil sur le fret que son meilleur navire a gagné en un an.
export function mandateWorth(state, company) {
  const year = (s) => (s.st?.trips || []).reduce((a, t) => a + (t.kind === 'contrat' && t.rev > 0 && (t.d1 ?? t.d0) >= state.t - YEAR ? t.rev : 0), 0);
  return (M.pay - 1) * Math.max(0, ...ownShips(state, company.id).filter(serves).map(year));
}
