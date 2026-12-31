// Ce que le joueur sait des dangers. Les faits contractuels (seuil d'assurance,
// ports qui inspectent sévèrement) sont toujours affichés ; l'estimation des
// risques vient de l'équipage : avis général, fourchettes ou chiffres précis
// selon son expérience.
import { CREW_LEVELS } from '../data/ships.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { riskProfile, voyageRisk, inspectionOdds, inspectK, inspectionThreshold, isStrict, isImagePort, inspectVirtueK, SEAWORTHY, hullRisk, certRisk, holdSerious } from '../sim/incidents.js';
import { holdingDefects, defectName, virtueHit } from '../sim/defects.js';
import { ageYears } from '../sim/economy.js';
import { worstCase, isPolluting, isFragile, FRAGILE } from '../sim/pollution.js';
import { planOf } from '../sim/insurance.js';
import { h, money, num, chance, dec, pct, pctOf, date } from './dom.js';
import { voyageOrder } from '../sim/order.js';
import { justAtRisk, HONOURS } from '../sim/honours.js';
import { lateGrudge } from '../sim/dark.js';
import { portName, creditLimit, BANK } from '../sim/core.js';
import { PARCEL_HOLD } from '../sim/shady.js';
import { jobLines } from './seajobs.js';
import { reefsOn, reefName } from '../sim/reefs.js';
import { reefRisk } from './reefs.js';
import { signBad } from './tile.js';

// « Le Juste » (choix du propriétaire 2026-12-09) : ce geste le coûterait, avec sa vertu ; dit avant chaque décision qui le fait perdre.
// Colis et cargaison noire voyagent ensemble (choix du propriétaire 2026-12-09) : la douane fouille chacun à part, et un
// colis trouvé, à quai ou en mer, retient le navire PARCEL_HOLD jours, assez pour livrer l'affaire en retard. Dit avant de
// prendre l'un quand l'autre est déjà à bord (règle n° 1). from : le port du gang (pas de rancune à votre port de l'ombre).
export function parcelAboardLine(company, ship, from) {
  const cb = ship?.contraband;
  if (!cb) return null;
  return h('p.warn-text', lateGrudge(company, from)
    ? `📦 Un colis est aussi caché à bord, pour ${portName(cb.to)}. La douane fouille chacun à part. Si elle trouve le colis, à quai ou en mer, le navire est retenu ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours : l'affaire risque d'arriver en retard, sans paie, et le gang vous en voudra.`
    : `📦 Un colis est aussi caché à bord, pour ${portName(cb.to)}. La douane fouille chacun à part. Si elle trouve le colis, à quai ou en mer, le navire est retenu ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours : l'affaire risque d'arriver en retard, sans paie.`);
}
export function darkAboardLine(company, ship) {
  const dk = ship?.dark;
  if (!dk || dk.kind === 'supply') return null; // sans échéance (sim/supplies.js)
  return h('p.warn-text', lateGrudge(company, dk.from)
    ? `📦 Une cargaison noire est à bord, pour ${portName(dk.to)} avant le ${date(dk.deadline, true)}. La douane fouille chacun à part. Si elle trouve ce colis, à quai ou en mer, le navire est retenu ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours : la cargaison noire risque d'arriver en retard, sans paie, et le gang vous en voudra.`
    : `📦 Une cargaison noire est à bord, pour ${portName(dk.to)} avant le ${date(dk.deadline, true)}. La douane fouille chacun à part. Si elle trouve ce colis, à quai ou en mer, le navire est retenu ${PARCEL_HOLD[0]} à ${PARCEL_HOLD[1]} jours : la cargaison noire risque d'arriver en retard, sans paie.`);
}
export const justWarn = (company) => (justAtRisk(company) ? h('p.warn-text', `⚖ Vous perdrez le haut fait « Le Juste » et ${HONOURS.justLoss} de vertu (il revient après ${HONOURS.handsYears} ans sans écart).`) : null);

