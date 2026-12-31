// « Vos chances aujourd'hui » (page du conseiller, ui/advisorpage.js ; choix du propriétaire, 2026-12-28) : ce que la partie offre
// en ce moment pour l'étape montrée, trois lignes au plus. Chaque étape (sa clé, sim/advisors.js) a de quoi chercher ; quand elle
// n'a pas trois chances, celles qui servent la même victoire et ne durent pas (AUSSI) complètent. Une ligne dit ce que c'est, quel
// navire peut le faire et ce que cela rapporte, avec un bouton qui y mène. Rien n'est promis : les mêmes calculs que les écrans où
// il mène (sim/intel.js contractOffers pour les contrats, ui/opps.js pour les cartes d'opportunité).
import { h, money, pct, pctOf, dec, date, oddsText } from './dom.js';
import { GOODS, HOLDS, isCleanGood } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { CLIENTS } from '../data/clients.js';
import { FLAGS, PORTS } from '../data/ports.js';
import * as eco from '../sim/economy.js';
import { HOURS_PER_DAY as D, dateOf, yearStart } from '../sim/util.js';
import { shipsOf, portName, creditLimit } from '../sim/core.js';
import { contractOffers } from '../sim/intel.js';
import { buyingPower, listingOpen } from '../sim/actions.js';
import { onOrders } from '../sim/orders.js';
import { orderK } from '../sim/order.js';
import { shipDwt, sealedTransponder } from '../sim/tech.js';
import { piracyNow, piracyRisk } from '../sim/piracy.js';
import { paymentBase } from '../sim/payments.js';
import { PACT, buysLeft, buysPledged, buysFrom } from '../sim/pact.js';
import { SHOW } from '../sim/boatshow.js';
import { DEEDS, DEED_IDS, RECORDS, RECORD_IDS, HONOURS, FAMILIES, hon, recordHolder, recordsHeld } from '../sim/honours.js';
import { recordReach } from '../sim/closeness.js';
import { dominationRivals } from '../sim/victory.js';
import { TAKEOVER, OFFERS, sizeRatio, takeoverOdds, takeoverPrice } from '../sim/takeover.js';
import { DEFENCES, defenceOn, defencePrice } from '../sim/warroom.js';
import { detectionChance, gangPay } from '../sim/shady.js';
import { SUPPLY_LOAD, boardOf, darkPorts, jobFor, jobKind, jobOdds } from '../sim/dark.js';
import { DARK_FLAGS, FAVOURS, contactsWhy, ladderOf, starAt, starIn } from '../sim/mafia.js';
import { FAMILY_IDS, FAMILY_MOVES, familyCheck } from '../sim/family.js';
import { NAVY, navyCall, navyOp, navyWhy } from '../sim/navy.js';
import { ownPrice } from '../sim/owntools.js';
import { distressSale, chestWhy } from '../sim/chest.js';
import { STUNT_IDS, STUNT_INFO, stuntOpen, stuntState, stuntText } from '../sim/stunts.js';
import { rivalDocks } from '../sim/brawl.js';
import { SUPPLY, supplyOdds, supplyPay, supplyWhy } from '../sim/supplies.js';
import { wornShips } from '../sim/advisorwatch.js';
import { openCards, showOpp, thereIn } from './opps.js';
import { boatShowDialog } from './boatshow.js';
import { openPayment } from './payment.js';
import { favourDialog } from './mafia.js';
import { OWN_TOOLS, openTool } from './owntools.js';
import { distressDialog } from './rivals.js';
import { supplyDialog } from './supplies.js';
import { reefName } from '../sim/reefs.js';
import { reefIcon } from './reefs.js';
import { JOB_ICON, jobTitle } from './seajobs.js';

const MOST = 3;
const NEAR = 0.1; // un haut fait ou un record se montre dès un dixième du chemin
const mine = (app) => shipsOf(app.state, app.ui.activeCompany);
const quay = (s) => s.status === 'port' && !s.seized && !s.hijacked && !onOrders(s);
const empty = (s) => quay(s) && !s.cargo && !s.dark && !s.busyWhat;
const name = (ship) => h('b', { 'data-no-tr': '' }, ship.name);
const toShip = (app, ship, tab) => () => { app.open('ship', ship.id, tab); app.focusShip(ship.id); };

