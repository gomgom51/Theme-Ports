// Encaissement des contrats : à la livraison, le client règle la somme convenue…
// en principe. Retard, prime, surcharge carburant, renégociation selon les cours,
// contestation, paiement différé ou faillite du client : tout dépend de la fiabilité
// du client et de la réputation de la compagnie.
import { CLIENTS } from '../data/clients.js';
import { GOODS } from '../data/goods.js';
import { book, news, changeTrust, standing, portName } from './core.js';
import { worldFuelPrice } from './economy.js';
import { HOURS_PER_DAY, formatDate, Rng } from './util.js';
import { clientRel, paymentRisk, clientBankrupt } from './clients.js';
import { money, pctOf } from './format.js';
import { talkSoft, talkMaster, TALK } from './crew.js';
import { seesFoulPlay } from './perks.js';

const D = HOURS_PER_DAY;
// Retard de paiement d'un chargeur à la trésorerie tendue (jours) ; des beaux parleurs au niveau 3 le raccourcissent.
export const DEFER_DAYS = [15, 45];
// Jours de retard une fois les beaux parleurs passés (au moins un jour).
export const talkDelay = (days, talk) => (talkMaster(talk) ? Math.max(1, Math.round(days * TALK.delay3)) : days);

// Crée la créance au moment de la livraison.
export function createPayment(state, ship, contract, penalty, damage = 0) {
  const p = {
    id: state.nextId++, company: ship.owner, client: contract.client || null,
    good: contract.good, qty: contract.qty, from: contract.from, to: contract.to,
    pay: contract.pay, penalty, damage, deadline: contract.deadline, deliveredT: state.t,
    fuelAtStart: contract.fuelAtStart || null, priceAtStart: contract.priceAtStart || null,
    shipName: ship.name, res: null, charity: contract.charity?.name || null, navy: contract.navy != null, council: !!contract.council && !contract.councilTo, gang: contract.councilTo ? contract.to : null, // gang : la cargaison du Conseil portée ailleurs (sim/trident/elsewhere.js)
    talk: ship.skills?.negociation || 0, // beaux parleurs à bord
    crew: ship.crew || 0, // niveau de l'équipage : précision des chances d'arbitrage annoncées
    fate: contract.fate, // mauvais procédé fixé à la signature (foulPlay) ; absent : contrat signé avant, tiré à l'encaissement
  };
  state.payments.push(p);
  return p;
}

export const paymentBase = (p) => p.pay * (1 - p.penalty);
// Le mauvais procédé qu'un chargeur réserve à un contrat : 'faillite' (il ne règle qu'une partie), 'contestation'
// (retenue injustifiée), 'differe' (paiement en retard), ou null. Tiré une fois, à la signature (actions.acceptContract),
// avec les chances affichées sur le contrat (paymentRisk) ; le tirage ne dépend que du contrat (fateRoll), donc avant de
// signer, cette fonction donne exactement ce que la signature fixerait. Seul le haut fait « Lanceur d'alerte » le
// montre au joueur (sim/perks.js seesFoulPlay, ui/payment.js) ; les autres ne voient que les chances.
const fateRoll = (c) => new Rng(Math.imul(c.id | 0, 2654435761) ^ Math.imul(c.expires | 0, 40503) ^ (c.qty | 0)).next();
const fateOf = (roll, r) => (roll < r.bankrupt ? 'faillite' : roll < r.bankrupt + r.dispute ? 'contestation' : roll < r.bankrupt + r.dispute + r.defer ? 'differe' : null);
// Première partie guidée : les contrats signés avant la première livraison sont payés sans histoire (essai de la première
// heure, 2026-12-22 : le tout premier fret, réglé 43 jours plus tard, ne montrait pas au débutant ce que rapporte un voyage).
export function foulPlay(state, company, c) {
  if (!c || c.charity || c.navy != null || c.council) return null; // aide d'urgence, cargaison de la marine, Conseil maritime : réglée sans discussion
  if (state.guide?.on && company.human && !company.delivered) return null;
  return fateOf(fateRoll(c), paymentRisk(state, company, c.client));
}
// Part du fret perdue en moyenne par un mauvais procédé (pour le choix des concurrents et du capitaine à la barre).
export const FOUL_LOSS = { faillite: 0.65, contestation: 0.125, differe: 0 };
// Ce que vaut le fret d'un contrat pour une compagnie qui voit venir le mauvais procédé (« Lanceur d'alerte ») : × 1 sinon.
export const foulK = (state, company, c) => (seesFoulPlay(company) ? 1 - (FOUL_LOSS[foulPlay(state, company, c)] || 0) : 1);
// Chance de gagner un arbitrage contre le chargeur : la confiance de la compagnie, moins le poids
// d'un client avec qui l'on travaille beaucoup (il a ses avocats).
export const arbitrationOdds = (state, company, client) => Math.max(0, Math.min(1, 0.45 + standing(company).confidence / 250 - clientRel(state, client) / 500));