// Fourchette arrondie autour d'une valeur (formation avancée).
function range(p) {
  const lo = Math.max(0, p * 0.6), hi = p * 1.5;
  const r = (x) => (x < 0.01 ? Math.round(x * 1000) / 10 : Math.round(x * 100));
  return `${dec(r(lo), lo < 0.01 ? 1 : 0)} à ${dec(r(hi), hi < 0.01 ? 1 : 0)} %`;
}
const LEVEL_CLASS = ['pos', '', 'warn-text', 'neg'];

export function crewInfo(ship) { return CREW_LEVELS[ship.crew || 0]; }
// Là où l'équipage ne donne qu'un mot, une petite phrase rappelle qu'un équipage mieux formé chiffrerait.
export const crewHint = (level, text = ' Un équipage mieux formé saurait le chiffrer.') => ((level || 0) > 0 ? null : h('span.muted', text));
// Une chance (de gagner, de réussir) dite par l'équipage : un mot, un arrondi, ou le chiffre exact.
export function oddsWords(p, level) {
  const info = CREW_LEVELS[level || 0]?.info ?? 0;
  if (info >= 2) return pctOf(p);
  if (info === 1) return `≈ ${pct(Math.round(p * 10) * 10)}`;
  return p >= 0.7 ? 'bonnes' : p >= 0.45 ? 'moyennes' : 'faibles';
}