// ---------- Les contrats que vos navires livreraient à temps ----------
// Un navire à quai, cales vides, ou en mer : il se libère en arrivant (sim/intel.js freeAt). Relus une fois par jour du jeu (la page
// se redessine chaque seconde), ou quand un navire arrive, part ou charge.
const harmless = (o) => (GOODS[o.good].pollution || 0) < 0.2; // sans ☣
let day = {};
function offers(app) {
  const { state, ctx } = app, ships = mine(app).filter((s) => empty(s) || (s.status === 'sea' && !s.hijacked && !s.seized && !s.orders)).slice(0, 8);
  const who = app.company().advisor.id; // un port sous embargo marque le navire un an : seul Viktor y envoie ; Grace ne propose rien de ☣
  const fine = (o) => (who === 'viktor' || (!eco.isEmbargoedPort(o.port) && !eco.isEmbargoedPort(o.to))) && (who !== 'grace' || harmless(o));
  const key = `${app.ui.activeCompany}|${who}|${Math.floor(state.t / D)}|${ships.map((s) => `${s.id}:${s.voyage?.to || s.port}`).join()}`;
  if (day.state !== state || day.key !== key) {
    day = { state, key, list: ships.flatMap((ship) => contractOffers(state, ctx, { ...ship, cargo: null, dark: null }).filter((o) => o.profit > 0 && !o.contract.charity && fine(o)).map((o) => ({ ...o, ship }))) };
  }
  return day.list.filter((o) => o.contract.takenBy === null && (o.contract.expires ?? Infinity) > state.t);
}
// Les meilleurs, un par navire d'abord : trois lignes pour le même navire n'offriraient qu'un seul départ.
function best(list) {
  const seen = new Set(), ships = new Set(), once = list.filter((o) => !seen.has(o.contract.id) && seen.add(o.contract.id));
  const first = once.filter((o) => !ships.has(o.ship.id) && ships.add(o.ship.id));
  return [...first, ...once.filter((o) => !first.includes(o))].slice(0, MOST);
}
const contract = (app, o, why) => {
  // À quai : ses contrats, ou Appareiller vers le port du contrat ; en mer, le port, où le contrat se lit.
  const go = () => {
    if (!empty(o.ship)) { app.open('port', o.port); return; }
    if (o.ship.port !== o.port) app.sailTo(o.ship, o.port); else app.open('ship', o.ship.id, 'contrats');
    app.focusShip(o.ship.id);
  };
  return { key: `contract:${o.contract.id}`, icon: GOODS[o.good].icon, title: [h('span', portName(o.port)), ' → ', h('span', portName(o.to))], sub: [h('span', thereIn(o.ship, o.toPort)), ...[].concat(why).flatMap((x) => [' · ', h('span', x)])], gain: `+${money(o.profit)}`, go };
};
const contracts = (app, keep, sort, why) => best(offers(app).filter(keep).sort(sort)).map((o) => contract(app, o, why(o)));
const byPay = (a, b) => b.perDay - a.perDay;

