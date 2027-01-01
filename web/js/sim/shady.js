// Commerce gris (embargos) et noir (colis discrets).
//  Gris : commercer avec un pays sous embargo marque le navire pendant un an ; s'il
//         fait ensuite escale dans un pays qui applique les sanctions, il risque une amende.
//  Noir : des intermédiaires confient un colis à cacher à bord, payé à la livraison.
//         La douane de chaque port d'escale peut le trouver : saisie, amende, immobilisation.
import { HOME, shadowHome, lenderParcel, mafiaPapers } from './home.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { embargoOn, ENFORCING, customsLevel, corruption, CONCEALMENT, SHADY_PORTS, gangName } from '../data/sanctions.js';
import { book, news, changeVirtue, portName, shipLog, shipById, companyOf, costStat, fleetName } from './core.js';
import { HOURS_PER_DAY, formatDate, rand01, yearOf } from './util.js';
import { shipValue } from './economy.js';
import { equipMod } from './equipment.js';
import { onDirty, onEmbargoTrade, onStain, onParcel, onPortDeal } from './honours.js';
import { tipped, tipReward, TIP_DETECT } from './plots.js';
import { skillConceal } from './crew.js';
import { parcelNature, scheduleAftermath, darkPort } from './dark.js';
import { freedAt, gangHere } from './gangstars.js';
import { onMission, loseMission, mafiaFriend, untouchable, MAFIA } from './mafia.js';
import { money } from './format.js';
import { sealedTransponder } from './tech.js';
import { concealSteps, gangPayK } from './perks.js';
import { orderK, councilOn, COUNCIL, moveOrder } from './order.js';
import { hushUp } from './cover.js';
import { drawn } from './fate.js';
import { spare } from './trident/favour.js';
import { BRIBE, bribeAccepted, bribeOffers, bribeRefused, canBribe, officerK } from './bribe.js';

const D = HOURS_PER_DAY;
export const TAINT_DAYS = 365; // jours pendant lesquels un navire garde la trace d'un port sous embargo
// Jours d'immobilisation quand la douane trouve un colis discret (écrits tels quels avant de le prendre, règle n° 1).
export const PARCEL_HOLD = [10, 25];
// Ce que coûte un colis trouvé, au port ou en mer : k fois sa paie (au moins min) et de la vertu (lus aussi par un dirigeant
// avant d'en prendre un). La première prise de l'année est légère (choix du propriétaire 2026-12-25 : « Small shadow actions should
// be worth it for anyone ») : à trois fois la paie, un vraquier ou un pétrolier, fouillé une fois sur trois, y perdait en moyenne.
export const SEIZURE = { min: 500000, first: { k: 1, virtue: 5 }, next: { k: 3, virtue: 15 } };
const seizure = (first) => (first ? SEIZURE.first : SEIZURE.next);
export const seizureFine = (pay, first = false) => Math.max(SEIZURE.min, pay * seizure(first).k);
export const seizureVirtue = (first = false) => seizure(first).virtue;
// La prochaine prise serait-elle la première depuis le 1er janvier ? company.parcelCaught : l'heure de la dernière (null : jamais).
export const firstCatch = (state, company) => company?.parcelCaught == null || yearOf(company.parcelCaught) !== yearOf(state.t);
export const isEmbargoed = (port) => embargoOn(PORTS[port]?.flag); // embargo en vigueur aujourd'hui (levé : non, data/sanctions.js)
export const enforces = (port) => ENFORCING.has(PORTS[port]?.flag);
const fail = (msg) => ({ ok: false, msg });