// Lignes d'information sur les risques. opts : seaDays (voyage prévu), to (port d'arrivée),
// short (en-tête de la fiche : une ligne courte chacune, la phrase complète au survol).
export function riskLines(state, ship, { seaDays = null, to = null, route = null, short = false } = {}) {
  const crew = crewInfo(ship);
  const prof = riskProfile(state, ship);
  const out = [];
  // 1. L'assurance : un fait contractuel, toujours connu (formule choisie au Bureau).
  const company = state.companies[ship.owner];
  const plan = planOf(company);
  if (short) { if (plan.rate === 0 || !prof.insured || !plan.pi) out.push(insuranceShort(prof, plan)); } // assuré : rien à dire (choix du propriétaire, 2026-12-29)
  else if (plan.rate === 0) out.push(h('div.risk-line.warn-text', '✖ Sans assurance (votre choix, au Bureau) : un naufrage, une réclamation ou une pollution serait entièrement à vos frais.'));
  else if (!prof.insured) out.push(h('div.risk-line.neg', `✖ Non assuré — sous ${SEAWORTHY} % d'état au départ, l'assureur ne couvre rien. Un naufrage ou une réclamation serait entièrement à vos frais.`));
  else if (!plan.pi) out.push(h('div.risk-line', [h('span.warn-text', '◐ Coque seule'), ` — la coque est remboursée à ${Math.round(plan.hull * 100)} %, mais réclamations des chargeurs et pollution sont à vos frais (tant que l'état au départ reste d'au moins ${SEAWORTHY} %).`]));
  else out.push(h('div.risk-line', [h('span.pos', '✔ Assuré'), ` (formule complète) — coque à ${Math.round(plan.hull * 100)} %, réclamations et pollution couvertes, tant que l'état au départ reste d'au moins ${SEAWORTHY} %.`]));
  // 1 bis. Cargaison polluante : côte fragile au départ ou à l'arrivée, et pire cas (fait connu, comme l'assurance).
  const spilt = spillLine(state, ship, ship.status === 'sea' ? ship.voyage?.from : ship.port, to ?? ship.voyage?.to ?? null, route, { short });
  if (spilt) out.push(spilt);
  // 2. L'avis de l'équipage sur les dangers.
  if (short && !prof.level) { /* faible : rien à dire (choix du propriétaire, 2026-12-29) */ } else if (short) {
    const lv = { class: LEVEL_CLASS[prof.level] };
    if (crew.info === 0) out.push(h('div.risk-line', { title: 'L\'avis du capitaine. Un équipage mieux formé saurait le chiffrer.' }, ['🧭 Risque d\'incident : ', h('b', lv, prof.label)]));
    else if (crew.info === 1) out.push(h('div.risk-line', { title: `Vos officiers estiment ${dec(Math.max(0.1, prof.incidentsPerYear * 0.7), 1)} à ${dec(prof.incidentsPerYear * 1.4, 1)} incidents par an.` }, ['🧭 Risque de naufrage : ', h('b', lv, range(prof.sinkPerYear)), ' par an']));
    else out.push(h('div.risk-line', { title: `Le chef mécanicien compte ${dec(prof.incidentsPerYear, 2)} incident${prof.incidentsPerYear >= 2 ? 's' : ''} par an.` }, ['🧭 Risque de naufrage : ', h('b', lv, chance(prof.sinkPerYear)), ' par an']));
  } else if (crew.info === 0) {
    out.push(h('div.risk-line', ['🧭 Le capitaine juge le risque d\'incident ', h('b', { class: LEVEL_CLASS[prof.level] }, prof.label), '.',
      h('span.muted', ' Un équipage mieux formé saurait le chiffrer.')]));
  } else if (crew.info === 1) {
    out.push(h('div.risk-line', [`🧭 Vos officiers estiment ${dec(Math.max(0.1, prof.incidentsPerYear * 0.7), 1)} à ${dec(prof.incidentsPerYear * 1.4, 1)} incidents par an, et un risque de naufrage de `,
      h('b', { class: LEVEL_CLASS[prof.level] }, range(prof.sinkPerYear)), ' par an.']));
  } else {
    out.push(h('div.risk-line', [`🧭 Le chef mécanicien compte ${dec(prof.incidentsPerYear, 2)} incident${prof.incidentsPerYear >= 2 ? 's' : ''} par an et un risque de naufrage de `,
      h('b', { class: LEVEL_CLASS[prof.level] }, chance(prof.sinkPerYear)), ' par an.']));
  }
  // 3. Le voyage prévu.
  if (seaDays != null && seaDays > 0) {
    const vr = voyageRisk(state, ship, seaDays);
    if (crew.info === 2) out.push(h('div.risk-line', `Sur ce voyage : ${chance(vr.incident)} de risque d'incident, ${chance(vr.sink)} de risque de naufrage.`));
    else if (crew.info === 1) out.push(h('div.risk-line', `Sur ce voyage : environ ${range(vr.incident)} de risque d'incident.`));
  }
  // 4. Les inspections, et ce que ce port regarde.
  out.push(...jobLines(state, ship, to)); // mission spéciale à bord : pirates qui l'attendent, inspection certaine
  if (to) out.push(...portRiskLines(state, ship, to));
  else if (!short && held(state, ship)) out.push(h('div.risk-line.warn-text', heldText(inspectionThreshold(ageYears(state, ship)))));
  return out;
}
// Cargaison polluante : ce que coûterait une marée noire, plus cher près d'une côte fragile ou d'un récif. onlyFragile : rien ailleurs.
export function spillLine(state, ship, from, to, route, { short = false, onlyFragile = false } = {}) {
  if ((!route && !to) || !ship.cargo || !isPolluting(ship.cargo.good)) return null;
  const w = worstCase(ship, from, to, ship.status === 'sea' ? (ship.voyage?.startCond ?? ship.condition) : ship.condition, state.companies[ship.owner], reefsOn(route));
  const fragile = [w.fragile ? fragileText(w.fragile) : null, reefRisk(w.reefs)].filter(Boolean).join(' ') || null;
  if (onlyFragile && !fragile) return null;
  const cost = w.insured
    ? `En cas de marée noire, nettoyage jusqu'à ${money(w.liability)} : l'assurance paie, il vous resterait ${money(w.due)} de franchise.`
    : `En cas de marée noire, nettoyage jusqu'à ${money(w.liability)}, à vos frais (jusqu'à ${money(w.due)})${w.seaworthy ? ', votre assurance ne couvrant pas la pollution.' : ' car le navire n\'est pas en état, et le pays touché vous fermerait ses ports un an.'}`;
  const cls = `div.risk-line${w.insured && !fragile ? '' : '.neg'}`;
  if (short) return h(cls, { title: fragile ? `${fragile} ${cost}` : cost }, w.fragile ? `☣ Cargaison polluante · côte fragile à ${PORTS[w.fragile].name}` : fragile ? `☣ Cargaison polluante · récif sur la route : ${reefName(w.reefs[0])}` : w.insured ? `☣ Cargaison polluante · franchise ${money(w.due)} en cas de marée noire` : `☣ Cargaison polluante · jusqu'à ${money(w.due)} à vos frais en cas de marée noire`);
  return h(cls, [h('span', '☣ Cargaison polluante.'), ' ', fragile ? h('span', fragile) : null, fragile ? ' ' : null, h('span', cost)]);
}
// Ce que ce navire risque à quai dans ce port : l'inspection (les ports exigeants sont connus de tous ; la probabilité dépend de
// l'équipage), la rouille à vue, la simple coque, un faux certificat.
export function portRiskLines(state, ship, to) {
  const out = [], crew = crewInfo(ship), company = state.companies[ship.owner], age = ageYears(state, ship);
  const V = company.virtue ?? company.reputation ?? 50;
  const odds = inspectionOdds(ship, to, age, V, inspectK(state, voyageOrder(state, ship)), holdSerious(state));
  const name = PORTS[to].name;
  if (odds.inspect > 0 && !(ship.cargo?.special?.kind === 'state' && ship.cargo.special.to === to)) { // cargaison d'État : sa ligne le dit déjà
    // Carnet d'avaries (sim/defects.js) : inspecté, le navire n'est immobilisé que pour une avarie 🏛 (et, sous la mesure
    // du conseil, une avarie grave). La probabilité d'être inspecté dépend de l'équipage pour la chiffrer.
    const p = odds.holding.length ? odds.detain : odds.inspect;
    const cls = !odds.holding.length ? 'muted' : p > 0.3 ? 'neg' : 'warn-text';
    const how = crew.info === 2 ? `≈ ${chance(p)}` : crew.info === 1 ? `≈ ${dec(Math.max(10, Math.round(p * 10) * 10))} %` : p > 0.3 ? 'élevé' : 'possible';
    const first = odds.holding.length ? defectName(odds.holding[0]) : null, n = odds.holding.length;
    const lead = isStrict(to) ? `${name} inspecte sévèrement les navires usés` : `${name} contrôle parfois les navires usés`;
    out.push(h(`div.risk-line.${cls}`, n > 1 ? `⚠ ${lead} : risque d'être immobilisé ${how}, pour ${n} avaries 🏛 dont « ${first} » (amende et réparation au prix fort, à vos frais). Réparez-les avant pour l'éviter.`
      : n === 1 ? `⚠ ${lead} : risque d'être immobilisé ${how}, pour « ${first} » (amende et réparation au prix fort, à vos frais). Réparez cette avarie avant pour l'éviter.`
        : `${lead} : inspection ${how}, sans avarie 🏛 au carnet, rien que des remarques.`));
    // Port attentif à l'image : la vertu y change la probabilité d'être inspecté.
    const k = inspectVirtueK(to, V);
    if (isImagePort(to) && Math.abs(k - 1) >= 0.02) out.push(h('div.risk-line.small', k < 1 ? `💚 ${name} soigne son image : votre vertu (${Math.floor(V)}) y réduit les inspections de ${Math.round((1 - k) * 100)} %.` : `💚 ${name} soigne son image : votre vertu (${Math.floor(V)}) y attire ${Math.round((k - 1) * 100)} % d'inspections en plus.`));
  }
  // « Coque rouillée à vue » (carnet d'avaries) : de la vertu en moins à chaque escale dans un port soucieux de son image.
  const rust = -virtueHit(ship);
  if (rust > 0 && isImagePort(to)) out.push(h('div.risk-line.small.warn-text', `💚 ${name} soigne son image : la coque rouillée à vue vous y coûtera ${Math.round(rust)} de vertu.`));
  const hl = hullLine(ship, to);
  if (hl) out.push(hl);
  const cl = certLine(ship, to);
  if (cl) out.push(cl);
  return out;
}