const early = (app) => {
  const slack = (o) => Math.floor((o.contract.deadline - app.state.t) / D - o.days);
  return contracts(app, (o) => slack(o) >= 2, byPay, (o) => `${slack(o)} jours d'avance à l'arrivée`);
};
// Combien de contrats attendent ce navire là où il livrerait.
const waiting = (app) => {
  const waits = new Map();
  return (o) => {
    const k = `${o.ship.id}:${o.to}`;
    if (!waits.has(k)) waits.set(k, app.state.contracts.filter((c) => c.from === o.to && c.takenBy === null && !c.charity && !c.special && c.qty <= shipDwt(o.ship) && eco.holdFor(o.ship.type, c.good) && eco.fitsPort(c.to, o.ship)).length);
    return waits.get(k);
  };
};
const thenWaits = (n) => (n === 1 ? 'un contrat l\'attend ensuite là-bas' : `${n} contrats l'attendent ensuite là-bas`);
const bothWays = (app) => { const next = waiting(app); return contracts(app, (o) => next(o) > 0, (a, b) => (next(b) > 2) - (next(a) > 2) || byPay(a, b), (o) => thenWaits(next(o))); };
const clean = (app) => contracts(app, harmless, byPay, () => 'sans ☣, elle compte pour « Mers propres »');
const newPort = (app) => {
  // D'abord ceux d'où il ne repartira pas à vide : Leo ne veut ni voyage vide, ni port déjà vu.
  const seen = app.company().portsServed || [], fresh = (o) => [o.port, o.to].filter((p) => !seen.includes(p)), next = waiting(app);
  return contracts(app, (o) => fresh(o).length > 0, (a, b) => !!next(b) - !!next(a) || fresh(b).length - fresh(a).length || byPay(a, b),
    (o) => [fresh(o).length > 1 ? 'deux ports jamais vus' : `${portName(fresh(o)[0])} : jamais vu`, ...(next(o) ? [thenWaits(next(o))] : [])]);
};
const newGood = (app) => {
  const had = hon(app.company()).solid?.goods || {};
  return contracts(app, (o) => !had[o.good] && o.contract.qty >= HONOURS.solidFill * shipDwt(o.ship), byPay, (o) => `${GOODS[o.good].name} : jamais porté`);
};
const bigHaul = (app) => {
  const bar = Math.max(HONOURS.coup, recordHolder(app.state, 'coup')?.value || 0);
  return contracts(app, (o) => o.profit >= bar * NEAR && o.contract.qty >= HONOURS.solidFill * shipDwt(o.ship), (a, b) => b.profit - a.profit, (o) => `${pctOf(o.profit / bar)} du record à battre`);
};
// Sa route croise des pirates : le risque et la chance de les repousser, avec des gardes armés, sont dits (règle n° 1).
const pirateRoute = (app) => {
  const { state, ctx } = app, c = app.company(), risk = new Map(), open = offers(app).sort(byPay).slice(0, 16);
  for (const o of open) {
    const route = ctx.route(o.port, o.to, ctx.closedCanals(state, o.ship));
    risk.set(o, route && piracyRisk(o.ship, route, SHIP_TYPES[o.ship.type].speed, c, orderK(state, 'pirates'), piracyNow(state, o.ship), true));
  }
  return best(open.filter((o) => risk.get(o)?.attack >= 0.02 && risk.get(o).repel >= 0.6).sort((a, b) => risk.get(b).attack - risk.get(a).attack))
    .map((o) => contract(app, o, `attaque ${oddsText(risk.get(o).attack)}, repoussée ${oddsText(risk.get(o).repel)} avec des gardes`));
};

// ---------- Les cartes d'opportunité ----------
const OPP = {
  aid: { icon: '❤', title: ({ o }) => `${portName(o.to)} a besoin d'aide` },
  show: { icon: '🚢', title: ({ o }) => `Salon naval · ${portName(o.s.port)}`, gain: ({ card }) => [h('span', 'jusqu\'à'), ' ', card.sum], go: (app) => boatShowDialog(app), label: 'Inscrire' },
  tender: { icon: '📣', title: ({ o }) => `${portName(o.t.port)} achète ${GOODS[o.t.good].name.toLowerCase()}`, gain: ({ o }) => (o.t.need || isCleanGood(o.t.good) ? '🤝 💚' : '🤝') },
  reef: { get icon() { return reefIcon(26, true); }, title: ({ o }) => reefName(o.id) },
  state: { icon: JOB_ICON.state, title: ({ o }) => jobTitle(o.c) },
  lead: { icon: '📋', title: ({ o }) => [h('span', portName(o.c.from)), ' → ', h('span', portName(o.c.to))] },
  lot: { icon: '💰', title: ({ o }) => `${portName(o.l.port)} solde ${GOODS[o.l.good].name.toLowerCase()}`, gain: ({ card }) => card.gain },
  dubious: { icon: '🕴', title: ({ o }) => `${portName(o.l.port)} · lot louche`, gain: ({ card }) => card.gain },
  auction: { icon: '🏛', title: ({ o }) => `Enchères · ${portName(o.a.port)}` },
  yarddeal: { icon: '🏗', title: () => 'Commande annulée', gain: ({ card }) => card.gain },
  navy: { icon: OWN_TOOLS.libere.icon, title: () => 'Cargaisons de la marine', gain: () => `cap moral +${NAVY.order}` },
};
const cards = (...kinds) => (app) => openCards(app, kinds).map((x) => {
  const K = OPP[x.o.kind], why = x.card.reasons.find(Boolean)?.text;
  return { key: x.o.key, icon: K.icon, title: K.title(x), sub: [why ? h('span', why) : null, why ? ' · ' : null, x.left], gain: K.gain ? K.gain(x) : x.card.sum, go: () => (K.go ? K.go(app) : showOpp(app, x.o.kind, (o) => o.key === x.o.key)), label: K.label };
});

