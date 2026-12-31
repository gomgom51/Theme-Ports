// La grosse affaire de l'année (choix du propriétaire, 2026-12-08 : « shadow companies should reach a level where some
// dark jobs actually could impact other players, destabilizing the game »). Une fois sur la liste noire, les gangs d'un
// port noir qui font confiance à la compagnie lui proposent, une fois par an, une affaire qui déclenche un événement du
// monde, à la date et à l'endroit qu'elle a choisis :
//   armes pour une milice → le canal de Suez fermé trois semaines ;
//   brut volé écoulé sous le manteau → le fret pétrolier perd un quart pendant un mois ;
//   grève payée dans le port d'attache d'un concurrent → plus rien ne s'y charge pendant une semaine.
// Payée 10 à 16 M$ (choix de l'auteur), elle compte comme une affaire noire du pays et use l'ordre des mers de 10 points.
// Règle n° 1 : la rumeur court dès l'embarquement (la région, la date, et le port visé pour une grève). Tout concurrent
// peut payer la douane de la région pour guetter la cargaison (chances de fouille doublées, jamais sous 30 %) ; le
// transporteur le sait aussitôt et peut jeter la cargaison. Prise par la douane : comme une affaire noire (dark.js).
// La cargaison voyage comme une cargaison noire (`ship.dark`, avec `big` et l'identifiant de l'affaire) : ce qui interdit
// déjà un autre chargement, un rachat ou l'entrepôt la voit ; sa douane et sa livraison passent par ici (bigCargo).
import { PORTS, PORT_REGIONS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { gangName } from '../data/sanctions.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news, changeReputation, portName, shipLog, shipById, companyOf, lastTrip, rivalsOf, companyName } from './core.js';
import * as eco from './economy.js';
import { DARK, darkPort, darkCapable, darkDetect, darkCaught, lateGrudge, scheduleAftermath, vendettaOf } from './dark.js';
import { heldWhy } from './pact.js';
import { starAt } from './mafia.js';
import { cargoSteps, cargoCustomsK, gangPay } from './shady.js';
import { isBlacklisted, closedPort, addInfamy } from './shadow.js';
import { onDarkDone, onDirty } from './honours.js';
import { moveOrder, ORDER } from './order.js';
import { tourUnload } from './stunts.js';
import { closeSuez, oilGlut } from './events.js';
import { tipK } from './plots.js';
import { drawn } from './fate.js';
import { sealedTransponder, tankOf, realKnots } from './tech.js';
import { burnMod } from './equipment.js';
import { iceOpenTill } from './ice.js';
import { aiMisses } from '../data/aistyles.js';
import { money, pctOf } from './format.js';
import { bestFrac } from './victory.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });

export const BIG = {
  every: 365,            // jours entre deux grosses affaires, comptés depuis la dernière prise
  reoffer: 7,            // jours avant de la reproposer après « pas maintenant » (elle revient à l'escale suivante)
  pay: [10e6, 16e6],     // paie en liquide à la livraison (choix de l'auteur, 2026-12-08)
  lead: 30,              // jours au moins entre l'affaire prise et l'événement : la rumeur court d'ici là
  slack: 1.3, spare: 3,  // date plus tardive si le voyage est long : trajet estimé × 1,3 + 3 jours
  infamy: 15,            // comme une affaire noire
  watch: 0.25,           // surveillance de la douane : part de la paie de l'affaire
  watchK: 2,             // douane surveillée : chances de fouille × 2…
  watchMin: 0.3,         // … jamais sous 30 %…
  watchMax: 0.9,         // … ni au-dessus de 90 %, comme toute fouille d'une cargaison noire (darkDetect)
  order: -10,            // ordre des mers à la livraison, le −1,5 de l'affaire noire compris (sim/order.js)
  aiCash: 5,             // une IA paie la surveillance si elle a cinq fois son prix en caisse
  aiDump: 0.5,           // une IA jette la cargaison quand la douane surveillée la trouverait une fois sur deux
  keep: 60,              // jours pendant lesquels une affaire finie reste en mémoire (nouvelles, rapport)
};
// Les trois grosses affaires : les ports, la durée de l'événement qu'elles déclenchent, leur film.
export const BIG_KINDS = {
  milice: { name: 'Armes pour une milice de la mer Rouge', icon: '💣', tanker: false, dests: ['djibouti', 'djeddah'], region: 'Mer Rouge', days: 21, film: 'armes' },
  brut: { name: 'Brut volé, vendu sous le manteau', icon: '🛢', tanker: true, dests: ['karachi', 'mumbai', 'port_klang', 'ho_chi_minh'], days: 30, k: 0.75 },
  greve: { name: 'Une grève payée dans le port d\'un concurrent', icon: '📣', tanker: false, days: 7 },
};
export const BIG_IDS = Object.keys(BIG_KINDS);

// ---------- Qui, où, quel navire ----------
// La région d'un port (celles du choix du port d'attache, data/ports.js) : son nom et ses ports.
function regionArea(port) {
  for (const [, regions] of PORT_REGIONS) for (const [name, ports] of regions) if (ports.includes(port)) return { name, ports };
  return { name: portName(port), ports: [port] };
}
const regionFor = (kind, to, port) => (kind === 'milice' ? { name: BIG_KINDS.milice.region, ports: BIG_KINDS.milice.dests } : regionArea(kind === 'greve' ? port : to));
// Navire capable : cargo ou porte-conteneurs comme pour une affaire noire, pétrolier à brut pour le brut volé ; jamais
// un transpondeur scellé (navires de 2030 et après).
export const bigFits = (ship, kind) => (BIG_KINDS[kind].tanker ? !!eco.holdFor(ship.type, 'brut') && !sealedTransponder(ship) : darkCapable(ship));
export const bigOpen = (state, cid) => (state.bigJobs || []).find((j) => j.by === cid && j.status === 'open') || null;
// La compagnie recevra-t-elle la grosse affaire à sa prochaine escale dans un port noir qui lui fait confiance ?
export const bigReady = (state, company) => !!company && isBlacklisted(company) && !company.bankrupt && state.t >= (company.bigNext || 0) && !bigOpen(state, company.id);
export const bigJob = (state, id) => (state.bigJobs || []).find((j) => j.id === id) || null;
export const watchPrice = (j) => Math.round((j.pay * BIG.watch) / 10000) * 10000;

// Trajet du navire et date de l'événement : au moins BIG.lead jours, plus si le voyage est long.
function tripTo(state, ctx, ship, from, to) {
  const T = SHIP_TYPES[ship.type];
  const info = ctx.distanceInfo(from, to, ctx.closedCanals(state, ship));
  if (!info) return null;
  // D'une traite à la vitesse de service, soutes pleines (la règle d'autonomie du départ) : pas d'escale où la douane fouillerait.
  const days = info.nm / (24 * realKnots(ship, T.speed));
  if (eco.burnPerDay(T, T.speed, eco.ageYears(state, ship)) * burnMod(ship) * days * 1.08 + T.idleBurn > tankOf(ship)) return null;
  const date = Math.round(state.t + Math.max(BIG.lead, Math.ceil(days * BIG.slack + BIG.spare)) * D);
  return iceOpenTill(state, to, date, ship) ? { to, nm: Math.round(info.nm), date } : null;
}
// Un port saisonnier doit être ouvert aujourd'hui et le jour de l'événement (on ne promet pas une livraison dans la glace).
const usable = (state, company, ship, from, p) => p !== from && PORTS[p] && eco.fitsPort(p, ship) && !closedPort(company, p) && iceOpenTill(state, p, state.t + BIG.lead * D, ship);
function nearestTrip(state, ctx, company, ship, from, ports) {
  let best = null;
  for (const p of ports) {
    if (!usable(state, company, ship, from, p)) continue;
    const t = tripTo(state, ctx, ship, from, p);
    if (t && (!best || t.nm < best.nm)) best = t;
  }
  return best;
}
// Grève : l'argent va au port d'attache du concurrent, ou au port de sa région le plus proche de lui où l'on peut encore
// entrer (liste noire : les ports des pays qui appliquent les sanctions sont fermés).
function strikeTrip(state, ctx, company, ship, from, home) {
  if (usable(state, company, ship, from, home)) return tripTo(state, ctx, ship, from, home);
  const near = regionArea(home).ports.filter((p) => usable(state, company, ship, from, p))
    .map((p) => ({ p, nm: ctx.distanceInfo(home, p)?.nm ?? Infinity })).sort((a, b) => a.nm - b.nm)[0];
  return near && near.nm < Infinity ? tripTo(state, ctx, ship, from, near.p) : null;
}

// ---------- La proposition ----------
function makeBigOffer(state, ctx, rng, ship, from) {
  const company = companyOf(state, ship);
  const jobs = BIG_IDS.map((kind) => {
    const fits = bigFits(ship, kind);
    if (kind !== 'greve') return { kind, fits, trip: fits ? nearestTrip(state, ctx, company, ship, from, BIG_KINDS[kind].dests) : null };
    const targets = fits ? rivalsOf(state, company.id).map((r) => ({ cid: r.id, port: r.homePort, trip: strikeTrip(state, ctx, company, ship, from, r.homePort) })).filter((x) => x.trip) : [];
    return { kind, fits, targets };
  });
  if (!jobs.some((j) => j.trip || j.targets?.length)) return null;
  const pay = gangPay(state, company.id, rng.range(...BIG.pay)); // « Menace mondiale » : mieux payé
  return { id: state.nextId++, from, shipId: ship.id, pay, jobs };
}
// Escale d'un navire libre et vide dans un port noir : la grosse affaire de l'année, si elle est due. Rend true quand
// elle est proposée à un joueur ou prise par une IA (l'affaire noire ordinaire attend alors une autre escale).
export function maybeBigOffer(state, ctx, rng, ship, port, notes, note) {
  const company = companyOf(state, ship);
  if (!rng || !bigReady(state, company) || !darkPort(port) || starAt(company, port) < 4) return false; // ✮4 : « de la famille » (sim/mafia.js)
  if (ship.status !== 'port' || ship.dark || ship.cargo || ship.seized || heldWhy(state, ship)) return false; // un colis discret voyage avec
  if (vendettaOf(state, company, port)) return false; // la Mafia de ce pays veut du sang, pas des affaires
  if (state.t - (company.bigAskAt ?? -1e9) < BIG.reoffer * D || !BIG_IDS.some((k) => bigFits(ship, k))) return false;
  const o = makeBigOffer(state, ctx, rng, ship, port);
  if (!o) return false;
  company.bigAskAt = state.t;
  if (company.human) {
    const n0 = notes.length;
    note(state, notes, 'bigoffer', ship, `À ${portName(port)}, ${gangName(port)} a une grosse affaire pour le ${ship.name} : une fois par an, de quoi faire trembler le monde.`);
    if (notes.length > n0) notes[n0].offer = o;
    return true;
  }
  return aiBigChoice(state, ship, o);
}

export function acceptBig(state, shipId, o, kind, targetId = null) {
  const ship = shipById(state, shipId);
  const company = ship ? companyOf(state, ship) : null;
  if (!ship || ship.status !== 'port' || ship.port !== o.from) return fail('Le navire doit être à quai dans ce port.');
  const held = heldWhy(state, ship); // mis en vente par le conseil, ou vendu de force (sim/pact.js)
  if (held) return fail(held);
  if (ship.cargo || ship.dark) return fail('Les cales doivent être vides.');
  if (!bigReady(state, company)) return fail('Une seule grosse affaire par an.');
  const j = o.jobs.find((x) => x.kind === kind);
  const target = kind === 'greve' ? j?.targets.find((x) => x.cid === targetId) : null;
  const t = kind === 'greve' ? target?.trip : j?.trip;
  if (!t || !bigFits(ship, kind)) return fail('Ce navire ne peut pas mener cette affaire.');
  const region = regionFor(kind, t.to, target?.port);
  const job = {
    id: state.nextId++, by: company.id, kind, shipId: ship.id, from: o.from, to: t.to, target: target?.cid ?? null, port: target?.port ?? null,
    region: region.name, ports: region.ports, pay: o.pay, t: state.t, date: t.date, status: 'open', watch: null, aiAsked: false, end: null, endT: null,
  };
  (state.bigJobs ??= []).push(job);
  // Crans du « passeur » et douane de l'ordre des mers, pris avec la cargaison (règle n° 1), comme une affaire noire.
  ship.dark = { id: job.id, big: true, kind, from: o.from, to: t.to, pay: o.pay, nm: t.nm, deadline: t.date, steps: cargoSteps(state, ship), customsK: cargoCustomsK(state) };
  company.bigNext = state.t + BIG.every * D;
  company.crossed = true;
  onDirty(state, company);
  addInfamy(company, BIG.infamy);
  changeReputation(company, 0, 'infamie'); // le plafond suit l'infamie
  shipLog(state, ship, `Grosse affaire embarquée pour ${portName(t.to)}`);
  rumour(state, job);
  return { ok: true, job };
}

// ---------- La rumeur et la douane qui guette ----------
// Ce que la rumeur annonce : une phrase entière par affaire (la traduction lit des phrases entières).
export function rumourText(state, j) {
  const co = companyName(state, j.by), d = formatDate(j.date, true), K = BIG_KINDS[j.kind];
  if (j.kind === 'milice') return `Rumeurs : ${co} transporterait des armes pour une milice de la mer Rouge. Si elles arrivent à temps, le canal de Suez fermera le ${d}, pour ${K.days} jours.`;
  if (j.kind === 'brut') return `Rumeurs : ${co} écoulerait du brut volé dans la région « ${j.region} ». S'il arrive à temps, le fret pétrolier perdra ${pctOf(1 - K.k)} le ${d}, pour ${K.days} jours.`;
  return `Rumeurs : ${co} paierait une grève des dockers à ${portName(j.port)}, port d'attache de ${companyName(state, j.target)}. Si l'argent arrive à temps (région « ${j.region} »), le port s'arrêtera le ${d}, pour ${K.days} jours.`;
}
export const watchText = (j) => `Payer la douane de la région « ${j.region} » pour guetter la cargaison : ${money(watchPrice(j))}. Ses chances de fouille doublent, et ne descendent jamais sous ${pctOf(BIG.watchMin)}.`;
function rumour(state, j) {
  news(state, rumourText(state, j), { company: j.by, kind: 'event' });
  for (const c of rivalsOf(state, j.by)) {
    if (c.human) (state.queuedNotes ??= []).push({ kind: 'threat', company: c.id, bigJob: j.id, text: `${rumourText(state, j)} ${watchText(j)}` });
  }
}
// Chances que la douane d'un port trouve la cargaison, surveillée ou non (même calcul pour l'écran et le tirage).
export const watchedOdds = (p) => Math.min(BIG.watchMax, Math.max(BIG.watchMin, p * BIG.watchK));
export function bigDetect(state, ship, port) {
  const dk = ship.dark;
  const p = darkDetect(ship, port, companyOf(state, ship), dk.steps || 0, dk.customsK ?? 1);
  const j = bigJob(state, dk.id);
  return Math.max(j?.watch && j.ports.includes(port) ? watchedOdds(p) : p, tipK(state, ship, p));
}
export function watchBig(state, cid, jobId) {
  const j = bigJob(state, jobId), c = state.companies[cid];
  if (!j || j.status !== 'open') return fail('Trop tard : la cargaison est déjà livrée, ou n\'existe plus.');
  if (j.by === cid) return fail('C\'est votre propre cargaison.');
  if (j.watch) return fail('La douane de cette région est déjà payée pour guetter.');
  const price = watchPrice(j);
  if (c.cash < price) return fail(`Il faut ${money(price)} en caisse.`);
  book(state, c, -price, 'divers');
  const ship = shipById(state, j.shipId);
  const before = ship?.dark?.id === j.id ? bigDetect(state, ship, j.to) : null;
  j.watch = { by: cid, t: state.t, price };
  news(state, `Rumeurs : quelqu'un a payé la douane de la région « ${j.region} » pour guetter la cargaison de ${companyName(state, j.by)}.`, { kind: 'event' });
  // Le transporteur le sait tout de suite, avec ses nouvelles chances (règle n° 1), et peut jeter la cargaison.
  const carrier = state.companies[j.by];
  if (carrier?.human && before != null) {
    (state.queuedNotes ??= []).push({ kind: 'threat', company: carrier.id, bigJob: j.id, shipId: ship.id,
      text: `La douane de la région « ${j.region} » a été payée pour guetter la cargaison du ${ship.name}. À ${portName(j.to)}, la fouille passe de ${pctOf(before)} à ${pctOf(bigDetect(state, ship, j.to))}. Vous pouvez continuer, ou jeter la cargaison par-dessus bord (ni paie, ni événement).` });
  }
  return { ok: true, price };
}
// Fin d'une affaire avant son événement : la menace annoncée tombe, et on le dit (sauf saisie : le scandale le dit).
function endJob(state, j, why) {
  if (!j || (j.status !== 'open' && j.status !== 'delivered')) return;
  j.status = 'failed'; j.end = why; j.endT = state.t;
  if (why !== 'caught') news(state, `Rumeurs : le gros coup annoncé dans la région « ${j.region} » pour le ${formatDate(j.date, true)} n'aura pas lieu.`, { kind: 'event' });
}
export function dumpBig(state, shipId) {
  const ship = shipById(state, shipId);
  const j = ship?.dark?.big ? bigJob(state, ship.dark.id) : null;
  if (!j) return fail('Pas de grosse affaire à bord.');
  ship.dark = null;
  shipLog(state, ship, 'Grosse affaire jetée par-dessus bord');
  endJob(state, j, 'dumped');
  return { ok: true };
}

// ---------- À l'arrivée : douane, retard, livraison ----------
// Appelé par darkOnArrival (dark.js) pour une grosse affaire à bord. Rend true si le navire est saisi.
export function bigCargo(state, rng, ship, port, notes, note) {
  const dk = ship.dark, j = bigJob(state, dk.id), company = companyOf(state, ship), K = BIG_KINDS[dk.kind];
  if (state.t > dk.deadline) {
    ship.dark = null;
    endJob(state, j, 'late');
    const home = !lateGrudge(company, dk.from); // prise dans votre port de l'ombre : pas de rancune chez vous
    if (!home) (company.grudge ??= {})[dk.from] = state.t + DARK.grudgeDays * D;
    note(state, notes, 'info', ship, home
      ? `La grosse affaire du ${ship.name} arrive trop tard : plus d'acheteur, plus d'événement. Chez vous, à ${portName(dk.from)}, on passe l'éponge.`
      : `La grosse affaire du ${ship.name} arrive trop tard : plus d'acheteur, plus d'événement, et vos contacts de ${portName(dk.from)} vous en veulent.`);
    return false;
  }
  if (drawn(rng, ship, port, 'dark', bigDetect(state, ship, port))) {
    endJob(state, j, 'caught');
    if (j?.watch) tellWatcher(state, j, ship);
    darkCaught(state, rng, ship, port, K.name.toLowerCase(), notes, note);
    return true;
  }
  if (port !== dk.to) return false;
  ship.dark = null;
  book(state, company, dk.pay, 'discret', ship);
  const tr = lastTrip(state, ship);
  if (tr && tr.rev == null) tr.rev = Math.round(dk.pay);
  shipLog(state, ship, `Grosse affaire livrée à ${portName(port)}`);
  tourUnload(state, ship, port, notes); // l'exploit du tour du monde (sim/stunts.js)
  const moved = onDarkDone(state, company, dk.from); // compte comme une affaire noire du pays (méfaits, flotte fantôme)
  if (j) { j.status = 'delivered'; j.darkMoved = moved; } // ce que la livraison a déjà pris à l'ordre (poids de la répétition)
  const n0 = notes.length;
  note(state, notes, 'paid', ship, deliveredText(state, j || { kind: dk.kind, date: dk.deadline, port: null }, ship, port, dk.pay));
  if (notes.length > n0) Object.assign(notes[n0], { amount: dk.pay, parcel: true, dark: true, darkKind: K.film || null, noFilm: !K.film, port });
  if (K.film) scheduleAftermath(state, rng, company, port, K.film, true);
  return false;
}
// Le message de la livraison : la paie, et ce qui arrivera le jour dit.
function deliveredText(state, j, ship, port, pay) {
  const d = formatDate(j.date, true);
  if (j.kind === 'milice') return `Les armes du ${ship.name} sont livrées à ${portName(port)} : ${money(pay)} en liquide. Le canal de Suez fermera le ${d}.`;
  if (j.kind === 'brut') return `Le brut volé du ${ship.name} est livré à ${portName(port)} : ${money(pay)} en liquide. Le fret pétrolier chutera le ${d}.`;
  return j.port ? `L'argent de la grève est livré à ${portName(port)} par le ${ship.name} : ${money(pay)} en liquide. Les dockers de ${portName(j.port)} cesseront le travail le ${d}.` : `L'argent de la grève est livré à ${portName(port)} par le ${ship.name} : ${money(pay)} en liquide.`;
}
function tellWatcher(state, j, ship) {
  const w = state.companies[j.watch.by];
  if (w?.human) (state.queuedNotes ??= []).push({ kind: 'info', company: w.id, text: `La douane que vous aviez payée a trouvé la cargaison du ${ship.name} : rien n'arrivera dans la région « ${j.region} ».` });
}

// ---------- L'événement, le jour dit ----------
function fire(state, j, notes) {
  j.status = 'done'; j.endT = state.t;
  const K = BIG_KINDS[j.kind], co = companyName(state, j.by);
  let ev;
  if (j.kind === 'milice') {
    closeSuez(state, K.days, 'tensions');
    ev = { id: 'suez_ferme', variant: 'tension', title: 'Canal de Suez fermé', text: `Des miliciens armés de neuf tirent sur les navires en mer Rouge : le canal de Suez est fermé pour ${K.days} jours. On parle d'une livraison de ${co}.`, you: 'vos navires pour Suez attendent ou font le tour par le Cap (plus long, plus de carburant) ; fret pétrolier et conteneurs un peu mieux payé.' };
  } else if (j.kind === 'brut') {
    oilGlut(state, K.days, K.k);
    ev = { id: 'brut_vole', title: 'Brut volé sur le marché', text: `Du brut volé, écoulé sous le manteau par ${co}, inonde les raffineries de la région « ${j.region} » : le fret pétrolier perd ${pctOf(1 - K.k)} pour ${K.days} jours.`, you: 'vos pétroliers sont moins bien payés pendant un mois ; les autres navires ne voient rien.' };
  } else {
    state.strikes[j.port] = Math.max(state.strikes[j.port] || 0, state.t + K.days * D);
    ev = { id: 'greve', title: `Grève à ${portName(j.port)}`, text: `Les dockers de ${portName(j.port)}, port d'attache de ${companyName(state, j.target)}, cessent le travail pour ${K.days} jours : chargements et déchargements suspendus. On parle d'une grève payée par ${co}.`, you: `rien ne se charge ni ne se décharge à ${portName(j.port)} : évitez d'y aller, ou attendez à quai.` };
  }
  // L'ordre des mers prend le coup le jour où le monde le voit (l'affaire noire livrée a déjà compté le sien) : BIG.order en tout.
  moveOrder(state, 'bigjob', j.by, BIG.order - (j.darkMoved ?? ORDER.moves.dark ?? 0));
  (state.lastEvents ??= {})[ev.id] = state.t; // le même événement ne revient pas tout de suite par hasard (events.js)
  const text = `${ev.title} — ${ev.text} Pour vous : ${ev.you}`;
  news(state, text, { kind: 'event', ev: ev.id });
  notes.push({ kind: 'event', id: ev.id, variant: ev.variant || null, title: ev.title, body: ev.text, you: ev.you, text });
}

// ---------- Chaque jour ----------
export function bigDaily(state, rng, notes) {
  for (const j of state.bigJobs || []) {
    if (j.status === 'delivered' && j.date <= state.t) { fire(state, j, notes); continue; }
    if (j.status !== 'open') continue;
    const ship = shipById(state, j.shipId);
    if (!ship || ship.dark?.id !== j.id || state.companies[j.by]?.bankrupt) { endJob(state, j, 'lost'); continue; } // navire perdu, compagnie disparue
    if (state.t > j.date) { endJob(state, j, 'late'); continue; } // la rancune viendra à son arrivée (bigCargo)
    if (!j.aiAsked) { j.aiAsked = true; aiWatch(state, rng, j); }
    if (!state.companies[j.by].human && j.watch && bigDetect(state, ship, j.to) >= BIG.aiDump) dumpBig(state, ship.id);
  }
  state.bigJobs = (state.bigJobs || []).filter((j) => j.status === 'open' || j.status === 'delivered' || state.t - j.endT < BIG.keep * D);
}

// ---------- IA ----------
// Le concurrent le plus proche d'une victoire (au moins un peu avancé) : la cible d'une grève, ou celui qu'on surveille.
const leadsRace = (state, cid) => { const f = bestFrac(state, state.companies[cid]); return f > 0 && rivalsOf(state, cid).every((c) => bestFrac(state, c) <= f); };
// Une IA sur la liste noire prend l'affaire si sa douane reste raisonnable : la grève contre le concurrent le plus proche
// d'une victoire, sinon les armes, sinon le brut.
function aiBigChoice(state, ship, o) {
  const company = companyOf(state, ship);
  if (company.cash < (tankOf(ship) - ship.fuel) * eco.fuelPrice(state, ship.port, ship)) return false; // pas de quoi faire le plein
  const safe = (to) => tipK(state, ship, darkDetect(ship, to, company, cargoSteps(state, ship), cargoCustomsK(state))) <= DARK.aiMaxDetect;
  const strike = o.jobs.find((j) => j.kind === 'greve').targets.filter((x) => safe(x.trip.to))
    .sort((a, b) => bestFrac(state, state.companies[b.cid]) - bestFrac(state, state.companies[a.cid]))[0];
  if (strike) return acceptBig(state, ship.id, o, 'greve', strike.cid).ok;
  for (const kind of ['milice', 'brut']) {
    const j = o.jobs.find((x) => x.kind === kind);
    if (j.trip && safe(j.trip.to)) return acceptBig(state, ship.id, o, kind).ok;
  }
  return false;
}
// Les IA rivales paient la douane quand la grève les vise, ou quand le transporteur mène la course à une victoire.
function aiWatch(state, rng, j) {
  for (const c of rivalsOf(state, j.by)) {
    // Un vertueux guette aussi toute grosse affaire d'une compagnie de l'ombre à mi-chemin de sa victoire.
    const hunt = c.ai?.leaning === 'vertueux' && bestFrac(state, state.companies[j.by]) >= 0.5;
    if (c.human || j.watch || (j.target !== c.id && !hunt && !leadsRace(state, j.by))) continue;
    if (c.cash < watchPrice(j) * BIG.aiCash || aiMisses(state, rng)) continue;
    watchBig(state, c.id, j.id);
  }
}