// ---------- Embargo ----------
export function taintShip(state, ship, port, value) {
  if (!isEmbargoed(port)) return;
  // Des papiers réécrits tombent au premier nouveau commerce sous embargo : le tampon revient, ancienne piste comprise.
  // days : la durée du tampon, fixée ici (le méfait « Briseur d'embargo » la raccourcit, sim/perks.js) : elle ne
  // change plus si le méfait change de mains.
  const fresh = !taintActive(state, ship); // le navire prend le tampon (déjà marqué : l'ordre des mers ne bouge pas)
  ship.taint = { t: state.t, port, value: Math.round(markedValue(state, ship) + value), days: markDays(state, ship) };
  ship.papers = null;
  const owner = companyOf(state, ship);
  if (owner) { onEmbargoTrade(owner, value); onDirty(state, owner); }
  // L'ordre des mers (choix du propriétaire 2026-12-18 : « for non black listed companies, just make it flat for the
  // gauge. We want this to move ») : plein poids dès la première fois ; rien pour une compagnie sur la liste noire.
  if (owner && fresh && !owner.blacklisted) moveOrder(state, 'stamp', owner.id);
  shipLog(state, ship, `Commerce avec un pays sous embargo (${FLAGS[PORTS[port].flag].name})`);
}
// Durée d'un nouveau tampon pour ce navire (jours), et fin d'un tampon posé (heures de jeu).
export const markDays = () => TAINT_DAYS; // (le méfait « Briseur d'embargo » ne l'écourte plus : choix du propriétaire 2026-12-20)
export const taintEnd = (taint) => taint.t + (taint.days ?? TAINT_DAYS) * D;
export function taintActive(state, ship) {
  return ship.taint && state.t < taintEnd(ship.taint) ? ship.taint : null;
}
// Valeur déjà marquée : le tampon, ou la piste de papiers réécrits (qu'un nouveau commerce sous embargo ferait tomber).
export const markedValue = (state, ship) => (taintActive(state, ship)?.value || 0) + (papersActive(state, ship)?.taint.value || 0);
// L'amende : share de tout ce que le navire a commercé avec ces pays pendant son marquage, entre min et max ; × offFlag sous un
// pavillon qui n'applique pas les sanctions (les autres paient plein tarif).
export const SANCTION = { share: 0.25, min: 500000, max: 12e6, offFlag: 0.7 };
export const sanctionK = (company) => (ENFORCING.has(company.flag) ? 1 : SANCTION.offFlag);
export const sanctionFine = (company, taint) => Math.min(SANCTION.max, Math.max(SANCTION.min, taint.value * SANCTION.share)) * sanctionK(company);
// Risque d'amende à l'arrivée dans un port (affiché avant le départ) ; le transpondeur « discret » le réduit, toujours
// actif une fois posé (choix du propriétaire 2026-12-13 : plus d'interrupteur ni de trou dans la trace).
// ord : l'ordre des mers du jour du départ (sim/order.js, 35 % des escales au repos) ; sans lui, celui du voyage en
// cours vers ce port, sinon celui du jour.
// departT : le jour du départ, pour la mesure « patrouilles » du conseil maritime (contrôle dans tous les ports, si elle
// avait été annoncée avant le départ) ; absent, pour un écran, elle compte dès son annonce.
export function sanctionRisk(state, ship, port, ord = null, departT = null) {
  const t = taintActive(state, ship);
  if (!t || !(enforces(port) || (!isEmbargoed(port) && councilOn(state, 'patrouilles', departT)))) return null;
  const k = equipMod(ship, 'sanction');
  const v = ord ?? (ship.voyage?.to === port ? ship.voyage.seaOrder : null);
  return { odds: orderK(state, 'sanction', v) * k, fine: sanctionFine(companyOf(state, ship), t), taint: t };
}
export const SANCTION_VIRTUE = 8; // vertu perdue quand l'amende tombe
// Avant de commercer : le risque d'amende qu'on prendrait (montant pour la valeur ajoutée au marquage).
export function sanctionPreview(state, ship, value) {
  return { odds: orderK(state, 'sanction') * equipMod(ship, 'sanction'), fine: sanctionFine(companyOf(state, ship), { value: markedValue(state, ship) + value }) };
}
export function checkSanctions(state, rng, ship, port, onNote, ord = null, departT = state.t) {
  const risk = sanctionRisk(state, ship, port, ord, departT);
  if (!risk || !drawn(rng, ship, port, 'mark', risk.odds)) return checkPapers(state, rng, ship, port, onNote);
  const company = companyOf(state, ship);
  if (spare(state, company, ship, 'fine', port)) return null; // un ami de Viktor (sim/trident/favour.js)
  book(state, company, -risk.fine, 'sinistres', ship);
  costStat(state, 'sanctions', risk.fine);
  onStain(state, company);
  if (company.ai) company.ai.noEmbargoUntil = state.t + 365 * D; // l'ordinateur retient la leçon un an
  changeVirtue(company, -SANCTION_VIRTUE, 'douanes et amendes');
  ship.taint = null;
  const from = FLAGS[PORTS[risk.taint.port].flag].name;
  // Le port plutôt que le pays : un nom de pays demande son article (« la Pologne », « les Pays-Bas »).
  const text = `Sanctions à ${portName(port)} : le ${ship.name} a commercé avec un pays sous embargo (${from}), amende de ${money(risk.fine)}.`;
  news(state, text, { company: company.id, kind: 'disaster' });
  onNote?.('sanction', text, { fine: risk.fine }); // fine : la scène de l'audience (ui/scenes.js) mise à la hauteur de l'amende
  return risk;
}

