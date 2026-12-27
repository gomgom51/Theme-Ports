// Conseils d'équipage, au port (pompe et onglet Chantier, ui/intel.js), dès le niveau 1 de la spécialité :
// - les mécaniciens experts disent si le plein vaut le coup ici, face au prix attendu à destination (ou dans les
//   ports à portée quand aucune destination n'est choisie) ;
// - les spécialistes de l'entretien disent si réparer ici vaut le coup, et où réparer au mieux (détour payé),
//   y compris quand le port n'a pas de chantier.
// Prix attendus comme quoteTradeAt : les écarts du cours mondial et du port s'estompent pendant le trajet.
// Règle n° 1 : jamais d'aller réparer plus loin si le navire arriverait sous le seuil de l'assurance, ou sous celui des
// inspections avec une avarie qui le ferait immobiliser (🏛, sim/defects.js holdingDefects).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import * as eco from './economy.js';
import { rank, wearAvg } from './crew.js';
import { legEstimate } from './intel.js';
import { underWarranty, isElectric, isSail, tankOf } from './tech.js';
import { SEAWORTHY } from './insurance.js';
import { inspectionThreshold, holdSerious } from './incidents.js';
import { holdingDefects, idsToReach } from './defects.js';
import { DEFECT } from '../data/defects.js';

export const ADVICE = {
  reachDays: 20,                  // « à portée » : les ports à moins de 20 jours de mer
  trendDays: 30, trendStep: 0.02, // tendance des prix (fuel, chantiers) sur un mois
  yardBetter: 0.10,               // « mieux ailleurs » : un chantier au moins 10 % moins cher, détour payé
  yards: 3,                       // chantiers proposés
};

// Le premier état du carnet (100 − 3 k) au moins égal à c.
const stepUp = (c) => 100 - DEFECT.pts[0] * Math.max(0, Math.floor((100 - c) / DEFECT.pts[0]));
const trendOf = (d) => (d > ADVICE.trendStep ? 'up' : d < -ADVICE.trendStep ? 'down' : 'flat');
// Ports à portée du navire depuis ici, chacun avec son trajet (legEstimate).
function nearPorts(state, ctx, ship, keep = () => true) {
  const out = [];
  for (const p of PORT_IDS) {
    if (p === ship.port || !keep(p)) continue;
    const leg = legEstimate(state, ctx, ship, ship.port, p);
    if (leg && leg.seaDays <= ADVICE.reachDays) out.push({ port: p, leg });
  }
  return out;
}

// ---------- Carburant (mécaniciens experts) ----------
// { grade 1–5 (5 : très bon plein ici), gap (> 0 : moins cher ici), to (destination comparée, ou null : ports à
//   portée), full (soutes pleines), trend }. Null sans la spécialité, ou pour un navire électrique (l'électricité suit
//   le fuel en bien plus calme ; un port sans borne est déjà signalé au départ).
export function fuelAdvice(state, ctx, ship, dest = null) {
  if (!rank(ship, 'mecanique') || ship.status !== 'port' || isElectric(ship) || isSail(ship)) return null;
  let ref = null, to = null;
  if (dest && dest !== ship.port) {
    const leg = legEstimate(state, ctx, ship, ship.port, dest);
    if (leg) { ref = eco.fuelPriceAt(state, dest, leg.seaDays); to = dest; }
  }
  if (ref == null) {
    const prices = nearPorts(state, ctx, ship).map((n) => eco.fuelPriceAt(state, n.port, n.leg.seaDays)).sort((a, b) => a - b);
    if (!prices.length) return null;
    ref = prices[Math.floor(prices.length / 2)];
  }
  const gap = eco.fuelGap(state, ship.port, ref);
  const [s1, s2] = eco.FUEL_STEPS;
  const grade = gap >= s2 ? 5 : gap >= s1 ? 4 : gap > -s1 ? 3 : gap > -s2 ? 2 : 1;
  const trend = trendOf(eco.worldFuelAt(state, ADVICE.trendDays) / eco.worldFuelPrice(state) - 1);
  return { grade, gap, to, full: ship.fuel >= tankOf(ship) - 1, trend };
}

// ---------- Réparations (spécialistes de l'entretien) ----------
function yardIndexAt(state, days) {
  const m = state.market;
  const acier = Math.exp(Math.log(m.world.acier) * Math.exp(-days / 180));
  return (0.65 + 0.35 * acier) * (1 + (m.repairLoad - 1) * Math.exp(-days / 60));
}

// Toutes les avaries que le chantier du port p sait traiter (sim/defects.js : un petit chantier ne touche pas à la
// coque), en y arrivant dans seaDays jours : prix des chantiers à l'arrivée ; les jours au chantier comptent (frais
// fixes), un grand chantier va plus vite.
function yardQuote(state, ship, p, seaDays, fixedDay) {
  const rc = eco.repairCost(state, ship, p, 100);
  if (!rc || rc.points < 1) return null;
  const cost = rc.cost * yardIndexAt(state, seaDays) / eco.repairIndex(state);
  return { to: rc.to, points: rc.points, total: cost + fixedDay * rc.hours / 24 };
}

