// Carnet d'avaries (data/defects.js ; choix du propriétaire, 2026-12-19) : les règles. Module presque feuille : il ne
// lit que les données, l'équipage et les mers, pour que l'économie, la vitesse (sim/tech.js), la consommation
// (sim/equipment.js) et les incidents l'appellent sans boucle d'imports.
// ship.defects : [{ id, s, t }] (s : 0 mineure, 1 grave ; t : heure où elle est apparue ou s'est aggravée).
// ship.wear : points d'usure de chaque partie depuis sa dernière avarie (DEFECT.wearStep en fait une nouvelle).
// ship.condition : 100 − les points du carnet, recalculé à chaque changement (syncCondition) ; tout ce qui lit l'état
// (inspections, assurance, tempêtes, cote du navire) continue de le lire.
import { DEFECTS, DEFECT_IDS, DEFECT, PARTS, PART_IDS, YARD_PARTS } from '../data/defects.js';
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { HOURS_PER_DAY } from './util.js';
import { seaOf } from './regions.js';
import { fastRepair, FAST_REPAIR_HOURS } from './crew.js';

const D = HOURS_PER_DAY;
// Tarif d'un chantier selon sa taille (1 petit, 2 moyen, 3 grand), et ce que coûte un point d'état à remettre.
export const REPAIR_FACTOR = [0, 1.25, 1.0, 0.85];
export const pointCost = (T, depth) => T.price * 1e6 * 0.0011 * depth;

// ---------- Le carnet ----------
const listOf = (ship) => ship?.defects || [];
export const fxOf = (e) => DEFECTS[e.id].fx[e.s] || DEFECTS[e.id].fx[0];
// Son nom : aggravée, rapiécée (une avarie née grave, redevenue mineure), ou le nom de base.
export const defectName = (e) => (e.s ? DEFECTS[e.id].worse : DEFECTS[e.id].born && DEFECTS[e.id].patched) || DEFECTS[e.id].name;
export const conditionOf = (list) => Math.max(0, 100 - list.reduce((a, e) => a + DEFECT.pts[e.s], 0));
export function syncCondition(ship) { ship.condition = conditionOf(ship.defects); }
const fits = (T, id) => !DEFECTS[id].who || DEFECTS[id].who(T);
export const partOf = (e) => DEFECTS[e.id].part;
const has = (ship, id) => !!ship.equipment?.includes(id);

// Effets du carnet. odds : × la fréquence d'un incident ; newKind : poids d'un incident qui n'existe que par une
// avarie (gîte, black-out), 0 sans elle.
export function defectOdds(ship, kind, list = listOf(ship)) {
  let m = 1;
  for (const e of list) { const k = fxOf(e).odds?.[kind]; if (k != null) m *= k; }
  return m;
}
export function newKindOdds(ship, kind, list = listOf(ship)) {
  let m = 0;
  for (const e of list) { const k = fxOf(e).odds?.[kind]; if (k != null) m = (m || 1) * k; }
  return m;
}
const sumFx = (ship, key) => listOf(ship).reduce((a, e) => a + (fxOf(e)[key] || 0), 0);
// Consommation × (carène sale, injecteurs, hélice ébréchée) ; vitesse × (nœuds perdus, sur la vitesse de service).
export const defectBurn = (ship) => 1 + sumFx(ship, 'fuel');
export const lostKnots = (ship) => sumFx(ship, 'knots');
export const defectSpeed = (ship) => (ship?.defects?.length ? Math.max(0.5, 1 - lostKnots(ship) / SHIP_TYPES[ship.type].speed) : 1);
// Chargement et déchargement plus longs (grues grippées, pompes de cargaison usées).
export const handlingK = (ship, what) => 1 + sumFx(ship, what === 'chargement' ? 'load' : 'unload');
export const virtueHit = (ship) => sumFx(ship, 'virtue');
// Les avaries qui coûtent de la vertu à chaque escale dans un port soucieux de son image (« Coque rouillée à vue ») : celles
// qu'un dirigeant fait réparer dès qu'un chantier du port le peut (sim/brains : mustFix, base.js fixNow).
export const imageDefects = (ship) => listOf(ship).filter((e) => (fxOf(e).virtue || 0) < 0).map((e) => e.id);
// Chance d'un incident au port (démarrage raté au départ, amarre qui casse à l'arrivée).
export function portOdds(ship, key) {
  let none = 1;
  for (const e of listOf(ship)) none *= 1 - (fxOf(e)[key] || 0);
  return 1 - none;
}
// Avaries qui feraient immobiliser le navire s'il est inspecté : 🏛, et les graves sous la mesure du conseil
// « Inspections dans tous les ports » (choix du propriétaire, 2026-12-19).
export const holdingDefects = (ship, strict = false) => listOf(ship).filter((e) => DEFECTS[e.id].legal || (strict && e.s === 1));