// Un port exigeant l'immobiliserait : sous le seuil de son âge, avec une avarie 🏛 au carnet. Dit sous la barre d'état (panel-ship-head.js).
const held = (state, ship) => ship.condition < inspectionThreshold(ageYears(state, ship)) && holdingDefects(ship, holdSerious(state)).length > 0;
const heldText = (threshold) => `⚠ Sous ${threshold} %, les ports exigeants (Europe, Amérique du Nord, Japon, Corée, Australie, Singapour) inspectent ce navire, et l'immobilisent pour ses avaries 🏛 (carnet d'avaries).`;
export const portRiskEl = (state, ship) => (held(state, ship) ? h('span.g-cap.bad', { title: heldText(inspectionThreshold(ageYears(state, ship))) }, '🏛 risque au port') : null);

// L'assurance en quelques mots (en-tête de la fiche) ; la phrase complète au survol.
function insuranceShort(prof, plan) {
  if (plan.rate === 0) return h('div.risk-line.warn-text', { title: 'Sans assurance (votre choix, au Bureau) : un naufrage, une réclamation ou une pollution serait entièrement à vos frais.' }, '✖ Sans assurance');
  if (!prof.insured) return h('div.risk-line.neg', { title: `Non assuré — sous ${SEAWORTHY} % d'état au départ, l'assureur ne couvre rien. Un naufrage ou une réclamation serait entièrement à vos frais.` }, `✖ Non assuré : état sous ${SEAWORTHY} %`);
  if (!plan.pi) return h('div.risk-line', { title: `Coque seule — la coque est remboursée à ${Math.round(plan.hull * 100)} %, mais réclamations des chargeurs et pollution sont à vos frais (tant que l'état au départ reste d'au moins ${SEAWORTHY} %).` }, [h('span.warn-text', '◐ Coque seule'), ' · réclamations et pollution à vos frais']);
  return h('div.risk-line', { title: `Assuré (formule complète) — coque à ${Math.round(plan.hull * 100)} %, réclamations et pollution couvertes, tant que l'état au départ reste d'au moins ${SEAWORTHY} %.` }, [h('span.pos', '✔ Assuré'), ' · formule complète']);
}

