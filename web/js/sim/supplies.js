// Ravitailler les pirates (choix du propriétaire 2026-12-28, « Build everything as written » ; son idée : « Could the job be...
// helping pirates? ») : l'outil de la flotte fantôme pour faire baisser le cap moral, ouvert à toute compagnie « de la famille »
// (✮4) d'un gang.
//  Une fois tous les SUPPLY.every jours, un cargo ou un porte-conteneurs aux cales vides, à quai chez ce gang, embarque armes et
//  carburant pour les pirates d'une des neuf mers (sim/piracy.js), endormie ou non. Il passe par leur pavillon sur la carte
//  (sim/waypoints.js), puis finit sa route au port choisi avec elle.
//  Payé SUPPLY.share de la valeur de la compagnie (entre pay[0] et pay[1]) au rendez-vous, puis une part de chaque rançon versée
//  pour une attaque dans cette mer (PIRACY.supply.ransom) tant que la vague dure : attaques × PIRACY.supply.k pendant
//  PIRACY.supply.days jours, ses propres navires épargnés.
//  Le cap moral perd SUPPLY.order points en tout, l'affaire noire comprise ; ils comptent dans sa traction (sim/order.js).
//  Le risque : la marine l'attend au rendez-vous, selon la discrétion du navire (l'échelle de la planque, MAFIA.hideout.raid),
//  fixé et dit avant d'embarquer (règle n° 1). Trouvé, le navire est escorté jusqu'à son port, où il est jugé comme toute
//  cargaison noire (sim/dark.js darkCaught).
//  Tout le monde l'apprend dès l'embarquement ; un concurrent peut payer la marine (BIG.watch de la paie) : les chances
//  doublent, jamais sous BIG.watchMin, et le transporteur le sait aussitôt (il peut tout jeter par-dessus bord).
//  La dernière venue l'emporte : ravitailler une mer que la marine a nettoyée (sim/navy.js) y ramène les pirates, et inversement.
// Nombres approuvés par le propriétaire, pas encore mesurés. L'état : state.supplies [{ id, by, shipId, zone, from, to, pay,
// odds, t, status: 'open' | 'done' | 'failed', watch: { by, price, t } | null, aiAsked, endT }], et company.supplyNext.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY, formatDate, clamp } from './util.js';
import { book, news, changeReputation, portName, shipLog, shipById, shipsOf, companyOf, companyName, lastTrip, rivalsOf, netWorth } from './core.js';
import { PIRACY, PIRACY_ZONES, supplySea, suppliedAt, quietAt, zoneOn, piracyNow, piracyAlong } from './piracy.js';
import { darkCapable, darkCaught, vendettaOf, SUPPLY_LOAD } from './dark.js';
import { starAt, darkPorts } from './gangstars.js';
import { MAFIA } from './mafia.js';
import { concealFactor, concealLevel, cargoSteps } from './shady.js';
import { addInfamy } from './shadow.js';
import { onDarkDone, onDirty } from './honours.js';
import { moveOrder } from './order.js';
import { BIG } from './bigjob.js';
import { bestFrac } from './plots.js';
import { haversineNm } from './routing.js';
import { planVoyage, depart } from './actions.js';
import { heldWhy } from './pact.js';
import { aiMisses } from '../data/aistyles.js';
import { money, pctOf, num1 } from './format.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });
export const SUPPLY = {
  every: 90,            // jours entre deux livraisons d'une compagnie
  star: 4,              // étoile auprès du gang qui charge le navire
  share: 0.02,          // paie : 2 % de la valeur de la compagnie…
  pay: [4e6, 16e6],     // …entre 4 et 16 M$
  order: -8,            // cap moral au rendez-vous, le −1,5 de l'affaire noire compris (sim/order.js)
  near: 8,              // ports proposés pour finir la route : les plus proches du rendez-vous
  keep: 60,             // jours pendant lesquels une livraison finie reste en mémoire
  aiDump: 0.5,          // l'ordinateur jette tout quand la marine payée le trouverait une fois sur deux
  aiRisk: 0.2,          // … et n'embarque qu'avec un navire trouvé moins souvent que cela (× son appétit pour le risque)
};
export const zoneById = (id) => PIRACY_ZONES.find((z) => z.id === id);
export const supplyJob = (state, id) => (state.supplies || []).find((j) => j.id === id) || null;
export const supplyPay = (state, cid) => Math.round(clamp(netWorth(state, cid) * SUPPLY.share, ...SUPPLY.pay) / 10000) * 10000;
// Les chances que la marine trouve la cargaison au rendez-vous, selon la discrétion du navire (1 voyant … 5 insoupçonnable).
export function supplyOdds(state, ship) {
  const lv = concealLevel(concealFactor(ship, cargoSteps(state, ship))), [hi, lo] = MAFIA.hideout.raid;
  return hi - ((lv - 1) / 4) * (hi - lo);
}
export const watchedSupply = (p) => Math.min(BIG.watchMax, Math.max(BIG.watchMin, p * BIG.watchK));
export const supplyWatchPrice = (j) => Math.round((j.pay * BIG.watch) / 10000) * 10000;
const oddsNow = (j) => (j.watch ? watchedSupply(j.odds) : j.odds);
/** Les chances du jour pour la cargaison à bord de ce navire (0 : déjà trouvée ou déjà passée). */
export const supplyRisk = (state, ship) => { const j = supplyJob(state, ship.dark?.id); return j ? oddsNow(j) : ship.dark?.odds ?? 0; };
// Le point où les pirates attendent : leur pavillon sur la carte.
const meetSpot = (z, id) => ({ id, k: 'supply', lon: z.lon, lat: z.lat });

