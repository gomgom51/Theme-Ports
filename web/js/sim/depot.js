// Entrepôt du port d'attache (choix du propriétaire, 2026-12-08) : stocker des marchandises chez soi en attendant un
// meilleur cours. Réglages : DEPOT dans data/depot.js. Mécanique : docs/mechanics/06-trade-tenders-finance.md.
// - un seul, au port d'attache, joueurs seulement (l'IA n'en construit pas) ;
// - il coûte chaque mois, plein ou vide (frais fixes), plus une part de la valeur du stock ;
// - vols, marchandises abîmées et dégâts au bâtiment, montrés avant (règle n° 1), le stock assurable ;
// - garde-fous : pas d'appel d'offres servi depuis le stock dans son propre port (cargo.depot), une marchandise
//   achetée chez soi et revendue chez soi ne rapporte que son prix (comme une cargaison, actions.quoteSale), pas de
//   cargaison financée ni louche, pas de périssables ;
// - la banque vend le stock avant de saisir un navire ; un départ forcé (compagnie d'un pays sous embargo rachetée) ou un
//   rachat vend le stock au cours et le bâtiment.
import { DEPOT } from '../data/depot.js';
import { GOODS } from '../data/goods.js';
import { SHADY_PORTS } from '../data/sanctions.js';
import * as eco from './economy.js';
import { book, shipById, companyOf, portName, shipLog, news } from './core.js';
import { notReady, startBusy } from './actions.js';
import { heldWhy } from './pact.js';
import { familyDiscount, gradeBonus } from './home.js';
import { respectCut } from './lowrespect.js';
import { taintShip, isEmbargoed } from './shady.js';
import { shipDwt } from './tech.js';
import { money, tonnes } from './format.js';

const fail = (msg) => ({ ok: false, msg });
const round100 = (q) => Math.floor(q / 100) * 100;

// ---------- Lecture ----------
export const depotOf = (company) => company?.depot || null;
export const depotCap = (d) => (d ? DEPOT.sizes[d.size - 1].cap : 0);
export const depotUsed = (d) => (d ? d.lots.reduce((s, l) => s + l.qty, 0) : 0);
export const depotFree = (d) => Math.max(0, depotCap(d) - depotUsed(d));
export const depotUpkeep = (d) => (d ? DEPOT.sizes[d.size - 1].upkeep : 0);
export const depotResale = (d) => (d ? d.paid * DEPOT.resale : 0);
export const storable = (g) => !GOODS[g].perishable;
// Port louche ou d'un pays sous embargo : les vols y sont plus fréquents.
export const shadyDepot = (port) => SHADY_PORTS.includes(port) || isEmbargoed(port);
export const fragileGood = (g) => DEPOT.spoil.fragile.includes(g);

// Ce que vaut un lot aujourd'hui, au cours de vente du port (le premier choix compris).
export const lotValue = (state, port, l) => l.qty * eco.sellPrice(state, port, l.good) * (1 + (l.grade || 0));
export const stockValue = (state, d) => (d ? d.lots.reduce((s, l) => s + lotValue(state, d.port, l), 0) : 0);
// Ce que l'entrepôt coûte ce mois-ci : frais fixes, part de la valeur du stock, assurance s'il y en a une.
export function monthlyCost(state, d) {
  if (!d) return { upkeep: 0, fee: 0, insurance: 0, total: 0 };
  const v = stockValue(state, d);
  const upkeep = depotUpkeep(d), fee = v * DEPOT.fee, insurance = d.insured ? v * DEPOT.insurance : 0;
  return { upkeep, fee, insurance, total: upkeep + fee + insurance };
}
// Chance qu'un risque frappe dans l'année (à partir de la chance par mois) : pour l'échelle à barres de l'écran.
export const yearlyChance = (monthly) => 1 - (1 - Math.min(1, monthly)) ** 12;
// Les trois risques, tels que l'écran les montre (règle n° 1) : chance par mois et ce qu'ils coûteraient aujourd'hui.
export function depotRisks(state, d) {
  const v = stockValue(state, d);
  const theftK = shadyDepot(d.port) ? DEPOT.theft.shadyK : 1;
  const fragile = d.lots.some((l) => fragileGood(l.good));
  const biggest = d.lots.reduce((m, l) => Math.max(m, lotValue(state, d.port, l)), 0);
  return {
    theft: { chance: DEPOT.theft.chance * theftK, lo: v * DEPOT.theft.min, hi: v * DEPOT.theft.max, shady: theftK > 1 },
    spoil: { chance: DEPOT.spoil.chance * (fragile ? DEPOT.spoil.fragileK : 1), lo: biggest * DEPOT.spoil.min, hi: biggest * DEPOT.spoil.max, fragile },
    damage: { chance: DEPOT.damage.chance, cost: d.paid * DEPOT.damage.share },
  };
}

