// Où un navire trouve d'ordinaire du travail : le capitaine à la barre (sim/orders.js) y va à vide quand rien ne paie, ni ici ni à portée
// (choix du propriétaire, 2026-12-31). Un contrat ne reste au tableau que 4 à 12 jours : loin, celui d'aujourd'hui sera parti, mais un port qui
// en a plusieurs pour ce navire en aura d'autres. Rien ne bouge ici : la fenêtre du capitaine lit la même liste.
import { PORTS } from '../data/ports.js';
import * as eco from './economy.js';
import { grudgeAt, vendettaOf } from './dark.js';
import { strictRisk } from './incidents.js';
import { tripCost } from './ai.js';

export const LEADS = {
  scoutDays: 2, // jours sans rien trouver avant de partir à vide vers un port qui a du travail (tout de suite si ce port-ci ne charge jamais ce qu'il porte)
  trips: 2, // trajets à vide de suite, au plus : après, il attend et vous appelle
  // La chance d'y trouver un chargement qui paie : odds avec un seul contrat qui paie là-bas aujourd'hui dans ses limites, et chaque contrat de
  // plus enlève `more` de ce qui manque ; sans aucun, some s'il y a au moins deux contrats pour ce navire, few s'il n'y en a qu'un.
  odds: 0.6, more: 0.35, some: 0.5, few: 0.4,
  near: 12, // les ports regardés : les plus proches qui ont des contrats pour lui (au-delà, le trajet à vide mange le gain, et le calcul pèse)
};

// Le port ne charge jamais ce que ce navire porte ? Y attendre ne sert à rien.
export const noCargoEver = (port, type) => !Object.keys(PORTS[port].exp).some((g) => { const hd = eco.holdFor(type, g); return hd && eco.portHandles(port, hd); });

// Les ports qui ont du travail pour ce navire, à `max` jours de mer à vide au plus : le plus payant par jour, ou null. can : contrats
// pour ce navire là-bas aujourd'hui, même si sa route passe par des pirates qu'il refuse (le suivant ira ailleurs) ; why : ce qui lui interdit d'y aller (seulement avec loose, pour le dire au joueur).
// eyes : ce que voit le capitaine (look, refuse, goodOk : sim/orders.js) ; cash : ce que le trajet à vide peut coûter.
// Tracer les routes d'un port fouille tout l'océan : les ports se rangent d'abord sans regarder les pirates, puis on vérifie dans l'ordre et
// on s'arrête dès que le suivant ne peut plus faire mieux.
export function workLead(state, ctx, ship, { look, refuse, goodOk }, { max, cameFrom = null, cash = Infinity, loose = false }) {
  const company = state.companies[ship.owner], byPort = {}, list = [];
  for (const c of state.contracts) {
    if (c.takenBy !== null || c.from === ship.port || c.special || c.sealed || c.council || !eco.holdFor(ship.type, c.good) || !goodOk(c.good)) continue;
    (byPort[c.from] ??= []).push(c);
  }
  // Ses propres navires vides qui y vont ou y attendent déjà : autant de contrats en moins, pour ne pas les envoyer tous au même port.
  const mates = (p) => state.ships.filter((s) => s.owner === ship.owner && s.id !== ship.id && !s.cargo && (s.voyage?.to || s.plan?.to || s.port) === p
    && byPort[p].some((c) => eco.holdFor(s.type, c.good))).length;
  const far = (p) => ctx.distanceInfo(ship.port, p)?.nm ?? Infinity;
  for (const p of Object.keys(byPort).sort((a, b) => far(a) - far(b))) {
    if (list.length >= LEADS.near) break;
    if (!eco.fitsPort(p, ship) || strictRisk(ship, p) || grudgeAt(state, company, p) || vendettaOf(state, company, p)) continue;
    const at = { ...ship, port: p }, jobs = look(at, null, 0, true).filter((x) => !x.c.council && goodOk(x.c.good) && !refuse(x.to, x.days, null));
    if (jobs.length) list.push({ port: p, at, jobs, best: jobs.reduce((a, b) => (b.profit > a.profit ? b : a)) });
  }
  // Ce que gagne un navire comme le sien sur un voyage ces jours-ci : le port du milieu, rangés par leur meilleur contrat. Aucun : il attend.
  const paying = list.filter((x) => x.best.profit > 0).sort((a, b) => a.best.profit - b.best.profit), mid = paying[paying.length >> 1]?.best;
  if (!mid) return null;
  const score = (x, jobs) => {
    const less = mates(x.port), n = Math.max(0, jobs.filter((y) => y.profit > 0).length - less), can = x.jobs.length - less;
    if (can <= 0) return null;
    const odds = n ? 1 - (1 - LEADS.odds) * (1 - LEADS.more) ** (n - 1) : can > 1 ? LEADS.some : LEADS.few, profit = odds * mid.profit - x.empty.cost;
    return { port: x.port, can, days: x.empty.days, cost: x.empty.cost, why: x.why, profit, perDay: profit / (x.empty.days + mid.days) };
  };
  const stuck = noCargoEver(ship.port, ship.type), rough = [];
  for (const x of list) {
    x.empty = x.port === cameFrom ? null : tripCost(state, ctx, ship, x.port);
    if (!x.empty || x.empty.days > max || x.empty.cost > cash) continue;
    x.why = refuse(x.port, x.empty.days, x.empty.plan.route);
    const s = x.why && !loose ? null : score(x, x.jobs);
    if (s && (s.profit > 0 || stuck)) rough.push({ x, perDay: s.perDay });
  }
  let best = null;
  for (const { x, perDay } of rough.sort((a, b) => b.perDay - a.perDay)) {
    if (best && best.perDay >= perDay) break;
    const s = score(x, look(x.at, null, 0).filter((y) => !y.c.council));
    if (s && (s.profit > 0 || stuck) && (!best || s.perDay > best.perDay)) best = s;
  }
  return best && { ...best, wait: !stuck };
}
