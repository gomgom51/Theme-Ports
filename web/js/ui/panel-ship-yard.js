// Fiche d'un navire, onglets Chantier (réparations, équipement, inspection), Navire (le navire lui-même : fiche, revente,
// journal), En cours (à quai, occupé) et Désarmé.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { repairAdvice } from '../sim/advice.js';
import { hasCargo, portName } from '../sim/core.js';
import { yardSpecialty } from '../sim/defects.js';
import { canEquip, defence, equipPrice, gearOpen, hasEquip, installBlock, installEquipment, refitQueue, removeBlock, removeEquipment } from '../sim/equipment.js';
import { farOpen } from '../sim/far.js';
import { certFine, certOdds, inspectionThreshold, SEAWORTHY, STORM_SINK_BELOW } from '../sim/incidents.js';
import { fakeQuote, refitDue, surveyEstimate, surveyLate, surveyOpen, surveyQuote } from '../sim/survey.js';
import { isElectric, isSail, realKnots, shipDraft, shipDwt, tankOf, techKnots, underWarranty } from '../sim/tech.js';
import { DEFECT } from '../data/defects.js';
import { EQUIPMENT } from '../data/equipment.js';
import { loadText } from '../sim/trident/mandate.js';
import { GOODS, HOLDS } from '../data/goods.js';
import { MAP_IDS, PORTS } from '../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../data/ships.js';
import { TECH_START } from '../data/tech.js';
import { typePick } from './cargolist.js';
import { seizedDialog } from './dark.js';
import { capital, confirmBox, date, days, duration, fold, h, money, num, num1, payText, pct, pctOf, tonnes } from './dom.js';
import { gearPic, gearWorth, shipBuffs } from './gear.js';
import { portStormText } from './hurricane.js';
import { repairTipCard } from './intel.js';
import { logbookEl } from './logbook.js';
import { takeBackFlow } from './orders.js';
import { stat } from './panel-kit.js';
import { shipStatusText } from './panel-ship-kit.js';
import { portPlaque } from './portplaque.js';
import { radarEl, shipStats } from './radar.js';
import { shipRecap } from './recap.js';
import { crewInfo, justWarn, lastShipWarn } from './risk.js';
import { canSell, sellButton } from './sellship.js';
import { rolesEl } from './shiproles.js';
import { SHIP_ART } from './shipshapes.js';
import { but, pro, reasonsEl } from './tile.js';
import { yardRibbon } from './yards.js';

// La fiche complète d'un navire : points forts et faibles, radar et chiffres repliés. En haut de l'onglet Navire (et sur le
// navire d'un concurrent) ; l'en-tête commun ne garde que l'image, l'état et le carburant.
export function shipDetails(state, ship) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const age = eco.ageYears(state, ship);
  // Revue débutants (2026-11-30) : les atouts et défauts en vue ; le radar et les chiffres repliés.
  return h('div.ship-sheet.later', [
    h('div.ship-caption', [typePick(state, 'b', T.name, ship.type, { gen: ship.gen || 0, key: `s${ship.id}` }), ` · ${SHIP_ART[ship.type].L} m · ${tonnes(shipDwt(ship))} · ${num1(T.speed + techKnots(ship))} nœuds`]),
    rolesEl(ship.type, { ship, age }),
    fold('fiche-carac', 'Caractéristiques', h('div.ship-sheet-top', [radarEl(shipStats(ship.type, { condition: ship.condition, age }), { color: company.color, size: 220 }), h('div.ship-sheet-side', h('div.ship-stats', [
      stat('Cargaison', ship.cargo ? [`${GOODS[ship.cargo.good].icon} ${loadText(ship.cargo)}`, ship.cargo.damage > 0.005 ? ' · ' : null, ship.cargo.damage > 0.005 ? h('span', `avariée ${pct(ship.cargo.damage * 100)}`) : null] : 'Cales vides'),
      stat('Capacité', tonnes(shipDwt(ship)), h('div.stat-sub', T.holds.map((x) => HOLDS[x]).join(', '))),
      stat('Tirant d\'eau', `${num1(shipDraft(ship))} m`),
      stat('Âge', `${num1(age)} ans`, h('div.stat-sub', { title: 'Inspection au chantier : tous les cinq ans, dans un port à chantier (onglet Chantier).' }, refitDue(ship) ? `refonte le ${date(ship.surveyDue, true)}` : `inspection le ${date(ship.surveyDue, true)}`)),
      // Génération (course technologique) : l'année de commande d'un navire neuf, à vie ; la garantie du chantier.
      T.sail ? stat('Génération', 'unique') : stat('Génération', ship.gen > TECH_START ? String(ship.gen) : 'classique', underWarranty(state, ship) ? h('div.stat-sub', { title: `Réparations gratuites jusqu'au ${date(ship.warrantyUntil, true)}.` }, 'sous garantie') : null),
      stat('Valeur', money(eco.shipValue(state, ship))),
      stat('Équipage', crewInfo(ship).short, h('div.stat-sub', `${T.crew} marins`)),
    ]))])),
  ]);
}