// Ouragan sur le port (sim/hurricanes.js) : la facture du toit, comme une tempête du mois. hurricane : le film de
// l'ouragan sur le port suffit (ui/notes-ships.js ne joue pas celui de l'entrepôt).
export function depotStormHit(state, c, notes) {
  const d = depotOf(c);
  if (!d || c.bankrupt) return;
  const cost = depotRisks(state, d).damage.cost;
  book(state, c, -cost, 'entrepot');
  if (c.human && notes) notes.push({ company: c.id, port: d.port, kind: 'entrepot-degats', hurricane: true, good: null, tonnes: 0, amount: cost, cause: 'tempete', text: `Ouragan sur ${portName(d.port)} : le toit de votre entrepôt est à refaire, ${money(cost)} de réparations.` });
}

// ---------- Bâtiment ----------
export function buildDepot(state, companyId) {
  const c = state.companies[companyId];
  if (!c?.human) return fail('Réservé aux joueurs.');
  if (c.depot) return fail('Vous avez déjà un entrepôt.');
  const S = DEPOT.sizes[0];
  if (S.price > c.cash) return fail(`Il faut ${money(S.price)} pour construire l'entrepôt.`);
  book(state, c, -S.price, 'entrepot');
  c.depot = { port: c.homePort, size: 1, paid: S.price, built: state.t, insured: false, lots: [] };
  news(state, `${c.name} ouvre un entrepôt à ${portName(c.homePort)}.`, { company: c.id, kind: 'fleet' });
  return { ok: true, note: { kind: 'entrepot-construit', company: c.id, port: c.homePort, good: null, tonnes: S.cap, amount: S.price, text: `Votre entrepôt de ${portName(c.homePort)} ouvre ses portes : ${tonnes(S.cap)} de place.` } };
}
export function enlargeDepot(state, companyId) {
  const c = state.companies[companyId], d = depotOf(c);
  if (!d) return fail('Pas d\'entrepôt.');
  const S = DEPOT.sizes[d.size];
  if (!S) return fail('L\'entrepôt est déjà à sa taille maximale.');
  if (S.price > c.cash) return fail(`Il faut ${money(S.price)} pour agrandir l'entrepôt.`);
  book(state, c, -S.price, 'entrepot');
  d.size++; d.paid += S.price;
  return { ok: true };
}
// Vendre le bâtiment (vide) : la moitié de ce qu'il a coûté.
export function sellDepot(state, companyId) {
  const c = state.companies[companyId], d = depotOf(c);
  if (!d) return fail('Pas d\'entrepôt.');
  if (d.lots.length) return fail('Videz d\'abord l\'entrepôt.');
  const got = depotResale(d);
  book(state, c, got, 'entrepot');
  c.depot = null;
  return { ok: true, amount: got };
}
export function setDepotInsurance(state, companyId, on) {
  const d = depotOf(state.companies[companyId]);
  if (d) d.insured = !!on;
}

