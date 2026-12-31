// Piraterie, version simple : votre défense, ceux qui tentent de monter à bord,
// puis un résultat en trois phases (approche, abordage, combat à bord).
import { SHIP_TYPES } from '../data/ships.js';
import { GOODS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { SEQUEL } from '../data/sequels.js';
import { haversineNm } from './routing.js';
import { book, news, changeTrust, shipLog, companyOf, shipById, costStat } from './core.js';
import { HOURS_PER_DAY, inPoly } from './util.js';
import { EQUIPMENT } from '../data/equipment.js';
import { hasCitadel, wired } from './equipment.js';
import * as eco from './economy.js';
import { onRepelled } from './honours.js';
import { skillDefence, crewFight, lookout, repelBounty, FIGHTERS } from './crew.js';
import { money } from './format.js';
import { hourDrawn, nextDraws } from './fate.js';
import { coverage } from './insurance.js';
import { piratesK } from './perks.js';
import { orderK, orderOf, voyageOrder, ORDER } from './order.js';

const D = HOURS_PER_DAY;
//  lon, lat : où se pose le pavillon pirate sur la carte
//  rate     : probabilité d'attaque par jour passé dans la zone
//             (ajustée quand les cercles sont devenus des contours : même exposition moyenne sur l'ensemble des routes)
//  strength : force des assaillants (min, max)
//  poly     : contour [lon, lat] de la zone, là où les attaques ont vraiment lieu ; la carte le dessine lissé
export const PIRACY_ZONES = [
  { id: 'aden', name: 'Golfe d\'Aden et bassin somalien', lon: 55, lat: 9, rate: 0.016, strength: [2, 7], level: 'forte',
    poly: [[43.3, 12.5], [45.0, 12.6], [47.5, 13.4], [50.5, 14.2], [53.5, 15.0], [57.5, 14.5], [61.0, 11.0], [61.5, 5.0], [57.0, -0.5], [49.0, -2.5], [44.5, -2.0], [47.2, 2.5], [50.0, 6.5], [51.9, 10.6], [51.5, 12.0], [48.0, 11.7], [45.0, 11.0], [43.4, 11.3], [42.8, 11.5], [42.9, 12.1]] },
  { id: 'guinee', name: 'Golfe de Guinée', lon: 3.5, lat: 3.5, rate: 0.014, strength: [3, 8], level: 'forte',
    poly: [[-4.5, 4.9], [-1.0, 4.8], [0.2, 5.9], [1.8, 6.1], [3.5, 6.7], [5.0, 5.6], [6.0, 4.1], [7.5, 4.2], [8.8, 4.2], [9.3, 3.5], [9.3, 1.0], [8.8, -1.5], [6.0, -2.5], [2.5, -1.0], [-1.0, 1.0], [-4.5, 2.8]] },
  { id: 'malacca', name: 'Détroits de Malacca et de Singapour', lon: 102, lat: 2.2, rate: 0.0033, strength: [1, 4], level: 'moyenne',
    poly: [[96.6, 6.2], [98.8, 7.0], [100.3, 5.6], [101.0, 4.0], [101.6, 3.0], [102.6, 2.2], [103.6, 1.7], [104.9, 1.7], [104.9, 0.6], [103.4, 0.5], [102.0, 1.0], [100.8, 1.7], [99.6, 2.8], [98.4, 3.8], [97.0, 4.7]] },
  { id: 'sulu', name: 'Mers de Sulu et de Célèbes', lon: 121, lat: 6.5, rate: 0.0064, strength: [2, 5], level: 'moyenne',
    poly: [[119.0, 10.2], [121.6, 9.2], [122.4, 7.3], [124.0, 6.5], [125.3, 5.3], [125.3, 3.0], [123.8, 1.6], [120.8, 1.6], [118.8, 3.0], [118.5, 4.8], [118.9, 6.3], [118.6, 8.4]] },
  // Zones endormies (choix du propriétaire 2026-12-09 : « l'intensité suit la tension, de nouvelles zones apparaissent ») :
  // elles s'éveillent quand l'ordre des mers passe sous wake (celui du jour du départ pour un navire en mer, règle n° 1),
  // ou le temps d'une vague de piraterie (événement « pirates »).
  { id: 'mozambique', name: 'Canal du Mozambique', lon: 41, lat: -17, rate: 0.006, strength: [2, 5], level: 'moyenne', wake: 40,
    poly: [[40.5, -10.5], [44.2, -11.8], [44.6, -16.0], [43.6, -20.5], [42.2, -24.8], [36.0, -25.6], [35.4, -21.5], [37.0, -17.6], [39.8, -15.2]] },
  { id: 'chine_sud', name: 'Mer de Chine méridionale', lon: 111, lat: 8, rate: 0.005, strength: [1, 4], level: 'moyenne', wake: 40,
    poly: [[105.8, 8.2], [109.2, 11.6], [113.0, 12.2], [116.2, 9.2], [114.6, 5.6], [110.2, 3.6], [106.2, 4.6]] },
  { id: 'bengale', name: 'Golfe du Bengale', lon: 89.5, lat: 18, rate: 0.004, strength: [1, 3], level: 'faible', wake: 25,
    poly: [[86.6, 21.0], [89.0, 21.8], [91.8, 21.6], [93.0, 18.2], [92.2, 14.2], [88.0, 14.6], [85.6, 17.2]] },
  { id: 'haiti', name: 'Côtes d\'Haïti', lon: -72.5, lat: 18.6, rate: 0.006, strength: [2, 5], level: 'moyenne', wake: 25,
    poly: [[-75.6, 20.6], [-71.6, 20.9], [-68.6, 19.6], [-68.8, 17.1], [-72.0, 16.8], [-76.0, 17.5], [-77.0, 19.0]] },
  { id: 'venezuela', name: 'Côtes du Venezuela', lon: -66, lat: 11.5, rate: 0.0052, strength: [1, 4], level: 'faible',
    poly: [[-71.6, 12.2], [-68.5, 12.8], [-65.5, 12.4], [-62.5, 11.9], [-61.2, 11.2], [-61.4, 10.2], [-62.8, 10.4], [-64.6, 10.0], [-66.6, 10.4], [-68.4, 10.3], [-69.6, 11.2], [-71.3, 10.9]] },
];
export const zoneById = (id) => PIRACY_ZONES.find((z) => z.id === id);
// Pirates autour d'un port que personne n'a aidé (sim/sequels.js) : un cercle de `radius` milles autour de lui. odds : chance
// d'être attaqué en le traversant une fois, à `knots` nœuds (le taux par jour en est tiré) ; step : les routes y sont relues
// tous les `step` milles (50 ailleurs), il est petit.
export const PORT_PIRATES = { radius: 100, odds: 0.05, knots: 14, step: 10, strength: [1, 4], level: 'moyenne' };
const portZones = new Map();
export function portZone(port) {
  if (!portZones.has(port)) {
    const K = PORT_PIRATES, P = PORTS[port], dy = K.radius / 60, dx = dy / Math.max(0.2, Math.cos((P.lat * Math.PI) / 180));
    portZones.set(port, {
      id: `port:${port}`, port, name: `Au large de ${P.name}`, lon: P.lon, lat: P.lat, strength: K.strength, level: K.level,
      rate: -Math.log(1 - K.odds) * 24 * K.knots / K.radius,
      poly: Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI; return [P.lon + dx * Math.cos(a), P.lat + dy * Math.sin(a)]; }),
    });
  }
  return portZones.get(port);
}
// Les zones où l'on risque une attaque dans ce contexte (piracyNow) : la carte, les noms, la page des dangers.
export const zonesNow = (p = null) => [...(p?.ports || []).map(portZone), ...PIRACY_ZONES.filter((z) => zoneOn(z, p))];
const nearestZone = new Map(); // la zone la plus proche d'un port, à moins de SEQUEL.pirates.near milles (par ses contours)
export function regionZone(port) {
  if (!nearestZone.has(port)) {
    const P = PORTS[port];
    const best = PIRACY_ZONES.map((z) => ({ z, nm: inPoly(P.lon, P.lat, z.poly) ? 0 : Math.min(...z.poly.map(([lon, lat]) => haversineNm(P.lon, P.lat, lon, lat))) })).sort((a, b) => a.nm - b.nm)[0];
    nearestZone.set(port, best.nm <= SEQUEL.pirates.near ? best.z : null);
  }
  return nearestZone.get(port);
}
// Qui attaque, selon sa force : le premier dont la force ne dépasse pas `max`.
export const ATTACKERS = [
  { max: 2.5, name: 'des pirates en skiff' },
  { max: 5, name: 'un commando armé' },
  { max: 99, name: 'une bande lourdement armée, avec un navire-mère' },
];
const attackerName = (s) => ATTACKERS.find((a) => s <= a.max).name;
// Pillage d'un navire à citadelle ($, × racine de la taille) ; sert aussi de base à la prime des assureurs (combattants).
const LOOT = [40000, 140000];
const lootSize = (ship) => Math.sqrt(SHIP_TYPES[ship.type].gt / 5000);