// Pétrolier à simple coque vers un port exigeant : risque de contrôle, dit avant le contrat et le départ.
export function hullLine(ship, to) {
  const r = hullRisk(ship, to);
  if (!r) return null;
  const clean = r.clean ? ` ${PORTS[to].name}, sur une côte très protégée, double l'amende.` : '';
  return h('div.risk-line.warn-text', `🛢 Simple coque : ${FLAGS[r.flag].name} contrôle les vieux pétroliers. Risque ${Math.round(r.odds * 100)} % d'une amende de ${money(r.fine)} et d'une perte de confiance à chaque escale.${clean} Une coque renforcée, posée au chantier, l'évite.`);
}

// Côte fragile (sim/pollution.js) : ce que coûterait une marée noire à l'approche, dit avant le contrat et le départ.
const fragileText = (port) => `Côte fragile à ${PORTS[port].name} : une marée noire y coûterait ${FRAGILE.virtue} points de vertu, et la ville fermerait son port ${Math.round(FRAGILE.banDays / 30.4)} mois à vos pétroliers sans coque renforcée.`;
// Au port de départ : une fois au-dessus des contrats, pas sur chaque cargaison (choix du propriétaire, 2026-12-29). goods : ce qu'ils portent.
export const fragileLine = (port, goods) => (isFragile(port) && goods.some(isPolluting) ? h('div.risk-line.warn-text', fragileText(port)) : null);
// À l'arrivée : un signe sur le contrat.
export const fragileSign = (c) => (isPolluting(c.good) && isFragile(c.to) ? signBad('☣', 'côte fragile', fragileText(c.to)) : null);