// ---------- Navire ----------
// L'onglet Navire (choix du propriétaire, 2026-12-22, à la place d'Escale et du Journal de bord) : son année, sa fiche, ce
// qu'il a gagné, tout ce qui le change (construction, équipement, équipage), désarmer ou vendre, et son journal replié.
export function shipPage(app, ship) {
  const { state } = app;
  const hrs = ship.hours || {}, tot = (hrs.laden || 0) + (hrs.ballast || 0) + (hrs.port || 0) + (hrs.laidup || 0);
  return h('div.ship-page', [
    shipRecap(app, ship),
    shipDetails(state, ship),
    h('div.ship-stats', { title: 'Depuis l\'achat du navire.' }, [
      stat('Recettes', money(ship.earned)),
      stat('Dépenses', money(ship.spent)),
      stat('Résultat', h('span', { class: ship.earned - ship.spent >= 0 ? 'pos' : 'neg' }, money(ship.earned - ship.spent, true))),
      stat('En charge', tot ? pct(((hrs.laden || 0) / tot) * 100) : '—'),
    ]),
    ...thisShip(app, ship),
    ...layUpOrSell(app, ship),
    fold('journal-navire', `Journal de bord (${ship.log.length})`, () => h('div.log', ship.log.map((l) => h('div.log-line', [h('span.muted', date(l.t, true)), ' ', l.text])))),
  ]);
}
// Désarmer ou vendre : ce que coûte chaque jour d'attendre, et le prix du courtier. En mer, chargé ou occupé : pourquoi pas.
function layUpOrSell(app, ship) {
  const { state } = app, T = SHIP_TYPES[ship.type], company = state.companies[ship.owner];
  if (ship.status === 'laidup') return []; // l'onglet Désarmé s'en charge
  const day = (status) => money(eco.fixedDayCost(T, company.flag, status, eco.ageYears(state, ship), ship.crew)), can = canSell(ship);
  return [h('h3', 'Désarmer ou vendre'),
    h('p.hint', can ? `Désarmé, le navire coûte environ ${day('laidup')}/jour au lieu de ${day('active')}. Utile quand le marché est mauvais.` : 'Possible à quai, inoccupé et cales vides.'),
    h('div.chips', [
      h('button.btn.small', { disabled: !can, onclick: async () => {
        if (ship.orders && !(await takeBackFlow(app, ship))) return; // désarmer, c'est reprendre la main (son prix est dit avant)
        if (app.act(() => act.layUp(state, ship.id))?.ok) app.openTab('desarme'); // le réarmer, le vendre
      } }, 'Désarmer'),
      sellButton(app, ship, { close: true }),
    ])];
}
// Ce navire : tout ce qui le change, d'où que ça vienne ; un équipement se retire ici (à quai).
function thisShip(app, ship) {
  const { state } = app, atSea = ship.status === 'sea';
  const queue = refitQueue(state, ship);
  const B = shipBuffs(ship);
  const row = (r, extra = null) => h('div.buff-row', [h('span.buff-icon', r.icon), h('span.buff-name', [r.name, r.year ? ` (${r.year})` : null]), h('span.buff-what', r.what || ''), extra]);
  const gearRow = (r) => {
    const job = queue.find((x) => x.id === r.id), waiting = job && job.start > state.t;
    return row(r, h('span.buff-side', [
      job ? h('span.tag', waiting ? `en file · posé le ${date(job.until)}` : `pose en cours · prêt le ${date(job.until)}`) : null,
      atSea ? null : h('button.btn.small.ghost', { disabled: !waiting && !!removeBlock(ship, r.id), title: waiting ? 'Pas encore commencé : annulé et remboursé.' : removeBlock(ship, r.id) || 'Un équipement ne se revend pas.', onclick: () => app.act(() => removeEquipment(state, ship.id, r.id)) }, waiting ? 'Annuler' : 'Retirer'),
    ]));
  };
  const rows = [...B.build.map((r) => row(r, r.tag ? h('span.tag', r.tag) : null)), ...B.gear.map(gearRow), ...B.crew.map((r) => row(r))];
  return [h('h3.this-ship', 'Ce qui le change'), rows.length ? h('div.buff-list', rows) : h('p.muted.small', 'Navire classique : ni option de construction, ni équipement, ni spécialité d\'équipage.')];
}