// Tension et événements (choix du propriétaire 2026-12-09). repFrom / repDef : la marine répond plus vite à une compagnie
// respectée, jusqu'à repDef points de défense à l'abordage et au combat à réputation 100 (rien sous repFrom).
// wave : vague de piraterie (événement « pirates ») : une zone × k, ou une zone endormie qui s'éveille (wakeShare), days.
// recession / drought : les deux événements qui poussent aussi les pirates (toutes les zones, ou zones), × k, days.
export const PIRACY = {
  repFrom: 60, repDef: 0.5,
  wave: { k: 2.5, days: [28, 56], wakeShare: 0.4 },
  recession: { k: 1.5, days: 90 },
  drought: { k: 1.5, days: 60, zones: ['aden', 'guinee'] },
  // Une mer ravitaillée par une compagnie de l'ombre (sim/supplies.js) : attaques × k pendant days jours, et sa part des rançons.
  supply: { k: 2.5, days: 45, ransom: 0.2 },
  // Rançon : une part de la valeur du navire et de sa cargaison (ask). Payée, le navire repart en `release` jours ; négociée, `deal` du prix mais `dealDays` jours de captivité.
  ask: { ship: 0.1, cargo: 0.02 }, release: [3, 7], deal: 0.55, dealDays: [30, 60],
};
// Une mer ravitaillée par une compagnie de l'ombre (sim/supplies.js, poussée avec `by`) ou nettoyée par la marine
// (sim/navy.js, state.piracy.quiet : { zone: { until, by } }). Les deux se défont : la dernière venue l'emporte.
export const quietAt = (state, zone) => { const q = state.piracy?.quiet?.[zone]; return q && q.until > state.t ? q : null; };
export const suppliedAt = (state, zone) => (state.piracy?.boosts || []).find((b) => b.by != null && b.until > state.t && b.zones[0] === zone) || null;
// Un port aux pirates (sim/sequels.js) tient à la mer d'à côté : nettoyée, elle l'est aussi.
const portQuiet = (state, port) => { const z = regionZone(port); return !!z && !!quietAt(state, z.id); };
// Le contexte de piraterie du jour : niveau de l'ordre des mers, × par zone, zones endormies réveillées par un événement,
// zones sans aucun pirate (off : nettoyées par la marine ; pour ce navire, celles que sa compagnie ravitaille).
// Un navire le garde du jour de son départ (voyage.pirates, règle n° 1). ship : ce navire, s'il porte un convoi de danger
// (convoyOf) ; la zone de son contrat le guette, même endormie. Une mer ravitaillée monte à b.k, sans s'ajouter à une vague
// déjà là : jamais plus fort que la plus forte des deux.
export function piracyNow(state, ship = null) {
  const k = {}, woke = [], run = convoyOf(ship), off = PIRACY_ZONES.filter((z) => quietAt(state, z.id)).map((z) => z.id);
  if (run) woke.push(run.zone);
  for (const b of state.piracy?.boosts || []) {
    if (b.until <= state.t || b.by != null) continue;
    for (const z of PIRACY_ZONES) {
      if (b.zones && !b.zones.includes(z.id)) continue;
      if (b.wake) { if (z.wake != null && !woke.includes(z.id)) woke.push(z.id); } else k[z.id] = (k[z.id] || 1) * b.k;
    }
  }
  // Une ville que personne n'a aidée (sim/sequels.js) : ses pirates, et au bout de quelques mois ceux de la région.
  const ports = [];
  for (const x of state.sequels?.pirates || []) {
    if (portQuiet(state, x.port)) continue;
    ports.push(x.port);
    const z = x.spread <= state.t ? regionZone(x.port) : null;
    if (z?.wake != null) { if (!woke.includes(z.id)) woke.push(z.id); } else if (z) k[z.id] = (k[z.id] || 1) * SEQUEL.pirates.k;
  }
  for (const b of state.piracy?.boosts || []) {
    if (b.by == null || b.until <= state.t) continue;
    const id = b.zones[0];
    if (b.by === ship?.owner) { off.push(id); continue; } // les pirates épargnent leur fournisseur
    if (PIRACY_ZONES.find((z) => z.id === id).wake != null && !woke.includes(id)) woke.push(id);
    k[id] = Math.max(k[id] || 1, b.k);
  }
  if (ship?.dark?.kind === 'supply') off.push(ship.dark.zone); // le navire qu'ils attendent
  return { v: orderOf(state), k, woke, ports, off };
}
// Convoi de danger à bord (sim/seajobs.js, cargo.special), pas encore attaqué : { zone }, ou null. Les pirates de sa zone
// l'attendent : la chance d'être attaqué est celle de la carte (ORDER.jobs.convoy.odds), quelles que soient la vitesse, la
// jauge du jour et les vagues ; seules comptent la chance de la compagnie (« Corsaire », la chasse des pirates : piratesK). Une
// attaque au plus par convoi : ensuite, la zone redevient ordinaire.
export const convoyOf = (ship) => (ship?.cargo?.special?.kind === 'convoy' && !ship.cargo.special.hit ? ship.cargo.special : null);
const convoyHazard = (company) => -Math.log(1 - ORDER.jobs.convoy.odds) * piratesK(company);
export const convoyOdds = (company) => 1 - Math.exp(-convoyHazard(company));
const pirOf = (state, ship) => ship?.voyage?.pirates ?? piracyNow(state);
// Une zone est-elle active dans ce contexte (sans contexte : seulement les zones de toujours) ?
export const zoneOn = (z, p) => !p?.off?.includes(z.id) && (z.wake == null || (!!p && (p.v < z.wake || p.woke.includes(z.id))));
const zoneK = (z, p) => p?.k?.[z.id] || 1;
// Poussée de piraterie (événements) : zones (null : toutes), × k, jours ; wake : réveille les zones endormies visées.
export function boostPiracy(state, zones, k, days, wake = false) {
  const P = (state.piracy ??= { boosts: [] });
  P.boosts = P.boosts.filter((b) => b.until > state.t);
  const b = { zones, k, until: state.t + days * D, wake };
  P.boosts.push(b);
  return b;
}
// Les pirates de cette mer reçoivent armes et carburant de la compagnie `by` : une seule fournisseuse à la fois, la dernière ;
// la marine partie, si elle était passée.
export function supplySea(state, zone, by, k, days) {
  const P = (state.piracy ??= { boosts: [] });
  if (P.quiet) delete P.quiet[zone];
  P.boosts = P.boosts.filter((b) => b.until > state.t && !(b.by != null && b.zones[0] === zone));
  const b = { zones: [zone], k, until: state.t + days * D, wake: false, by };
  P.boosts.push(b);
  return b;
}
// La marine nettoie cette mer : plus aucun pirate, et la vague qui y courait (événement ou fournisseuse) est finie.
export function quietSea(state, zone, by, days) {
  const P = (state.piracy ??= { boosts: [] });
  P.boosts = P.boosts.filter((b) => b.until > state.t && !(b.zones?.length === 1 && b.zones[0] === zone));
  return ((P.quiet ??= {})[zone] = { until: state.t + days * D, by });
}
// Gardes armés pour un voyage (choix du propriétaire 2026-12-13 : plus d'équipe payée chaque jour, à vie) : cochés à
// l'appareillage, payés au départ `day` $ par jour dans les eaux des pirates (au moins `minDays`), `fight` points au
// combat à bord, débarqués à l'arrivée (voyage.guards). Une route sans pirates n'en embarque pas.
export const GUARDS = { day: 5000, minDays: 3, fight: 4 };
// Jours dans les eaux des pirates d'une route à cette vitesse, et le prix des gardes (null : pas de pirates sur la route).
export function guardQuote(route, speed, p = null) {
  const zones = piracyAlong(route, p);
  if (!zones.length) return null;
  const days = zones.reduce((s, z) => s + z.nm / (24 * speed), 0);
  return { days, price: Math.round(Math.max(GUARDS.minDays, days) * GUARDS.day / 1000) * 1000 };
}
// Le joueur coche (ou décoche) les gardes pour le prochain départ de ce navire (sim/actions.js launch les embarque).
export function setGuards(state, shipId, on) {
  const ship = shipById(state, shipId);
  if (!ship || ship.status === 'sea') return { ok: false, msg: 'Le navire est en mer.' };
  ship.guardsNext = !!on;
  return { ok: true, on: ship.guardsNext };
}

