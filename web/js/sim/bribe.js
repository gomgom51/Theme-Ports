// L'arrangement avec la douane, quand elle trouve un colis discret (shady.js). Choix du propriétaire, 2026-12-23 : « The bribe
// is a very one shot option, that doesnt take into account the environement ». Trois choses décident :
//  - le lieu et le moment : le pays, l'ordre des mers, la chasse aux trafics du conseil, vos étoiles chez le gang de la ville ;
//  - l'enveloppe choisie : mince, habituelle ou épaisse ;
//  - la mémoire : un douanier qui accepte vous connaît pendant un an (fouilles deux fois moins probables chez lui, son prix
//    monte) ; s'il refuse, plus personne n'y prend votre argent pendant un an. Quand les mers sont trop surveillées, les
//    douaniers qui vous connaissaient sont remplacés.
// Tout se lit dans la fenêtre avant de choisir (règle n° 1).
import { PORTS } from '../data/ports.js';
import { corruption } from '../data/sanctions.js';
import { portName } from './core.js';
import { HOURS_PER_DAY, clamp } from './util.js';
import { orderOf, slideAt, councilOn } from './order.js';
import { starAt } from './gangstars.js';

const D = HOURS_PER_DAY;
export const BRIBE = {
  from: 0.15,              // corruption du pays au-delà de laquelle un arrangement se tente
  order: [0.15, 0, -0.2],  // chance ajoutée selon l'ordre des mers (à 0, 60 et 100, en ligne droite)
  hunt: -0.15,             // chance ajoutée pendant une « chasse aux trafics » (dès son annonce)
  star: 0.1,               // chance ajoutée par étoile chez le gang de la ville
  odds: [0.05, 0.9],       // la chance reste entre ces deux bornes
  offers: {                // enveloppes : part de l'amende, chance ajoutée
    mince: { share: 0.2, add: -0.1 },
    habituelle: { share: 0.35, add: 0 },
    epaisse: { share: 0.65, add: 0.2 },
  },
  days: 365,               // jours de mémoire, du bon côté comme du mauvais
  search: 0.5,             // × les fouilles dans un port où un douanier vous connaît
  dearer: 1.25,            // × son prix à chaque arrangement de plus
  lostAt: 75,              // ordre des mers au-dessus duquel les douaniers qui vous connaissent sont remplacés
  refused: 1.5,            // refus : × l'amende et les jours d'immobilisation
  hours: 12,               // accepté : heures avant de repartir
  virtue: { yes: 2, no: 5 }, // vertu perdue : accepté ; refusé (en plus de celle de la saisie)
};

// Ce que la douane d'un port garde de la compagnie : null, { until, n } (un douanier vous connaît, n arrangements) ou
// { until, no: true } (refus : plus personne n'y prend votre argent). bribeDaily efface ce qui est échu.
export const customsMemory = (company, port) => company?.customs?.[port] || null;
export const officerKnows = (company, port) => { const m = customsMemory(company, port); return !!m && !m.no; };
// Un arrangement peut-il se tenter dans ce port ?
export const canBribe = (company, port) => corruption(PORTS[port].flag) > BRIBE.from && !customsMemory(company, port)?.no;
// Les fouilles d'un navire à ce port. ship.officer : le port où il allait quand son douanier a été remplacé ; le risque
// montré au départ tient jusqu'à l'arrivée (règle n° 1).
export const officerK = (company, ship, port) => (officerKnows(company, port) || ship?.officer === port ? BRIBE.search : 1);

// Ce qui fait la chance d'un arrangement ici et maintenant, dans l'ordre où l'écran le dit : { id, add, n? }.
export function bribeParts(state, company, port) {
  const stars = starAt(company, port);
  return [
    { id: 'pays', add: corruption(PORTS[port].flag) },
    { id: 'ordre', add: slideAt(orderOf(state), BRIBE.order) },
    { id: 'chasse', add: councilOn(state, 'patrouilles') ? BRIBE.hunt : 0 },
    { id: 'gang', add: stars * BRIBE.star, n: stars },
  ].filter((p) => p.add);
}
// Les trois enveloppes pour une saisie (state.cases) : { id, cost, chance } ; aucune si personne n'en veut.
export function bribeOffers(state, c) {
  const company = state.companies[c.company];
  if (!canBribe(company, c.port)) return [];
  const base = bribeParts(state, company, c.port).reduce((a, p) => a + p.add, 0), k = BRIBE.dearer ** (customsMemory(company, c.port)?.n || 0);
  return Object.entries(BRIBE.offers).map(([id, o]) => ({
    id, cost: Math.round((c.fine * o.share * k) / 10000) * 10000,
    chance: Math.round(clamp(base + o.add, ...BRIBE.odds) * 100) / 100, // la chance tirée est celle qui est écrite
  }));
}
// L'arrangement qui coûte le moins en moyenne (argent seul), pour un ordinateur : null si l'amende coûte moins.
export function bestBribe(state, c) {
  const all = bribeOffers(state, c).map((o) => ({ ...o, mean: o.cost + (1 - o.chance) * c.fine * BRIBE.refused })).sort((a, b) => a.mean - b.mean);
  return all[0]?.mean < c.fine ? all[0] : null;
}

// ---------- Mémoire ----------
export function bribeAccepted(state, company, port) {
  if (orderOf(state) > BRIBE.lostAt) return; // mers trop surveillées : personne ne garde sa place assez longtemps
  (company.customs ??= {})[port] = { until: state.t + BRIBE.days * D, n: (customsMemory(company, port)?.n || 0) + 1 };
}
export function bribeRefused(state, company, port) {
  forget(state, company, port);
  (company.customs ??= {})[port] = { until: state.t + BRIBE.days * D, no: true };
}
function forget(state, company, port) {
  if (officerKnows(company, port)) for (const s of state.ships) if (s.owner === company.id && s.voyage?.to === port) s.officer = port;
  delete company.customs?.[port];
}
// Chaque jour : la mémoire échue s'efface ; des mers trop surveillées font remplacer les douaniers qui vous connaissaient.
export function bribeDaily(state, notes) {
  const strict = orderOf(state) > BRIBE.lostAt;
  for (const c of state.companies) {
    const gone = [];
    for (const [port, m] of Object.entries(c.customs || {})) {
      if (state.t < m.until && (m.no || !strict)) continue;
      if (!m.no) gone.push(port);
      forget(state, c, port);
    }
    if (!c.human || c.bankrupt) continue;
    for (const port of gone) notes.push({ kind: 'info', company: c.id, text: strict ? `Les mers sont très surveillées : à ${portName(port)}, le douanier qui vous connaissait a été remplacé.` : `À ${portName(port)}, le douanier qui vous connaissait a changé de poste.` });
  }
}