// ---------- Stock ----------
// Un lot = une marchandise, d'une même provenance (port d'achat) et d'une même qualité : les lots pareils se fondent.
function addLot(d, lot) {
  const same = d.lots.find((l) => l.good === lot.good && l.from === lot.from && (l.grade || 0) === (lot.grade || 0) && l.hold === lot.hold);
  if (same) { same.qty += lot.qty; same.cost += lot.cost; } else d.lots.push(lot);
}
// Retire qty d'un lot (le coût suit, au prorata) ; rend la part de coût retirée.
function takeFromLot(d, l, qty) {
  const share = l.qty > 0 ? Math.min(1, qty / l.qty) : 1;
  const cost = l.cost * share;
  l.qty -= qty; l.cost -= cost;
  if (l.qty < 1) d.lots.splice(d.lots.indexOf(l), 1);
  return cost;
}
// La cale qui convient à une marchandise dans ce port (manutention, chargement plus tard).
const holdAt = (port, g) => GOODS[g].holds.find((x) => eco.portHandles(port, x)) || null;

// Acheter au port d'attache, droit dans l'entrepôt (comptant, au cours, remise « famille d'abord » comprise).
export function quoteDepotBuy(state, company, good, qty) {
  const d = depotOf(company);
  const hold = d ? holdAt(d.port, good) : null;
  const q = eco.quoteTrade(state, d.port, good, qty, 'buy');
  const goods = q.total * (1 - familyDiscount(company, d.port));
  const handling = qty * (eco.HANDLING_COST[hold] || 0);
  return { qty, hold, unit: qty ? goods / qty : 0, goods, handling, total: goods + handling };
}
export function depotBuyMax(state, company, good) {
  const d = depotOf(company);
  if (!d) return 0;
  return round100(Math.min(depotFree(d), eco.availableStock(state, d.port, good)));
}
export function depotBuyWhy(state, company, good) {
  const d = depotOf(company);
  if (!d) return 'Pas d\'entrepôt.';
  if (company.homePort !== d.port) return 'L\'entrepôt n\'est plus à votre port d\'attache.';
  if (!eco.exportsGood(d.port, good)) return `${portName(d.port)} n'exporte pas ce produit.`;
  if (!storable(good)) return 'Périssable : il faudrait des chambres froides.';
  if (!holdAt(d.port, good)) return 'Le port ne peut pas manutentionner ce produit.';
  if (depotFree(d) < 100) return 'L\'entrepôt est plein.';
  if (eco.availableStock(state, d.port, good) < 100) return 'Stock épuisé, revenez plus tard.';
  return null;
}
export function buyIntoDepot(state, companyId, good, qty) {
  const c = state.companies[companyId], d = depotOf(c);
  const why = depotBuyWhy(state, c, good);
  if (why) return fail(why);
  qty = round100(Math.min(qty, depotBuyMax(state, c, good)));
  if (qty <= 0) return fail('Plus de place ou plus de stock.');
  const q = quoteDepotBuy(state, c, good, qty);
  if (q.total > c.cash) return fail(`Il faut ${money(q.total)} pour cet achat.`);
  eco.applyTrade(state, d.port, good, qty, 'buy');
  book(state, c, -q.goods, 'achats');
  book(state, c, -q.handling, 'entrepot');
  addLot(d, { good, qty, cost: q.total, from: d.port, grade: gradeBonus(c, d.port, good) || 0, hold: q.hold });
  return { ok: true, qty, total: q.total };
}