// Défense en plus d'une compagnie respectée (réputation).
export const repDefence = (rep) => PIRACY.repDef * Math.max(0, Math.min(1, ((rep ?? 0) - PIRACY.repFrom) / (100 - PIRACY.repFrom)));

const portZoneAt = (lon, lat, p) => (p?.ports || []).map(portZone).find((z) => Math.abs(lat - z.lat) < 3 && inPoly(lon, lat, z.poly)) || null;
export function piracyZoneAt(lon, lat, p = null) {
  return portZoneAt(lon, lat, p) || PIRACY_ZONES.find((z) => zoneOn(z, p) && inPoly(lon, lat, z.poly)) || null;
}
// Zones traversées par une route, et milles parcourus dans chacune (p : contexte de piraterie, piracyNow).
export function piracyAlong(route, p = null) {
  if (!route?.points) return [];
  const found = new Map(), add = (zone, nm) => found.set(zone.id, { zone, nm: (found.get(zone.id)?.nm || 0) + nm });
  const pts = route.points, near = (p?.ports || []).map(portZone), reach = PORT_PIRATES.radius * 1.1;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const seg = haversineNm(a[0], a[1], b[0], b[1]);
    // Près d'un port aux pirates, des pas plus fins : le segment passe-t-il à portée de l'un d'eux ?
    const fine = near.some((z) => haversineNm(a[0], a[1], z.lon, z.lat) + haversineNm(b[0], b[1], z.lon, z.lat) < seg + 2 * reach);
    const n = Math.max(1, Math.ceil(seg / (fine ? PORT_PIRATES.step : 50)));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, lon = a[0] + (b[0] - a[0]) * t, lat = a[1] + (b[1] - a[1]) * t;
      const z = piracyZoneAt(((lon + 540) % 360) - 180, lat, p);
      if (z) add(z, seg / n);
    }
  }
  return [...found.values()];
}