// ---------- Acheter ----------
const affordable = (app) => app.state.used.filter((l) => listingOpen(app.state, l, app.ui.activeCompany) && !buyingPower(app.state, app.company(), l.price).short);
const toBroker = (app) => () => app.open('broker', null, 'occasion');
const room = (app) => mine(app).length < (app.company().pact?.limit ?? PACT.charter);
// Une place libre : ce que le courtier a à votre portée ; aucune : vos deux plus petits navires, dont un plus gros prendrait la place.
function broker(app, keep = () => true) {
  const list = affordable(app).filter(keep), least = Math.min(...list.map((l) => l.price));
  if (!list.length || !room(app)) return [];
  return [{ key: 'broker', icon: '🤝', title: list.length === 1 ? 'Courtier : un navire à votre portée' : `Courtier : ${list.length} navires à votre portée`, sub: [h('span', 'Une place libre, et le crédit compris')], gain: `dès ${money(least)}`, go: toBroker(app) }];
}
// Les deux plus petits, pas un seul : le joueur choisit, le plus petit a peut-être son travail ou un équipage formé (choix du propriétaire, 2026-12-30).
const SMALL = 2;
function smallest(app) {
  if (room(app)) return [];
  return mine(app).filter((s) => !s.gift).sort((a, b) => shipDwt(a) - shipDwt(b)).slice(0, SMALL)
    .map((ship, i) => ({ key: `small:${ship.id}`, icon: '🔁', title: [i ? 'Le suivant :' : 'Le plus petit :', ' ', name(ship)], sub: i ? null : [h('span', 'Un plus gros tiendrait dans la même place')], gain: `Vendu : ${money(eco.salePrice(app.state, ship))}`, go: toShip(app, ship, null) }));
}
const bigger = (app) => [...cards('auction', 'yarddeal')(app), ...broker(app), ...smallest(app)];
const families = (app) => {
  const have = new Set(mine(app).map((s) => SHIP_TYPES[s.type].holds[0])), list = affordable(app);
  return FAMILIES.filter((f) => !have.has(f)).map((f) => list.filter((l) => SHIP_TYPES[l.type].holds[0] === f).sort((a, b) => a.price - b.price)[0]).filter(Boolean).sort((a, b) => a.price - b.price)
    .map((l) => ({ key: `used:${l.id}`, icon: '🚢', title: HOLDS[SHIP_TYPES[l.type].holds[0]], sub: [h('span', SHIP_TYPES[l.type].name), ' · ', h('span', portName(l.port))], gain: money(l.price), go: toBroker(app) }));
};
const discreet = (app) => broker(app, (l) => SHIP_TYPES[l.type].holds.includes('divers') && !sealedTransponder(l));

// ---------- Bureau, distinctions, concurrents ----------
function meeting(app) {
  const { state } = app, open = app.company().pact?.open, now = dateOf(state.t), y = now.getUTCFullYear() + (now.getUTCMonth() >= PACT.month ? 1 : 0);
  const t = yearStart(y) + (Date.UTC(y, PACT.month, 1) - Date.UTC(y, 0, 1)) / 3600e3, left = Math.ceil((t - state.t) / D);
  return [{ key: 'june', icon: '💼', title: 'Réunion des actionnaires', sub: [h('span', open ? `Votre promesse, avant le ${date(open.until, true)}` : 'Fin juin : vous y signez votre promesse')], gain: open ? 'Ouverte' : left > 1 ? `dans ${left} jours` : 'demain', go: () => app.open('office', null, 'actionnaires') }];
}
const deeds = (app) => DEED_IDS.filter((d) => !hon(app.company()).deeds?.[d]).map((d) => ({ d, p: DEEDS[d].progress(app.state, app.company()) })).filter((x) => !x.p.impossible && x.p.frac >= NEAR).sort((a, b) => b.p.frac - a.p.frac)
  .map(({ d, p }) => ({ key: `deed:${d}`, icon: DEEDS[d].icon, title: DEEDS[d].name, sub: [h('span', p.text)], gain: pctOf(p.frac), go: () => app.open('victory', 'reputation', 'hauts-faits') }));