// ---------- Papiers réécrits (choix de l'auteur, 2026-11-30 : « new papers ») ----------
// Dans un port louche, le gang rebaptise un navire marqué par l'embargo et le passe sous un pavillon de
// complaisance : le tampon disparaît. Imparfait : le numéro OMI, lui, ne change jamais. Jusqu'à la fin du
// marquage d'origine, chaque escale dans un pays qui applique les sanctions peut remonter la piste (trace) :
// amende d'origine × fineK, navire retenu (held, en jours), vertu, et le tampon revient. Tout est dit avant.
// Simple (choix de l'auteur) : seul un navire marqué en achète ; à la fin du marquage d'origine, tout est oublié
// et le nouveau nom reste ; un nouveau commerce sous embargo fait tomber les papiers (le tampon revient).
// Prix (choix du propriétaire 2026-12-18 : « linked to the ship model, age, and fluctuate like other goods ») : share de la
// valeur du navire (au moins min), × le cours du gang (rate), × l'amitié de la Mafia (sim/mafia.js mafiaFriend). Le prix
// ne s'explique pas à l'écran (« believe me my friend, it's the best price you can get »).
//  hours : temps à quai ; trace : piste par escale dans un pays qui applique les sanctions ; fineK : × l'amende d'origine ;
//  held : jours retenu, après quoi le navire est propre (choix du propriétaire 2026-12-18 : « hold the boat for 1 month,
//  and clean the boat of stamps ») ; virtue : vertu perdue.
//  rate : le cours de chaque gang (« way more volatile. It goes down to 0,7 but can go way higher than the median price on
//  small periods ») : une houle de low à high (waves : [période en jours, poids]), et dans chaque tranche de block jours,
//  une chance sur spike d'une flambée de days jours qui multiplie le cours jusqu'à peak.
export const PAPERS = {
  share: 0.03, min: 100000, hours: 48, trace: 0.05, fineK: 1.5, held: 30, virtue: -10,
  rate: { low: 0.7, high: 1.3, waves: [[23, 0.5], [11, 0.3], [5, 0.2]], block: 20, spike: 0.35, days: [3, 8], peak: [1.8, 3.5] },
};
export const papersActive = (state, ship) => (ship.papers && state.t < ship.papers.until ? ship.papers : null);
// Le cours des papiers chez le gang de ce port aujourd'hui (1 : le prix habituel). Hasard reproductible (graine de la
// partie, port, jour) : rien à sauver, et le tirage de la partie ne bouge pas.
export function papersRate(state, port) {
  const R = PAPERS.rate, day = state.t / D, r = (...k) => rand01(state.seed, 'papiers', port, ...k);
  const u = R.waves.reduce((a, [days, w], i) => a + w * Math.sin(2 * Math.PI * (day / days + r('houle', i))), 0);
  let k = R.low + ((R.high - R.low) * (1 + u)) / 2;
  const b = Math.floor(day / R.block);
  if (r('flambee', b) < R.spike) {
    const len = R.days[0] + r('jours', b) * (R.days[1] - R.days[0]), start = b * R.block + r('debut', b) * (R.block - len);
    const peak = R.peak[0] + r('pic', b) * (R.peak[1] - R.peak[0]);
    if (day >= start && day < start + len) k *= 1 + (peak - 1) * Math.sin((Math.PI * (day - start)) / len);
  }
  return k;
}
// Le prix des papiers, dans ce port et ce jour-là ; celui du numéro d'un navire mort aussi (sim/deadship.js).
export function papersCost(state, ship, port, company) {
  const cost = Math.max(PAPERS.min, PAPERS.share * shipValue(state, ship)) * papersRate(state, port) * mafiaFriend(state, company).k * (mafiaPapers(company, port) ?? 1);
  return Math.max(10000, Math.round(cost / 10000) * 10000);
}
// Le prix des papiers dans ce port, pour ce navire (null si ce port n'en vend pas ou si le navire n'est pas marqué).
// La Mafia (port d'attache, home.js) : chez soi, jamais de trace (home), et moitié prix en version forte.
export function papersQuote(state, ship, port = ship.port) {
  const t = taintActive(state, ship);
  if (!t || !gangHere(state, port)) return null;
  const company = companyOf(state, ship), fine = sanctionFine(company, t), k = mafiaPapers(company, port), friend = mafiaFriend(state, company);
  return { cost: papersCost(state, ship, port, company), fine, hours: PAPERS.hours, until: taintEnd(t), gang: gangName(port), home: k != null, friend: friend.lv };
}
// Le risque qu'on remonte la piste à l'arrivée dans un port (affiché avant le départ, null s'il n'y en a pas).
export function papersRisk(state, ship, port) {
  const P = papersActive(state, ship);
  if (!P || P.home || !enforces(port)) return null; // la Mafia chez soi : aucune piste à remonter
  return { odds: PAPERS.trace, fine: Math.round((P.fine * PAPERS.fineK) / 10000) * 10000, held: PAPERS.held, virtue: -PAPERS.virtue, until: P.until, oldName: P.oldName };
}
export function buyPapers(state, shipId, name) {
  const ship = shipById(state, shipId);
  if (!ship) return fail('Navire introuvable.');
  if (ship.status !== 'port' || ship.busyWhat) return fail('Le navire doit être à quai, libre.');
  const q = papersQuote(state, ship);
  if (!q) return fail(taintActive(state, ship) ? 'Seuls les ports louches refont des papiers.' : 'Ce navire n\'est pas marqué par l\'embargo.');
  const company = companyOf(state, ship);
  if (company.blacklisted) return fail('Liste noire : des papiers réécrits ne rouvrent pas les ports qui appliquent les sanctions.');
  const clean = String(name || '').trim().slice(0, 24);
  if (!clean || clean === ship.name) return fail('Il faut un nouveau nom.');
  if (q.cost > company.cash) return fail(`Il faut ${money(q.cost)} pour ces papiers.`);
  book(state, company, -q.cost, 'discret', ship);
  onDirty(state, company);
  // Un service de plus payé à la Mafia (son amitié compte les papiers sur MAFIA.friend.days), et l'ordre des mers recule (plein poids).
  const from = state.t - MAFIA.friend.days * D;
  company.papersT = [...(company.papersT || []).filter((x) => x > from), state.t];
  moveOrder(state, 'papers', company.id);
  ship.papers = { t: state.t, port: ship.port, until: q.until, fine: q.fine, taint: ship.taint, oldName: ship.name, home: q.home };
  ship.taint = null;
  const old = ship.name;
  ship.name = fleetName(state, ship.owner, clean, ship.id);
  ship.busyWhat = 'papiers réécrits';
  ship.busyUntil = state.t + q.hours;
  shipLog(state, ship, `Papiers réécrits à ${portName(ship.port)} : l'ancien ${old} navigue désormais sous le nom de ${ship.name} (${money(q.cost)})`);
  return { ok: true, ...q, name: ship.name };
}
// À l'arrivée dans un pays qui applique les sanctions : la piste du numéro OMI est-elle remontée ?
function checkPapers(state, rng, ship, port, onNote) {
  if (ship.papers && !papersActive(state, ship)) ship.papers = null; // fin du marquage d'origine : plus rien
  const risk = papersRisk(state, ship, port);
  if (!risk || !drawn(rng, ship, port, 'papers', risk.odds)) return null;
  const company = companyOf(state, ship), P = ship.papers;
  const days = risk.held;
  book(state, company, -risk.fine, 'sinistres', ship);
  costStat(state, 'sanctions', risk.fine);
  onStain(state, company);
  if (company.ai) company.ai.noEmbargoUntil = state.t + 365 * D;
  changeVirtue(company, PAPERS.virtue, 'douanes et amendes');
  ship.busyWhat = 'saisie'; // retenu : le déchargement attendra (comme une saisie de la douane)
  ship.busyUntil = Math.max(ship.busyUntil || 0, state.t) + days * D;
  ship.taint = null; // l'amende payée et le mois passé à quai, le navire est propre : plus de tampon, plus de piste
  ship.papers = null;
  const text = `Sanctions à ${portName(port)} : les inspecteurs ont remonté le numéro OMI du ${ship.name}, l'ancien ${P.oldName}, passé par un pays sous embargo. Amende de ${money(risk.fine)}, navire retenu ${days} jours, puis plus aucun tampon.`;
  news(state, text, { company: company.id, kind: 'disaster' });
  shipLog(state, ship, `Papiers réécrits découverts à ${portName(port)}`);
  onNote?.('sanction', text, { fine: risk.fine });
  return risk;
}