// Tire (une seule fois) le déroulé de l'encaissement.
export function resolution(state, rng, p) {
  if (p.res) return p.res;
  // Aide d'urgence : l'association règle sa participation, sans discussion.
  if (p.charity) { p.res = { lines: [{ label: `${p.charity} : participation aux frais`, amount: p.pay * (1 - p.penalty), kind: 'base' }], total: Math.round(p.pay * (1 - p.penalty)), event: null, client: p.charity }; return p.res; }
  const company = state.companies[p.company];
  const C = CLIENTS[p.client] || { name: p.navy ? 'La marine' : p.council ? 'Le Conseil maritime' : 'Le chargeur', reliability: 70, style: 'ponctuel' };
  const R = clientRel(state, p.client);
  const lines = [{ label: 'Fret convenu', amount: p.pay, kind: 'base' }];
  let total = p.pay;
  // Beaux parleurs : pénalités, réserves, retenues et renégociations réduites ; le reçu dit ce qu'ils ont sauvé.
  const talk = p.talk || 0, soft = talkSoft(talk), master = talkMaster(talk);
  let saved = 0;
  if (p.penalty > 0) {
    const late = Math.round((p.deliveredT - p.deadline) / D);
    const cut = -p.pay * p.penalty * soft;
    saved += p.pay * p.penalty * (1 - soft);
    lines.push({ label: late < 1 ? 'Quelques heures de retard' : `Retard de ${late} jour${late > 1 ? 's' : ''} : pénalité de ${pctOf(p.penalty * soft)}`, amount: cut, kind: 'bad-event' });
    total += cut;
  } else {
    const early = (p.deadline - p.deliveredT) / D;
    if (early >= 2 && rng.chance(0.2 + R / 400)) {
      const bonus = p.pay * rng.range(0.02, 0.05);
      lines.push({ label: `Livré ${Math.round(early)} jours en avance : prime de ponctualité`, amount: bonus, kind: 'good-event' });
      total += bonus;
    } else lines.push({ label: 'Livré dans les délais', amount: 0, kind: 'base' });
  }
  // Marchandise perdue ou avariée en route : le réceptionnaire émet des réserves.
  if (p.damage > 0.005) {
    const cut = -p.pay * Math.min(0.85, p.damage * 1.15) * soft;
    saved += p.pay * Math.min(0.85, p.damage * 1.15) * (1 - soft);
    lines.push({ label: `Marchandise avariée à ${pctOf(p.damage)} : le réceptionnaire retient ${pctOf(-cut / p.pay)} du fret`, amount: cut, kind: 'bad-event' });
    total += cut;
  }
  // Surcharge carburant si le fuel a nettement augmenté pendant le contrat.
  if (p.fuelAtStart) {
    const ratio = worldFuelPrice(state) / p.fuelAtStart;
    if (ratio > 1.1) {
      if (rng.chance(0.4 + R / 200)) {
        const baf = p.pay * Math.min(0.08, (ratio - 1) * 0.3);
        lines.push({ label: `Le carburant a pris ${pctOf(ratio - 1)} : surcharge carburant acceptée`, amount: baf, kind: 'good-event' });
        total += baf;
      } else lines.push({ label: 'Le client refuse la surcharge carburant', amount: 0, kind: 'event' });
    }
  }
  // Un seul imprévu de dernière minute au plus.
  let event = null;
  const roll = rng.next();
  // Les mêmes probabilités que celles affichées sur le contrat (fiabilité du moment, réputation,
  // fidélité de la compagnie envers ce chargeur).
  // Fixé à la signature (p.fate) ; un contrat signé avant cette règle est tiré ici, comme avant.
  const fate = p.fate !== undefined ? p.fate : fateOf(roll, paymentRisk(state, company, p.client));
  const priceMove = p.priceAtStart ? state.market.world[p.good] / p.priceAtStart - 1 : 0;
  const pMarket = Math.abs(priceMove) > 0.05 ? 0.25 : 0;
  if (fate === 'faillite') {
    const share = rng.range(0.2, 0.5);
    const cut = -total * (1 - share);
    lines.push({ label: `${C.name} est en redressement judiciaire : seuls ${pctOf(share)} seront versés`, amount: cut, kind: 'bad-event' });
    total += cut;
    event = { kind: 'faillite', loss: Math.round(-cut) };
  } else if (fate === 'contestation') {
    // Toujours de mauvaise foi : rien de réel ne la déclenche (navire, équipage, voyage), et les vraies
    // avaries sont déjà déduites plus haut (réserves). Le reçu le dit, sans détour.
    const raw = rng.range(0.05, 0.2);
    if (master) {
      // Beaux parleurs au niveau 3 : le chargeur recule sur-le-champ, rien n'est retenu (il reste à dénoncer, ou non).
      saved += total * raw;
      event = { kind: 'recul', share: raw };
      const label = p.damage > 0.005
        ? `${C.name} conteste en plus le reste de la cargaison, pourtant intact : vos beaux parleurs le font reculer sur-le-champ`
        : `${C.name} conteste l'état de la marchandise, pourtant livrée intacte : vos beaux parleurs le font reculer sur-le-champ`;
      lines.push({ label, amount: 0, kind: 'good-event', abusive: true });
    } else {
      const share = raw * soft;
      saved += total * raw * (1 - soft);
      event = { kind: 'contestation', withheld: Math.round(total * share), share };
      const label = p.damage > 0.005
        ? `${C.name} conteste en plus le reste de la cargaison, pourtant intact, et retient ${pctOf(share)}`
        : `${C.name} conteste l'état de la marchandise, pourtant livrée intacte, et retient ${pctOf(share)}`;
      lines.push({ label, amount: -event.withheld, kind: 'bad-event', abusive: true });
    }
  } else if (fate === 'differe') {
    const days = talkDelay(rng.int(DEFER_DAYS[0], DEFER_DAYS[1]), talk);
    event = { kind: 'differe', days };
    lines.push({ label: master ? `Trésorerie tendue : ${C.name} paiera dans ${days} jours (moitié moins grâce à vos beaux parleurs)` : `Trésorerie tendue : ${C.name} paiera dans ${days} jours`, amount: 0, kind: 'event' });
  } else if (rng.next() < pMarket) {
    const g = GOODS[p.good].name.toLowerCase();
    if (priceMove < 0) {
      const cut = -total * Math.min(0.06, -priceMove * 0.25) * soft;
      saved += total * Math.min(0.06, -priceMove * 0.25) * (1 - soft);
      lines.push({ label: `Le cours des ${g} a chuté de ${pctOf(-priceMove)} : le client renégocie`, amount: cut, kind: 'bad-event' });
      total += cut;
    } else {
      const bonus = total * Math.min(0.05, priceMove * 0.2);
      lines.push({ label: `Le cours des ${g} a grimpé de ${pctOf(priceMove)} : le client, ravi, arrondit`, amount: bonus, kind: 'good-event' });
      total += bonus;
    }
  }
  // Ce que les beaux parleurs ont évité (déjà compté dans les lignes au-dessus : la somme seule, sans montant).
  if (saved >= 500) lines.push({ label: `Beaux parleurs : ${money(saved)} de retenues évitées`, amount: 0, kind: 'good-event', talk: true });
  p.res = { lines, total: Math.round(total), event, client: C.name };
  return p.res;
}