// Pourquoi cette compagnie ne peut pas ravitailler aujourd'hui, quel que soit le navire (null : elle peut).
export function supplyShut(state, company) {
  if (!darkPorts().some((p) => starAt(company, p) >= SUPPLY.star)) return `Il faut ✮${SUPPLY.star} auprès d'un gang.`;
  if ((company.supplyNext ?? 0) > state.t) return `Une fois tous les ${SUPPLY.every} jours : de nouveau le ${formatDate(company.supplyNext, true)}.`;
  return null;
}
// Pourquoi ce navire ne peut pas embarquer ici (null : il peut).
export function supplyWhy(state, ship) {
  const company = companyOf(state, ship), port = ship.port;
  if (!port || starAt(company, port) < SUPPLY.star) return `Il faut ✮${SUPPLY.star} avec le gang de ce port.`;
  const shut = supplyShut(state, company);
  if (shut) return shut;
  if (vendettaOf(state, company, port)) return 'La Mafia de ce pays veut votre sang, pas vos services : rien tant que dure la vendetta.';
  if (ship.status !== 'port' || ship.busyWhat || ship.plan || ship.cargo || ship.dark || ship.seized) return 'Le navire doit être à quai, cales vides et sans ordre en cours.';
  if (!darkCapable(ship)) return 'Il faut un cargo ou un porte-conteneurs, sans transpondeur scellé.';
  return heldWhy(state, ship);
}
// Les neuf mers, la plus dangereuse d'abord : { zone, asleep, quiet (nettoyée jusqu'à), wave (déjà ravitaillée jusqu'à), why }.
export function supplySeas(state) {
  const P = piracyNow(state);
  return [...PIRACY_ZONES].sort((a, b) => b.rate - a.rate).map((zone) => {
    const S = suppliedAt(state, zone.id), quiet = quietAt(state, zone.id);
    return { zone, asleep: !quiet && !zoneOn(zone, P), quiet, wave: S,
      why: S ? `Déjà ravitaillés jusqu'au ${formatDate(S.until, true)}.` : (state.supplies || []).some((j) => j.status === 'open' && j.zone === zone.id) ? 'Un navire y est déjà attendu.' : null };
  });
}
// Le départ de ce navire par le rendez-vous de cette mer, pour ce port (planVoyage : distance, carburant, arrivée, ou `error`).
export const supplyPlan = (state, ctx, ship, zone, to) => planVoyage(state, ctx, { ...ship, via: { ...meetSpot(zone, 0), to } }, to, SHIP_TYPES[ship.type].speed);
// Les ports où finir la route : les plus proches du rendez-vous que ce navire peut rejoindre, dans l'ordre du trajet entier.
export function supplyPorts(state, ctx, ship, zone) {
  const out = [], near = PORT_IDS.filter((p) => p !== ship.port).map((p) => ({ p, d: haversineNm(zone.lon, zone.lat, PORTS[p].lon, PORTS[p].lat) })).sort((a, b) => a.d - b.d);
  for (const { p } of near) {
    const plan = supplyPlan(state, ctx, ship, zone, p);
    if (!plan.error) out.push({ port: p, plan });
    if (out.length >= SUPPLY.near) break;
  }
  return out.sort((a, b) => a.plan.nm - b.plan.nm);
}