// ---------- Usure et dégâts ----------
// Une nouvelle avarie dans une partie : une absente tirée à l'usure (poids w), sinon une mineure qui s'aggrave.
// icy : dans les glaces, la coque d'un navire sans coque de classe glace peut y laisser sa quille.
function newDefect(ship, part, rng, t, icy = false) {
  const T = SHIP_TYPES[ship.type], list = ship.defects;
  const present = new Set(list.map((e) => e.id));
  if (icy && part === 'coque' && !has(ship, 'glace') && !present.has('quille') && rng.chance(0.3)) return push(ship, 'quille', 1, t);
  const inPart = list.filter((e) => partOf(e) === part).length;
  const free = DEFECT_IDS.filter((id) => DEFECTS[id].part === part && DEFECTS[id].w > 0 && !present.has(id) && fits(T, id) && inPart >= (DEFECTS[id].minRest || 0));
  if (free.length) return push(ship, rng.weighted(free.map((id) => [id, DEFECTS[id].w])), 0, t);
  const minor = list.filter((e) => partOf(e) === part && e.s === 0 && DEFECTS[e.id].worse).sort((a, b) => a.t - b.t)[0];
  if (minor) { minor.s = 1; minor.t = t; return minor; }
  return null;
}
function push(ship, id, s, t) { const e = { id, s, t }; ship.defects.push(e); return e; }
// L'usure d'une partie (points d'état) : une avarie à chaque DEFECT.wearStep points. Les nouvelles avaries.
export function wearPart(ship, part, points, rng, t, icy = false) {
  const w = ship.wear;
  w[part] += points;
  const out = [];
  while (w[part] >= DEFECT.wearStep) {
    w[part] -= DEFECT.wearStep;
    const e = newDefect(ship, part, rng, t, icy);
    if (!e) { w[part] = 0; break; } // tout est déjà grave dans cette partie
    out.push(e);
  }
  if (out.length) syncCondition(ship);
  return out;
}
// Dégâts d'un incident : `points` d'état (arrondis au tirage par crans de DEFECT.pts[0]) dans une partie, en commençant
// par l'avarie `prefer` (ajoutée, ou aggravée si elle est déjà là). Les avaries touchées.
export function damage(ship, part, points, rng, t, prefer = null) {
  const step = DEFECT.pts[0];
  let units = Math.floor(points / step);
  if (rng.chance(points / step - units)) units++;
  const out = [];
  if (prefer && units > 0 && fits(SHIP_TYPES[ship.type], prefer)) {
    const e = ship.defects.find((x) => x.id === prefer);
    if (!e) { const b = DEFECTS[prefer].born ? 1 : 0; out.push(push(ship, prefer, b, t)); units -= b + 1; }
    else if (e.s === 0 && DEFECTS[prefer].worse) { e.s = 1; e.t = t; out.push(e); units--; }
  }
  for (; units > 0; units--) {
    const e = newDefect(ship, part, rng, t);
    if (!e) break;
    out.push(e);
  }
  if (out.length) syncCondition(ship);
  return out;
}
// Mineures laissées DEFECT.worsenDays jours : elles deviennent graves. Les avaries aggravées.
export function worsenDue(ship, t) {
  const out = [];
  for (const e of listOf(ship)) if (e.s === 0 && DEFECTS[e.id].worse && t - e.t >= DEFECT.worsenDays * D) { e.s = 1; e.t = t; out.push(e); }
  if (out.length) syncCondition(ship);
  return out;
}
// Jours avant qu'une mineure s'aggrave (null : elle ne s'aggrave pas).
export const daysToWorse = (e, t) => (e.s === 0 && DEFECTS[e.id].worse ? Math.max(0, DEFECT.worsenDays - (t - e.t) / D) : null);
// Celles qui s'aggravent dans les DEFECT.warnDays jours (l'alerte, règle 1).
export const worseningSoon = (ship, t) => listOf(ship).filter((e) => { const d = daysToWorse(e, t); return d != null && d <= DEFECT.warnDays; });