// choice : 'accepter' ou 'contester' (seulement en cas de contestation).
export function collect(state, rng, paymentId, choice = 'accepter') {
  const p = state.payments.find((x) => x.id === paymentId);
  if (!p) return { ok: false, msg: 'Paiement introuvable.' };
  const res = resolution(state, rng, p);
  const company = state.companies[p.company];
  state.payments = state.payments.filter((x) => x !== p);
  const ev = res.event;
  // Un mauvais procédé d'un chargeur connu : la compagnie choisira de le dénoncer ou non.
  const incident = (kind, loss) => (CLIENTS[p.client] ? { client: p.client, kind, loss: Math.round(loss), invoice: Math.round(res.total) } : null);
  // Litige abusif réglé sur place par des beaux parleurs : payé en entier, le chargeur reste à dénoncer ou non.
  if (ev?.kind === 'recul') {
    book(state, company, res.total, 'fret');
    return { ok: true, amount: res.total, incident: CLIENTS[p.client] ? { ...incident('contestation', 0), talked: true } : null };
  }
  if (ev?.kind === 'differe') {
    state.receivables.push({ id: state.nextId++, company: p.company, amount: res.total, due: state.t + ev.days * D, label: `${res.client} règle enfin sa facture (${p.shipName})` });
    return { ok: true, deferred: ev.days, amount: res.total, incident: incident('differe', 0) };
  }
  if (ev?.kind === 'contestation') {
    if (choice === 'contester') {
      // Arbitrage : on récupère tout (moins les frais) si la réputation l'emporte.
      const fees = Math.round(res.total * 0.03);
      const win = rng.chance(arbitrationOdds(state, company, p.client));
      const amount = win ? res.total - fees : res.total - ev.withheld - fees;
      state.receivables.push({
        id: state.nextId++, company: p.company, amount, due: state.t + rng.int(20, 40) * D,
        label: win ? `Arbitrage gagné contre ${res.client} : facture payée en entier (frais ${money(fees)})` : `Arbitrage perdu contre ${res.client} (frais ${money(fees)})`,
        rep: win ? 1 : -1,
      });
      return { ok: true, contested: true };
    }
    const amount = res.total - ev.withheld;
    book(state, company, amount, 'fret');
    return { ok: true, amount, incident: incident('contestation', ev.withheld) };
  }
  book(state, company, res.total, 'fret');
  if (ev?.kind === 'faillite') {
    news(state, `${res.client} est en redressement judiciaire.`, { kind: 'event' });
    clientBankrupt(state, rng, p.client);
    return { ok: true, amount: res.total, incident: incident('faillite', ev.loss || 0) };
  }
  return { ok: true, amount: res.total };
}

// Créances à échéance (paiements différés, arbitrages).
export function dailyReceivables(state, notes) {
  const due = state.receivables.filter((r) => r.due <= state.t);
  if (!due.length) return;
  state.receivables = state.receivables.filter((r) => r.due > state.t);
  for (const r of due) {
    const company = state.companies[r.company];
    book(state, company, r.amount, 'fret');
    if (r.rep) changeTrust(company, r.rep, 'litiges');
    if (company.human) notes.push({ kind: 'paid', company: company.id, text: `${r.label} : ${money(r.amount)} encaissés.`, amount: r.amount });
  }
}

export { portName, formatDate };