// Réparations : le conseil des spécialistes de l'entretien, le carnet d'avaries (ui/logbook.js : cocher, puis un seul
// bouton), les seuils à retenir (onglet Chantier). yardLine : ce que répare le chantier d'ici (l'onglet
// Chantier le dit sur sa plaque).
function repairBlock(app, ship, repairTip, { yardLine = true } = {}) {
  const { state } = app;
  const out = [h('h3', 'Réparations')];
  if (repairTip) out.push(repairTipCard(app, ship, repairTip));
  if (act.heldForRepair(ship)) out.push(h('p.hint', heldRepairText(ship)));
  out.push(logbookEl(app, ship, { tip: repairTip, yardLine }));
  const insp = inspectionThreshold(eco.ageYears(state, ship));
  out.push(h('p.hint', { title: `Seuils à retenir : sous ${insp} %, les ports exigeants peuvent inspecter le navire, et l'immobiliser s'il porte une avarie 🏛 ; sous ${SEAWORTHY} %, l'assurance ne le couvre plus ; sous ${STORM_SINK_BELOW} %, une tempête de force 10 ou plus peut le couler ; et à tout état, un incident grave peut l'envoyer par le fond, d'autant plus souvent que la coque est usée.` },
    `Seuils : ${insp} % inspections · ${SEAWORTHY} % assurance · ${STORM_SINK_BELOW} % tempêtes`));
  return out;
}