// ---------- Colis discrets ----------
function crewDiscretion(ship) { return [1, 0.9, 0.8, 0.75][ship.crew || 0] ?? 1; }
// Probabilité que la douane d'un port trouve le colis lors d'une escale.
// company : le propriétaire (son port de l'ombre : la douane y regarde ailleurs ; ✮4 avec le gang de ce port, sim/mafia.js :
// personne n'y fouille ses navires).
// steps : crans de discrétion du méfait « Le passeur » (cargoSteps ci-dessous).
// ok : la douane selon l'ordre des mers (sim/order.js), pris avec la cargaison (cargoCustomsK ci-dessous).
export function detectionChance(ship, port, company = null, steps = 0, ok = 1) {
  if (untouchable(company, port)) return 0;
  const k = shadowHome(company, port) ? HOME.customs : 1;
  return k * ok * officerK(company, ship, port) * customsLevel(PORTS[port].flag) * concealFactor(ship, steps);
}
// Ce qui, à bord, cache un colis (plus bas = mieux caché) : la coque (CONCEALMENT), l'équipage,
// les cachettes aménagées et le savoir-faire en contrebande. La douane multiplie par sa sévérité ; les garde-côtes le lisent aussi (sim/patrols.js).
export function concealFactor(ship, steps = 0) {
  return stepUp((CONCEALMENT[ship.type] ?? 1) * crewDiscretion(ship) * equipMod(ship, 'conceal') * skillConceal(ship), steps);
}
// Échelle de discrétion affichée au joueur (1 voyant … 5 insoupçonnable), pour un facteur ci-dessus
// ou la seule coque d'un modèle (courtier).
export const CONCEAL_STEPS = [0.3, 0.5, 0.7, 1.0];
export const concealLevel = (f) => 5 - CONCEAL_STEPS.filter((x) => f > x).length;
// Le passeur (méfait, sim/perks.js) : un cran de mieux sur cette échelle. Le facteur glisse d'un cran, à la même place
// dans son cran ; déjà insoupçonnable, la douane trouve encore 40 % moins souvent (0,3 → 0,18) ; le plus voyant
// (au-delà de 1) perd 30 % et sort toujours du dernier cran.
const STEP_UP = [0, 0.18, ...CONCEAL_STEPS.slice(0, -1)], STEP_AT = [0, ...CONCEAL_STEPS];
export function stepUp(f, steps = 0) {
  const top = STEP_AT[STEP_AT.length - 1];
  for (let n = 0; n < steps; n++) {
    const i = STEP_AT.findIndex((x, j) => j > 0 && f <= x);
    f = i < 0 ? Math.min(top, f * (STEP_UP[STEP_UP.length - 1] / top)) : STEP_UP[i - 1] + ((f - STEP_AT[i - 1]) / (STEP_AT[i] - STEP_AT[i - 1])) * (STEP_UP[i] - STEP_UP[i - 1]);
  }
  return f;
}
// Crans de discrétion qui valent pour une cargaison : ceux pris avec elle à l'embarquement (colis, affaire noire),
// ou, pour une offre pas encore acceptée, ceux que la compagnie a aujourd'hui. Un méfait perdu en route ne change
// donc rien au risque d'un colis déjà à bord (règle n° 1).
export const cargoSteps = (state, ship, cargo = null) => (cargo ? cargo.steps || 0 : concealSteps(state, ship.owner));
// La douane selon l'ordre des mers : celle du jour où la cargaison a été prise (règle n° 1), ou celle du jour pour une offre.
// Facteur figé quand la cargaison est prise : l'ordre des mers du jour et, si elle est annoncée, la chasse aux trafics
// du conseil maritime (sim/council.js).
export const cargoCustomsK = (state, cargo = null) => (cargo ? cargo.customsK ?? 1
  : orderK(state, 'customs') * (councilOn(state, 'patrouilles') ? COUNCIL.hunt : 1));