// Faux certificat de visite (sim/survey.js) vers un port exigeant : risque d'être découvert, dit avant le contrat et le départ.
export function certLine(ship, to) {
  const r = certRisk(ship, to);
  if (!r) return null;
  return h('div.risk-line.warn-text', `📋 Faux certificat : ${FLAGS[r.flag].name} contrôle les certificats d'inspection. Risque ${Math.round(r.odds * 100)} % d'être découvert : détention le temps d'une vraie inspection au prix fort, amende de ${money(r.fine)} et confiance en baisse.`);
}

// Le risque d'incident d'un navire d'occasion (look : typeId, age, condition), équipage de base : la carte et le courtier.
export const listingRisk = (state, look) => riskProfile(state, { type: look.typeId, builtT: state.t - look.age * 24 * 365, condition: look.condition, crew: 0 });
export { isStrict };

// Marée noire de votre navire (choix du propriétaire) : une phrase, puis les chiffres en cases (polluants, ce que vous
// payez, la vertu perdue en vert vertu, le port fermé et jusqu'à quand), puis ce que la fermeture change pour vous.
export function spillReport(s) {
  const port = s.port ? PORTS[s.port] : null;
  const box = (label, value, { sub = null, cls = '' } = {}) => h(`div.stat${cls}`, [h('div.stat-label', label), h('div.stat-value', value), sub ? h('div.stat-sub', sub) : null]);
  return [
    h('p', `Votre ${s.ship} a causé une marée noire ${s.where}.`),
    h('div.spill-stats', [
      box('Polluants', `☣ ${num(s.tonnes)} t`),
      box('Vous payez', money(s.due), { sub: s.insured && s.liability <= s.due ? 'sous la franchise de l\'assurance' : s.insured ? `l'assurance paie ${money(s.liability - s.due)}` : 'sans assurance', cls: '.loss' }),
      box('Vertu', `💚 −${s.virtue}`, { cls: '.virtue' }),
      s.reef ? box('Récif blanchi', reefName(s.reef), { cls: '.loss' }) : null,
      port ? box('Port fermé', port.name, { sub: `jusqu'au ${date(s.until, true)}`, cls: '.loss' }) : null,
    ]),
    port ? h('p', s.yours ? 'Fermé à vos pétroliers sans coque renforcée : une coque renforcée, posée au chantier, vous le rouvre.' : 'Fermé à vos pétroliers sans coque renforcée.') : null,
    s.insured ? null : h('p.neg', s.seaworthy ? 'Sans assurance : votre police ne couvre pas la pollution.' : 'Sans assurance : le navire n\'était pas en état de naviguer.'),
    s.flag ? h('p.neg', `Vos navires sont aussi interdits dans tous les ports du pays (${FLAGS[s.flag].name}) pendant un an.`) : null,
  ];
}

// Vendre le dernier navire (sans commande au chantier) avec une dette au-delà de la limite d'une flotte vide :
// BANK.emptyDays jours avant la faillite (game.checkEmpty ; règle n° 1 : dit avant la vente). null sinon.
export function lastShipWarn(state, ship) {
  const c = state.companies[ship.owner];
  if (state.ships.some((s) => s.owner === c.id && s !== ship) || state.orders.some((o) => o.owner === c.id)) return null;
  const limit = creditLimit(state, c, 0);
  if ((c.debt || 0) <= limit) return null;
  return h('p.warn-text', `C'est votre dernier navire : sans lui, votre dette (${money(c.debt)}) dépasserait votre limite de crédit (${money(limit)}). Vous auriez ${BANK.emptyDays} jours pour acheter ou commander un navire, ou rembourser jusqu'à la limite ; sinon, la faillite.`);
}