// Vendre un lot au port de l'entrepôt, au cours. Acheté ici : repris au plus au prix payé (comme une cargaison
// chargée dans ce port, actions.quoteSale). Jamais d'appel d'offres depuis le stock.
export function quoteDepotSale(state, company, i, qty = null) {
  const d = depotOf(company), l = d?.lots[i];
  if (!l) return null;
  qty = Math.min(qty ?? l.qty, l.qty);
  const share = l.qty > 0 ? qty / l.qty : 0;
  const q = eco.quoteTrade(state, d.port, l.good, qty, 'sell');
  let total = q.total * (1 + (l.grade || 0));
  const handling = qty * (eco.HANDLING_COST[l.hold] || 0);
  const cost = l.cost * share;
  const buyBack = l.from === d.port;
  const lost = buyBack ? 0 : total * respectCut(company, l.from, d.port); // mauvaise réputation (sim/lowrespect.js)
  total -= lost;
  if (buyBack) total = Math.min(total, Math.max(0, cost - handling));
  const net = total - handling;
  return { qty, total, handling, net, cost, profit: net - cost, buyBack, lost, unit: qty ? net / qty : 0 };
}
export function sellFromDepot(state, companyId, i, qty = null) {
  const c = state.companies[companyId], d = depotOf(c), l = d?.lots[i];
  if (!l) return fail('Rien à vendre.');
  const q = quoteDepotSale(state, c, i, qty);
  eco.applyTrade(state, d.port, l.good, q.qty, 'sell');
  book(state, c, q.total, 'negoce');
  book(state, c, -q.handling, 'entrepot');
  takeFromLot(d, l, q.qty);
  return { ok: true, ...q };
}

// Décharger la cargaison de négoce d'un navire dans l'entrepôt (port d'attache). La part avariée est jetée ;
// une cargaison saine trop grosse pour la place libre est entreposée en partie, le reste reste à bord.
export function storeWhy(state, ship) {
  const err = notReady(ship);
  if (err) return err;
  const c = companyOf(state, ship), d = depotOf(c);
  if (!d) return 'Pas d\'entrepôt.';
  if (ship.port !== d.port || c.homePort !== d.port) return 'L\'entrepôt est à votre port d\'attache.';
  const cg = ship.cargo;
  if (!cg || cg.contractId) return 'Pas de marchandise de négoce à bord.';
  if (ship.dark) return 'Cargaison noire : pas question de l\'entreposer.';
  if (cg.loan) return 'Cargaison financée : remboursez le prêt (vendez-la) avant de l\'entreposer.';
  if (cg.dubious) return 'Marchandise louche : l\'entrepôt n\'en veut pas.';
  if (!storable(cg.good)) return 'Périssable : il faudrait des chambres froides.';
  if (!eco.portHandles(d.port, cg.hold)) return 'Le port ne peut pas décharger cette cargaison.';
  const free = depotFree(d), sound = cg.qty * (1 - (cg.damage || 0));
  if (free < 100) return 'L\'entrepôt est plein.';
  if (cg.damage > 0.005 && sound > free) return 'Cargaison avariée trop grosse pour la place libre.';
  return null;
}
export function storeQuote(state, ship) {
  const d = depotOf(companyOf(state, ship)), cg = ship.cargo;
  const sound = cg.qty * (1 - (cg.damage || 0));
  const qty = sound <= depotFree(d) ? sound : round100(depotFree(d));
  return { qty, whole: qty >= sound, handling: (qty / (1 - (cg.damage || 0))) * (eco.HANDLING_COST[cg.hold] || 0) };
}
export function storeCargo(state, ctx, shipId) {
  const ship = shipById(state, shipId);
  const why = storeWhy(state, ship);
  if (why) return fail(why);
  const c = companyOf(state, ship), d = depotOf(c), cg = ship.cargo;
  const q = storeQuote(state, ship);
  const aboard = q.whole ? cg.qty : q.qty; // tonnes qui quittent le bord (part avariée comprise)
  const cost = q.whole ? cg.cost : cg.cost * (q.qty / cg.qty);
  book(state, c, -q.handling, 'entrepot', ship);
  addLot(d, { good: cg.good, qty: q.qty, cost, from: cg.boughtAt, grade: cg.grade || 0, hold: cg.hold });
  shipLog(state, ship, `Mise en entrepôt de ${tonnes(q.qty)} de ${GOODS[cg.good].name.toLowerCase()} à ${portName(d.port)}`);
  const hours = eco.handlingHours(d.port, cg.hold, aboard, ship.type);
  if (q.whole) ship.cargo = null;
  else { cg.qty -= q.qty; cg.cost -= cost; cg.aim = null; }
  startBusy(state, ship, 'déchargement', hours);
  return { ok: true, qty: q.qty };
}