// Les trois phases : valeur de défense et d'attaque de chacune. guards : des gardes armés à bord pour ce voyage.
// Approche : la vitesse, et les vigies des combattants (sim/crew.js lookout, niveau 2).
function phaseValues(ship, speed, s, rep = 0, guards = false) {
  const crew = crewFight(ship) + repDefence(rep);
  const look = lookout(ship);
  return [
    { id: 'approche', label: 'Approche', def: Math.max(0, (speed - 13) / 2.5) + look, att: s / 3,
      win: look ? 'Les vigies repèrent les embarcations de loin : le navire change de cap et les sème.' : 'Le navire accélère et sème les embarcations.', lose: 'Les embarcations rattrapent le navire.' },
    { id: 'abordage', label: 'Abordage', def: (wired(ship) ? 1.6 : 0) + crew + skillDefence(ship), att: s / 2.2,
      win: 'Barbelés et lances à eau : les échelles retombent à la mer.', lose: 'Les assaillants grimpent à bord.' },
    { id: 'combat', label: 'Combat à bord', def: (guards ? GUARDS.fight : 0) + crew + skillDefence(ship), att: s / 1.6,
      win: guards ? 'Les gardes repoussent les assaillants.' : 'L\'équipage repousse les assaillants.', lose: 'L\'équipage est débordé.' },
  ];
}
const phaseOdds = (p) => Math.max(0.05, Math.min(0.95, 0.2 + 0.18 * (p.def - p.att)));
// Chance de repousser une attaque de force s (affichée avant le départ).
export function repelChance(ship, speed, s, rep = 0, guards = false) {
  let fail = 1;
  for (const p of phaseValues(ship, speed, s, rep, guards)) fail *= 1 - phaseOdds(p);
  return 1 - fail;
}
// Risque d'un voyage : probabilité d'au moins une attaque, et de la repousser.
// company : la compagnie du navire (haut fait « Corsaire » : attaques deux fois moins fréquentes, sim/perks.js).
// ok : × les attaques selon l'ordre des mers (sim/order.js : orderK 'pirates', celui du jour du départ).
// p : contexte de piraterie (piracyNow : zones réveillées, vagues) ; la réputation de la compagnie aide à repousser.
// guards : avec des gardes armés pour ce voyage (GUARDS).
export function piracyRisk(ship, route, speed, company = null, ok = 1, p = null, guards = false) {
  const zones = piracyAlong(route, p), run = convoyOf(ship);
  if (!zones.length) return null;
  let noAttack = 1, worst = null;
  for (const { zone, nm } of zones) {
    const days = nm / (24 * speed);
    noAttack *= Math.exp(-(zone.id === run?.zone ? convoyHazard(company) : zone.rate * zoneK(zone, p) * piratesK(company) * ok * days));
    if (!worst || zone.strength[1] > worst.strength[1]) worst = zone;
  }
  const mid = (worst.strength[0] + worst.strength[1]) / 2;
  const rep = company?.reputation ?? 0;
  return { zones, attack: 1 - noAttack, repel: repelChance(ship, speed, mid, rep, guards), repelWorst: repelChance(ship, speed, worst.strength[1], rep, guards), worst };
}