// Les réparations de bord, une fois par jour : l'atelier de bord, en mer, une mineure des machines tous les
// DEFECT.atelierDays jours ; les spécialistes de l'entretien au niveau 3 (`crewFix`), en mer ou au port, une mineure du
// pont tous les DEFECT.crewDays jours, les 🏛 d'abord ; les nanomachines une mineure tous les DEFECT.nanoDays jours,
// tant que l'état est sous leur plafond `nanoMax` (sim/tech.js selfRepairMax). Les réparations faites [{ e, by }].
export function onboardFix(ship, t, atSea, nanoMax, crewFix = false) {
  const day = Math.floor(t / D) + ship.id, out = [];
  const minors = (part) => listOf(ship).filter((e) => e.s === 0 && (!part || partOf(e) === part));
  const fix = (e, by) => { if (!e) return; ship.defects.splice(ship.defects.indexOf(e), 1); out.push({ e, by }); };
  if (atSea && has(ship, 'atelier') && day % DEFECT.atelierDays === 0) fix(minors('machines').sort((a, b) => a.t - b.t)[0], 'atelier');
  if (crewFix && day % DEFECT.crewDays === 0) fix(byUrgency(minors('pont'))[0], 'equipage');
  if (nanoMax != null && ship.condition < nanoMax && day % DEFECT.nanoDays === 0) fix(minors(null).sort((a, b) => a.t - b.t)[0], 'nanos');
  if (out.length) syncCondition(ship);
  return out;
}

// ---------- Chantiers ----------
export const yardLevel = (port) => PORTS[port]?.repair || 0;
// Spécialité de chaque chantier (−(1 − DEFECT.specialty) sur cette partie) : la coque aux grands chantiers ; les petits
// et moyens alternent machines et pont dans chaque mer (par ordre des ports), pour que chaque mer ait les deux.
const SPECIALTY = (() => {
  const out = {}, bySea = {};
  for (const p of PORT_IDS) {
    const r = PORTS[p].repair;
    if (!r) continue;
    if (r === 3) out[p] = 'coque';
    else (bySea[seaOf(p)] ??= []).push(p);
  }
  for (const list of Object.values(bySea)) list.sort().forEach((p, i) => { out[p] = i % 2 ? 'pont' : 'machines'; });
  return out;
})();
export const yardSpecialty = (port) => SPECIALTY[port] || null;
// Ce qu'un chantier de niveau `level` fait d'une avarie : 'fix', 'patch' (rapiécée, elle redevient mineure) ou null.
// team : l'équipe envoyée sur place (port sans chantier, navire immobilisé) répare les avaries 🏛.
export function fixHow(level, e, team = false) {
  if (team) return DEFECTS[e.id].legal ? 'fix' : null;
  const r = YARD_PARTS[level]?.[partOf(e)]?.[e.s];
  return r === true ? 'fix' : r === 'patch' ? 'patch' : null;
}
// Le plus petit chantier qui répare une avarie entièrement (3 pour une avarie grave de coque).
export const yardNeeded = (e) => [1, 2, 3].find((l) => fixHow(l, e) === 'fix');
// Prix d'une catégorie de travaux, selon les cours : l'acier pour la coque, les machines pour les machines.
function partIndex(state, part) {
  const m = state.market, k = part === 'coque' ? m.world.acier : part === 'machines' ? m.world.machines : 1;
  return (0.65 + 0.35 * k) * m.repairLoad;
}
// Prix et durée d'une avarie à réparer au port (sans la garantie, comptée par economy.repairCost).
export function defectJob(state, ship, port, e, team = false) {
  const level = yardLevel(port), how = fixHow(level, e, team);
  if (!how) return null;
  const T = SHIP_TYPES[ship.type], part = partOf(e);
  let cost = DEFECT.pts[e.s] * pointCost(T, DEFECT.depth[e.s]) * partIndex(state, part);
  cost *= team ? REPAIR_FACTOR[2] * DEFECT.team : REPAIR_FACTOR[level] * (yardSpecialty(port) === part ? DEFECT.specialty : 1);
  const pts = how === 'patch' ? DEFECT.pts[1] - DEFECT.pts[0] : DEFECT.pts[e.s];
  if (how === 'patch') cost *= DEFECT.patch;
  const days = pts * 0.12 * (level === 3 ? 0.8 : 1);
  return { id: e.id, how, pts, cost, hours: days * D };
}
// Devis pour une liste d'avaries (ids) : les travaux possibles ici, leur prix, leur durée, l'état après.
export function quoteJobs(state, ship, port, ids, team = false) {
  const jobs = listOf(ship).filter((e) => ids.includes(e.id)).map((e) => defectJob(state, ship, port, e, team)).filter(Boolean);
  const points = jobs.reduce((a, j) => a + j.pts, 0);
  const dry = jobs.some((j) => j.how === 'fix' && DEFECTS[j.id].part === 'coque' && listOf(ship).find((e) => e.id === j.id).s === 1);
  let hours = Math.ceil(jobs.reduce((a, j) => a + j.hours, 0) + (dry ? DEFECT.dryDockDays * D : 0));
  if (fastRepair(ship)) hours = Math.min(hours, FAST_REPAIR_HOURS); // spécialistes de l'entretien au niveau 3
  return { jobs, ids: jobs.map((j) => j.id), points, cost: jobs.reduce((a, j) => a + j.cost, 0), hours, to: Math.min(100, ship.condition + points), dry };
}
// L'ordre des travaux : 🏛 d'abord, puis les graves, puis les plus anciennes.
export const byUrgency = (list) => [...list].sort((a, b) => (DEFECTS[b.id].legal ? 1 : 0) - (DEFECTS[a.id].legal ? 1 : 0) || b.s - a.s || a.t - b.t);
// Les avaries à réparer ici pour remonter à `target` %, les plus urgentes d'abord (ce que font les réparations « jusqu'à
// N % » de l'IA, des ordres permanents, d'une refonte). anyYard : sans limite de chantier (sauvegardes d'avant le carnet).
export function idsToReach(ship, port, target, { team = false, anyYard = false } = {}) {
  const level = anyYard ? 3 : yardLevel(port);
  let cond = ship.condition;
  const out = [];
  for (const e of byUrgency(listOf(ship))) {
    if (cond >= target) break;
    const how = fixHow(level, e, team);
    if (!how) continue;
    out.push(e.id);
    cond += how === 'patch' ? DEFECT.pts[1] - DEFECT.pts[0] : DEFECT.pts[e.s];
  }
  return out;
}
// Travaux finis : les avaries réparées quittent le carnet, les rapiécées redeviennent mineures.
export function applyJobs(ship, jobs, t) {
  for (const j of jobs) {
    const e = ship.defects.find((x) => x.id === j.id);
    if (!e) continue;
    if (j.how === 'patch') { e.s = 0; e.t = t; } else ship.defects.splice(ship.defects.indexOf(e), 1);
  }
  syncCondition(ship);
}