// ---------- Chantier ----------
// Onglet Chantier (choix du propriétaire 2026-12-13) : le chantier d'ici (la plaque de la ville, ce qu'il fait, sa marque
// s'il construit aussi des navires neufs), les réparations, l'inspection des cinq ans et les équipements à installer,
// groupés par façon de jouer. Dans un port sans chantier (2026-12-22) : le chantier le plus proche et les avaries ; ce qui
// s'installe ailleurs, replié. Ce que porte déjà le navire est sur l'onglet Navire.
const YARD_NAME = ['Pas de chantier', 'Petit chantier', 'Chantier naval', 'Grand chantier naval'];
// Groupes du catalogue : [titre, équipements, note].
const GEAR_GROUPS = [
  ['Pirates', ['citadelle'], '🪖 Gardes armés : à cocher à l\'appareillage, pour un voyage.'],
  ['Vieux navires', ['atelier', 'nanos']],
  ['Économie', ['economiseur', 'rotors']],
  ['Équipage', ['ia']],
  ['Discrétion', ['cachettes', 'brouilleur']],
  ['Pétroliers', ['double_coque']],
  ['Glaces', ['glace']],
];
// Le port à chantier le plus proche (par la route), et ses jours de mer à la vitesse de service.
export function nearestYard(app, ship) {
  const from = ship.port, T = SHIP_TYPES[ship.type];
  let best = null;
  for (const id of MAP_IDS) {
    if (id === from || !PORTS[id].repair || (PORTS[id].far && !farOpen(app.state, ship, id))) continue;
    const d = app.ctx.distanceInfo(from, id);
    if (d && (!best || d.nm < best.nm)) best = { id, nm: d.nm };
  }
  return best && { id: best.id, days: Math.max(1, Math.round(best.nm / (24 * realKnots(ship, T.speed)))) };
}
function yardHead(app, ship) {
  const { state } = app;
  const P = PORTS[ship.port];
  const lines = [];
  if (P.repair) {
    // Ce que répare chaque taille de chantier (sim/defects.js YARD_PARTS) et sa spécialité.
    lines.push(P.repair === 1 ? 'Répare le pont et les petites pannes des machines, 25 % plus cher' : P.repair === 3 ? 'Répare tout, cale sèche comprise, 15 % moins cher' : 'Répare le pont, les machines et les petites avaries de la coque');
    const spec = yardSpecialty(ship.port);
    if (spec) lines.push(spec === 'coque' ? `Spécialité : la coque, ${pctOf(1 - DEFECT.specialty)} moins chère` : spec === 'machines' ? `Spécialité : les machines, ${pctOf(1 - DEFECT.specialty)} moins chères` : `Spécialité : le pont, ${pctOf(1 - DEFECT.specialty)} moins cher`);
    lines.push('Équipement : tout s\'installe ici');
    lines.push('Inspection au chantier');
  } else {
    lines.push(`Ni réparations ni équipement à ${P.name}.`);
    const near = nearestYard(app, ship);
    if (near) lines.push(`Le plus proche : ${portName(near.id)}, ≈ ${near.days} j de mer.`);
  }
  const yards = act.yardsFor(state.companies[ship.owner]);
  return h('div', [
    h('div.yard-here', { class: P.repair ? null : 'none' }, [
      portPlaque(P, YARD_NAME[P.repair]),
      h('div.yard-here-txt', [h('div.yard-here-title', P.repair ? `${YARD_NAME[P.repair]} de ${P.name}` : `Pas de chantier à ${P.name}`), ...lines.map((x) => h('div.yard-here-line', x))]),
    ]),
    // La plaque du chantier ouvre ses navires neufs chez le courtier (choix du propriétaire 2026-12-14) ; ← revient au navire.
    yards[ship.port] ? h('div.yard-here-brand', [h('span.muted', 'Construit aussi des navires neufs :'),
      h('button.yard-ribbon-link', { title: 'Voir ses navires neufs chez le courtier', onclick: () => { app.form.yard = ship.port; app.open('broker', null, 'neuf'); } },
        [yardRibbon(ship.port, yards[ship.port]), h('span.yard-ribbon-go', 'Navires neufs →')])]) : null,
  ]);
}
export function yardTab(app, ship) {
  const { state, ctx } = app;
  const company = state.companies[ship.owner];
  const P = PORTS[ship.port];
  const box = h('div', [yardHead(app, ship)]);
  const aim = ship.plan?.to || app.form.dest?.[ship.id] || null;
  box.append(...repairBlock(app, ship, repairAdvice(state, ctx, ship, aim), { yardLine: false }));
  if (P.repair || surveyOpen(state, ship)) box.append(...surveySection(app, ship)); // sans chantier : seulement quand l'échéance approche

  const queue = refitQueue(state, ship);
  // À installer, groupé par façon de jouer.
  const shop = h('div');
  if (queue.length) shop.append(h('p.hint', { title: 'Le navire attend vos ordres à la fin ; d\'autres équipements peuvent s\'ajouter à la file.' }, `🔧 Chantier : ${queue.length > 1 ? `${queue.length} installations à la suite` : 'une installation'}, terminé le ${date(ship.busyUntil)}.`));
  else if (P.repair && ship.busyWhat) shop.append(h('p.hint', `Le navire est occupé (${ship.busyWhat}) : installation possible dès qu'il sera libre.`));
  shop.append(h('p.hint', `Un équipement ne se revend pas avec le navire. Défense contre un abordage : ${num1(defence(ship))}.`));
  const card = (id) => {
    const E = EQUIPMENT[id], price = equipPrice(ship, id), why = installBlock(state, ship, id), w = gearWorth(state, ship, id);
    return h('div.card.lacking.gear-card', [
      gearPic(id, company.color),
      h('div.card-main', [
        h('div.card-title', `${E.icon} ${E.name}`),
        reasonsEl([
          pro(E.brief, E.blurb),
          w.steps ? (w.steps >= 2 ? pro(w.words, w.title) : but(w.words, w.title)) : w.for ? pro(w.for) : null,
          but(Math.round(E.hours / 24) > 1 ? `${Math.round(E.hours / 24)} jours au chantier` : '1 jour au chantier'),
        ], 3),
        why && price > company.cash && P.repair ? h('div.card-sub.warn-text', why) : null, // le reste est dit une fois, au-dessus
      ]),
      h('div.card-side', [h('div.price', money(price)), h('button.btn.pay.small', { disabled: !!why, title: why, onclick: () => app.act(() => installEquipment(state, ship.id, id), { sound: 'pay' }) }, payText(queue.length ? 'Ajouter à la file' : 'Installer'))]),
    ]);
  };
  for (const [label, ids, note] of GEAR_GROUPS) {
    const fit = ids.filter((id) => canEquip(ship, id) && gearOpen(state, id) && !hasEquip(ship, id));
    if (!fit.length) continue;
    shop.append(h('div.gear-group', label));
    if (note) shop.append(h('p.hint.gear-note', note));
    shop.append(h('div.list', fit.map(card)));
  }
  box.append(...(P.repair ? [h('h3', 'À installer'), shop] : [fold('chantier-ailleurs', 'À installer dans un port à chantier', shop)]));
  return box;
}