// Charger un navire vide depuis l'entrepôt. La cargaison garde sa provenance (boughtAt : reprise au prix payé dans
// son port d'achat) et note qu'elle sort de l'entrepôt (depot : pas d'appel d'offres dans ce port).
export function loadWhy(state, ship, i) {
  const err = notReady(ship);
  if (err) return err;
  const held = heldWhy(state, ship); // mis en vente par le conseil (sim/pact.js) : il ne prend plus rien
  if (held) return held;
  const c = companyOf(state, ship), d = depotOf(c), l = d?.lots[i];
  if (!l) return 'Rien à charger.';
  if (ship.port !== d.port || c.homePort !== d.port) return 'L\'entrepôt est à votre port d\'attache.';
  if (ship.cargo || ship.dark) return 'Videz d\'abord les cales.';
  const hold = eco.holdFor(ship.type, l.good);
  if (!hold) return 'Ce navire ne peut pas charger ce produit.';
  if (!eco.portHandles(d.port, hold)) return 'Le port ne peut pas charger ce type de cargaison.';
  return null;
}
export function loadQuote(state, ship, i) {
  const l = depotOf(companyOf(state, ship)).lots[i];
  const hold = eco.holdFor(ship.type, l.good);
  const qty = l.qty <= shipDwt(ship) ? l.qty : round100(shipDwt(ship));
  return { qty, hold, handling: qty * (eco.HANDLING_COST[hold] || 0), cost: l.cost * (l.qty > 0 ? Math.min(1, qty / l.qty) : 1) };
}
export function loadFromDepot(state, ctx, shipId, i) {
  const ship = shipById(state, shipId);
  const why = loadWhy(state, ship, i);
  if (why) return fail(why);
  const c = companyOf(state, ship), d = depotOf(c), l = d.lots[i];
  const q = loadQuote(state, ship, i);
  const { good, from, grade } = l;
  const cost = takeFromLot(d, l, q.qty);
  book(state, c, -q.handling, 'entrepot', ship);
  ship.cargo = { good, qty: q.qty, hold: q.hold, cost: cost + q.handling, boughtAt: from, loan: null, dubious: null, grade: grade || null, passed: [], aim: null, depot: d.port };
  taintShip(state, ship, d.port, cost); // chargée dans un pays sous embargo : le tampon, comme un achat sur place
  startBusy(state, ship, 'chargement', eco.handlingHours(d.port, q.hold, q.qty, ship.type));
  shipLog(state, ship, `Chargement de ${tonnes(q.qty)} de ${GOODS[good].name.toLowerCase()} depuis l'entrepôt de ${portName(d.port)}`);
  return { ok: true, qty: q.qty };
}

// Tout le stock vendu au cours (banque, départ forcé, rachat) ; rend ce qui a été encaissé, net de manutention.
export function liquidateDepot(state, company) {
  const d = depotOf(company);
  if (!d) return 0;
  let got = 0;
  while (d.lots.length) got += sellFromDepot(state, company.id, 0).net;
  return got;
}
// Le siège change de port (départ forcé, rachat) : le stock vendu au cours, le bâtiment revendu.
export function closeDepot(state, company) {
  const d = depotOf(company);
  if (!d) return 0;
  const got = liquidateDepot(state, company) + depotResale(d);
  book(state, company, depotResale(d), 'entrepot');
  company.depot = null;
  return got;
}