// L'amende d'une prise rapportée aux actifs de la compagnie : dite sur l'offre dès `show`, en alerte dès `sink` (et par
// Viktor) ; l'ordinateur de l'ombre refuse au-delà de `sink`, ou si risque × amende dépasse `expect` (sim/ai.js).
export const FINE_SHARE = { show: 0.1, sink: 0.25, expect: 0.03 };
// Menace mondiale (méfait « couteau », sim/perks.js) : ce que les gangs paient à cette compagnie pour un colis ou une
// affaire noire annoncés à `pay`. Fixé à l'offre ou à l'embarquement.
export const gangPay = (state, cid, pay) => Math.round((pay * gangPayK(state, cid)) / 10000) * 10000;

export function refreshOffers(state, ctx, rng) {
  state.offers = (state.offers || []).filter((o) => o.expires > state.t);
  for (const p of SHADY_PORTS) {
    if (freedAt(state, p)) continue; // son gang est parti (sim/navy.js)
    const n = state.offers.filter((o) => o.from === p).length;
    const cap = state.companies.some((c) => shadowHome(c, p)) ? HOME.parcels : 2; // plus de colis au port de l'ombre d'une compagnie
    if (n < cap && rng.chance(n ? 0.15 : 0.4)) {
      const o = makeOffer(state, ctx, rng, p);
      if (o) state.offers.push(o);
    }
  }
}
function makeOffer(state, ctx, rng, from) {
  const dests = PORT_IDS.filter((p) => p !== from).map((p) => [p, 1 + customsLevel(PORTS[p].flag) * 6]);
  const to = rng.weighted(dests);
  const info = ctx.distanceInfo(from, to);
  if (!info) return null;
  const cust = customsLevel(PORTS[to].flag);
  // Plus la douane d'arrivée est sévère, mieux c'est payé.
  const pay = Math.round((120000 + 3.2e6 * Math.pow(cust, 1.5) * rng.range(0.7, 1.3) + (info.nm / 5000) * 150000) / 10000) * 10000;
  const days = info.nm / (24 * 13);
  return {
    id: state.nextId++, from, to, pay, nature: parcelNature(rng), // ce qu'il contient vraiment : personne ne le dit
    deadline: Math.round(state.t + (days * 1.6 + 6) * D),
    expires: Math.round(state.t + rng.range(5, 14) * D),
  };
}
export function acceptOffer(state, shipId, offerId) {
  const ship = shipById(state, shipId);
  const o = (state.offers || []).find((x) => x.id === offerId);
  if (!ship || !o) return fail('Proposition introuvable.');
  if (ship.status !== 'port' || ship.port !== o.from) return fail('Le navire doit être à quai dans ce port.');
  if (ship.contraband) return fail('Un colis est déjà caché à bord.');
  if (sealedTransponder(ship)) return fail('Transpondeur scellé : ce navire est suivi en permanence, aucun colis discret.');
  ship.contraband = { ...o, pay: gangPay(state, ship.owner, o.pay), steps: cargoSteps(state, ship), customsK: cargoCustomsK(state) };
  onDirty(state, companyOf(state, ship));
  state.offers = state.offers.filter((x) => x !== o);
  shipLog(state, ship, `Colis discret embarqué pour ${portName(o.to)}`);
  return { ok: true };
}
// Proposition spontanée, quand on vient d'accepter un contrat : un intermédiaire propose un
// colis pour la même destination (souvent dans les ports louches, parfois dans les ports
// corrompus, rarement ailleurs). Payé comme les autres colis ; doublé s'il insiste.
export function proposalChance(state, port) {
  return freedAt(state, port) ? 0 : SHADY_PORTS.includes(port) ? 0.35 : corruption(PORTS[port].flag) > 0.15 ? 0.15 : 0.04;
}
export function proposeParcel(state, ctx, rng, ship, to) {
  if (ship.contraband || sealedTransponder(ship) || ship.port === to || !rng.chance(proposalChance(state, ship.port))) return null;
  const info = ctx.distanceInfo(ship.port, to);
  if (!info) return null;
  const cust = customsLevel(PORTS[to].flag);
  const pay = Math.round((120000 + 3.2e6 * Math.pow(cust, 1.5) * rng.range(0.7, 1.3) + (info.nm / 5000) * 150000) / 10000) * 10000;
  const days = info.nm / (24 * 13);
  return { id: state.nextId++, from: ship.port, to, pay: gangPay(state, ship.owner, pay), nature: parcelNature(rng), deadline: Math.round(state.t + (days * 1.6 + 6) * D), expires: state.t + D, insist: rng.chance(0.3) };
}
export function acceptProposal(state, shipId, offer) {
  const ship = shipById(state, shipId);
  if (!ship || ship.contraband) return fail('Un colis est déjà caché à bord.');
  if (sealedTransponder(ship)) return fail('Transpondeur scellé : ce navire est suivi en permanence, aucun colis discret.');
  ship.contraband = { ...offer, steps: cargoSteps(state, ship), customsK: cargoCustomsK(state) };
  shipLog(state, ship, `Colis discret embarqué pour ${portName(offer.to)}`);
  return { ok: true };
}

