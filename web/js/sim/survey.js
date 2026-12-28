// Visites du chantier (choix du propriétaire, 2026-11-28 ; réglages SURVEY dans data/ships.js).
// Tous les cinq ans depuis sa construction, un navire passe une visite dans un port à chantier : une part du prix
// d'un navire neuf qui grandit avec l'âge, une à deux semaines à quai. On peut la faire jusqu'à six mois en avance,
// le calendrier ne bouge pas. À la fin de sa vie (25 ans pour la plupart des modèles), la visite devient une grande
// refonte (plus chère, un mois, réparations comprises, chantier moyen ou grand) : refondre ou vendre à la casse.
// Rappels dans les notifications importantes (règle 1) ; en retard, les chargeurs refusent le navire (ni contrat ni
// négoce : actions.checkContract, actions.buyCargo), qui peut toujours naviguer à vide jusqu'à un chantier.
// Dans un pays sous embargo, un certificat de complaisance s'achète en un jour, sans chantier (actions.survey, fake) :
// moins cher, de la vertu en moins, et les ports exigeants peuvent le découvrir (incidents.js certRisk, game.js).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../data/ships.js';
import { HOURS_PER_DAY } from './util.js';
import * as eco from './economy.js';
import { REPAIR_FACTOR } from './defects.js';

const D = HOURS_PER_DAY, Y = 365 * D;

// Âge (ans) du navire à l'échéance, ramené à une vie de SURVEY.life ans.
export const surveyAge = (ship) => ((ship.surveyDue - ship.builtT) / Y) * SURVEY.life / SHIP_TYPES[ship.type].life;
// L'échéance est une grande refonte (fin de vie).
export const refitDue = (ship) => surveyAge(ship) >= SURVEY.refitAge - 0.01;
// Faisable dès maintenant (fenêtre d'avance), en retard, jours restants.
export const surveyOpen = (state, ship) => ship.surveyDue - state.t <= SURVEY.early * D;
export const surveyLate = (state, ship) => state.t > ship.surveyDue;
export const surveyDaysLeft = (state, ship) => (ship.surveyDue - state.t) / D;
// Rappel à afficher : 'late' (en retard), 'soon' (le rappel unique, SURVEY.remind jours avant) ou null.
export function surveyStage(state, ship) {
  const left = surveyDaysLeft(state, ship);
  if (left < 0) return 'late';
  return left <= SURVEY.remind ? 'soon' : null;
}
// Prochaine échéance après une visite faite maintenant (en avance : le calendrier ne bouge pas).
export const nextSurveyDue = (state, ship) => Math.max(ship.surveyDue, state.t) + SURVEY.every * Y;

// Part du prix d'un navire neuf, selon l'âge ramené.
function shareAt(age) {
  if (age >= SURVEY.refitAge) return SURVEY.refit + SURVEY.refitStep * (age - SURVEY.refitAge) / SURVEY.every;
  const S = SURVEY.share;
  for (let i = 1; i < S.length; i++) {
    if (age <= S[i][0]) { const [a0, s0] = S[i - 1], [a1, s1] = S[i]; return s0 + (s1 - s0) * (age - a0) / (a1 - a0); }
  }
  return S[S.length - 1][1];
}
// Le prix de la visite elle-même (sans le tarif du chantier ni les réparations d'une refonte).
const surveyBase = (state, ship) => SHIP_TYPES[ship.type].price * 1e6 * shareAt(surveyAge(ship)) * eco.repairIndex(state);

// Devis au port p, ou null : pas de chantier (une refonte demande un chantier moyen ou grand, niveau 2 ou 3).
// { refit, cost (réparations comprises), repairs, hours, to (état après une refonte) }
export function surveyQuote(state, ship, p = ship.port) {
  const P = PORTS[p];
  const refit = refitDue(ship);
  if (!P?.repair || (refit && P.repair < 2)) return null;
  // Refonte : les avaries que ce chantier sait traiter, jusqu'à SURVEY.refitTo % (un chantier moyen rapièce les graves de
  // la coque, sim/defects.js).
  const rc = refit ? eco.repairCost(state, ship, p, SURVEY.refitTo) : null;
  const repairs = rc?.cost || 0;
  const days = refit ? SURVEY.refitDays : (SURVEY.days + SURVEY.daysPerYear * surveyAge(ship)) * (P.repair === 3 ? 0.8 : 1);
  const cost = Math.round((surveyBase(state, ship) * REPAIR_FACTOR[P.repair] + repairs) / 1000) * 1000;
  return { refit, cost, repairs: Math.round(repairs), hours: Math.ceil(days * D), to: rc ? rc.to : null, jobs: rc ? rc.jobs : null };
}
// Devis indicatif, quel que soit le port (rappels, courtier) : au tarif d'un chantier moyen (niveau 2).
const REF_YARD = PORT_IDS.find((p) => PORTS[p].repair === 2);
export const surveyEstimate = (state, ship) => surveyQuote(state, ship, REF_YARD);
// Certificat de complaisance, dans un port d'un pays sous embargo (null ailleurs). Une refonte « certifiée » ainsi
// ne répare rien.
export function fakeQuote(state, ship, p = ship.port) {
  if (!eco.isEmbargoedPort(p)) return null;
  return { refit: refitDue(ship), cost: Math.round(surveyBase(state, ship) * SURVEY.fake.share / 1000) * 1000, hours: SURVEY.fake.hours };
}