// Embarquer et partir, d'un seul geste : le navire part tout de suite, par le rendez-vous.
export function startSupply(state, ctx, shipId, zoneId, to) {
  const ship = shipById(state, shipId), zone = zoneById(zoneId);
  if (!ship || !zone) return fail('Navire introuvable.');
  const why = supplyWhy(state, ship) || supplySeas(state).find((x) => x.zone === zone).why;
  if (why) return fail(why);
  const company = companyOf(state, ship), from = ship.port, id = state.nextId++, pay = supplyPay(state, company.id), odds = supplyOdds(state, ship);
  ship.via = { ...meetSpot(zone, id), to };
  ship.dark = { id, kind: 'supply', zone: zoneId, from, to, pay, odds, deadline: null, nm: 0, steps: cargoSteps(state, ship), customsK: 1 };
  const r = depart(state, ctx, shipId, to, SHIP_TYPES[ship.type].speed, true);
  if (!r.ok) { ship.via = null; ship.dark = null; return r; }
  ship.dark.nm = Math.round(ship.voyage.nm);
  const job = { id, by: company.id, shipId, zone: zoneId, from, to, pay, odds, t: state.t, status: 'open', watch: null, aiAsked: false, endT: null };
  (state.supplies ??= []).push(job);
  company.supplyNext = state.t + SUPPLY.every * D;
  company.crossed = true;
  onDirty(state, company);
  addInfamy(company, SUPPLY_LOAD.infamy);
  changeReputation(company, 0, 'infamie'); // le plafond suit l'infamie
  shipLog(state, ship, `Armes et carburant embarqués pour les pirates (${zone.name})`);
  rumour(state, job);
  return { ok: true, job };
}