// Null sans la spécialité ou en bon état (97 % et plus) ; { warranty } sous garantie ; sinon
// { grade 1–5 (prix du chantier d'ici face au moins cher à portée, détour payé) | null (pas de chantier ici), size,
//   yards [{ port, size, to, cost, saving | null, detourDays, onWay, safe }], urgent { port, ids, upTo, why } (réparer ces
//   avaries ici d'abord : why 'insurance', sinon il arrive sous l'assurance ; 'hold', sinon immobilisé s'il est inspecté),
//   trend, dest (destination comparée) }.
export function repairAdvice(state, ctx, ship, dest = null) {
  if (!rank(ship, 'entretien') || ship.status !== 'port') return null;
  if (underWarranty(state, ship)) return { warranty: ship.warrantyUntil };
  if (ship.condition >= 97) return null;
  const here = ship.port, size = PORTS[here].repair;
  const age = eco.ageYears(state, ship), wearDay = eco.wearPerHour(age) * wearAvg(ship) * 24;
  const inspLine = inspectionThreshold(age);
  const holding = holdingDefects(ship, holdSerious(state));
  const fixedDay = eco.fixedDayCost(SHIP_TYPES[ship.type], state.companies[ship.owner].flag, 'active', age, ship.crew);
  const local = size ? yardQuote(state, ship, here, 0, fixedDay) : null;
  const base = dest && dest !== here ? legEstimate(state, ctx, ship, here, dest) : null;
  const cands = [];
  for (const { port: p, leg: a } of nearPorts(state, ctx, ship, (p) => PORTS[p].repair > 0)) {
    // Avec une destination : le détour (aller au chantier puis à destination, moins le trajet direct) ; sans : le trajet.
    let detour = a.cost, days = a.days;
    if (base) {
      const b = legEstimate(state, ctx, ship, p, dest);
      if (!b) continue;
      detour = a.cost + b.cost - base.cost; days = a.days + b.days - base.days;
    }
    const q = yardQuote(state, ship, p, a.seaDays, fixedDay);
    if (!q) continue;
    const cost = q.total + Math.max(0, detour);
    cands.push({ port: p, size: PORTS[p].repair, to: q.to, points: q.points, seaDays: a.seaDays, cost, perPoint: cost / q.points,
      detourDays: Math.max(0, days), onWay: !!base && days < 0.5 });
  }
  cands.sort((x, y) => x.perPoint - y.perPoint);
  // Arrivée sans risque majeur : assuré, et au-dessus des inspections ou sans avarie qui fait immobiliser.
  const arrives = (cond, seaDays, held) => cond - wearDay * seaDays >= SEAWORTHY && (cond - wearDay * seaDays >= inspLine || !held);
  // L'état presse : la prochaine escale (destination choisie, sinon le chantier le moins cher) se ferait sous l'assurance,
  // ou sous les inspections avec une avarie 🏛 : les avaries à réparer ici d'abord.
  let urgent = null;
  if (local) {
    const next = base ? { port: dest, seaDays: base.seaDays } : cands[0] || null;
    const after = next ? ship.condition - wearDay * next.seaDays : 100;
    if (next && !arrives(ship.condition, next.seaDays, holding.length)) {
      const ids = new Set(after < inspLine ? holding.map((e) => e.id) : []);
      const insured = after >= SEAWORTHY;
      if (!insured) for (const id of idsToReach(ship, here, stepUp(Math.ceil(SEAWORTHY + wearDay * next.seaDays) + 1))) ids.add(id);
      const q = eco.repairCost(state, ship, here, 100, [...ids]);
      if (q.jobs.length) urgent = { port: next.port, ids: q.ids, upTo: q.to, why: insured ? 'hold' : 'insurance' };
    }
  }
  // Où réparer au mieux : les chantiers où l'on arrive sans risque majeur (après la remise en état pressante, s'il y en
  // a une), au moins ADVICE.yardBetter moins chers qu'ici. Sans chantier ici, un chantier risqué reste signalé.
  const from = urgent ? urgent.upTo : ship.condition;
  const held = holding.filter((e) => !urgent?.ids.includes(e.id)).length;
  const safe = cands.filter((y) => arrives(from, y.seaDays, held)).map((y) => ({ ...y, safe: true }));
  const pool = local ? safe : [...safe, ...cands.filter((y) => !arrives(from, y.seaDays, held)).map((y) => ({ ...y, safe: false }))];
  const ref = local ? local.total / local.points : null;
  const yards = pool
    .filter((y) => ref == null || y.perPoint < ref * (1 - ADVICE.yardBetter))
    .slice(0, ADVICE.yards)
    .map((y) => ({ ...y, saving: ref == null ? null : (ref - y.perPoint) * y.points }));
  let grade = null;
  if (local) {
    const r = cands[0] ? ref / cands[0].perPoint - 1 : -1;
    grade = r <= 0 ? 5 : r < ADVICE.yardBetter ? 4 : r < 0.25 ? 2 : 1;
  }
  const trend = trendOf(yardIndexAt(state, ADVICE.trendDays) / eco.repairIndex(state) - 1);
  return { grade, size, yards, urgent, trend, dest: base ? dest : null };
}
