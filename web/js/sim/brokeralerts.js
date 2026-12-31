// Les alertes du courtier (company.brokerAlerts) : posées et retirées ici, relues chaque semaine quand arrivent de nouvelles annonces
// (sim/game.js alertBroker), affichées par ui/panel-broker.js.
import { SHIP_CATEGORIES, SHIP_TYPES } from '../data/ships.js';

const fail = (msg) => ({ ok: false, msg });

// Alertes du courtier : un modèle ({ type }) ou toute une catégorie ({ cat }, « Tous les pétroliers », choix du
// propriétaire 2026-12-21), un prix maximum facultatif. Prévenu dès qu'une annonce correspond (game.refreshUsedMarket),
// le joueur ouvre le courtier sur ce navire.
export const BROKER_ALERTS_MAX = 6;
export const matchesAlert = (a, l) => (a.cat ? SHIP_TYPES[l.type].category === a.cat : l.type === a.type) && (!a.max || l.price <= a.max);
// pick : un modèle (clé de SHIP_TYPES) ou une catégorie (clé de SHIP_CATEGORIES).
export function addBrokerAlert(state, companyId, pick, max = null) {
  const company = state.companies[companyId];
  const what = SHIP_TYPES[pick] ? { type: pick } : SHIP_CATEGORIES[pick] ? { cat: pick } : null;
  if (!what) return fail('Modèle inconnu.');
  if (company.brokerAlerts.length >= BROKER_ALERTS_MAX) return fail(`${BROKER_ALERTS_MAX} alertes au plus.`);
  company.brokerAlerts.push({ ...what, max: max > 0 ? Math.round(max) : null });
  return { ok: true };
}
export function removeBrokerAlert(state, companyId, index) {
  state.companies[companyId].brokerAlerts.splice(index, 1);
  return { ok: true };
}