// ---------- La rumeur et la marine qui guette ----------
export function supplyRumour(state, j) {
  const z = zoneById(j.zone);
  return `Rumeurs : un navire de ${companyName(state, j.by)} porte armes et carburant aux pirates (${z.name}). S'il arrive au rendez-vous, les attaques y seront ${num1(PIRACY.supply.k)} fois plus fréquentes pendant ${PIRACY.supply.days} jours.`;
}
export const supplyWatchText = (j) => `Payer la marine pour l'attendre : ${money(supplyWatchPrice(j))}. Ses chances de l'arrêter doublent, et ne descendent jamais sous ${pctOf(BIG.watchMin)}.`;
function rumour(state, j) {
  const text = supplyRumour(state, j);
  news(state, text, { company: j.by, kind: 'event' });
  for (const c of rivalsOf(state, j.by)) if (c.human) (state.queuedNotes ??= []).push({ kind: 'threat', company: c.id, supply: j.id, text: `${text} ${supplyWatchText(j)}` });
}
export function watchSupply(state, cid, jobId) {
  const j = supplyJob(state, jobId), c = state.companies[cid];
  if (!j || j.status !== 'open') return fail('Trop tard : la cargaison n\'est plus en route.');
  if (j.by === cid) return fail('C\'est votre propre cargaison.');
  if (j.watch) return fail('La marine est déjà payée pour l\'attendre.');
  const price = supplyWatchPrice(j);
  if (c.cash < price) return fail(`Il faut ${money(price)} en caisse.`);
  book(state, c, -price, 'divers');
  const before = oddsNow(j), carrier = state.companies[j.by], ship = shipById(state, j.shipId);
  j.watch = { by: cid, t: state.t, price };
  news(state, `Rumeurs : quelqu'un a payé la marine pour attendre un navire de ${carrier.name} (${zoneById(j.zone).name}).`, { kind: 'event' });
  if (carrier.human && ship) { // le transporteur le sait tout de suite, avec ses nouvelles chances (règle n° 1)
    (state.queuedNotes ??= []).push({ kind: 'threat', company: carrier.id, supply: j.id, shipId: ship.id,
      text: `La marine a été payée pour attendre le ${ship.name} au rendez-vous des pirates : le risque d'être pris passe de ${pctOf(before)} à ${pctOf(oddsNow(j))}. Vous pouvez continuer, ou jeter la cargaison par-dessus bord (ni paie, ni vague de pirates).` });
  }
  return { ok: true, price };
}
function end(state, j, status) { if (j) { j.status = status; j.endT = state.t; } }
const unspot = (ship) => { if (ship.voyage?.spots) ship.voyage.spots = ship.voyage.spots.filter((s) => s.k !== 'supply'); };
// Le transporteur jette tout par-dessus bord (la marine l'attend) : ni paie ni vague ; l'infamie déjà prise reste.
export function dumpSupply(state, shipId) {
  const ship = shipById(state, shipId);
  if (ship?.dark?.kind !== 'supply' || ship.dark.found) return fail('Rien à jeter par-dessus bord.');
  const j = supplyJob(state, ship.dark.id);
  ship.dark = null;
  unspot(ship);
  shipLog(state, ship, 'Cargaison des pirates jetée par-dessus bord');
  end(state, j, 'failed');
  news(state, `Rumeurs : les pirates attendent toujours leur livraison (${zoneById(j.zone).name}).`, { kind: 'event' });
  return { ok: true };
}

// ---------- Au rendez-vous (sim/game.js, spotsPassed) ----------
export function supplyMet(state, rng, ship, notes, note) {
  const dk = ship.dark, j = supplyJob(state, dk?.id);
  if (dk?.kind !== 'supply' || dk.found) return;
  const company = companyOf(state, ship), zone = zoneById(dk.zone);
  if (rng.chance(j ? oddsNow(j) : dk.odds)) { // pris : escorté jusqu'à son port, où la justice l'attend (supplyArrived)
    dk.found = true;
    end(state, j, 'failed');
    shipLog(state, ship, `Arraisonné par la marine (${zone.name})`);
    news(state, `La marine arraisonne le ${ship.name} (${company.name}) devant les pirates (${zone.name}) et l'escorte jusqu'à ${portName(ship.voyage.to)}.`, { company: company.id, kind: 'disaster' });
    note(state, notes, 'patrol', ship, `La marine attendait le ${ship.name} au rendez-vous (${zone.name}). Elle a trouvé les armes et l'escorte jusqu'à ${portName(ship.voyage.to)}, où la justice le prendra.`);
    const w = j?.watch && state.companies[j.watch.by];
    if (w?.human) notes.push({ kind: 'info', company: w.id, text: `La marine que vous aviez payée a arrêté le ${ship.name} : pas de nouvelle vague de pirates (${zone.name}).` });
    return;
  }
  ship.dark = null;
  end(state, j, 'done');
  book(state, company, dk.pay, 'discret', ship);
  const tr = lastTrip(state, ship);
  if (tr && tr.rev == null) tr.rev = Math.round(dk.pay);
  shipLog(state, ship, `Armes et carburant livrés aux pirates (${zone.name})`);
  const moved = onDarkDone(state, company, dk.from); // une affaire noire de ce pays, comme une autre
  moveOrder(state, 'supply', company.id, SUPPLY.order - moved);
  const b = supplySea(state, dk.zone, company.id, PIRACY.supply.k, PIRACY.supply.days), until = formatDate(b.until, true);
  const text = `Les pirates ont reçu armes et carburant (${zone.name}) : attaques ${num1(PIRACY.supply.k)} fois plus fréquentes jusqu'au ${until}. Un navire déjà en mer garde le risque de son départ.`;
  news(state, text, { company: company.id, kind: 'event', ev: 'pirates' });
  for (const c of rivalsOf(state, company.id)) if (c.human) notes.push({ kind: 'threat', company: c.id, text });
  const n0 = notes.length;
  note(state, notes, 'paid', ship, `Le ${ship.name} a livré les pirates (${zone.name}) : ${money(dk.pay)} en liquide. Jusqu'au ${until}, ils épargnent vos navires et vous envoient ${pctOf(PIRACY.supply.ransom)} de chaque rançon.`);
  if (notes.length > n0) Object.assign(notes[n0], { amount: dk.pay, parcel: true, dark: true, noFilm: true, port: null });
}
// À l'arrivée (sim/dark.js darkOnArrival) : pris au rendez-vous, il est jugé ici ; jamais passé par lui, il a tout perdu en route.
// Rend vrai si le navire est saisi.
export function supplyArrived(state, rng, ship, port, notes, note) {
  const dk = ship.dark;
  if (dk.found) { darkCaught(state, rng, ship, port, SUPPLY_LOAD.low, notes, note); return !!ship.seized; }
  ship.dark = null;
  end(state, supplyJob(state, dk.id), 'failed');
  note(state, notes, 'info', ship, `Le ${ship.name} n'est pas passé par le rendez-vous des pirates : ni paie, ni vague de pirates.`);
  return false;
}