const toRecords = (app) => () => app.open('victory', 'legend', 'records');
const records = (app) => {
  const { state } = app, c = app.company();
  return RECORD_IDS.map((id) => ({ id, k: recordReach(state, id, c) })).filter((x) => x.k >= NEAR && x.k < 1).sort((a, b) => b.k - a.k).map(({ id, k }) => {
    const R = RECORDS[id], held = recordHolder(state, id), v = R.value(state, c), under = R.progress && v < R.min() ? R.progress(state, c).text : null;
    return { key: `record:${id}`, icon: '🏆', title: R.name, sub: [h('span', under || (held && !R.binary ? `Vous : ${R.fmt(v)} · à battre : ${R.fmt(held.value)}` : `Vous : ${R.fmt(v)} · il faut ${R.fmt(R.min())}`))], gain: pctOf(k), go: toRecords(app) };
  });
};
// Vos records qu'un concurrent talonne (une collection ne se prend plus).
const threatened = (app) => {
  const { state } = app, cid = app.ui.activeCompany;
  return recordsHeld(state, cid).filter((id) => !RECORDS[id].binary).map((id) => {
    const by = state.companies.filter((o) => o.id !== cid && !o.bankrupt && !o.absorbed).map((o) => ({ o, v: RECORDS[id].value(state, o) })).sort((a, b) => b.v - a.v)[0];
    return { id, by, k: by ? by.v / Math.max(1e-9, recordHolder(state, id).value) : 0 };
  }).filter((x) => x.k >= 0.5).sort((a, b) => b.k - a.k).map(({ id, by, k }) => ({ key: `held:${id}`, icon: '🏆', title: RECORDS[id].name, sub: [h('b', { 'data-no-tr': '' }, by.o.name), ' ', h('span', `est à ${pctOf(Math.min(1, k))} du vôtre`)], gain: '', go: toRecords(app) }));
};
const rivals = (line) => (app) => {
  const { state } = app, c = app.company();
  return dominationRivals(state, c).left.map((r) => ({ r, k: sizeRatio(state, c, r) })).sort((a, b) => b.k - a.k).map(({ r, k }) => ({ key: `rival:${r.id}`, icon: '🚩', title: h('span', { 'data-no-tr': '' }, r.name), ...line(state, c, r, k), go: () => app.open('victory', 'domination', 'classement') }));
};
const weigh = rivals((state, c, r, k) => ({ sub: [h('span', k >= TAKEOVER.size ? 'À portée d\'un rachat' : `Il faut peser ${dec(TAKEOVER.size, 1)} fois sa valeur`)], gain: `× ${dec(Math.max(0, k), 1)}` }));
const votes = rivals((state, c, r, k) => {
  if (k < TAKEOVER.size) return { sub: [h('span', `Il faut peser ${dec(TAKEOVER.size, 1)} fois sa valeur`)], gain: `× ${dec(Math.max(0, k), 1)}` };
  const ask = OFFERS.find((x) => takeoverOdds(state, c, r, x).p >= TAKEOVER.aiOdds) ?? TAKEOVER.offerMax;
  return { sub: [h('span', `${oddsText(takeoverOdds(state, c, r, ask).p)} de chances à +${pctOf(ask)}`)], gain: money(takeoverPrice(state, r, c, ask)) };
});
const debts = rivals((state, c, r, k) => ({ sub: [h('span', `Sa dette : ${pctOf((r.debt || 0) / Math.max(1, creditLimit(state, r)))} de sa limite`)], gain: `× ${dec(Math.max(0, k), 1)}` }));
// Plus une tentative : aucune offre, aucune créance avant la prochaine promesse « rachats » tenue.
const attempts = (app) => {
  const c = app.company(), when = buysFrom(app.state, c);
  return buysLeft(c) > 0 ? [] : [{ key: 'buys', icon: '💼', title: 'Aucune tentative de rachat', gain: '', go: () => app.open('office', null, 'actionnaires'),
    sub: [h('span', buysPledged(c) ? `Première offre en ${when}, si vous tenez votre promesse de rachats` : `Promettez des rachats fin juin et tenez la promesse : première offre en ${when}`)] }];
};
const press = (app) => (defenceOn(app.state, app.company(), 'presse') ? [] : [{ key: 'press', icon: DEFENCES.presse.icon, title: DEFENCES.presse.name, sub: [h('span', 'Un doute semé contre vous pèsera moins')], gain: money(defencePrice(app.state, app.ui.activeCompany)), go: () => app.open('office', null, 'concurrents') }]);
const payments = (app) => app.state.payments.filter((p) => p.company === app.ui.activeCompany && CLIENTS[p.client])
  .map((p) => ({ key: `pay:${p.id}`, icon: '💰', title: ['À encaisser :', ' ', h('span', { 'data-no-tr': '' }, CLIENTS[p.client].name)], sub: [h('span', 'S\'il paie mal, la fenêtre propose de le dénoncer')], gain: money(paymentBase(p)), go: () => openPayment(app, p.id), label: 'Encaisser' }));