// ---------- Chaque mois ----------
// Le 1er du mois : frais (fixes, stockage, assurance), puis les risques. Pour les compagnies qui ont un entrepôt
// (l'IA n'en construit pas : sa partie et son tirage au sort ne changent pas).
export function depotMonthly(state, rng, notes) {
  for (const c of state.companies) {
    const d = depotOf(c);
    if (!d || c.bankrupt) continue;
    const cost = monthlyCost(state, d);
    book(state, c, -cost.total, 'entrepot');
    const R = depotRisks(state, d);
    const insured = (value) => (d.insured ? value * (1 - DEPOT.excess) : 0);
    const say = (n) => { if (c.human && notes) notes.push({ company: c.id, port: d.port, ...n }); };
    // Vol : une part de tout le stock.
    if (d.lots.length && rng.chance(R.theft.chance)) {
      const share = rng.range(DEPOT.theft.min, DEPOT.theft.max);
      let value = 0, lost = 0;
      for (const l of [...d.lots]) {
        const q = Math.round(l.qty * share);
        value += lotValue(state, d.port, { ...l, qty: q });
        lost += q;
        takeFromLot(d, l, q);
      }
      const back = insured(value);
      if (back) book(state, c, back, 'sinistres');
      const main = d.lots[0]?.good || null;
      say({ kind: 'entrepot-vol', good: main, tonnes: lost, amount: value, insured: back, text: back
        ? `Vol à votre entrepôt de ${portName(d.port)} : ${tonnes(lost)} emportées (${money(value)}). L'assurance rembourse ${money(back)}.`
        : `Vol à votre entrepôt de ${portName(d.port)} : ${tonnes(lost)} emportées (${money(value)}), sans assurance.` });
    }
    // Marchandise abîmée : une part d'une marchandise (les fragiles plus souvent ; les nuisibles ne touchent qu'elles).
    if (d.lots.length) {
      const w = d.lots.map((l) => (fragileGood(l.good) ? DEPOT.spoil.fragileK : 1));
      const sum = w.reduce((s, x) => s + x, 0);
      const hit = rng.chance(DEPOT.spoil.chance * (sum / d.lots.length));
      if (hit) {
        let r = rng.next() * sum, k = 0;
        while (k < w.length - 1 && r >= w[k]) { r -= w[k]; k++; }
        const l = d.lots[k];
        const causes = fragileGood(l.good) ? ['eau', 'feu', 'nuisibles'] : ['eau', 'feu'];
        const cause = rng.pick(causes);
        const q = Math.round(l.qty * rng.range(DEPOT.spoil.min, DEPOT.spoil.max));
        const value = lotValue(state, d.port, { ...l, qty: q });
        const good = l.good;
        takeFromLot(d, l, q);
        const back = insured(value);
        if (back) book(state, c, back, 'sinistres');
        const how = { eau: 'une fuite d\'eau', feu: 'un départ de feu', nuisibles: 'des nuisibles' }[cause];
        say({ kind: 'entrepot-avarie', good, tonnes: q, amount: value, cause, insured: back, text: back
          ? `Entrepôt de ${portName(d.port)} : ${how} a gâché ${tonnes(q)} de ${GOODS[good].name.toLowerCase()} (${money(value)}). L'assurance rembourse ${money(back)}.`
          : `Entrepôt de ${portName(d.port)} : ${how} a gâché ${tonnes(q)} de ${GOODS[good].name.toLowerCase()} (${money(value)}), sans assurance.` });
      }
    }
    // Bâtiment abîmé (tempête ou incendie) : une facture de réparation (l'assurance du stock ne la couvre pas).
    if (rng.chance(R.damage.chance)) {
      const cause = rng.pick(['tempete', 'feu']);
      book(state, c, -R.damage.cost, 'entrepot');
      say({ kind: 'entrepot-degats', good: null, tonnes: 0, amount: R.damage.cost, cause, text: cause === 'tempete'
        ? `Tempête sur ${portName(d.port)} : le toit de votre entrepôt est à refaire, ${money(R.damage.cost)} de réparations.`
        : `Incendie à votre entrepôt de ${portName(d.port)} : le bâtiment est à reprendre, ${money(R.damage.cost)} de réparations.` });
    }
  }
}