// ---------- Chaque jour ----------
export function suppliesDaily(state, ctx, rng, notes) {
  for (const j of state.supplies || []) {
    if (j.status !== 'open') continue;
    const ship = shipById(state, j.shipId);
    if (!ship || ship.dark?.id !== j.id) { end(state, j, 'failed'); continue; } // navire perdu, compagnie disparue
    if (!j.aiAsked) { j.aiAsked = true; aiWatch(state, rng, j); }
    if (!state.companies[j.by].human && j.watch && oddsNow(j) >= SUPPLY.aiDump) dumpSupply(state, ship.id);
  }
  state.supplies = (state.supplies || []).filter((j) => j.status === 'open' || state.t - j.endT < SUPPLY.keep * D);
}

// ---------- L'ordinateur ----------
// Il paie la marine quand le transporteur mène la course à une victoire, ou qu'il est à mi-chemin et que lui est vertueux
// (comme pour une grosse affaire, sim/bigjob.js).
function aiWatch(state, rng, j) {
  const f = bestFrac(state, state.companies[j.by]), leads = f > 0 && rivalsOf(state, j.by).every((c) => bestFrac(state, c) <= f);
  for (const c of rivalsOf(state, j.by)) {
    if (c.human || j.watch || !(leads || (c.ai?.leaning === 'vertueux' && f >= 0.5))) continue;
    if (c.cash < supplyWatchPrice(j) * BIG.aiCash || aiMisses(state, rng)) continue;
    watchSupply(state, c.id, j.id);
  }
}
// La mer que l'ordinateur ravitaille : celle où passent le plus de navires concurrents, au poids de son danger ; et le port d'où
// repartir, au bout du trajet le plus court. { zone, port, plan } ou null.
export function aiSupply(state, ctx, ship) {
  if (supplyWhy(state, ship)) return null;
  const all = { v: 0, woke: [], ports: [] }, hits = {};
  for (const c of rivalsOf(state, ship.owner)) for (const s of shipsOf(state, c.id)) {
    const route = s.status === 'sea' ? ctx.shipRoute(s) : null;
    if (route) for (const z of piracyAlong(route, all)) hits[z.zone.id] = (hits[z.zone.id] || 0) + z.nm;
  }
  for (const { zone } of supplySeas(state).filter((x) => !x.why).sort((a, b) => b.zone.rate * (1 + (hits[b.zone.id] || 0)) - a.zone.rate * (1 + (hits[a.zone.id] || 0))).slice(0, 3)) {
    const best = supplyPorts(state, ctx, ship, zone)[0];
    if (best) return { zone, port: best.port, plan: best.plan };
  }
  return null;
}