const worn = (app) => wornShips(app.state, app.company())
  .map((s) => ({ key: `worn:${s.id}`, icon: '🔧', title: name(s), sub: [h('span', 'Usé, il risque la panne et le retard : réparez-le')], gain: pct(s.condition), go: toShip(app, s, 'chantier') }));

// Aider la marine (sim/navy.js) : ses cargaisons à prendre, son appel, ou l'appeler soi-même.
const navy = (app) => {
  const { state } = app, cid = app.ui.activeCompany, k = navyCall(state, cid), { icon } = OWN_TOOLS.libere, go = () => openTool(app, 'libere');
  if (navyOp(state, cid)) return cards('navy')(app);
  if (k) return [{ key: 'navy-call', icon, title: 'La marine vous demande de l\'aide', sub: [h('span', `Réponse avant le ${date(k.until, true)}, au fret d'habitude`)], gain: `cap moral +${NAVY.order}`, go }];
  return navyWhy(state, cid) ? [] : [{ key: 'navy-tool', icon, title: OWN_TOOLS.libere.name, sub: [h('span', `${NAVY.cargoes} cargaisons à lui porter, cap moral +${NAVY.order}`)], gain: money(ownPrice(state, app.company())), go }];
};
// La compagnie en difficulté de l'année (sim/chest.js) : ce qui empêche de l'avoir est dit.
const distress = (app) => {
  const S = distressSale(app.state), why = S && chestWhy(app.state, app.ui.activeCompany);
  return S ? [{ key: 'distress', icon: '🚩', title: h('span', { 'data-no-tr': '' }, S.name), sub: [h('span', why || `En difficulté, à moitié prix jusqu'au ${date(S.until, true)}`)], gain: money(S.price), go: () => (why ? app.open('victory', 'domination', 'classement') : distressDialog(app)) }] : [];
};
// Les exploits qui restent (sim/stunts.js), le plus avancé d'abord ; la bagarre dit où les vôtres côtoient des équipages rivaux.
const stunts = (app) => {
  const { state } = app, c = app.company(), meet = rivalDocks(state, c.id).filter((d) => d.mine);
  return STUNT_IDS.filter((k) => stuntOpen(c, k)).map((k) => ({ k, f: stuntState(state, c, k).frac })).sort((a, b) => b.f - a.f)
    .map(({ k, f }) => ({ key: `stunt:${k}`, icon: STUNT_INFO[k].icon, title: STUNT_INFO[k].name, sub: [h('span', k !== 'quai' ? stuntText(state, c, k) : meet.length ? `Des rivaux à quai près des vôtres à ${portName(meet[0].port)}` : 'Aucun rival à quai près des vôtres')], gain: k === 'quai' ? '' : pctOf(f), go: () => app.open('victory', 'legend', 'course') }));
};

// ---------- L'ombre ----------
// Ravitailler les pirates (sim/supplies.js) : un navire qui peut partir d'ici aujourd'hui.
const pirates = (app) => mine(app).filter((s) => quay(s) && !supplyWhy(app.state, s)).slice(0, 1)
  .map((s) => ({ key: `supply:${s.id}`, icon: SUPPLY_LOAD.icon, title: 'Ravitailler les pirates', sub: [name(s), ' · ', h('span', `cap moral ${SUPPLY.order}`), ' · ', h('span', `prise ${oddsText(supplyOdds(app.state, s))}`)], gain: `+${money(supplyPay(app.state, app.ui.activeCompany))}`, go: () => supplyDialog(app, s.id) }));