// Visite du chantier (sim/survey.js) : l'échéance, son prix, et les boutons quand la fenêtre est ouverte.
function surveySection(app, ship) {
  const { state } = app;
  const refit = refitDue(ship), q = surveyQuote(state, ship);
  const open = surveyOpen(state, ship), due = date(ship.surveyDue, true), cost = money((q || surveyEstimate(state, ship)).cost);
  const out = [h('h3', refit ? 'Grande refonte' : 'Inspection au chantier')];
  if (surveyLate(state, ship)) out.push(h('p.neg', `En retard depuis le ${due} : les chargeurs refusent le navire.`));
  else out.push(h('p', [h('span', refit ? `Fin de vie : avant le ${due} · ≈ ${cost}` : `Tous les cinq ans : avant le ${due} · ≈ ${cost}`),
    open ? null : h('span.muted', ` · possible dès le ${date(ship.surveyDue - SURVEY.early * 24, true)}`)]));
  if (refit) out.push(h('p.hint', `Réparations à ${SURVEY.refitTo} % comprises, un mois au chantier. Sinon, vendez-le (onglet Navire).`));
  if (!open) return out;
  if (ship.busyWhat) { out.push(h('p.muted', 'Impossible pendant une opération en cours.')); return out; }
  const chips = [];
  if (q) chips.push(h('button.btn.pay.small', { onclick: () => app.act(() => act.survey(state, ship.id), { sound: 'pay' }) }, payText(refit ? `Refondre · ${money(q.cost)} · ${duration(q.hours)}` : `Faire l'inspection · ${money(q.cost)} · ${duration(q.hours)}`)));
  else out.push(h('p.muted', refit ? 'Une refonte demande un chantier moyen ou grand.' : `Pas de chantier à ${PORTS[ship.port].name}.`));
  // Pays sous embargo : un certificat de complaisance, en un jour (le risque est dit avant de payer).
  const fq = fakeQuote(state, ship);
  if (fq) {
    const odds = pctOf(certOdds()), fine = money(certFine(ship)), virtue = -SURVEY.fake.virtue;
    const risk = refit ? `Vertu −${virtue}. Chaque port exigeant peut le découvrir (${odds}) : détention le temps d'une vraie refonte au prix fort, amende de ${fine} et confiance en baisse. Il ne répare rien.`
      : `Vertu −${virtue}. Chaque port exigeant peut le découvrir (${odds}) : détention le temps d'une vraie inspection au prix fort, amende de ${fine} et confiance en baisse.`;
    chips.push(h('button.btn.pay.small', { title: risk, onclick: async () => {
      if (await confirmBox('Certificat de complaisance ?', h('div', [h('p', `${money(fq.cost)}, un jour.`), h('p', risk), justWarn(state.companies[ship.owner])]), `Payer · ${money(fq.cost)}`, { pay: true })) app.act(() => act.survey(state, ship.id, { fake: true }), { sound: 'pay' });
    } }, payText(`📋 Certificat de complaisance · ${money(fq.cost)} · 1 j`)));
  }
  if (chips.length) out.push(h('div.chips', chips));
  return out;
}