// ---------- Carnet de départ ----------
// Un carnet qui donne l'état `condition` (arrondi aux crans de DEFECT.pts[0]), le même à chaque fois pour un même
// `seed` : navires d'occasion, ventes aux enchères, navires d'avant le carnet (sauvegardes), estimations du courtier.
// Les dates sont étalées sur les quatre derniers mois : rien ne s'aggrave le jour même.
export function seedDefects(typeId, condition, seed, t) {
  const T = SHIP_TYPES[typeId];
  let x = (Math.abs(Math.floor(seed)) * 2654435761 + 12345) >>> 0;
  const rnd = () => { x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return x / 2 ** 32; };
  const rng = { chance: (p) => rnd() < p, weighted: (list) => { let r = rnd() * list.reduce((a, [, w]) => a + w, 0); for (const [v, w] of list) { r -= w; if (r <= 0) return v; } return list[list.length - 1][0]; } };
  const ship = { type: typeId, defects: [] };
  let units = Math.max(0, Math.round((100 - condition) / DEFECT.pts[0]));
  while (units > 0) {
    const part = rng.weighted(PART_IDS.map((p) => [p, PARTS[p].share]));
    const when = t - Math.floor(rnd() * 120) * D;
    // Une mineure sur quatre déjà aggravée, si le carnet en a.
    const minor = ship.defects.filter((e) => e.s === 0 && DEFECTS[e.id].worse);
    const e = minor.length && rnd() < 0.25 ? minor[Math.floor(rnd() * minor.length)] : null;
    if (e) { e.s = 1; units--; continue; }
    const got = newDefect(ship, part, rng, when);
    if (got) { units--; continue; }
    if (PART_IDS.every((p) => !newDefect(ship, p, rng, when))) break;
    units--;
  }
  return ship.defects;
}
// Un état au cran du carnet (annonces, ventes aux enchères : l'état affiché est celui du navire livré).
export const stepCondition = (c) => 100 - DEFECT.pts[0] * Math.max(0, Math.round((100 - c) / DEFECT.pts[0]));
// Le carnet d'une annonce (courtier, enchères), celui du navire une fois acheté.
export const listingDefects = (l, t) => seedDefects(l.type, l.condition, l.id, t);
// Le carnet d'un navire, ou celui qu'on lui suppose (annonce, estimation : pas de carnet enregistré).
export const defectsOf = (ship) => ship.defects || seedDefects(ship.type, ship.condition ?? 100, (ship.id || 0) * 7 + Math.round(ship.condition ?? 100), ship.builtT || 0);