const parcels = (app) => {
  const { state } = app, c = app.company();
  return (state.offers || []).filter((o) => o.expires > state.t).flatMap((o) => mine(app).filter((s) => quay(s) && s.port === o.from && !s.contraband && !sealedTransponder(s)).slice(0, 1).map((s) => ({ o, s, p: Math.min(1, detectionChance(s, o.to, c, 0, orderK(state, 'customs'))) })))
    .sort((a, b) => a.p - b.p).map(({ o, s, p }) => ({ key: `parcel:${o.id}`, icon: '📦', title: [h('span', portName(o.from)), ' → ', h('span', portName(o.to))], sub: [name(s), ' · ', h('span', `colis, pris ${oddsText(p)}`)], gain: `+${money(gangPay(state, c.id, o.pay))}`, go: toShip(app, s, 'discret') }));
};
// Le tableau d'un gang ne se lit qu'à quai chez lui, cales vides (sim/dark.js jobFor).
const jobs = (app) => {
  const { state, ctx } = app, c = app.company(), seen = new Set();
  return mine(app).filter(empty).flatMap((s) => boardOf(state, c, s.port).filter((j) => !seen.has(j) && seen.add(j)).map((j) => ({ s, j, q: jobFor(state, ctx, s, j) }))).filter((x) => x.q.ok).sort((a, b) => b.q.pay - a.q.pay)
    .map(({ s, j, q }) => ({ key: `job:${s.id}:${j.id ?? j.kind}`, icon: jobKind(j).icon, title: jobKind(j).name, sub: [name(s), ' → ', h('span', portName(q.to)), ' · ', h('span', `prise ${oddsText(jobOdds(state, ctx, s, j))}`)], gain: `+${money(q.pay)}`, go: toShip(app, s, 'contrats') }));
};
const favours = (app) => {
  const { state } = app, asked = (app.company().favours || []).filter((f) => f.until > state.t);
  return [
    ...asked.map((f) => ({ key: `favour:${f.id}`, icon: FAVOURS[f.kind].icon, title: `${FAVOURS[f.kind].name} · ${portName(f.port)}`, sub: [h('span', `Un service demandé, jusqu'au ${date(f.until, true)}`)], gain: '✮', go: () => favourDialog(app, f.id) })),
    ...mine(app).filter((s) => quay(s) && !contactsWhy(state, s)).map((s) => ({ key: `contacts:${s.id}`, icon: '🕴', title: `Vos contacts à ${portName(s.port)}`, sub: [name(s), ' · ', h('span', 'à quai, cales vides : ils peuvent chercher')], gain: '', go: toShip(app, s, 'contrats') })),
  ];
};
const MISSION = { parcel: (n) => `${n} colis`, favour: (n) => (n > 1 ? `${n} services` : '1 service'), dark: (n) => (n > 1 ? `${n} affaires noires` : '1 affaire noire'), any: (n) => (n > 1 ? `${n} missions` : '1 mission') };
const countries = (want) => (app) => {
  const c = app.company();
  return DARK_FLAGS.filter((f) => starIn(c, f) < want).map((f) => {
    const p = darkPorts().filter((x) => PORTS[x].flag === f).sort((a, b) => starAt(c, b) - starAt(c, a) || ladderOf(c, a).left - ladderOf(c, b).left)[0];
    return p && { f, p, L: ladderOf(c, p), s: starAt(c, p) };
  }).filter(Boolean).sort((a, b) => b.s - a.s || a.L.left - b.L.left)
    .map(({ f, p, L, s }) => ({ key: `gang:${f}`, icon: '🕴', title: [h('span', FLAGS[f].name), ' · ', h('span', portName(p))], sub: [h('span', 'Il manque :'), ' ', ...Object.entries(L.need || {}).filter(([k, n]) => n > (L.have[k] || 0)).flatMap(([k, n], i) => [i ? ', ' : null, h('span', MISSION[k](n - (L.have[k] || 0)))])], gain: s ? `✮${s}` : '', go: () => app.open('victory', 'shadow', 'course') }));
};
const familyMoves = (app) => FAMILY_IDS.filter((id) => !familyCheck(app.state, app.company(), id)).map((id) => ({ key: `family:${id}`, icon: FAMILY_MOVES[id].icon, title: FAMILY_MOVES[id].name, sub: [h('span', FAMILY_MOVES[id].text)], gain: money(FAMILY_MOVES[id].price), go: () => app.open('office', null, 'concurrents') }));