// L'abordage lui-même : la force des pirates, puis les trois phases jusqu'à la première réussie. phases : ce que l'écran en montre.
export function boarding(R, ship, speed, zone, rep = 0, guards = false) {
  const s = Math.round(R.range(zone.strength[0], zone.strength[1]) * 10) / 10, phases = [];
  let repelled = false;
  for (const p of phaseValues(ship, speed, s, rep, guards)) {
    const ok = R.chance(phaseOdds(p));
    phases.push({ label: p.label, def: Math.round(p.def * 10) / 10, att: Math.round(p.att * 10) / 10, ok, text: ok ? p.win : p.lose });
    if (ok) { repelled = true; break; }
  }
  return { s, phases, repelled };
}
// Une heure de mer : une attaque survient-elle ? Renvoie le rapport de combat. step : les milles de cette heure (un convoi de
// danger répartit son risque sur les milles de sa zone, voyage.convoyNm, posés au départ).
export function piracyHour(state, rng, ship, pos, step = 0) {
  const P = pirOf(state, ship);
  const z = piracyZoneAt(pos.lon, pos.lat, P);
  if (!z) return null;
  const company = companyOf(state, ship);
  if (suppliedAt(state, z.id)?.by === ship.owner) return null; // ses propres pirates, même pour un navire déjà en mer
  // « Corsaire » : deux fois moins souvent ; l'ordre des mers et les vagues du jour du départ multiplient (sim/order.js).
  const convoy = convoyOf(ship)?.zone === z.id && ship.voyage?.convoyNm > 0;
  if (!hourDrawn(rng, ship, 'pirates', convoy ? 1 - Math.exp(-convoyHazard(company) * step / ship.voyage.convoyNm)
    : (z.rate * zoneK(z, P) * piratesK(company) * orderK(state, 'pirates', voyageOrder(state, ship))) / D)) return null;
  if (convoy) ship.cargo.special.hit = true;
  const guards = !!ship.voyage?.guards;
  const { s, phases, repelled } = boarding(nextDraws(rng, ship, 'pirates'), ship, ship.voyage?.speed || SHIP_TYPES[ship.type].speed, z, company?.reputation, guards);
  const equipment = (ship.equipment || []).filter((id) => EQUIPMENT[id].defence || EQUIPMENT[id].citadel).map((id) => EQUIPMENT[id].icon + ' ' + EQUIPMENT[id].name);
  if (lookout(ship)) equipment.push('🔭 Vigies de vos combattants');
  if (guards) equipment.push('🪖 Gardes armés pour ce voyage');
  const report = { zone: z.name, attackers: attackerName(s), strength: s, phases, equipment };
  const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
  st.piracy = st.piracy || { attacks: 0, repelled: 0, looted: 0, hijacked: 0 };
  st.piracy.attacks++;
  if (repelled) {
    st.piracy.repelled++;
    if (!convoy) onRepelled(companyOf(state, ship)); // une attaque de convoi ne compte pas pour « Corsaire » : un haut fait relève la jauge qui ouvre les convois
    report.outcome = 'repelled';
    shipLog(state, ship, `Attaque de pirates repoussée (${z.name})`);
    // Combattants au niveau 3 : les assureurs versent une part de ce qu'un pillage leur aurait coûté (jamais tout),
    // seulement si le navire est assuré (formule avec la coque, en état de naviguer au départ : choix du propriétaire).
    const insured = coverage(company, ship.voyage?.startCond ?? ship.condition).hull > 0;
    if (repelBounty(ship) && !insured) report.noBounty = true;
    if (repelBounty(ship) && insured) {
      const reward = Math.round(FIGHTERS.reward * rng.range(LOOT[0], LOOT[1]) * lootSize(ship) / 1000) * 1000;
      book(state, company, reward, 'sinistres', ship);
      report.reward = reward;
      shipLog(state, ship, `Prime des assureurs pour l'attaque repoussée : ${money(reward)}`);
    }
    return report;
  }
  if (hasCitadel(ship)) {
    // L'équipage s'enferme : les pirates pillent ce qu'ils peuvent et repartent.
    st.piracy.looted++;
    const loot = Math.round(rng.range(LOOT[0], LOOT[1]) * lootSize(ship) / 1000) * 1000;
    book(state, company, -loot, 'sinistres', ship);
    let stolen = 0;
    if (ship.cargo && ['divers', 'conteneurs', 'frigo', 'vehicules'].includes(ship.cargo.hold)) {
      stolen = rng.range(0.03, 0.12);
      const d = ship.cargo.damage || 0;
      ship.cargo.damage = Math.min(0.9, d + stolen * (1 - d));
    }
    ship.voyage.stalledUntil = state.t + rng.int(12, 36);
    report.outcome = 'looted';
    report.loss = loot;
    report.stolen = stolen;
    shipLog(state, ship, `Pillé par des pirates, équipage réfugié dans la citadelle`);
    return report;
  }
  // Navire détourné : rançon à payer (ou à négocier, pour un joueur).
  st.piracy.hijacked++;
  const ransom = ransomFor(state, ship);
  ship.voyage.stalledUntil = state.t + D; // retenu jusqu'au paiement : sim/game.js sailHour repousse chaque heure
  ship.hijacked = { ransom, t: state.t, zone: z.name, by: suppliedAt(state, z.id)?.by ?? null }; // by : la compagnie qui ravitaille ces pirates touche sa part de la rançon
  changeTrust(company, -3, 'navires détournés');
  report.outcome = 'hijacked';
  report.ransom = ransom;
  news(state, `Le ${ship.name} (${company.name}) a été détourné par des pirates (${z.name}). Ils réclament ${money(ransom)}.`, { company: company.id, kind: 'disaster' });
  shipLog(state, ship, `Détourné par des pirates (${z.name})`);
  if (!company.human) resolveHijack(state, rng, ship.id, 'payer');
  return report;
}

