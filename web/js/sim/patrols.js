// Forces de l'ordre en mer : garde-côtes des pays qui appliquent les sanctions et
// patrouilles anti-drogue des Caraïbes. Elles ne s'intéressent qu'aux navires qui
// cachent un colis : repérage (fuir ?), fouille (le trouver ?), puis le résultat.
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { ENFORCING } from '../data/sanctions.js';
import { SHIP_TYPES } from '../data/ships.js';
import { haversineNm } from './routing.js';
import { book, news, changeVirtue, shipLog, companyOf } from './core.js';
import { HOURS_PER_DAY } from './util.js';
import { equipMod, hasEquip } from './equipment.js';
import { firstCatch, seizureFine, seizureVirtue, concealFactor, parcelTrace } from './shady.js';
import { hushUp } from './cover.js';
import { onStain } from './honours.js';
import { hourDrawn, nextDraws } from './fate.js';
import { money } from './format.js';

const D = HOURS_PER_DAY;
// Eaux surveillées : 200 milles autour des ports des pays qui appliquent les sanctions,
// et la grande zone de patrouille anti-drogue des Caraïbes.
const COAST_R = 200;
export const PATROLS = [
  ...PORT_IDS.filter((p) => ENFORCING.has(PORTS[p].flag)).map((p) => ({ id: p, name: `garde-côtes (${FLAGS[PORTS[p].flag].name})`, lon: PORTS[p].lon, lat: PORTS[p].lat, r: COAST_R, rate: 0.12 })),
  { id: 'caraibes', name: 'patrouilles anti-drogue des Caraïbes', lon: -74, lat: 14.5, r: 650, rate: 0.18 },
];
export function patrolAt(lon, lat) {
  let best = null;
  for (const z of PATROLS) if (haversineNm(lon, lat, z.lon, z.lat) <= z.r && (!best || z.rate > best.rate)) best = z;
  return best;
}
// Milles parcourus en eaux surveillées le long d'une route.
export function patrolsAlong(route) {
  if (!route?.points) return [];
  const found = new Map();
  const pts = route.points;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const seg = haversineNm(a[0], a[1], b[0], b[1]);
    const n = Math.max(1, Math.ceil(seg / 50));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, lon = a[0] + (b[0] - a[0]) * t, lat = a[1] + (b[1] - a[1]) * t;
      const z = patrolAt(((lon + 540) % 360) - 180, lat);
      if (z) found.set(z.name, { zone: z, nm: (found.get(z.name)?.nm || 0) + seg / n });
    }
  }
  return [...found.values()];
}
// Les deux phases : échapper au contrôle, puis résister à la fouille. Ce qui cache un colis au port le cache en mer (concealFactor :
// coque, équipage, cachettes et, depuis le 2027-01-01, le savoir-faire des Contrebandiers), sauf le cran du méfait « Le passeur ».
function phases(ship, speed) {
  const evade = Math.max(0.05, Math.min(0.8, 0.12 + Math.max(0, speed - 14) * 0.05 + (hasEquip(ship, 'brouilleur') ? 0.2 : 0)));
  const hidden = Math.max(0.05, Math.min(0.9, 1 - 0.75 * concealFactor(ship)));
  return { evade, hidden };
}
// Risque d'un voyage avec un colis à bord (affiché avant le départ).
export function patrolRisk(ship, route, speed) {
  if (!ship.contraband) return null;
  const zones = patrolsAlong(route);
  if (!zones.length) return null;
  let none = 1;
  for (const { zone, nm } of zones) none *= Math.exp(-zone.rate * equipMod(ship, 'sanction') * (nm / (24 * speed)));
  const p = phases(ship, speed);
  const intercept = 1 - none;
  return { zones, intercept, ...p, caught: intercept * (1 - p.evade) * (1 - p.hidden) };
}
// Le contrôle lui-même : le navire échappe à la vedette, sinon la fouille ne trouve rien, sinon le colis est pris.
export function patrolSearch(R, ship, speed) {
  const p = phases(ship, speed), evaded = R.chance(p.evade);
  return { evaded, hidden: evaded || R.chance(p.hidden) };
}
export function patrolHour(state, rng, ship, pos) {
  if (!ship.contraband) return null;
  const z = patrolAt(pos.lon, pos.lat);
  if (!z || !hourDrawn(rng, ship, 'patrol', (z.rate * equipMod(ship, 'sanction')) / D)) return null;
  const speed = ship.voyage?.speed || SHIP_TYPES[ship.type].speed;
  const steps = [], { evaded, hidden } = patrolSearch(nextDraws(rng, ship, 'patrol'), ship, speed);
  steps.push({ label: 'Repérage', ok: evaded, text: evaded ? 'Le navire file sans répondre aux appels et se perd dans le trafic.' : 'Une vedette rattrape le navire et monte à bord.' });
  const report = { zone: z.name, phases: steps, outcome: 'evaded', offer: parcelTrace(ship.contraband) }; // offer : le colis du film
  if (evaded) { shipLog(state, ship, `Contrôle des ${z.name} évité`); return report; }
  steps.push({ label: 'Fouille', ok: hidden, text: hidden ? 'Les agents fouillent les cales sans rien trouver.' : 'Les agents trouvent le colis.' });
  if (hidden) { report.outcome = 'searched'; shipLog(state, ship, `Fouillé par les ${z.name} : rien trouvé`); return report; }
  // Colis trouvé : saisie, amende, navire dérouté et retenu.
  const company = companyOf(state, ship), cb = ship.contraband;
  const first = firstCatch(state, company), fine = seizureFine(cb.pay, first), virtue = seizureVirtue(first);
  ship.contraband = null;
  if (hushUp(state, company, ship, { from: cb.from, zone: z.name, bill: fine, virtue, offer: cb })) return null; // la première prise : la Mafia l'étouffe, la route continue (sim/cover.js)
  company.parcelCaught = state.t;
  const days = rng.int(10, 25);
  book(state, company, -fine, 'sinistres', ship);
  onStain(state, company); // comme le même colis trouvé au port (sim/shady.js applySeizure)
  changeVirtue(company, -virtue, 'contrebande');
  ship.voyage.stalledUntil = state.t + days * D;
  report.outcome = 'seized';
  report.fine = fine;
  report.days = days;
  news(state, `Les ${z.name} saisissent un colis de contrebande à bord du ${ship.name} (${company.name}) : amende de ${money(fine)}, navire retenu ${days} jours.`, { company: company.id, kind: 'disaster' });
  shipLog(state, ship, `Colis saisi par les ${z.name}`);
  return report;
}