// ---------- Une étape, ses chances ----------
const all = (...fs) => (app) => fs.flatMap((f) => f(app));
const SHARED = { time: early, 'never-late': early, loaded: bothWays, places: all(cards('auction', 'yarddeal'), broker), june: meeting };
const STEPS = {
  petruta: { trade: all(smallest, bigger), bigger, image: all(deeds, records), block: records },
  max: { level: bigger, prey: weigh, vote: all(attempts, votes), promise: meeting, chest: distress, offer: all(attempts, votes), break: debts, door: all(attempts, votes) },
  grace: { clean, denounce: payments, aid: cards('aid'), show: cards('show'), grow: bigger, pirates: pirateRoute, spotless: all(worn, early), deeds, navy, hold: all(press, navy) },
  leo: { chase: all(newPort, newGood), ports: newPort, goods: newGood, cities: cards('tender'), families, big: bigger, badges: deeds, coup: bigHaul, gap: records, stunts, hold: all(threatened, stunts) },
  viktor: { places: discreet, parcels, services: all(favours, parcels), dark: all(jobs, favours), list: jobs, three: countries(3), four: countries(4), family: familyMoves, order: all(pirates, jobs) },
};
// Ce qui sert la même victoire et ne dure pas, sous les chances de l'étape en cours.
const ALSO = {
  petruta: cards('lot', 'lead', 'auction', 'yarddeal', 'tender'), max: all(distress, cards('lot', 'lead', 'auction', 'yarddeal')), grace: cards('navy', 'aid', 'show', 'tender', 'reef', 'state'),
  leo: cards('tender', 'show', 'aid'), viktor: all(jobs, favours, parcels, cards('dubious')),
};
// Rien aujourd'hui : d'où viendra l'occasion.
const gangBoard = () => 'Rien aujourd\'hui : le tableau d\'un gang ne se lit qu\'à quai chez lui, cales vides.';
const NONE = {
  denounce: () => 'Rien aujourd\'hui : l\'occasion vient à l\'encaissement, quand un chargeur paie mal.',
  aid: () => 'Rien aujourd\'hui : les appels à l\'aide viennent après une catastrophe.',
  show: () => `Rien aujourd'hui : les inscriptions ouvrent ${SHOW.notice} jours avant le 1er janvier.`,
  cities: () => 'Rien aujourd\'hui : aucune ville n\'achète ce que vos navires portent.',
  chest: () => 'Rien aujourd\'hui : une compagnie en difficulté est à vendre une fois par an, à partir de la troisième année.',
  navy: (app) => navyWhy(app.state, app.ui.activeCompany),
  stunts: () => 'Rien aujourd\'hui : vos exploits sont tirés quand votre compte à rebours démarre.',
  families: () => 'Rien aujourd\'hui : aucune famille qui vous manque n\'est à votre portée chez le courtier.',
  coup: () => 'Rien aujourd\'hui : aucun contrat à votre portée n\'approche du record.',
  hold: (app, id) => (id === 'leo' ? 'Rien aujourd\'hui : aucun concurrent n\'approche de vos records.' : null),
  parcels: () => 'Rien aujourd\'hui : les colis se proposent à un navire à quai dans un port de gang.',
  dark: gangBoard, list: gangBoard, order: gangBoard,
  family: (app) => familyCheck(app.state, app.company(), FAMILY_IDS[0]) || familyCheck(app.state, app.company(), FAMILY_IDS[1]),
};
// Une étape qui se joue par contrat, tous les navires en route : le prochain se choisit au port.
const FREIGHT = new Set([early, bothWays, clean, newPort, newGood, pirateRoute]), SAILING = 'Rien aujourd\'hui : vos navires sont pris, leur prochain contrat se choisira à l\'arrivée.';
/** Les chances de cette étape aujourd'hui : { own, also, none }. own : les siennes ; also : les autres occasions de la même victoire,
 * pour l'étape en cours (current) seulement ; most : le nombre de lignes en tout. none : la phrase à dire quand own est vide. */
export function chancesOf(app, id, step, { current = true, most = MOST } = {}) {
  const find = STEPS[id][step] || SHARED[step], seen = new Set();
  const once = (list, n) => list.filter((r) => !seen.has(r.key) && seen.add(r.key)).slice(0, n);
  const own = once(find?.(app) || [], most), also = current && own.length < most ? once(ALSO[id](app), most - own.length) : [];
  return { own, also, none: NONE[step]?.(app, id) || (FREIGHT.has(find) && !mine(app).some(empty) ? SAILING : null) || 'Rien à saisir aujourd\'hui pour cette étape.' };
}