// La rançon demandée pour ce navire et sa cargaison ; ce que coûte en moyenne un abordage que l'équipage n'a pas repoussé : la
// rançon, ou un pillage avec la protection anti-pirates. Lues aussi avant de signer un convoi de danger (sim/seajobs.js).
export function ransomFor(state, ship) {
  const cargoValue = ship.cargo ? ship.cargo.qty * GOODS[ship.cargo.good].price : 0;
  return Math.round(Math.max(150000, Math.min(9e6, eco.shipValue(state, ship) * PIRACY.ask.ship + cargoValue * PIRACY.ask.cargo)) / 10000) * 10000;
}
export const boardedCost = (state, ship) => (hasCitadel(ship) ? Math.round((LOOT[0] + LOOT[1]) / 2 * lootSize(ship) / 1000) * 1000 : ransomFor(state, ship));

// La part de la rançon pour la compagnie qui ravitaille ces pirates (sim/supplies.js).
function ransomShare(state, ship, h, pay) {
  const boss = h.by != null ? state.companies[h.by] : null;
  if (!boss || boss.bankrupt || boss.id === ship.owner) return;
  const share = Math.round((pay * PIRACY.supply.ransom) / 1000) * 1000;
  book(state, boss, share, 'discret');
  if (boss.human) (state.queuedNotes ??= []).push({ kind: 'favour', company: boss.id, amount: share, text: `Une rançon versée (${h.zone}) : vos pirates vous envoient votre part, ${money(share)}.` });
}
// Rançon : 'payer' (libéré en quelques jours) ou 'negocier' (PIRACY.deal du prix, mais un à deux mois de captivité).
export const dealPrice = (ransom) => Math.round((ransom * PIRACY.deal) / 10000) * 10000;
export function resolveHijack(state, rng, shipId, choice) {
  const ship = shipById(state, shipId);
  if (!ship?.hijacked) return { ok: false, msg: 'Aucun navire retenu.' };
  const company = companyOf(state, ship);
  const h = ship.hijacked;
  const pay = choice === 'negocier' ? dealPrice(h.ransom) : h.ransom;
  const days = choice === 'negocier' ? rng.int(...PIRACY.dealDays) : rng.int(...PIRACY.release);
  book(state, company, -pay, 'sinistres', ship);
  costStat(state, 'rancons', pay);
  ransomShare(state, ship, h, pay);
  ship.voyage.stalledUntil = state.t + days * D;
  ship.hijacked = null;
  if (choice === 'negocier') changeTrust(company, -3, 'navires détournés');
  shipLog(state, ship, `Rançon versée (${money(pay)}), libération dans ${days} jours`);
  ship.voyage.released = { zone: h.zone, t0: h.t }; // la libération sera annoncée dans les nouvelles (game.js)
  return { ok: true, pay, days };
}