// Ce qu'un message garde d'un colis qui n'est plus à bord : de quoi lui rendre son allure dans le film (ui/parcelart.js).
export const parcelTrace = ({ to, deadline, pay }) => ({ to, deadline, pay });
// La chance que la douane de ce port trouve le colis à bord ; un navire dénoncé par un concurrent est fouillé presque à coup sûr
// (sauf là où personne ne fouille : ✮4, sim/mafia.js).
export function parcelOdds(state, ship, port) {
  const cb = ship.contraband, found = detectionChance(ship, port, companyOf(state, ship), cb.steps || 0, cb.customsK ?? 1);
  return found && tipped(state, ship) ? Math.max(TIP_DETECT, found) : found;
}
// À chaque escale avec un colis à bord : fouille possible, puis livraison à destination.
// onNote(kind, text, extra) ; pour un joueur humain, une saisie dans un port corrompu ouvre un choix.
export function contrabandOnArrival(state, rng, ship, port, onNote) {
  const cb = ship.contraband;
  if (!cb) return null;
  const company = companyOf(state, ship);
  if (state.t > cb.deadline) {
    ship.contraband = null;
    onNote?.('info', `Le colis du ${ship.name} n'a pas été livré à temps : vos contacts ne paieront pas, il est passé par-dessus bord.`);
    return { late: true };
  }
  if (drawn(rng, ship, port, 'parcel', parcelOdds(state, ship, port))) {
    ship.contraband = null;
    const first = firstCatch(state, company), fine = seizureFine(cb.pay, first), virtue = seizureVirtue(first);
    if (hushUp(state, company, ship, { from: cb.from, port, bill: fine, virtue, offer: cb })) return { caught: true, hushed: true }; // la première prise : la Mafia l'étouffe (sim/cover.js)
    company.parcelCaught = state.t;
    if (darkPort(cb.from)) loseMission(company, cb.from, 'parcel'); // le gang qui l'avait confié : une mission effacée (sim/mafia.js)
    tipReward(state, ship, fine);
    const days = rng.int(...PARCEL_HOLD);
    if (company.human && canBribe(company, port)) {
      // Le joueur décide : payer l'amende ou tenter de soudoyer le douanier. Il a jusqu'à la fin de l'immobilisation
      // annoncée (`until`) : sans réponse, la douane prend l'amende et le navire repart (caseDue).
      const c = { id: state.nextId++, company: company.id, shipId: ship.id, port, fine, virtue, days, t: state.t, until: state.t + days * D };
      (state.cases ??= []).push(c);
      ship.busyWhat = 'saisie';
      ship.busyUntil = c.until;
      onNote?.('customs', `La douane de ${portName(port)} a trouvé le colis caché à bord du ${ship.name} ! Amende de ${money(fine)} et ${days} jours d'immobilisation… à moins qu'un arrangement soit possible.`, { caseId: c.id, offer: parcelTrace(cb) });
      return { caught: true, pending: c };
    }
    applySeizure(state, ship, company, port, fine, virtue, days, (kind, text, extra) => onNote?.(kind, text, { ...extra, offer: parcelTrace(cb) }));
    return { caught: true };
  }
  if (port === cb.to) {
    ship.contraband = null;
    book(state, company, cb.pay, 'discret', ship);
    shipLog(state, ship, `Colis discret livré à ${portName(port)}`);
    onParcel(state, company);
    onPortDeal(state, company, cb.from, ship); onPortDeal(state, company, port, ship); // « Toutes les escales » : colis pris et remis
    lenderParcel(state, company); // prêteur de l'ombre : quota de colis
    onMission(state, company, cb.from, 'parcel'); // une mission pour le gang d'un port sous embargo (sim/mafia.js)
    scheduleAftermath(state, rng, company, port, cb.nature); // ce qu'il contenait finira peut-être dans les nouvelles
    onNote?.('paid', `Le colis caché à bord du ${ship.name} a été remis à ${portName(port)} : ${money(cb.pay)} en liquide.`, { amount: cb.pay, parcel: true, port, offer: parcelTrace(cb) }); // port : le papier sans reçu (ui/parcelpay.js) ; offer : le colis du film
    return { delivered: true };
  }
  return null;
}
function applySeizure(state, ship, company, port, fine, virtue, days, onNote) {
  onStain(state, company);
  book(state, company, -fine, 'sinistres', ship);
  costStat(state, 'douane', fine);
  changeVirtue(company, -virtue, 'douanes et amendes');
  ship.busyWhat = 'saisie';
  ship.busyUntil = Math.max(ship.busyUntil || 0, state.t) + days * D;
  const text = `La douane de ${portName(port)} saisit un colis de contrebande à bord du ${ship.name} (${company.name}) : amende de ${money(fine)}, navire immobilisé ${days} jours.`;
  news(state, text, { company: company.id, kind: 'disaster' });
  onNote?.('detention', text, { seizure: true });
}
// Jours déjà passés à quai à attendre la réponse : ils comptent dans l'immobilisation.
const waitedDays = (state, c) => (state.t - (c.t ?? state.t)) / D;
// Jours qui restent au navire selon la réponse (k : 1 si l'amende est payée, BRIBE.refused après un refus).
export const caseDays = (state, c, k = 1) => Math.max(0, Math.round(c.days * k - waitedDays(state, c)));
// La vertu en jeu dans une affaire (une affaire ouverte dans une ancienne sauvegarde n'en dit rien : le plein tarif d'alors).
export const caseVirtue = (c) => c.virtue ?? SEIZURE.next.virtue;
// Décision du joueur après une saisie : 'payer', ou l'enveloppe tentée (BRIBE.offers, sim/bribe.js).
export function resolveCase(state, rng, caseId, choice) {
  const c = (state.cases || []).find((x) => x.id === caseId);
  if (!c) return fail('Affaire introuvable.');
  const offer = choice === 'payer' ? null : bribeOffers(state, c).find((o) => o.id === choice);
  if (choice !== 'payer' && !offer) return fail('Ici, plus personne ne prendra votre argent.');
  state.cases = state.cases.filter((x) => x !== c);
  const ship = shipById(state, c.shipId);
  const company = state.companies[c.company];
  if (!ship) return { ok: true };
  ship.busyUntil = state.t;
  if (offer) {
    book(state, company, -offer.cost, 'discret', ship);
    if (rng.chance(offer.chance)) {
      changeVirtue(company, -BRIBE.virtue.yes, 'douanes et amendes');
      bribeAccepted(state, company, c.port);
      ship.busyUntil = state.t + BRIBE.hours;
      shipLog(state, ship, `Arrangement avec la douane de ${portName(c.port)}`);
      return { ok: true, bribed: true, cost: offer.cost };
    }
    const fine = Math.round(c.fine * BRIBE.refused);
    applySeizure(state, ship, company, c.port, fine, caseVirtue(c), caseDays(state, c, BRIBE.refused), null);
    changeVirtue(company, -BRIBE.virtue.no, 'douanes et amendes');
    bribeRefused(state, company, c.port);
    return { ok: true, bribed: false, cost: offer.cost + fine };
  }
  applySeizure(state, ship, company, c.port, c.fine, caseVirtue(c), caseDays(state, c), null);
  return { ok: true, paid: c.fine };
}
// L'immobilisation est finie et personne n'a répondu à la douane : l'amende est prise, l'affaire close. Rend l'affaire réglée.
export function caseDue(state, rng, ship, onNote) {
  const c = (state.cases || []).find((x) => x.shipId === ship.id);
  if (!c) return null;
  resolveCase(state, rng, c.id, 'payer');
  onNote?.(`Sans réponse de votre part, la douane de ${portName(c.port)} a pris l'amende de ${money(c.fine)} et laisse repartir le ${ship.name}.`);
  return c;
}
export { customsLevel, corruption, formatDate };