export function laidUpTab(app, ship) {
  const { state } = app;
  const T = SHIP_TYPES[ship.type];
  return h('div', [
    h('p', 'Le navire est désarmé : équipage réduit, coûts fixes minimaux.'),
    h('div.chips', [
      h('button.btn.pay.small', { onclick: () => app.act(() => act.reactivate(state, ship.id)) }, payText(`Réarmer · ${money(20000 + T.opex * 3)} · 2 j`)),
      sellButton(app, ship, { close: true }),
    ]),
  ]);
}

// Immobilisé par les inspecteurs : ce qu'ils exigent est payé et en cours (« en cours » dans le carnet).
const heldRepairText = (ship) => (ship.repairJobs?.length || ship.repairTo != null ? 'Immobilisé par les inspecteurs : les travaux qu\'ils exigent sont payés et en cours. Vous pouvez en demander plus au chantier.'
  : 'Inspection imposée par les autorités : déjà payée, en cours.');

export function busyTab(app, ship) {
  const { state, ctx } = app;
  const left = Math.max(0, ship.busyUntil - state.t);
  if (ship.seized) return h('div', [h('p', shipStatusText(state, ctx, ship) + '.'), h('div.chips', [h('button.btn.small.danger', { onclick: () => seizedDialog(app, ship.id) }, 'Décider')])]);
  const box = h('div', [h('p', `${capital(ship.busyWhat)} : encore ${duration(left)} (fin le ${date(ship.busyUntil, true)}).`)]);
  if (act.heldForRepair(ship)) {
    // Le joueur garde la main : les travaux exigés sont en cours, il peut en demander plus (le carnet) ou vendre le navire
    // en l'état.
    const detained = ship.busyWhat === 'détention';
    box.append(h('p.hint', heldRepairText(ship)));
    box.append(logbookEl(app, ship));
    if (detained) {
      const refund = ship.detentionCost ? ship.detentionCost * left / Math.max(1, ship.busyUntil - (ship.detentionStart ?? state.t)) : 0;
      const value = eco.salePrice(state, ship);
      box.append(h('div.chips', [h('button.btn.small.danger', { disabled: hasCargo(ship), onclick: async () => {
        if (await confirmBox(`Vendre le ${ship.name} en l'état ?`, h('div', [h('p', `Le courtier en offre ${money(value)}, plus ${money(refund)} de réparations remboursées.`), lastShipWarn(state, ship)]), 'Vendre')) app.act(() => act.sellShip(state, ctx, ship.id), { close: true });
      } }, `Vendre en l'état · ${money(value + refund)}`)]));
    }
  }
  if (state.strikes[ship.port] > state.t) box.append(h('p.warn-text', `Grève en cours à ${portName(ship.port)} jusqu'au ${date(state.strikes[ship.port], true)}.`));
  if (portStormText(state, ship.port)) box.append(h('p.warn-text', portStormText(state, ship.port))); // ouragan sur le port (sim/hurricanes.js)
  if (ship.plan) {
    const p = act.planVoyage(state, ctx, ship, ship.plan.to, ship.plan.speed);
    box.append(h('div.card.highlight', [
      h('div.card-main', [
        h('div.card-title', `Départ programmé pour ${portName(ship.plan.to)}`),
        h('div.card-sub', p.error ? p.error : isElectric(ship) ? `${num(p.nm)} milles à ${num1(ship.plan.speed)} nœuds · ${days(p.seaDays)} de mer · batterie ${pctOf(p.needFuel / tankOf(ship))}${ship.plan.autoRefuel ? ' (recharge faite au départ)' : ''}`
          : isSail(ship) ? `${num(p.nm)} milles à ${num1(p.speed)} nœuds, à la voile · ${days(p.seaDays)} de mer`
          : `${num(p.nm)} milles à ${num1(ship.plan.speed)} nœuds · ${days(p.seaDays)} de mer · ${num(p.needFuel)} t de carburant${ship.plan.autoRefuel ? ' (plein fait au départ)' : ''}`),
      ]),
      h('div.card-side', [h('button.btn.small.ghost', { onclick: () => app.act(() => act.cancelPlan(state, ship.id)) }, 'Annuler le départ')]),
    ]));
  } else {
    box.append(h('p.muted', { title: 'Donnez vos ordres à la fin de l\'opération, ou programmez le départ dès maintenant dans l\'onglet suivant.' }, 'Aucun départ programmé.'));
  }
  return box;
}
