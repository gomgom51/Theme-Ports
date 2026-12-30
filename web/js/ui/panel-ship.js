// Fiche d'un navire : contrats, négoce, chantier, départ, voyage en cours, équipage, et le navire lui-même (fiche, revente,
// journal).
import { familyDiscount, familyBlocked, winterPayK, gradeBonus, seaLearnK, greenVirtueK } from '../sim/home.js';
import { depotShipBox } from './depot.js';
import { shipChallenge } from './challenge.js';
import { feedsGranary, grainOffers } from '../sim/trident/granary.js';
import { takeGrain } from '../sim/trident/acts.js';
import { errandTick } from './summerkit.js';
import { departSpots } from './aim.js';
import { briefWarning } from './summersea.js';
import { passButtons } from './summergames.js';
import { sellButton, canSell } from './sellship.js';
import { shipNamed, captainNamed, cashQuip, sailAsk, nameRefused } from './eggs.js';
import { searchText } from './panels.js';
import { PORTS, PORT_IDS, MAP_IDS, FLAGS } from '../data/ports.js';
import { say } from '../data/guest.js';
import { farOpen } from '../sim/far.js';
import { boxLine } from './farport.js';
import { SHIP_TYPES, CAPTAIN_NAMES, SURVEY } from '../data/ships.js';
import { surveyOpen, surveyLate, surveyStage, surveyDaysLeft, surveyQuote, surveyEstimate, fakeQuote, refitDue } from '../sim/survey.js';
import { certFine, certOdds } from '../sim/incidents.js';
import { GOODS, HOLDS, USEFUL_GOODS, OIL_GOODS, isCleanGood } from '../data/goods.js';
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { shipById, shipsOf, contractById, portName, creditLimit, creditRoom, cargoLoans, LOAN_FEE, interestRate, loanOwedAt, hasCargo, boxLeft } from '../sim/core.js';
import { quoteSellNow, priceSwing, tradeVerdict, cargoUnitNow, tenderRoom, tenderSeen, lenderTerms, FINANCE, financedShare, loanQuote, lotAt, lotRoom, lotSeen, buyableStock, buysHere, DUBIOUS, dubiousAt, dubiousStory, dubiousRisk, dubiousSellable } from '../sim/trade.js';
import { weatherAt } from '../sim/events.js';
import { skipOf, portStormOf, stormThe, HURRICANE } from '../sim/hurricanes.js';
import { hurricaneWindow, hurricaneSetting, stormPill, portStormText, portStormTag } from './hurricane.js';
import { pointAlong } from '../sim/routing.js';
import { CANAL_NAMES } from '../sim/context.js';
import { h, money, tonnes, num, num1, numMax1, pct, pctOf, date, duration, days, bar, confirmBox, promptBox, dialog, searchBox, fold, tips, payText } from './dom.js';
import { artForShip } from './shipart.js';
import { SHIP_ART } from './shipshapes.js';
import { shipStats, radarEl } from './radar.js';
import { flagEl } from './flags.js';
import { watersLabel } from './waters.js';
import { riskLine, riskSummary, foulLine } from './payment.js';
import { reasonsEl, lockEl, pro, but, risk } from './tile.js';
import { adviseContract, adviceRibbon, openGate } from './firstgame.js';
import { contractK, hasDeed, PERKS } from '../sim/perks.js';
import { gaugeInfo, tankEl, hullBarEl, fuelCaption, hullCaption, hullTitle, fuelTitle, qtyText, defectLoss, sailWords } from './gauge.js';
import { reefLine, reefDetour } from './reefs.js';
import { reefName } from '../sim/reefs.js';
import { riskLines, crewInfo, isStrict, hullLine, certLine, fragileLine, justWarn, lastShipWarn } from './risk.js';
import { shadyLines, offersTab, offersLink, hasOffersTab, papersCard, maybeProposeParcel, embargoStamp, riskWords } from './shady.js';
import { piracyLine, patrolLine, guardFixes } from './piracy.js';
import { jobTag, jobWarn, jobReasons } from './seajobs.js';
import { withJob, stateBill } from '../sim/seajobs.js';
import { portServicesLink } from './plots.js';
import { isEmbargoed, taintActive, markDays, sanctionPreview, papersActive, SANCTION, SANCTION_VIRTUE, sanctionK } from '../sim/shady.js';
import { gangName } from '../data/sanctions.js';
import * as crew from '../sim/crew.js';
import { briscardCard, destPayInfo, crewPic, trendTag, trendReason, hasFlair, feelsTrend, repairTipCard, fuelTipLine } from './intel.js';
import { fuelAdvice, repairAdvice } from '../sim/advice.js';
import { isSeasonal, iceRisk, forecastText, escortText, iceClass } from '../sim/ice.js';
import { darkLines, seizedDialog, boardCard, vendettaAsk } from './dark.js';
import { contactsCard, partnerLine, partnerTag, partnerReason, gangCutLine } from './mafia.js';
import { partnerCut } from '../sim/mafia.js';
import { respectLine, respectReason } from './lowrespect.js';
import { routeChip } from './route.js';
import { prospectOdds, canProspect, startProspect, PROSPECT } from '../sim/prospect.js';
import { grudgeAt, aidVirtue, vendettaOf } from '../sim/dark.js';
import { NAVY, navyOp, navyDone, navyName } from '../sim/navy.js';
import { virtueCap, slowShare, slowVirtue, VIRTUE_SOURCES } from '../sim/core.js';
import { speedStrip } from './speedstrip.js';
import { imageFactor, shipperK, trustedK, trustedNext, IMAGE_PAY, RESERVE_BONUS, ABANDON, abandonFee, clientRel, relationOf, LOYAL } from '../sim/clients.js';
import { CLIENTS, STYLE_SAY } from '../data/clients.js';

// Commercer avec un pays sous embargo marque le navire un an : on demande avant, si le
// navire est encore « propre ». Renvoie true pour continuer.
// « Réservé pour vous » : trois origines, trois explications (chargeur fidèle, piste du démarchage, contrat familial).
// Au doigt (tablette) : l'appui long sur un contrat ou un port dessine sa route sur la carte, comme le survol à la
// souris ; elle reste jusqu'au toucher suivant.
function pressRoute(app, el, routeOf) {
  longPress(el, () => { const r = routeOf(); if (!r) return false; app.hoverRoute(r, { press: true }); }, () => app.hoverRoute(null, { press: true }));
  return el;
}

function reservedTip(c) {
  const until = date(c.reservedUntil, true);
  if (c.family) return `Contrat familial : votre port d'attache vous le garde jusqu'au ${until}, sans exigence de confiance.`;
  if (c.prospect) return `Piste de vos commerciaux : gardée pour ce navire jusqu'au ${until}, avec un fret ${Math.round((1 - PROSPECT.pay) * 100)} % moins payé (on est venu le chercher).`;
  return `Votre chargeur fidèle vous le propose en priorité jusqu'au ${until}, avec un fret ${Math.round(RESERVE_BONUS * 100)} % plus élevé.`;
}
// Une cargaison promise à la marine (sim/navy.js) : à quoi elle sert, où en sont les autres.
function navyTip(state, company) {
  const op = navyOp(state, company.id);
  return op ? `Opération de la marine (${navyName(op)}), cargaisons arrivées : ${navyDone(op)} sur ${op.cargoes.length}. Toutes à livrer avant le ${date(op.until, true)} : ${NAVY.order} points de cap moral à la dernière.` : null;
}
// Seconde ligne d'une destination d'Appareiller : ses étiquettes, ou rien (la ligne reste sur une seule rangée).
const sailTags = (tags) => (tags.some(Boolean) ? h('span.sail-tags', tags) : null);
// Le grenier vide de Grace (sim/trident/granary.js) : ce port compte, à côté de son nom partout où l'on choisit où vendre du grain.
const grainTag = (state, port, good) => (feedsGranary(state, port, good) ? h('span.tag.good', { title: 'Le grenier vide : tout grain débarqué ici compte pour le trident.' }, '🔱 grenier') : null);
const EMBARGO_TAG = () => h('span.tag.warn', { title: 'Pays sous embargo : y commercer marque le navire un an (amendes possibles dans les pays qui appliquent les sanctions).' }, '⚖ embargo');
// value : la valeur commercée (l'amende en est une part) ; gain : ce qu'il en reste, et `after`, une fois quoi payé.
async function embargoOk(app, ship, port, value, gain, after = 'une fois le voyage payé') {
  if (!isEmbargoed(port)) return true;
  const co = app.state.companies[ship.owner];
  if (taintActive(app.state, ship)) return !justWarn(co) || confirmBox(`Commercer avec ${PORTS[port] ? portName(port) : 'ce pays'} ?`, h('div', [justWarn(co)]), 'Oui, commercer'); // « Le Juste » se perd même navire déjà marqué
  const risk = sanctionPreview(app.state, ship, value);
  openGate(app, 'virtue'); // première partie : la vertu entre en scène le jour où elle est en jeu
  const months = Math.round(markDays(app.state, ship) / 30), top = SANCTION.max * sanctionK(co);
  // L'amende grandit avec chaque affaire du navire sous embargo : le chiffre d'aujourd'hui est un minimum (choix du
  // propriétaire 2026-12-24 : « just add minimum, hover to know more »).
  const grows = [`L'amende vaut ${pctOf(SANCTION.share * sanctionK(co))} de tout ce que ce navire commerce avec ces pays pendant ces ${months} mois (achats, ventes et frets), et au moins ${money(SANCTION.min * sanctionK(co))}.`,
    `Si la douane vous prend après celle-ci : ${money(risk.fine)}. Chaque nouvelle affaire sous embargo avec ce navire s'y ajoute, jusqu'à ${money(top)}.`,
    'Une fois l\'amende payée, la marque du navire s\'efface.'];
  // Deux colonnes, ce qu'on gagne et ce qu'on risque, puis la vertu (choix du propriétaire, 2026-12-22).
  return dialog({ title: `${portName(port)} : un pays sous embargo`, cls: 'embargo-ask', body: h('div', [
    h('div.gain-risk', [
      h('div', [h('div.gr-k', gain >= 0 ? 'Vous gagnez' : 'Vous perdez'), h('div.gr-v', { class: gain >= 0 ? 'pos' : 'neg' }, `≈ ${money(Math.abs(gain))}`), h('div.small', after)]),
      h('div', { title: tips(grows) }, [h('div.gr-k', `Vous risquez, pendant ${months} mois`), h('div.gr-v.neg', [h('span.gr-pre', risk.fine < top ? 'amende minimum' : 'amende'), money(risk.fine)]),
        h('div.small', `${pct(risk.odds * 100)} de risque à chaque escale du ${ship.name} en Europe, en Amérique du Nord, au Japon, en Corée ou en Océanie`)]),
    ]),
    h('div.standing-block', [h('span.sb-icon', { 'aria-hidden': 'true' }, '💚'), h('div', [h('b', 'La vertu : votre nom dans la presse'), h('div.small', `Si vous êtes pris, la presse en parle et vous perdez ${SANCTION_VIRTUE} points de vertu. Certains chargeurs paient mieux un nom propre.`)])]),
    papersActive(app.state, ship) ? h('p.warn-text', 'Ses papiers réécrits tomberont : le tampon revient, ancienne piste comprise.') : null,
    justWarn(co),
  ]), buttons: [{ label: 'Laisser cette affaire', value: false, kind: 'ghost' }, { label: 'Prendre le risque', value: true }] });
}
import { EQUIPMENT } from '../data/equipment.js';
import { hasEquip, equipPrice, canEquip, installEquipment, removeEquipment, removeBlock, defence, refitQueue, installBlock, gearOpen } from '../sim/equipment.js';
import { gearPic, gearMini, gearWorth, shipBuffs } from './gear.js';
import { portPlaque } from './portplaque.js';
import { livingBerth, livingDock, livingSea } from './living.js';
import { yardRibbon } from './yards.js';
import { rolesEl } from './shiproles.js';
import { gradeEl } from './grade.js';
import { CREW_LEVELS } from '../data/ships.js';
import { inspectionThreshold, SEAWORTHY, STORM_SINK_BELOW, holdSerious } from '../sim/incidents.js';
import { yardSpecialty, holdingDefects } from '../sim/defects.js';
import { DEFECT } from '../data/defects.js';
import { logbookEl, openLogbook, defectTotalsEl } from './logbook.js';
import { shipRecap } from './recap.js';
import { openPump } from './pump.js';
import { onOrders, canLine, canCaptain, lineWhy, captainWhy } from '../sim/orders.js';
import * as O from '../sim/orders.js';
import { captainArrives, ordersRow, ordersTab, lineTick, lineWanted, startLine, takeBackFlow } from './orders.js';
import { shipDwt, underWarranty, techKnots, techBurn, isElectric, isSail, tankOf, canCharge, rangeDays, realKnots, shipDraft } from '../sim/tech.js';
import { TECH_START, ELECTRIC } from '../data/tech.js';
import { TRIDENT } from '../data/trident.js';
import { longPress } from './tooltip.js';
import { saleReceipt, saleReceiptOn, receivedTip } from './salereceipt.js';
import { orderK } from '../sim/order.js';
import { piracyNow, piracyRisk } from '../sim/piracy.js';
import { typePick } from './cargolist.js';

const STATUS_ICON = { sea: '🌊', port: '⚓', laidup: '💤' };

export function shipStatusText(state, ctx, ship) {
  if (ship.seized) return ship.seized.by === 'justice' ? `Confisqué par la justice à ${portName(ship.port)} — caution de ${money(ship.seized.ransom)}`
    : ship.seized.kind === 'crew' ? `Équipage enlevé à ${portName(ship.port)} — rançon de ${money(ship.seized.ransom)}` : `Aux mains d'un gang à ${portName(ship.port)} — rançon de ${money(ship.seized.ransom)}`;
  const iced = ship.iced && ship.status !== 'sea' ? ' · pris par les glaces' : '';
  if (ship.status === 'laidup') return `Désarmé à ${portName(ship.port)}${iced}`;
  if (ship.status === 'port') {
    if (iced && !ship.busyWhat) return `Pris par les glaces à ${portName(ship.port)} — en attente d'ordres`;
    if (ship.busyWhat) {
      const left = Math.max(0, ship.busyUntil - state.t);
      const plan = ship.plan ? `, puis départ pour ${portName(ship.plan.to)}` : '';
      const saved = handlingSaved(ship);
      if (saved >= 1) return `${cap(ship.busyWhat)} à ${portName(ship.port)} (encore ${duration(left)} · logisticiens −${duration(saved)})${plan}`;
      return `${cap(ship.busyWhat)} à ${portName(ship.port)} (encore ${duration(left)})${plan}`;
    }
    if (ship.orders?.calling) return `À quai à ${portName(ship.port)} — le capitaine vous appelle`;
    if (onOrders(ship)) return ship.orders.kind === 'line' ? `À quai à ${portName(ship.port)} — ligne régulière, il repart seul` : `À quai à ${portName(ship.port)} — le capitaine cherche un chargement`;
    return `À quai à ${portName(ship.port)} — en attente d'ordres`;
  }
  const v = ship.voyage;
  if (v.waitCanal) return `Bloqué devant le ${CANAL_NAMES[v.waitCanal]} (cap sur ${portName(v.to)})`;
  if (v.stalledUntil > state.t) return `Avarie en mer, réparation en cours (cap sur ${portName(v.to)})`;
  return 'En mer'; // la destination et l'arrivée s'affichent à part, bien en vue (shipRoute)
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// Heures gagnées par les logisticiens sur le chargement ou le déchargement en cours (cargaison encore à bord).
function handlingSaved(ship) {
  if (!['chargement', 'déchargement'].includes(ship.busyWhat) || !ship.cargo || !crew.rank(ship, 'logistique')) return 0;
  return eco.handlingHours(ship.port, ship.cargo.hold, ship.cargo.qty, ship.type) * (1 - crew.skillHandling(ship));
}

// Destination, arrivée et date limite du contrat d'un navire (en mer, ou départ programmé).
export function shipRoute(state, ctx, ship, compact = false) {
  const contract = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  if (ship.status === 'sea') {
    const eta = etaOf(state, ctx, ship);
    return routeChip(ship.voyage.to, { eta, deadline: contract?.deadline ?? null, late: !!contract && eta > contract.deadline, compact });
  }
  if (ship.plan) return routeChip(ship.plan.to, { deadline: contract?.deadline ?? null, compact });
  return null;
}
export function etaOf(state, ctx, ship) {
  const route = ctx.shipRoute(ship);
  if (!route) return state.t;
  const v = ship.voyage, wait = Math.max(0, (v.waitStorm?.until || 0) - state.t); // il laisse passer un ouragan
  const shut = v.anchor ? Math.max(0, (portStormOf(state, v.to)?.until || 0) - state.t) : 0; // au mouillage devant un port fermé
  return state.t + wait + shut + Math.ceil(Math.max(0, route.nm - v.progress) / realKnots(ship, v.speed)); // vitesse réelle : avaries, mécaniciens, moteurs
}

// Glaces : ce qu'il faut savoir avant de partir (port saisonnier à l'arrivée, port pris au
// départ, passage du Nord-Est). plan : résultat de planVoyage.
export function iceLines(state, ship, to, plan) {
  const out = [];
  if (plan?.escortOut != null) out.push(h('div.risk-line.warn-text', `🧊 ${portName(ship.port)} est pris par les glaces : escorte d'un brise-glace au départ, ${escortText(ship, state, plan.escortOut)}.`));
  if (plan?.iceRisk >= 1) out.push(h('div.risk-line.warn-text', `❄ ${portName(to)} sera pris par les glaces à l'arrivée (${plan.iceText}) : escorte d'un brise-glace obligatoire (${escortText(ship, state, plan.iceFee)}), et de nouveau pour repartir.`));
  else if (plan?.iceRisk > 0) out.push(h('div.risk-line.warn-text', `❄ ${portName(to)} : ${plan.iceText}. Risque qu'il soit pris à votre arrivée : ${pct(plan.iceRisk * 100)}. Il faudrait alors un brise-glace (${escortText(ship, state, plan.iceFee)}), et de nouveau pour repartir.`));
  else if (to && isSeasonal(to)) out.push(h('div.risk-line', `❄ Port saisonnier, libre de glace à votre arrivée (${forecastText(state, to, ship)}).`));
  if (plan?.canals?.includes('nsr')) out.push(h('div.risk-line', `🧊 Par le passage du Nord-Est, sûr jusqu'à votre passage (${forecastText(state, 'nsr', ship)}).`));
  return out;
}

function stat(label, value, extra) {
  return h('div.stat', [h('div.stat-label', label), h('div.stat-value', value), extra || null]);
}

// Coût complet estimé d'un voyage avec chargement et déchargement.
function tripEstimate(app, ship, to, speed, qty = 0, hold = null) {
  const { state, ctx } = app;
  const p = act.planVoyage(state, ctx, ship, to, speed);
  if (p.error && !p.route) return p;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const portH = qty && hold ? eco.handlingHours(ship.port, hold, qty, ship.type) + eco.handlingHours(to, hold, qty, ship.type) : 0;
  const totalDays = p.seaDays + portH / 24;
  const fixed = eco.fixedDayCost(T, company.flag, 'active', eco.ageYears(state, ship), ship.crew) * totalDays;
  return { ...p, totalDays, cost: p.fuelCost + p.fees + fixed, portH };
}

// La fiche complète d'un navire : points forts et faibles, radar et chiffres repliés. En haut de l'onglet Navire (et sur le
// navire d'un concurrent) ; l'en-tête commun ne garde que l'image, l'état et le carburant.
function shipDetails(state, ship) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const age = eco.ageYears(state, ship);
  // Revue débutants (2026-11-30) : les atouts et défauts en vue ; le radar et les chiffres repliés.
  return h('div.ship-sheet.later', [
    h('div.ship-caption', [typePick(state, 'b', T.name, ship.type, { gen: ship.gen || 0, key: `s${ship.id}` }), ` · ${SHIP_ART[ship.type].L} m · ${tonnes(shipDwt(ship))} · ${num1(T.speed + techKnots(ship))} nœuds`]),
    rolesEl(ship.type, { ship, age }),
    fold('fiche-carac', 'Caractéristiques', h('div.ship-sheet-top', [radarEl(shipStats(ship.type, { condition: ship.condition, age }), { color: company.color, size: 220 }), h('div.ship-sheet-side', h('div.ship-stats', [
      stat('Cargaison', ship.cargo ? [`${GOODS[ship.cargo.good].icon} ${tonnes(ship.cargo.qty)}`, ship.cargo.damage > 0.005 ? ' · ' : null, ship.cargo.damage > 0.005 ? h('span', `avariée ${pct(ship.cargo.damage * 100)}`) : null] : 'Cales vides'),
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

// Visite du chantier (sim/survey.js) : une ligne courte quand elle approche ou est en retard, et le faux certificat.
function surveyLines(state, ship) {
  const out = [];
  const stage = ship.status === 'laidup' ? null : surveyStage(state, ship);
  if (stage === 'late') {
    const due = date(ship.surveyDue, true);
    out.push(refitDue(ship)
      ? h('div.risk-line.neg', { title: `Grande refonte en retard depuis le ${due} : les chargeurs refusent le navire (ni contrat ni négoce). Il peut naviguer à vide jusqu'à un chantier.` }, '🔧 Grande refonte en retard · chargeurs refusés')
      : h('div.risk-line.neg', { title: `Inspection au chantier en retard depuis le ${due} : les chargeurs refusent le navire (ni contrat ni négoce). Il peut naviguer à vide jusqu'à un chantier.` }, '🔧 Inspection au chantier en retard · chargeurs refusés'));
  } else if (stage) {
    const due = date(ship.surveyDue, true), cost = money((surveyQuote(state, ship) || surveyEstimate(state, ship)).cost);
    out.push(h(`div.risk-line${surveyDaysLeft(state, ship) <= SURVEY.sail ? '.warn-text' : ''}`, { title: `À faire dans un port à chantier (onglet Chantier), ou vendez le navire avant (${money(eco.salePrice(state, ship))} aujourd'hui). En retard, les chargeurs le refuseront.` },
      refitDue(ship) ? `🔧 Grande refonte avant le ${due} · ≈ ${cost}` : `🔧 Inspection au chantier avant le ${due} · ≈ ${cost}`));
  }
  if (ship.fakeCert) out.push(h('div.risk-line.warn-text', { title: `Certificat de complaisance acheté à ${portName(ship.fakeCert.port)}. Chaque port exigeant peut le découvrir : détention le temps d'une vraie inspection au prix fort, amende de ${money(certFine(ship))} et confiance en baisse. Une vraie inspection le remplace.` }, `📋 Faux certificat · ${pctOf(certOdds())} de risque par port exigeant`));
  return out;
}

// Navire suivant de la même flotte (Maj : le précédent), dans l'ordre de la flotte : le bouton après le nom et Tab
// sur une fiche de navire (demande du propriétaire 2026-12-19). Ailleurs, Tab garde le navire qui attend vos ordres.
export function nextShip(app, ship, dir = 1) {
  const list = shipsOf(app.state, ship.owner);
  if (list.length < 2) return;
  const at = list.findIndex((s) => s.id === ship.id);
  const next = list[(at + dir + list.length) % list.length];
  app.open('ship', next.id);
  app.focusShip(next.id, { quiet: true });
}
// ❮ ❯ autour du nom, même bouton, même forme, sur la ligne du nom (choix du propriétaire 2026-12-19, option B).
function shipFlipBtns(app, ship) {
  if (shipsOf(app.state, ship.owner).length < 2) return {};
  return {
    titlePrev: h('button.icon-btn.ship-flip', { title: 'Navire précédent (Maj+Tab)', 'aria-label': 'Navire précédent', onclick: () => nextShip(app, ship, -1) }, '❮'),
    titleNext: h('button.icon-btn.ship-flip', { title: 'Navire suivant (Tab)', 'aria-label': 'Navire suivant', onclick: () => nextShip(app, ship, 1) }, '❯'),
  };
}

// Les équipements posés, en petites images sous les boutons de l'en-tête (demande du propriétaire 2026-12-19) : le nom
// et l'effet au survol ; un clic ouvre l'onglet Navire (vos navires). Les gardes armés y sont pendant le voyage.
function gearStrip(app, ship, mine) {
  const ids = [...(ship.equipment || []).filter((id) => EQUIPMENT[id]), ...(ship.voyage?.guards ? ['gardes'] : [])];
  if (!ids.length) return null;
  const tip = (id) => (id === 'gardes' ? 'Gardes armés à bord pour ce voyage' : `${EQUIPMENT[id].name} : ${EQUIPMENT[id].short}`);
  return h('div.ship-gear', ids.map((id) => (mine
    ? h('button.ship-gear-btn', { title: `${tip(id)} (onglet Navire)`, 'aria-label': tip(id), onclick: () => app.open('ship', ship.id, 'journal', { focus: 'this-ship' }) }, gearMini(id))
    : h('span.ship-gear-btn', { title: tip(id) }, gearMini(id)))));
}
// Le nom du navire centre la carte sur lui (demande du propriétaire 2026-12-19, à la place du bouton ◎).
const shipTitle = (app, ship) => h('button.ship-locate', { title: 'Centrer sur la carte', onclick: () => app.focusShip(ship.id) }, ship.name);

// Des points d'équipage à attribuer : un rappel au pied de l'en-tête, sur les autres onglets, jusqu'à ce qu'ils le soient (demande du
// propriétaire, 2026-12-25 : « so players dont forget to give them »). L'onglet Équipage a déjà sa ligne et ses boutons.
function crewDue(app, ship) {
  const free = crew.pointsFree(ship);
  if (!free) return null;
  return h('button.crew-due', { type: 'button', onclick: () => app.open('ship', ship.id, 'equipage') }, [
    crewPic('🧔'),
    h('span.crew-due-text', [h('b', free === 1 ? 'Un point d\'équipage à attribuer' : `${free} points d'équipage à attribuer`), h('span', 'Votre équipage a appris en mer : choisissez sa spécialité.')]),
    h('span.btn.small.primary', 'Choisir'),
  ]);
}

export function shipPanel(app, id, tab) {
  const { state, ctx } = app;
  const ship = shipById(state, id);
  if (!ship) return { title: 'Navire disparu', body: h('p.muted', 'Ce navire n\'existe plus.') };
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const mine = ship.owner === app.ui.activeCompany;

  // En-tête commun à tous les onglets : l'image, l'état et le carburant, puis des lignes courtes.
  // La fiche complète (radar, points forts, chiffres) vit sur l'onglet Navire (shipDetails).
  const at = ship.status === 'sea' ? ship.voyage.to : null;
  // Jauges (ui/gauge.js) : barre de coque marquée aux seuils, cuve graduée avec le besoin de l'étape ; le détail au survol.
  const G = gaugeInfo(state, ctx, ship);
  // Où il est et ce qu'il fait : pastille bleue sur la rangée de la cargaison (« À bord : … »), sous l'image
  // (choix du propriétaire, 2026-11-30 : sur la ligne du contenu du navire, plus à côté du nom).
  const status = h('span.status-line.status-pill', [STATUS_ICON[ship.status] + ' ', shipStatusText(state, ctx, ship)]);
  // L'image vit (ui/living.js) : la côte, le temps et l'heure du voyage en mer, le quai de son port à l'escale, la cale sèche
  // sur l'onglet Chantier là où il y en a un (choix du propriétaire, 2026-12-23). Sans animations, le dessin fixe : la vue de
  // l'avant sur l'onglet Chantier. Un navire désarmé garde toujours cette vue.
  const laidUp = ship.status === 'laidup', bowTab = tab === 'chantier' || laidUp, artTitle = `${T.name} — ${SHIP_ART[ship.type].L} m`;
  const inDock = tab === 'chantier' && ship.status === 'port' && PORTS[ship.port]?.repair;
  const live = laidUp ? null : (ship.status === 'sea' ? livingSea : inDock ? livingDock : livingBerth)(app, ship, artTitle);
  const glance = h('div.ship-glance', [
      live ? h('div.ship-hero-art', [live]) : h('div.ship-hero-art', { html: artForShip(state, ship, { slot: 'hero', ...(bowTab ? { view: 'bow' } : {}) }), title: artTitle }),
      h('div.ship-gauges', [
        // Un clic sur l'état ouvre le carnet d'avaries, sur la cuve la pompe (au port) : choix du propriétaire, 2026-12-19.
        h('div.stat.g-hull', { class: mine ? 'g-click' : null, title: mine ? `${hullTitle(state, ship, G)} Cliquez : le carnet d'avaries.` : hullTitle(state, ship, G),
          onclick: mine ? () => openLogbook(app, ship, repairAdvice(state, ctx, ship, ship.plan?.to || app.form.dest?.[ship.id] || null)) : null },
        [h('div.stat-label', 'État'), h('div.stat-value', pct(ship.condition)), hullBarEl(ship, G), hullCaption(ship, G), defectTotalsEl(ship)]),
        T.sail ? h('div.stat.g-fuel', { title: fuelTitle(state, ctx, ship, G) }, [h('div.stat-label', 'Vent'), h('div.g-tankrow', [tankEl(ship, G), h('div.g-tankinfo', [h('span.stat-value', G.to ? `${num1(G.speed)} nœuds` : `${num(TRIDENT.race.bad)} à ${num(TRIDENT.race.good)} nœuds`), h('span.muted.small', 'aucun carburant')])])])
          : h('div.stat.g-fuel', { class: mine && ship.status === 'port' ? 'g-click' : null, title: mine && ship.status === 'port' ? `${fuelTitle(state, ctx, ship, G)} Cliquez : la pompe.` : fuelTitle(state, ctx, ship, G),
          onclick: mine && ship.status === 'port' ? () => openPump(app, ship) : null }, [h('div.stat-label', G.electric ? 'Batterie' : 'Carburant'), h('div.g-tankrow', [
          tankEl(ship, G, { w: 34, h: 70 }),
          h('div.g-tankinfo', G.electric
            ? [h('span.stat-value', qtyText(G, ship.fuel)), h('span.muted.small', { title: `Autonomie : ${num(rangeDays(ship))} jours de mer à la vitesse de service.` }, `sur ${num(rangeDays(ship))} j`), fuelCaption(state, ship, G)]
            : [h('span.stat-value', `${num(ship.fuel)} t`), h('span.muted.small', `sur ${num(T.tank)} t`), fuelCaption(state, ship, G)]),
        ]),
        // Au port, réservoir entamé : le bouton le dit (la case entière ouvre la pompe ; l'onglet Escale est parti, 2026-12-22).
        mine && ship.status === 'port' && ship.fuel < tankOf(ship) * 0.95 ? h('button.btn.small.g-fill', G.electric ? 'Recharger' : 'Faire le plein') : null]),
      ]),
    ]);
  // Onglet Chantier (choix du propriétaire 2026-12-13) : l'image et les jauges seules, ni l'état du navire, ni
  // l'informateur, ni la cargaison, ni l'assurance : le chantier a sa propre carte juste en dessous.
  const yardOpen = mine && tab === 'chantier' && ship.status !== 'laidup';
  const header = yardOpen ? h('div.ship-head', [glance]) : h('div.ship-head', [
    glance,
    // L'état en tête, puis les ordres permanents (joueur à la barre, ligne régulière, capitaine à la barre), la cargaison au bout.
    // Navire d'un rival ou désarmé : pas de rangée d'ordres, l'état seul.
    (mine && ordersRow(app, ship, status)) || h('div.chips.orders-row', [status]),
    shipRoute(state, ctx, ship), // destination et dates bien en vue
    // Sur un même rang : l'informateur du port (un clic mène à la fiche du port) et les offres discrètes, quand il y en a (leur onglet).
    boxLine(app, ship), // ui/farport.js
    shipChallenge(app, ship), // le défi de l'été (ui/challenge.js) : un drapeau à planter, un port à fouiller, le tour du monde
    mine ? h('div.services-row', [portServicesLink(app, ship), !ship.busyWhat && !onOrders(ship) ? offersLink(app, ship) : null]) : null,
    mine ? h('div.risk-box.oneliners', [...riskLines(state, ship, { route: at != null ? ctx.shipRoute(ship) : null, short: true }), ...shadyLines(state, ship, at, { short: true }),
      ship.contraband ? h('div.risk-line', { title: `Colis discret à bord pour ${portName(ship.contraband.to)} : ${money(ship.contraband.pay)} à la livraison, avant le ${date(ship.contraband.deadline, true)}.` }, `📦 Colis pour ${portName(ship.contraband.to)} · ${money(ship.contraband.pay)} · avant le ${date(ship.contraband.deadline, true)}`) : null,
      ...darkLines(state, ship, at, { short: true }),
      ...surveyLines(state, ship),
      ship.iced && ship.status !== 'sea' ? h('div.risk-line.warn-text', { title: `Pris par les glaces à ${portName(ship.port)} (${forecastText(state, ship.port, ship)}) : pour partir avant, un brise-glace coûte ${escortText(ship, state)}${iceClass(ship) ? ' (classe glace)' : ''}. Sinon, le désarmer pour l'hiver réduit les frais.` }, `🧊 Pris par les glaces · brise-glace ${escortText(ship, state)}`) : null]) : null,
  ]);

  const due = mine && tab !== 'equipage' && crewDue(app, ship);
  if (due) header.append(due);

  const titleStamp = embargoStamp(state, ship); // navire marqué par un embargo : tampon à côté du nom
  const { titlePrev, titleNext } = shipFlipBtns(app, ship); // ❮ avant le nom, ❯ après le nom (et le tampon)
  if (!mine) {
    return {
      title: shipTitle(app, ship), titleStamp, titlePrev, titleNext, subtitle: [typePick(state, 'span', T.name, ship.type, { gen: ship.gen || 0, key: `h${ship.id}` }), ` — ${company.name}`], color: company.color,
      headerActions: [gearStrip(app, ship, false)].filter(Boolean),
      body: h('div', [header, shipDetails(state, ship), h('p.muted', 'Ce navire appartient à une autre compagnie.')]),
    };
  }

  // Onglet Chantier (choix du propriétaire 2026-12-13) : en noir dans un port à chantier, grisé ailleurs mais ouvert (les
  // avaries, le chantier le plus proche) ; pas en mer, où il n'y a rien à y faire (2026-12-22).
  const yardHere = ship.status === 'port' && PORTS[ship.port]?.repair;
  const yardTabDef = ship.status === 'port' && ['chantier', 'Chantier', () => yardTab(app, ship), yardHere ? null : { off: true, title: `Pas de chantier à ${portName(ship.port)} : ni réparations ni équipement ici.` }];
  let tabs;
  if (ship.status === 'sea') tabs = [['voyage', 'Voyage', () => voyageTab(app, ship)]];
  else if (ship.status === 'laidup') tabs = [['desarme', 'Désarmé', () => laidUpTab(app, ship)]];
  else if (ship.busyWhat) {
    tabs = [
      ['attente', 'En cours', () => busyTab(app, ship)],
      onOrders(ship) ? null : ['depart', ship.plan ? 'Modifier le départ' : 'Programmer le départ', () => departTab(app, ship)],
      yardTabDef,
    ].filter(Boolean);
  }
  // Sous ordres, le navire choisit et repart seul : pas de contrats ni de départ à donner.
  else if (onOrders(ship)) tabs = [['ordres', 'Ordres', () => ordersTab(app, ship)], yardTabDef];
  else {
    tabs = [
      ['contrats', 'Contrats', () => contractsTab(app, ship)],
      ['negoce', 'Négoce', () => tradeTab(app, ship)],
      yardTabDef,
      ['depart', 'Appareiller', () => departTab(app, ship)],
      hasOffersTab(state, ship) ? ['discret', 'Offres discrètes', () => offersTab(app, ship)] : null,
    ].filter(Boolean);
    if (ship.cargo?.contractId && !tab) tab = 'depart';
    if (ship.cargo && !ship.cargo.contractId && !tab) tab = 'negoce';
  }
  tabs.push(['equipage', crew.pointsFree(ship) ? 'Équipage ●' : 'Équipage', () => crewSkillsTab(app, ship)]);
  // Le navire lui-même (choix du propriétaire, 2026-12-22 : plus d'onglet Escale ; le carburant est derrière la cuve de
  // l'en-tête, les réparations sur Chantier et derrière l'état).
  tabs.push(['journal', 'Navire', () => shipPage(app, ship)]);

  return {
    title: shipTitle(app, ship),
    titleStamp,
    titlePrev,
    titleNext,
    subtitle: [typePick(state, 'span', T.name, ship.type, { gen: ship.gen || 0, key: `h${ship.id}` }), ` — ${company.name}`],
    color: company.color,
    badge: [company.logo, company.color],
    headerActions: [
      h('button.icon-btn', { title: 'Renommer', 'aria-label': 'Renommer', onclick: async () => {
        const n = await promptBox('Renommer le navire', ship.name);
        if (!n || nameRefused(app, ship, n) || !app.act(() => act.renameShip(state, ship.id, n))?.ok) return; // « Half-Life 3 » chez Valve (ui/eggs.js)
        shipNamed(app, ship); // œuf de Pâques : ce nom cache un mot, un son, une touche sur la carte (data/eggs.js)
      } }, '✎'),
      gearStrip(app, ship, true),
    ].filter(Boolean),
    top: header,
    tabs, tab,
  };
}

// ---------- Contrats ----------
// Contrats du port (les offres discrètes ont leur onglet, ui/shady.js offersTab).
// Revue débutants (2026-11-30) : d'abord les contrats que ce navire peut prendre, puis le démarchage, puis
// les autres, repliés avec leur raison (ouverts quand aucun ne convient : on voit pourquoi).
function contractsTab(app, ship) {
  return h('div', [oilCrisisLine(app, ship), contactsCard(app, ship), boardCard(app, ship), papersCard(app, ship), briscardCard(app, ship), ...contractsBase(app, ship)]);
}
// Crise mondiale du raffinage : dite là où elle se voit (règle n° 1).
function oilCrisisLine(app, ship) {
  const { state } = app;
  if (!eco.oilCrisis(state) || !OIL_GOODS.some((g) => eco.holdFor(ship.type, g))) return null;
  return h('div.card.warn-card', [h('div.card-main', [h('div.card-sub', { title: `Crise mondiale du raffinage : plus aucun contrat ni appel d'offres de pétrole hors des pays sous embargo jusqu'au ${date(state.oilCrisis.until, true)}. Les contrats déjà signés sont honorés.` }, `🛢 Crise du raffinage jusqu'au ${date(state.oilCrisis.until, true)} : plus de contrats de pétrole`)])]);
}
// Démarcher les chargeurs : vos commerciaux proposent le navire (1 à 2 jours), chances annoncées.
function prospectCard(app, ship) {
  const { state } = app;
  if (ship.owner !== app.ui.activeCompany || ship.status !== 'port' || ship.cargo || ship.dark) return null;
  const o = prospectOdds(state, ship, app.ctx);
  const why = canProspect(ship) || o.why;
  const part = (label, v) => (Math.abs(v) >= 0.005 ? h('span.prospect-part', [h('span', label), ' ', h('b', `${v > 0 ? '+' : '−'}${pct(Math.abs(v) * 100)}`)]) : null);
  const instant = crew.talkMaster(crew.rank(ship, 'negociation')); // beaux parleurs au niveau 3 : réponse tout de suite
  // Réponse immédiate : la notification du résultat part tout de suite (sinon, à la fin de l'attente à quai).
  const go = () => { const r = app.act(() => app.withRng((rng) => startProspect(state, rng, ship, app.ctx))); if (r?.notes?.length) app.handleNotes(r.notes); };
  return h('div.card.prospect', [
    h('div.card-main', [
      h('div.card-title', ['📞 ', h('span', 'Démarcher les chargeurs')]),
      instant
        ? h('div.card-sub', { title: `Vos beaux parleurs proposent le ${ship.name} aux chargeurs et ont la réponse tout de suite. Résultat : un contrat taillé pour ce navire, une piste dans un port proche (réservée le temps d'y aller), ou rien.` }, 'Réponse immédiate (beaux parleurs) : un contrat pour ce navire, une piste proche, ou rien.')
        : h('div.card-sub', { title: `Vos commerciaux proposent le ${ship.name} aux chargeurs : 1 à 2 jours à quai. Résultat : un contrat taillé pour ce navire, une piste dans un port proche (réservée le temps d'y aller), ou rien.` }, '1 à 2 jours à quai : un contrat pour ce navire, une piste proche, ou rien.'),
      o.why ? null : h('div.card-sub', [h('span', 'Chances estimées :'), ' ', h('b', pct(o.p * 100)), ' ', h('span.muted', '('),
        ...[part('port', o.parts.port), part('confiance', o.parts.rep), part('chargeurs fidèles', o.parts.loyalty), part('bureau', o.parts.office), part('beaux parleurs à bord', o.parts.talk)].filter(Boolean).flatMap((x, i) => (i ? [', ', x] : [x])),
        h('span.muted', ')')]),
      !o.why && !o.here ? h('div.card-sub.muted', 'Rien à charger ici pour ce navire : en cas de succès, ce sera une piste dans un port proche.') : null,
      why ? h('div.card-why', why) : null,
    ]),
    h('div.card-side', [h('button.btn.small', { disabled: !!why, 'data-guide': why ? null : 'prospect', onclick: go }, 'Démarcher')]),
  ]);
}
// Une affaire en or ne s'annonce nulle part : on la découvre au port. La première fois qu'elle paraît sur la
// fiche d'un de vos navires qui peut la prendre, un son de pièces, et l'offre clignote un instant. Rend le style qui reprend le
// clignotement là où il en était (la fiche se redessine souvent), ou null une fois fini.
const GOLD_BLINK_MS = 2400;
const goldSeenAt = new Map(); // contrat → instant (ms) où il a paru
function goldenFirstSight(app, ship, c) {
  const co = app.state.companies[ship.owner];
  if (ship.owner !== app.ui.activeCompany || !co?.human) return null;
  const key = `golden:${c.id}`;
  if ((co.seenOpps ??= {})[key] == null) { co.seenOpps[key] = app.state.t; goldSeenAt.set(c.id, performance.now()); app.audio.play('gold'); }
  const t0 = goldSeenAt.get(c.id);
  const since = t0 == null ? GOLD_BLINK_MS : performance.now() - t0;
  return since < GOLD_BLINK_MS ? { animationDelay: `-${Math.round(since)}ms` } : null;
}
let lastRows = null; // { state, ship, ok, gold, advised } : les contrats que montre l'onglet ouvert, repris par la carte (mapOffers)
// Un contrat trop loin à cette allure : une fois ralenti, il arrive à l'heure et laisse de l'argent (la visite guidée le montre).
function slowWorth(app, ship, c, speed) {
  const { state } = app, est = tripEstimate(app, ship, c.to, speed, c.qty, c.hold);
  return !est.error && !c.embargo && !c.special && !(eco.latePenalty(c, state.t + est.totalDays * 24) > 0) && contractPay(state, state.companies[ship.owner], c) > est.cost;
}
function contractsBase(app, ship) {
  const { state, ctx } = app;
  lastRows = null;
  const T = SHIP_TYPES[ship.type];
  const fam = familyBlocked(state, state.companies[ship.owner], ship.port);
  if (fam) return [h('p.warn-text', { title: `${portName(ship.port)} est le port familial de ${fam.name} : vous êtes son plus grand concurrent, vous n'y trouvez aucun contrat (ni démarchage). Visez un autre port.` }, `♥ Port familial de ${fam.name} : aucun contrat pour vous ici.`)];
  const list = state.contracts.filter((c) => c.from === ship.port && c.takenBy === null && eco.cargoOpen(c, ship.owner));
  if (ship.dark) return [h('p.muted', 'Les cales sont prises par la cargaison noire : livrez-la avant de prendre un contrat.')];
  if (ship.cargo) return [h('p.muted', 'Les cales ne sont pas vides : vendez ou livrez la cargaison actuelle avant de prendre un contrat.')];
  if (PORTS[ship.port].far) return [h('p.muted', say('isleDeep'))];
  // Le grain de Grace (sim/trident/granary.js) : une carte comme les autres, en tête, pour le port le plus vite rejoint ; signé par takeGrain.
  const grace = ship.owner === app.ui.activeCompany ? grainOffers(state, ctx, ship).filter((o) => !o.late && !act.contractBlock(state, ctx, ship, { ...o, takenBy: null })).sort((a, b) => a.eta - b.eta)[0] : null;
  if (grace) list.unshift(grace);
  if (!list.length) return [h('p.muted', `Aucun contrat au départ de ${portName(ship.port)} pour le moment. De nouvelles offres arrivent chaque jour.`), prospectCard(app, ship)];
  // Vitesse du départ (choix de Clement, 2026-12-05) : la même réglette qu'Appareiller ; durées, coûts, bénéfices et
  // retards suivent, et « Accepter » part à cette allure.
  const speed = app.form.speed[ship.id] ?? ship.pace ?? T.speed;
  const rows = list.map((c) => {
    const block = act.contractBlock(state, ctx, ship, c), why = block?.text ?? null;
    let est = null;
    if (!why) {
      est = tripEstimate(app, ship, c.to, speed, c.qty, c.hold);
      if (est.error) est = { ...est, why: est.error };
    }
    // Le retard probable compte : la pénalité de ce retard (sim/economy.js latePenalty) sort du bénéfice annoncé.
    const late = est && !est.why ? eco.latePenalty(c, state.t + est.totalDays * 24) : 0;
    const profit = est && !est.why ? contractPay(state, state.companies[ship.owner], c) * (1 - late) - est.cost : null;
    // Trop vite pour les soutes (ou la batterie) : le contrat reste dans la liste, et son bouton règle l'allure la plus
    // haute qui passe (choix de Clement, 2026-12-14 : sinon la réglette disparaît avec eux et il faut passer par
    // Appareiller pour ralentir). Hors de portée même au plus lent de la réglette : plus bas, comme avant.
    const slow = !why && est?.why && est.needFuel != null ? act.topSpeed(state, ctx, ship, c.to, speed) : null;
    return { c, why: why || est?.why, block: block || (est?.why ? { k: 'range', text: est.why } : null), est, slow, worth: slow != null && slowWorth(app, ship, c, slow), profit, perDay: profit != null ? profit / Math.max(1, est.totalDays) : -Infinity, late };
  }).sort((a, b) => (!!a.why - !!b.why) || (b.slow ?? 0) - (a.slow ?? 0) || b.perDay - a.perDay);
  const ok = rows.filter((r) => !r.why), slow = rows.filter((r) => r.why && r.slow != null), out = rows.filter((r) => r.why && r.slow == null);
  // « En or » seulement pour ce navire, quand l'affaire bat nettement chacun des autres contrats qu'il peut prendre ici
  // (eco.goldenShown, choix du propriétaire 2026-12-12) ; sinon, une carte ordinaire, sans son.
  const gold = eco.goldenShown(ok);
  const advised = adviseContract(app, ok); // première partie : celui que Petruța montre
  lastRows = { state, ship, ok, gold, advised };
  const card = (r) => contractCard(app, ship, r, speed, gold.has(r.c.id), r.c.id === advised);
  const first = (r) => (r.c.id === advised ? 2 : r.c === grace ? 1 : 0); // Array.sort garde l'ordre des autres
  const shown = [...[...ok].sort((a, b) => first(b) - first(a)), ...slow];
  // La porte la plus proche que la confiance ouvrira (tout le reste convient à ce navire) reste en vue : c'est ce qui montre
  // à quoi sert la confiance. Une seule, hors embargo si possible, la mieux payée à exigence égale. Le reste du port est dans
  // le repli, rangé par raison.
  const doors = out.filter((r) => r.block.k === 'trust').sort((a, b) => (!!a.c.embargo - !!b.c.embargo) || a.block.need - b.block.need || b.c.pay - a.c.pay).slice(0, 1);
  const others = out.filter((r) => !doors.includes(r));
  return [
    ...(shown.length ? speedControl(app, ship, speed, 0) : []),
    shown.length ? h('div.list', shown.map(card)) : h('p.muted', `Aucun contrat pour le ${ship.name} ici aujourd'hui : chaque raison est écrite plus bas.`),
    doors.length ? h('div.list.doors', doors.map((r) => doorCard(app, ship, r, speed))) : null,
    prospectCard(app, ship),
    others.length ? fold(`contrats-hors-${ship.id}`, h('span', [h('span', others.length > 1 ? `Les ${others.length} autres cargaisons du port` : 'L\'autre cargaison du port'), h('span.fold-why', blockSummary(others))]),
      outGroups(others).map(([text, rows]) => h('div.out-group', [lockEl(text), ...rows.map((r) => outRow(app, ship, r, speed))])), { open: !shown.length }) : null,
  ];
}
// Les contrats de l'onglet ouvert, pour la carte (ui/mapoffers.js) : un par ville (le meilleur par jour), cinq au plus, ceux
// qui laissent de l'argent ; ceux qui avertissent (retard probable, embargo) passent après les autres. Pour ses deux premiers
// contrats, celui que Petruța conseille d'abord : l'étiquette verte et sa carte disent la même chose. null : rien à montrer.
const MAP_OFFERS = 5;
export function mapOffers() {
  if (!lastRows) return null;
  const { state, ship, ok, gold, advised } = lastRows, by = new Map(), first = (id) => id === advised;
  for (const r of ok) if (r.profit > 0 && !first(by.get(r.c.to)?.c.id) && (first(r.c.id) || !(by.get(r.c.to)?.perDay >= r.perDay))) by.set(r.c.to, r);
  const list = [...by.values()].map(({ c, est, profit, perDay, late }) => ({
    id: c.id, to: c.to, points: est.route.points, money: money(profit), perDay, days: `${Math.max(1, Math.round(est.totalDays))} j`, icon: GOODS[c.good].icon, gold: gold.has(c.id),
    warn: late > 0 ? 'en retard' : c.embargo ? 'embargo' : jobWarn(state, ship, c),
  })).sort((a, b) => first(b.id) - first(a.id) || !!a.warn - !!b.warn || b.perDay - a.perDay).slice(0, MAP_OFFERS);
  if (!list.length) return null;
  list[0].top = !list[0].warn;
  return { ship, from: ship.port, list };
}
// « 7 trop lourdes · 2 pour un autre navire » : pourquoi le reste du port n'est pas pour ce navire, sans déplier.
const BLOCK_WORDS = [
  ['size', (n) => (n > 1 ? `${n} trop lourdes` : '1 trop lourde')],
  ['hold', (n) => (n > 1 ? `${n} pour une autre sorte de navire` : '1 pour une autre sorte de navire')],
  ['trust', (n) => (n > 1 ? `${n} demandent plus de confiance` : '1 demande plus de confiance')],
  ['port', (n) => (n > 1 ? `${n} vers un port fermé à ce navire` : '1 vers un port fermé à ce navire')],
  ['range', (n) => (n > 1 ? `${n} trop loin` : '1 trop loin')],
];
// Une raison, puis les cargaisons qu'elle ferme : la même phrase n'est pas répétée à chaque ligne.
function outGroups(rows) {
  const groups = new Map(), rank = (r) => { const i = BLOCK_WORDS.findIndex(([k]) => k === r.block.k); return i < 0 ? 9 : i; };
  for (const r of [...rows].sort((a, b) => rank(a) - rank(b))) groups.set(r.block.text, [...(groups.get(r.block.text) || []), r]);
  return [...groups];
}
function blockSummary(rows) {
  const known = BLOCK_WORDS.map(([k, say]) => [rows.filter((r) => r.block.k === k).length, say]).filter(([n]) => n);
  const rest = rows.length - known.reduce((a, [n]) => a + n, 0);
  return [...known.map(([n, say]) => say(n)), rest ? (rest > 1 ? `${rest} pour une autre raison` : '1 pour une autre raison') : null].filter(Boolean).flatMap((x, i) => (i ? [' · ', h('span', x)] : [h('span', x)]));
}

// « Ralentir à 11,5 nœuds » : la réglette du navire à l'allure qui passe (contrat trop loin pour ses soutes, départ que la
// caisse ne paie pas).
const slowButton = (app, ship, v, attrs = {}) => h('button.btn.small.primary', { ...attrs, title: 'Plus lentement, il brûle moins de carburant et le voyage dure plus longtemps.', onclick: () => { app.form.speed[ship.id] = ship.pace = v; app.refresh(); } }, `Ralentir à ${num1(v)} nœuds`);

const embargoRisk = (state, ship) => risk('⚖', taintActive(state, ship) ? 'Pays sous embargo : le navire reste marqué un an de plus' : 'Pays sous embargo : une amende est possible pendant un an', 'Fret bien payé, mais le navire sera marqué un an : amendes possibles dans les pays qui appliquent les sanctions.');
// Les raisons d'un contrat ouvert à ce navire (ui/tile.js) : les délais, l'embargo, le chargeur, la vertu. Les risques
// propres au navire ou au port (coque simple, faux certificat, côte fragile, glaces) gardent leur ligne chiffrée dessous.
function contractReasons(state, ship, c, eta, late, route, speed) {
  const company = state.companies[ship.owner], C = CLIENTS[c.client], out = [];
  const gap = (c.deadline - eta) / 24, spoil = GOODS[c.good].perishable ? 'Marchandise périssable : chaque jour de retard en gâte 4 %.' : null;
  if (late > 0) {
    const n = Math.max(1, Math.round(-gap)), lost = Math.round(eco.lateTrust(late));
    out.push(risk('⏰', late < 0.005 ? `Sans doute quelques heures de retard : ${lost} points de confiance perdus` : n > 1 ? `Sans doute ${n} jours de retard : payé ${pctOf(late)} de moins, et ${lost} points de confiance perdus` : `Sans doute 1 jour de retard : payé ${pctOf(late)} de moins, et ${lost} points de confiance perdus`, spoil));
  } else if (gap >= 3) out.push(pro(`${Math.floor(gap)} jours d'avance`, spoil));
  else out.push(but(gap >= 2 ? '2 jours de marge' : gap >= 1 ? 'Un seul jour de marge' : 'Juste à temps, sans marge', spoil));
  out.push(virtueLine(c)); // avant le chargeur et l'avenir : reasonsEl garde les premières lignes
  if (c.embargo) out.push(embargoRisk(state, ship));
  if (c.special) out.push(...jobReasons(state, ship, c, route, speed)); // convoi de danger, cargaison d'État (sim/seajobs.js)
  if (C) {
    const loyal = relationOf(company, c.client).loyalty >= LOYAL, tip = `${C.name} : fiabilité ${Math.round(clientRel(state, c.client))}/100. ${riskSummary(state, company, c.client, ship)}`;
    out.push(loyal ? pro(`${C.name}, votre partenaire fidèle`, tip) : (C.style === 'ponctuel' ? pro : but)(STYLE_SAY[C.style](C.name), tip));
  }
  if (c.future) out.push(pro('Livré à l\'heure, il relève votre confiance 🤝', `Contrat d'avenir : réservé aux navires neufs de ${c.minGen} ou plus récents, fret mieux payé.`));
  return out;
}
// Ce qui relève le prix affiché (image, port d'hiver, records, confiance, grand volume) : une étiquette ; à plusieurs, une
// seule, et chaque avantage au survol.
function payTags(state, company, c) {
  const tags = [imageTag(company, c), giantTag(c), winterTag(company, c), honourPayTag(state, company, c), trustedTag(company, c), greenTag(company, c)].filter(Boolean);
  return tags.length > 1 ? [h('span.tag.good', { title: tags.map((t) => t.title).join('\n') }, `${tags.length} avantages dans le prix`)] : tags;
}
export const contractPay = (state, company, c) => c.pay * shipperK(company, c) * winterPayK(company, c) * contractK(state, company.id, c);
const goodsTitle = (c) => [h('span.good-icon', GOODS[c.good].icon), `${GOODS[c.good].name} — ${tonnes(c.qty)}`];

// Un contrat que ce navire peut prendre : la marchandise, la route, deux ou trois raisons, la somme et ce qu'il en reste.
function contractCard(app, ship, { c, why, est, slow, worth, profit, perDay, late }, speed, gold = false, advised = false) {
  const { state, ctx } = app;
  const G = GOODS[c.good];
  // Survol : la route du contrat se dessine sur la carte.
  const routeOf = () => { if (est?.route) return est.route; const p = act.planVoyage(state, ctx, ship, c.to, speed); return p.route || null; };
  const company = state.companies[ship.owner];
  const reserved = c.reservedFor === ship.owner && c.reservedUntil > state.t;
  // L'étiquette, le son et le clignotement seulement si l'affaire est en or pour ce navire (gold : il peut la prendre et
  // elle bat nettement ses autres contrats ici, choix de Clement) : ailleurs, elle ne sonne pas, et sonnera la première
  // fois qu'un navire pour qui elle est en or la verra.
  const blink = gold ? goldenFirstSight(app, ship, c) : null;
  // Trop vite pour les soutes : la carte reste nette, et son bouton règle l'allure qui passe (essai de la première heure,
  // 2026-12-22 : « pas assez de carburant », bouton grisé, ne disait pas au débutant qu'il suffit de ralentir).
  const fuelNote = slow != null ? (isElectric(ship) ? `🔋 À cette vitesse, sa batterie ne suffit pas : ${num1(slow)} nœuds au plus pour atteindre ${portName(c.to)}.`
    : `⛽ À cette vitesse, son réservoir ne suffit pas : ${num1(slow)} nœuds au plus pour atteindre ${portName(c.to)}.`) : null;
  const pay = contractPay(state, company, c), eta = why ? null : state.t + est.totalDays * 24;
  // Le détail du bénéfice, au survol : ce que la tuile ne dit plus en toutes lettres.
  const sums = why ? null : `Payé ${money(pay * (1 - late))} − coûts ≈ ${money(est.cost)} (carburant, ports, équipage).\nVoyage ≈ ${days(est.totalDays)}, ${num(c.nm)} milles.`;
  const grace = !!c.charity?.granary; // le grenier vide : à perte, mais c'est le jeu de l'été
  const wary = grace ? false : c.embargo || late > 0 || profit < 0 || (!why && c.special?.kind === 'state' && stateBill(state, ship, c).holding.length > 0); // pas le bouton plein : rien n'interdit, mais rien n'y pousse
  return pressRoute(app, h('div.card.contract', { class: [gold ? 'golden' : '', blink ? 'blink' : '', advised ? 'advised' : '', wary ? 'wary' : ''].join(' '), style: blink, 'data-contract': c.id, onmouseenter: () => app.hoverRoute(routeOf()), onmouseleave: () => app.hoverRoute(null) }, [
    advised ? adviceRibbon() : null,
    h('div.card-main', [
      h('div.card-title', [...goodsTitle(c), grainTag(state, c.to, c.good), c.special ? jobTag(c) : null, gold ? h('span.tag.gold', { title: `Rare : un chargeur pressé paie bien plus que d'habitude. L'offre expire le ${date(c.expires, true)}.` }, '★ affaire en or') : null, c.express ? h('span.tag.warn', { title: `Express : navire de ${num1(c.minSpeed)} nœuds au moins, livraison avant le ${date(c.deadline, true)}, sans marge (prise tard, il faudra forcer l'allure).` }, '⏰ express') : null, c.urgent ? h('span.tag.warn', 'urgent') : null, c.future ? h('span.tag.good', { title: `Contrat d'avenir : réservé aux navires neufs de ${c.minGen} ou plus récents. Fret mieux payé ; livré à l'heure, il relève la confiance des chargeurs.` }, `avenir ${c.minGen}`) : null, (G.pollution || 0) >= 0.2 ? h('span.tag.warn', { title: 'En cas de naufrage ou d\'échouement, risque de marée noire (coût de nettoyage, couvert par l\'assurance si le navire est en état).' }, '☣ polluant') : null, ...payTags(state, company, c), c.navy != null ? h('span.tag.good', { title: navyTip(state, company) }, '🚷 pour la marine') : reserved ? h('span.tag.good', { title: reservedTip(c) }, 'réservé pour vous') : null, c.ice ? h('span.tag.warn', { title: 'Fin de saison : livrable seulement par un navire de classe glace (fret mieux payé).' }, '🧊 classe glace') : null, c.charity && !grace ? h('span.tag.good', { title: 'Aide d\'urgence : payée à prix coûtant partiel (vous perdrez de l\'argent), mais elle rend de la vertu.' }, '❤ aide d\'urgence') : null]),
      routeChip(c.to, { from: c.from, eta, estimate: true, deadline: c.deadline, late: late > 0 }),
      // Une ligne de plus quand la cargaison change la vertu : elle ne tombe pas, et ne chasse aucune autre raison.
      reasonsEl(why ? [virtueLine(c)] : contractReasons(state, ship, c, eta, late, est.route, speed), (c.special ? 4 : 3) + (virtueLine(c) ? 1 : 0)),
      why || c.special?.kind !== 'convoy' ? null : guardFixes(app, ship, est.route, speed, company, orderK(state, 'pirates'), piracyNow(state, withJob(ship, c)), withJob(ship, c)), // il part tout seul une fois chargé : les gardes se prennent ici
      ...(isSeasonal(c.to) || est?.canals?.includes('nsr') ? iceLines(state, ship, c.to, est && !est.why ? est : null) : []),
      c.charity && !grace ? h('div.card-sub', [c.charity.reef ? `❤ ${c.charity.name} : de jeunes coraux pour replanter un récif (${reefName(c.charity.reef)}), payés à prix coûtant partiel. Vertu 💚 +${numMax1(aidVirtue(state, company, c))} si le chargement arrive à l'heure.` : `❤ ${c.charity.name} : aide d'urgence, payée à prix coûtant partiel. Vertu 💚 +${numMax1(aidVirtue(state, company, c))} si elle arrive à l'heure.`, virtueCap(company) < 100 ? ` Plafond de votre vertu : ${virtueCap(company)}.` : null]) : null,
      c.client ? riskLine(state, company, c.client, c.pay) : null,
      why ? null : foulLine(state, company, c),
      hullLine(ship, c.to),
      certLine(ship, c.to),
      fragileLine(c),
      why ? null : reefLine(c, est.route),
      fuelNote ? h('div.card-why', fuelNote) : null,
    ]),
    h('div.card-side', [
      h('div.price', money(pay)),
      why ? null : h('div.keep', { class: profit >= 0 ? 'pos' : 'neg', title: sums }, [h('span', profit >= 0 ? 'Marge ≈' : 'Perte ≈'), ' ', h('b', money(Math.abs(profit)))]),
      why ? null : h('div.keep-day', { title: sums }, `${money(perDay)}/j`),
      fuelNote ? slowButton(app, ship, slow, { 'data-guide': worth ? 'slow' : null }) : h('button.btn.small', { class: wary ? '' : 'primary', 'data-guide': 'accept', onclick: async () => {
        if (c.embargo && !(await embargoOk(app, ship, isEmbargoed(c.from) ? c.from : c.to, c.pay, profit))) return;
        const o = { speed, autoRefuel: true }, r = app.act(() => (grace ? takeGrain(state, ctx, ship.id, c.to, o) : act.acceptContract(state, ctx, ship.id, c.id, o)), { sound: 'crates' });
        if (r?.ok) {
          app.toast(`Chargement en cours. Le ${ship.name} partira automatiquement pour ${portName(c.to)} (plein fait si nécessaire).`);
          await maybeProposeParcel(app, ship, c.to);
        }
      } }, 'Accepter'),
      ...passButtons(app, ship.owner, c), // l'été des associés (ui/summergames.js)
    ]),
  ]), routeOf);
}

// Une porte que la confiance ouvrira : la cargaison convient au navire, il ne manque que des points. La jauge dit combien.
function doorCard(app, ship, { c, block }, speed) {
  const { state, ctx } = app, company = state.companies[ship.owner];
  const routeOf = () => act.planVoyage(state, ctx, ship, c.to, speed).route || null;
  return pressRoute(app, h('div.card.contract.door', { 'data-door': c.id, onmouseenter: () => app.hoverRoute(routeOf()), onmouseleave: () => app.hoverRoute(null) }, [
    h('div.card-main', [h('div.card-title', goodsTitle(c)), routeChip(c.to, { from: c.from, deadline: c.deadline }), reasonsEl([virtueLine(c), c.embargo ? embargoRisk(state, ship) : null])]),
    h('div.card-side', h('div.price', money(contractPay(state, company, c)))),
    lockEl(block.text, { icon: '🤝', have: block.have, need: block.need, hint: 'Chaque livraison à l\'heure vous en rapproche.' }),
  ]), routeOf);
}
// Une cargaison qui n'est pas pour ce navire : une ligne, sous sa raison (outGroups).
function outRow(app, ship, { c }, speed) {
  const { state, ctx } = app, F = FLAGS[PORTS[c.to].flag];
  const routeOf = () => act.planVoyage(state, ctx, ship, c.to, speed).route || null;
  return pressRoute(app, h('div.out-row', { onmouseenter: () => app.hoverRoute(routeOf()), onmouseleave: () => app.hoverRoute(null) }, [
    h('span.out-what', goodsTitle(c)),
    h('span.out-to', [flagEl(PORTS[c.to].flag, F.name), ' ', h('span', portName(c.to))]),
    h('span.out-pay', money(contractPay(state, state.companies[ship.owner], c))),
    ...passButtons(app, ship.owner, c),
  ]), routeOf);
}

// Filtre du négoce (revue débutants, 2026-11-30, demandé par le propriétaire) : écarter les ports sous embargo des
// destinations proposées, pour ne pas suivre sans le voir une « meilleure destination » sanctionnée. Pour la séance.
function embargoFilter(app) {
  const on = !!app.form.noEmbargo;
  return h('div.chips', [h('button.chip', { class: on ? 'active' : '', title: 'Les ports des pays sous embargo restent sur la carte : seulement écartés des destinations proposées ici.', onclick: () => { app.form.noEmbargo = !on; app.refresh(); } }, '⚖ Sans ports sous embargo')]);
}

// ---------- Négoce ----------
// Les ventes estimées sont au cours d'aujourd'hui (sim/trade.js quoteSellNow) : le hasard le fera bouger d'ici
// l'arrivée, d'environ ±priceSwing (dit avant d'acheter, règle n° 1). La tendance n'est sentie que par les vieux
// briscards au niveau 3 (ui/intel.js trendTag).
const swingPct = (g, nDays) => Math.max(1, Math.round(priceSwing(g, nDays) * 100));
function swingHint(state, ship, g) {
  const flair = hasFlair(ship), record = !flair && feelsTrend(state, ship);
  return h('p.hint.small', [`Cours d'aujourd'hui : il peut bouger d'environ ±${swingPct(g, 30)} % en un mois de mer.`, flair || record ? ' ' : null,
    flair ? h('span', 'Vos vieux briscards en sentent la tendance (▲ ▼).') : record ? h('span', 'Votre record « Tout ce qui flotte » en montre la tendance (▲ ▼).') : null]);
}
// Flair à la suite d'une ligne : [' ', tag] ou rien.
function trendAfter(state, ship, p, g, qty, nDays, words = false) {
  const t = trendTag(state, ship, p, g, qty, nDays, words);
  return t ? [' ', t] : [];
}
function tradeTab(app, ship) {
  const { state, ctx } = app;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const here = ship.port;
  if (ship.cargo?.contractId) {
    const c = contractById(state, ship.cargo.contractId);
    return h('p.muted', `Cargaison sous contrat, attendue à ${portName(c?.to)} : pas de négoce possible.`);
  }
  const box = h('div');
  // Marchandise préparée pour un appel d'offres (vieux briscards, ui/intel.js prepFocus) : en tête au port d'achat,
  // oubliée une fois la cargaison achetée.
  const focus = app.form.tradeFocus?.[ship.id];
  if (ship.cargo && focus) delete app.form.tradeFocus[ship.id];
  if (ship.cargo) {
    const G = GOODS[ship.cargo.good];
    const q = act.quoteSale(state, ship);
    const dub = q.dubious; // marchandise louche (lot louche) : où la vendre, et le risque ici
    const loan = ship.cargo.loan;
    box.append(h('div.card.highlight', [
      h('div.card-main', [
        h('div.card-title', [h('span.good-icon', G.icon), `${G.name} — ${tonnes(ship.cargo.qty)} à bord`, ship.cargo.grade ? gradeTag(G, ship.cargo.grade) : null]),
        ship.cargo.damage > 0.005 ? h('div.card-why', `${pct(ship.cargo.damage * 100)} de la cargaison est perdue ou avariée : elle se vendra d'autant moins.`) : null,
        dub ? dubiousCargoLine(ship, dub) : null,
        // Prix d'achat, prix de vente ici et résultat, côte à côte.
        h('div.ship-stats.sale-compare', [
          stat('Acheté', `${money(ship.cargo.cost / ship.cargo.qty)}/t`, h('div.stat-sub', `${money(ship.cargo.cost)}${ship.cargo.boughtAt ? ' · ' + portName(ship.cargo.boughtAt) : ''}`)),
          q.possible ? stat('Vente ici', `${money(q.net / ship.cargo.qty)}/t`, h('div.stat-sub', `${money(q.net)} net, manutention déduite`)) : null,
          q.possible ? stat('Résultat', h('span', { class: q.profit >= 0 ? 'pos' : 'neg' }, `${money(q.profit, true)}`), h('div.stat-sub', q.profit >= 0 ? `bénéfice de ${pct(q.profit / ship.cargo.cost * 100)}` : `perte de ${pct(-q.profit / ship.cargo.cost * 100)}`)) : null,
        ]),
        q.possible && q.tender ? h('div.card-sub', [h('span.tag.good', '📣 appel d\'offres'), ` ${tonnes(q.tender.qty)} payées ${money(q.tender.tender.unit)}/t ici, le reste au cours.`]) : null,
        q.possible && q.cut ? respectLine(company, ship.cargo.boughtAt, here, { lost: q.lost }) : null, // mauvaise réputation (ui/lowrespect.js)
        // Le gang de la ville (sim/mafia.js PARTNER) : sa part sur cette vente, ou les ventes qu'il a déjà vues.
        q.possible ? gangCutLine(state, ship, q) : null,
        q.possible && q.gang?.kind !== 'racket' ? partnerLine(state, company, here) : null,
        // Chargée dans ce port : reprise au plus au prix payé (une erreur d'achat se défait, sans gain).
        q.possible && q.buyBack ? h('div.card-sub', [h('span.tag', 'chargée ici'), ' Reprise au plus au prix payé : le bénéfice se fait dans un autre port.']) : null,
        q.possible && q.fromDepot && !q.buyBack ? h('div.card-sub', [h('span.tag', 'sortie de l\'entrepôt'), ' Pas d\'appel d\'offres ici : un navire doit les livrer d\'ailleurs.']) : null,
        loan ? h('div.card-sub', [
          h('span.tag', 'prêt'),
          ` ${money(loan.amount)} prêtés par ${portName(loan.lender)} à ${pct(loan.rate * 100)}/an : remboursés à la vente.`, ' ',
          h('span', { title: shortTip() }, loanCostText(q.loan)),
          ` À vendre avant le ${date(loan.due, true)}, sinon le prêt devient une dette bancaire (+${pct(FINANCE.lateFee * 100)}).`,
          loan.dest ? ` Promis à ${portName(loan.dest)} : vendre ailleurs coûte ${pct(FINANCE.destFee * 100)} du prêt.` : null,
        ]) : null,
        q.possible ? null : h('div.card-why', `${portName(here)} ne peut pas décharger ce type de cargaison.`),
        ship.cargo.floor ? h('div.card-sub', ship.cargo.floor.until >= state.t
          ? [h('span.tag.good', 'prix garanti'), ` À ${portName(ship.cargo.floor.port)} : au moins ${money(ship.cargo.floor.unit)}/t si vous y vendez avant le ${date(ship.cargo.floor.until, true)}.`]
          : `La garantie de prix à ${portName(ship.cargo.floor.port)} a expiré.`) : null,
      ]),
      h('div.card-side', [q.possible && dub?.sellable !== false ? h(`button.btn.small.${q.profit >= 0 ? 'primary' : 'danger'}`, { title: receivedTip(q), onclick: async () => {
        // Déjà dit et accepté à l'achat de cette cargaison, pour cette ville (buyDialog) : pas deux fois.
        if (app.form.embargoSaid?.get(ship.cargo) !== here && !(await embargoOk(app, ship, here, q.net, q.profit, 'une fois la cargaison payée'))) return;
        // Bilan du négoce (ui/salereceipt.js) : la fenêtre remplace la confirmation de vente à perte, et la caisse
        // sonne avec « Vendre » dans la fenêtre. Papiers réécrits face à la douane : la fenêtre de la douane d'abord.
        const verdict = dub?.risk > 0 || !saleReceiptOn() ? null : tradeVerdict(state, ship, q);
        if (verdict) {
          if (await saleReceipt(app, ship, q, verdict) && app.act(() => act.sellCargo(state, ctx, ship.id), { sound: 'cash' })?.ok) cashQuip(app, ship);
          return;
        }
        if (q.profit < 0 && !(await confirmBox('Vendre à perte ?', `Vous perdrez ${money(-q.profit)} sur cette cargaison.`, 'Vendre'))) return;
        if (dub?.risk > 0) return sellDubiousFlow(app, ship, q);
        if (app.act(() => act.sellCargo(state, ctx, ship.id), { sound: 'cash' })?.ok) cashQuip(app, ship);
      } }, `Vendre ici · ${money(q.received)}`) : null]),
    ]));
    const depotBox = depotShipBox(app, ship); // entrepôt du port d'attache (ui/depot.js)
    if (depotBox) box.append(depotBox);
    // Meilleurs débouchés (appels d'offres compris, intérêts du prêt déduits).
    const outlets = [];
    const sound = ship.cargo.qty * (1 - (ship.cargo.damage || 0));
    for (const p of PORT_IDS) {
      if (p === here || !eco.portHandles(p, ship.cargo.hold) || !eco.fitsPort(p, ship)) continue;
      if (dub && !dubiousSellable(state, ship.cargo, p)) continue; // sans papiers : ports louches seulement
      if (app.form.noEmbargo && isEmbargoed(p)) continue; // filtre « Sans ports sous embargo »
      const est = tripEstimate(app, ship, p, T.speed);
      if (est.error || !est.nm) continue;
      const fq = quoteSellNow(state, p, ship.cargo.good, sound, est.totalDays, ship.id);
      const fl = ship.cargo.floor, floorOk = fl && fl.port === p && state.t + est.totalDays * 24 <= fl.until;
      const unit = floorOk ? Math.max(fq.avg, fl.unit) : fq.avg;
      const sale = unit * sound - ship.cargo.qty * eco.HANDLING_COST[ship.cargo.hold];
      const fin = loan ? loanOwedAt(loan, state.t + est.totalDays * 24) - loan.amount + (loan.dest && loan.dest !== p ? loan.amount * FINANCE.destFee : 0) : 0;
      const gang = partnerCut(state, company, p, sale - ship.cargo.cost - fin); // la part du gang de la ville (sim/mafia.js PARTNER)
      outlets.push({ p, net: sale - est.cost - ship.cargo.cost - fin - gang, est, unit, floorOk, tender: fq.tenderQty, qty: sound });
    }
    outlets.sort((a, b) => b.net - a.net);
    box.append(h('h3', 'Meilleurs débouchés (après frais de voyage, au cours d\'aujourd\'hui)'));
    box.append(swingHint(state, ship, ship.cargo.good));
    const lowRep = q.cut || dub ? null : respectLine(company, ship.cargo.boughtAt, null); // déjà dite sur la carte si l'on peut vendre ici
    if (lowRep) box.append(lowRep);
    box.append(embargoFilter(app));
    // Les six meilleurs, et les ports du grenier vide qui manqueraient à la liste.
    const listed = [...outlets.slice(0, 6), ...outlets.slice(6).filter((o) => feedsGranary(state, o.p, ship.cargo.good))];
    box.append(h('div.list.compact', listed.map((o) => pressRoute(app, h('div.row', { onmouseenter: () => app.hoverRoute(o.est.route || null), onmouseleave: () => app.hoverRoute(null) }, [
      h('span.grow', [portName(o.p), feedsGranary(state, o.p, ship.cargo.good) ? [' ', grainTag(state, o.p, ship.cargo.good)] : null, isEmbargoed(o.p) ? [' ', EMBARGO_TAG()] : null, partnerTag(state, company, o.p) ? [' ', partnerTag(state, company, o.p)] : null, o.tender ? [' ', h('span.tag.good', { title: `Appel d'offres : ${tonnes(o.tender)} payées au prix promis.` }, '📣')] : null].flat().filter(Boolean)),
      h('span.muted', `${money(o.unit)}/t · ${days(o.est.totalDays)}`),
      o.floorOk ? null : trendTag(state, ship, o.p, ship.cargo.good, o.qty, o.est.totalDays),
      o.floorOk ? h('span.tag.good', 'garanti') : null,
      dub?.kind === 'papers' && dubiousRisk(o.p) > 0 ? h('span.tag.warn', { title: 'Papiers réécrits : la douane peut découvrir la fraude à la vente.' }, `douane : ${riskWords(dubiousRisk(o.p), ship.crew || 0)}`) : null,
      h('b', { class: o.net >= 0 ? 'pos' : 'neg' }, money(o.net, true)),
      h('button.btn.small.ghost', { onclick: () => app.sailTo(ship, o.p) }, 'Y aller'),
    ]), () => o.est.route || null))));
    return box;
  }

  // Lot louche du gang local : deux façons de l'acheter, chacune avec ce qu'elle implique.
  for (const l of dubiousAt(state, here)) {
    const hold = eco.holdFor(ship.type, l.good);
    if (hold && eco.portHandles(here, hold)) box.append(dubiousBuyCard(app, ship, l, hold));
  }
  const depotBox = depotShipBox(app, ship); // entrepôt du port d'attache : charger un lot du stock
  if (depotBox) box.append(depotBox);
  const goods = Object.keys(PORTS[here].exp).filter((g) => eco.holdFor(ship.type, g) && eco.portHandles(here, eco.holdFor(ship.type, g)));
  const focusGood = focus && focus.port === here && goods.includes(focus.good) ? focus.good : null;
  if (focusGood) goods.sort((a, b) => (b === focusGood) - (a === focusGood));
  if (!goods.length) {
    box.append(h('p.muted', `${portName(here)} n'exporte rien que ce navire puisse charger (${T.holds.map((x) => HOLDS[x].toLowerCase()).join(', ')}).`));
    return box;
  }
  box.append(h('p.hint', { title: 'Achetez une cargaison ici et revendez-la plus cher ailleurs. Les estimations sont au cours d\'aujourd\'hui : il bougera pendant le voyage, c\'est le risque, et la chance, du négoce. Un équipage de vieux briscards sent la tendance (▲ plus haut, ▼ plus bas à l\'arrivée). Les appels d\'offres des villes (📣) paient un prix fixé d\'avance au premier arrivé ; un lot soldé (💰) se vend sous le cours, au premier arrivé aussi. Pas assez de trésorerie ? Les négociants ou les acheteurs avancent une part de la cargaison.' }, 'Achetez ici, revendez plus cher ailleurs, au cours d\'aujourd\'hui : il peut encore bouger. 📣 prix fixé, 💰 sous le cours, prêts possibles.'));
  box.append(embargoFilter(app));
  for (const g of goods) {
    const G = GOODS[g];
    const hold = eco.holdFor(ship.type, g);
    const fd = familyDiscount(state.companies[ship.owner], here); // famille d'abord : 5 % moins cher chez soi
    const unit = eco.buyPrice(state, here, g) * (1 - fd);
    const stock = buyableStock(state, here, g, company); // lot soldé compris (acheté en premier, à son prix)
    const lot = lotAt(state, here, g, company);
    const full = Math.floor(Math.min(shipDwt(ship), stock) / 100) * 100;
    // Meilleures destinations pour une cale pleine (appels d'offres compris).
    const dests = [];
    for (const p of PORT_IDS) {
      if (p === here || !buysHere(state, p, g) || !eco.fitsPort(p, ship) || !eco.portHandles(p, hold)) continue;
      if (app.form.noEmbargo && isEmbargoed(p)) continue; // filtre « Sans ports sous embargo »
      const qty = Math.max(100, full);
      const est = tripEstimate(app, ship, p, T.speed, qty, hold);
      if (est.error || !est.nm) continue;
      const buy = act.quoteBuy(state, ship, g, qty).total;
      const fq = quoteSellNow(state, p, g, qty, est.totalDays, ship.id);
      const sell = fq.total - qty * eco.HANDLING_COST[hold];
      dests.push({ p, net: sell - buy - est.cost - partnerCut(state, company, p, sell - buy), unit: fq.avg, est, qty, tender: fq.tender });
    }
    dests.sort((a, b) => b.net - a.net);
    const openTenders = (state.tenders || []).filter((t) => t.good === g && t.left > 0 && t.until > state.t && tenderSeen(state, t, company));
    const tender = (g === focusGood && openTenders.find((t) => t.port === focus.to)) || openTenders[0]; // celui pour lequel on l'a préparé d'abord
    box.append(h(g === focusGood ? 'div.card.highlight' : 'div.card', [
      h('div.card-main', [
        h('div.card-title', [h('span.good-icon', G.icon), G.name, h('span.price-inline', { title: `Stock disponible : ${tonnes(stock)} · cours mondial ${money(G.price * state.market.world[g])}/t` }, `acheté ${money(unit)}/t`), fd ? h('span.tag.good', { title: 'Famille d\'abord : vos achats de marchandises coûtent 5 % de moins à votre port d\'attache.' }, '♥ −5 % chez vous') : null, gradeBonus(company, here, g) ? gradeTag(G, gradeBonus(company, here, g)) : null]),
        tender ? h('div.card-sub', [h('span.tag.good', '📣 appel d\'offres'), ` ${portName(tender.port)} achète à ${money(tender.unit)}/t jusqu'au ${date(tender.until, true)} (${tonnes(tenderRoom(tender, ship.id))} encore libres).`]) : null,
        lot ? h('div.card-sub', [h('span.tag.good', '💰 lot soldé'), ` ${tonnes(lot.left)} à ${money(lot.unit)}/t jusqu'au ${date(lot.until, true)}, achetées en premier (le reste au cours).`]) : null,
        dests.some((d) => feedsGranary(state, d.p, g)) ? h('div.card-sub', [grainTag(state, dests.find((d) => feedsGranary(state, d.p, g)).p, g), ' ', h('span', `Compte s'il est vendu à ${dests.filter((d) => feedsGranary(state, d.p, g)).map((d) => portName(d.p)).join(', ')}.`)]) : null,
        dests.length ? null : h('div.card-why', 'Aucun port importateur accessible avec ce navire.'),
        full >= 100 && dests.length ? tradeSlider(app, ship, g, full, dests) : null,
        full < 100 ? h('div.card-why', 'Stock épuisé, revenez plus tard.') : null,
      ]),
    ]));
  }
  return box;
}

// Lot louche (sim/trade.js DUBIOUS), acheté comptant, cales vides : tel quel (ne se revend que dans un port
// louche) ou avec des papiers réécrits (plus cher, se vend partout, au risque de la douane). Le risque de la
// douane, de la plus laxiste à la plus stricte, et la sanction sont dits avant l'achat (règle n° 1).
function dubiousBuyCard(app, ship, l, hold) {
  const { state, ctx } = app;
  const G = GOODS[l.good];
  const company = state.companies[ship.owner];
  const qty = Math.floor(Math.min(SHIP_TYPES[ship.type].dwt, l.left) / 100) * 100;
  const handling = qty * (eco.HANDLING_COST[hold] || 0);
  const price = (papers) => Math.round(qty * l.unit * (papers ? 1 + DUBIOUS.papers : 1) + handling);
  const crewLv = ship.crew || 0, cash = Math.min(company.cash, boxLeft(ship) ?? Infinity); // un navire prêté : la caisse du bord
  const market = eco.buyPrice(state, l.port, l.good), under = Math.max(0, Math.round((1 - l.unit / market) * 100));
  const buy = async (papers) => {
    const text = papers
      ? `${tonnes(qty)} de ${G.name.toLowerCase()} pour ${money(price(true))}, avec des papiers réécrits : vendables partout, mais hors des ports louches la douane peut découvrir la fraude.`
      : `${tonnes(qty)} de ${G.name.toLowerCase()} pour ${money(price(false))}, sans papiers : vendables seulement dans un port louche.`;
    if (!(await confirmBox('Acheter ce lot louche ?', text, `Acheter · ${money(price(papers))}`, { pay: true }))) return;
    app.act(() => act.buyDubious(state, ctx, ship.id, l.id, papers), { sound: 'pay' });
  };
  const btn = (papers, label) => h('button.btn.pay.small', { disabled: price(papers) > cash || qty < 100, title: price(papers) > cash ? `Payé comptant : il faut ${money(price(papers))} en caisse.` : null, onclick: () => buy(papers) }, payText(`${label} · ${money(price(papers))}`));
  return h('div.card.dubious-lot', [
    h('div.card-main', [
      h('div.card-title', [h('span.good-icon', G.icon), G.name, h('span.price-inline', `acheté ${money(l.unit)}/t`), h('span.tag.warn', '🕴 lot louche')]),
      reasonsEl([
        pro(`${under} % sous le cours`, `Cours ici : ${money(market)}/t.`),
        risk('–', 'Tel quel : ne se revend que dans un port louche'),
        risk('–', `Papiers réécrits (+${pct(DUBIOUS.papers * 100)}) : se vend partout, risque à la douane ${riskWords(DUBIOUS.check * 0.08, crewLv)} à ${riskWords(DUBIOUS.check * 0.35, crewLv)}`, 'Hors des ports louches, la douane peut découvrir la fraude à la vente : du plus laxiste au plus strict.'),
        risk('⚠', `Pris : marchandise saisie, amende de la moitié de sa valeur, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue}`),
      ]),
      h('div.card-facts', { title: `À ${portName(l.port)}, ${dubiousStory(l)}.` }, `${tonnes(l.left)} à vendre · jusqu'au ${date(l.until, true)}`),
      price(false) > cash ? lockEl(`Il manque ${money(price(false) - cash)} (payé comptant)`) : null,
    ]),
    h('div.card-side', [btn(false, 'Tel quel'), btn(true, 'Papiers réécrits')]),
  ]);
}
// Marchandise louche à bord : où elle se vend, et le risque de la douane ici.
function dubiousCargoLine(ship, dub) {
  if (dub.kind === 'raw') return h('div.card-why', [h('span.tag.warn', '🕴 sans papiers'), dub.sellable ? ' Port louche : personne ne pose de questions.' : ' Invendable ici : seulement dans un port louche.']);
  return h('div.card-sub', [h('span.tag.warn', '🕴 papiers réécrits'), dub.risk > 0
    ? ` Douane ici : ${riskWords(dub.risk, ship.crew || 0)} · prise : saisie, amende ${money(dub.fine)}, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue} · aucun risque en port louche`
    : ' Port louche : personne ne pose de questions.']);
}
// Vendre des papiers réécrits hors d'un port louche : la douane, dite avant de se décider.
async function sellDubiousFlow(app, ship, q) {
  const { state, ctx } = app;
  const dub = q.dubious;
  const ok = await confirmBox('Passer la douane ?', `Risque que la douane découvre les papiers réécrits : ${riskWords(dub.risk, ship.crew || 0)}. Si elle les découvre : marchandise saisie, amende de ${money(dub.fine)}, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue}. Aucun risque dans un port louche.`, 'Vendre');
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => act.sellDubious(state, ctx, rng, ship.id)), { sound: (res) => (res.caught ? 'stamp' : 'cash') });
  if (r?.caught) app.toast(r.msg, { kind: 'bad' });
}

// Ce que le voyage prend à la caisse avant la vente : le carburant à acheter au départ (fuel), puis les ports, les canaux et
// l'équipage (total compris). est : tripEstimate.
function tripCash(state, ship, est) {
  const fuel = act.fuelBill(state, ship, est.needFuel);
  return { fuel, total: est.cost - est.fuelCost + fuel + (est.escortOut || 0) };
}
// Caisse trop courte une fois la cargaison payée (left : ce qu'il en reste) : le navire resterait à quai, faute de carburant,
// ou le voyage finirait à découvert. null : tout est payé. Dit avant l'achat (règle n° 1 ; essai de la première heure,
// 2026-12-22 : « Max comptant » laissait le navire chargé à quai, sans un sou pour partir).
function shortCash(left, trip) {
  if (left == null || left >= trip.total) return null;
  return trip.fuel > 0 && left < trip.fuel ? `Il vous resterait ${money(left)}, et le carburant du voyage coûte ${money(trip.fuel)} : le navire ne pourrait pas partir`
    : `Il vous resterait ${money(left)}, et le voyage coûte ${money(trip.total)} avant la vente : vous finiriez à découvert`;
}
// Les pirates de la route d'une destination du négoce, en une raison ; l'attaque se chiffre au survol et dans la fenêtre d'achat.
function pirateReason(app, ship, est) {
  const r = piracyRisk(ship, est.route, est.speed, app.state.companies[ship.owner], orderK(app.state, 'pirates'), piracyNow(app.state, ship));
  return r && r.attack >= 0.005 ? risk('☠', `Pirates sur la route : ${pctOf(r.attack)} de risque d'attaque`, `${r.zones.map((x) => x.zone.name).join(', ')}. Chance de repousser une attaque ordinaire : ${pctOf(r.repel)}. Gardes armés et protection se choisissent à l'appareillage.`) : null;
}
// Ce que coûte un prêt sur cargaison (sim/core.js LOAN_FEE), toujours en deux morceaux : les intérêts, et les frais de prêt court.
const shortTip = () => `Frais de prêt court : ${num(LOAN_FEE.share * 100)} % du prêt s'il est remboursé tout de suite, un peu moins chaque jour, plus rien au bout de ${LOAN_FEE.days} jours. Sur quelques jours, les intérêts ne paient pas les prêteurs. Une reprise au port de chargement n'en paie pas.`;
const tripLoanText = (l) => (l.short > 0 ? `Pour ce voyage, environ ${money(l.interest)} d'intérêts et ${money(l.short)} de frais de prêt court. Remboursé à la vente.` : `Pour ce voyage, environ ${money(l.interest)} d'intérêts, sans frais de prêt court. Remboursé à la vente.`);
const loanCostText = (l) => (l.short > 0 ? `À ce jour : ${money(l.interest)} d'intérêts et ${money(l.short)} de frais de prêt court.` : `À ce jour : ${money(l.interest)} d'intérêts, sans frais de prêt court.`);
// Ce que les derniers achats et ventes ont laissé sur les deux prix d'un négoce (sim/economy.js TRADE_MARK), dès 1 % : en
// orange s'il joue contre vous (acheter plus cher, vendre moins cher), en vert sinon.
function marksLine(state, from, to, g) {
  const tags = [[from, -1], [to, 1]].map(([p, side]) => [p, side, eco.tradeMark(state, p, g)]).filter(([, , m]) => Math.abs(m) >= 0.01)
    .flatMap(([p, side, m]) => [' ', h(`span.tag.${m * side > 0 ? 'good' : 'warn'}`, m > 0 ? `${portName(p)} +${numMax1(m * 100)} %` : `${portName(p)} −${numMax1(-m * 100)} %`)]);
  if (!tags.length) return null;
  return h('div.card-sub', { title: `Chaque achat fait monter le prix d'un port, chaque vente le fait baisser, les vôtres comme ceux de vos concurrents. La trace s'efface peu à peu : la moitié en ${Math.round(eco.TRADE_MARK.days * Math.LN2)} jours environ.` },
    [h('span', 'Trace des derniers échanges sur les prix :'), ...tags, ' ', h('span', 'Déjà compté.')]);
}
// Quantité à acheter : un curseur jusqu'à la cale pleine (ou au stock). La barre montre jusqu'où vont votre
// trésorerie, un prêt sur cargaison puis votre banque ; le bénéfice à la meilleure destination suit le curseur.
// Au départ, la plus grande quantité qui laisse de quoi payer le voyage. La dernière quantité choisie pour cette marchandise
// est retenue (session) : la tournée suivante se fait en un clic.
function tradeSlider(app, ship, g, full, dests) {
  const { state } = app;
  const company = state.companies[ship.owner];
  const T = SHIP_TYPES[ship.type];
  const hold = eco.holdFor(ship.type, g);
  const oil = OIL_GOODS.includes(g); // sa ligne « vertu 💔 » s'ajoute aux trois raisons, comme sur les contrats
  const cost = (q) => act.quoteBuy(state, ship, g, q).total, purse = boxLeft(ship), box = purse ?? Infinity; // un navire prêté (sim/trident/bottle.js) : la caisse du bord, sans prêt
  // Plus grande quantité (par 100 t) qui satisfait ok(q) : le coût ne fait que croître avec la quantité.
  const maxWhere = (ok) => { let lo = 0, hi = Math.floor(full / 100); while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (ok(m * 100)) lo = m; else hi = m - 1; } return lo * 100; };
  const cashMax = maxWhere((q) => cost(q) <= Math.min(company.cash, box));
  // Prêt sur cargaison (négociants d'ici, ou acheteurs de la meilleure destination) : apport payé comptant.
  const lenders = purse != null ? [] : [lenderTerms(company, ship.port), lenderTerms(company, dests[0].p, true)].filter((t) => !t.why);
  const loansFor = (q) => { const c = cost(q); return lenders.map((t) => { const sh = financedShare(state, company, t, c); return { t, amount: sh >= 0.1 ? Math.round((c * sh) / 1000) * 1000 : 0 }; }).filter((x) => x.amount && company.cash - c + x.amount >= 0); };
  const loanLeft = (q) => Math.max(-1, ...loansFor(q).map((x) => company.cash - cost(q) + x.amount));
  const loanOk = (q) => loanLeft(q) >= 0;
  const loanMax = Math.max(cashMax, lenders.length ? maxWhere(loanOk) : 0);
  // Ce que prendrait le prêteur le moins cher, si cette quantité ne se paie qu'avec un prêt sur cargaison (intérêts et frais).
  const loanPay = (q, nDays) => {
    const costs = q <= cashMax ? [] : loansFor(q).map((x) => { const l = loanQuote(x.amount, x.t.rate, nDays); return l.interest + l.short; });
    return costs.length ? Math.min(...costs) : 0;
  };
  const room = purse != null ? -1 : creditRoom(state, company);
  const bankNeed = (q) => Math.max(0, Math.ceil((cost(q) * 1.01 - company.cash) / 10000) * 10000);
  const bankMax = Math.max(loanMax, maxWhere((q) => bankNeed(q) <= room));
  // Ce qui reste en caisse après l'achat, au paiement le plus simple que permet cette quantité ; null : hors de portée.
  const leftAfter = (q) => (q <= cashMax ? company.cash - cost(q) : q <= loanMax ? loanLeft(q) : q <= bankMax ? company.cash + bankNeed(q) - cost(q) : null);
  // Bénéfice à une destination pour q tonnes : la traversée ne change pas, la manutention suit la quantité.
  const fixedDay = eco.fixedDayCost(T, company.flag, 'active', eco.ageYears(state, ship), ship.crew);
  const atQty = (d, q) => {
    const portH = eco.handlingHours(ship.port, hold, q, ship.type) + eco.handlingHours(d.p, hold, q, ship.type);
    const totalDays = d.est.seaDays + portH / 24, voyage = d.est.fuelCost + d.est.fees + fixedDay * totalDays;
    const fq = quoteSellNow(state, d.p, g, q, totalDays, ship.id);
    const sell = fq.total - q * eco.HANDLING_COST[hold], gang = partnerCut(state, company, d.p, sell - cost(q)); // la part du gang (sim/mafia.js PARTNER)
    return { ...d, qty: q, unit: fq.avg, tender: fq.tender, net: sell - cost(q) - voyage - gang, est: { ...d.est, totalDays, cost: voyage } };
  };
  const best = (q) => dests.slice(0, 5).map((d) => { const x = atQty(d, q); return { ...x, after: x.net - loanPay(q, x.est.totalDays) }; }).sort((a, b) => b.after - a.after)[0];
  // Comptant, voyage compris : la meilleure destination peut changer avec la quantité, on compte la plus chère des deux.
  const paidFor = (trip) => maxWhere((q) => cost(q) + trip <= company.cash && cost(q) <= box);
  const trip0 = cashMax >= 100 ? tripCash(state, ship, best(cashMax).est).total : 0, paid0 = cashMax >= 100 ? paidFor(trip0) : 0;
  const paidMax = paid0 >= 100 ? Math.min(paid0, paidFor(tripCash(state, ship, best(paid0).est).total)) : 0;
  const key = `${ship.id}:${g}`, memo = (app.form.tradeQty ??= {});
  const clampQ = (q) => Math.max(100, Math.min(full, Math.round(q / 100) * 100));
  let q = clampQ(memo[key] ?? (paidMax >= 100 ? paidMax : loanMax >= 100 ? loanMax : full));
  // Zones de la barre, en part de la course du curseur (de 100 t à la cale pleine).
  const at = (x) => (full > 100 ? Math.max(0, Math.min(100, ((x - 100) / (full - 100)) * 100)) : x >= full ? 100 : 0);
  const a = at(cashMax), b = at(loanMax), c = at(bankMax);
  const zones = `linear-gradient(90deg, var(--good) 0 ${a}%, var(--warn) ${a}% ${b}%, var(--navy-2) ${b}% ${c}%, var(--line) ${c}% 100%)`;
  const input = h('input.range.trade-range', { type: 'range', min: 100, max: full, step: 100, value: q, 'aria-label': 'Quantité à acheter' });
  input.style.setProperty('--zones', zones);
  const qtyOut = h('b'), costOut = h('span.muted'), route = h('div'), whys = h('div'), sum = h('div.price'), forQty = h('div.keep'), day = h('div.keep-day'), why = h('div');
  const buyBtn = h('button.btn.pay.small', { onclick: () => { memo[key] = q; buyDialog(app, ship, g, q, dests.map((d) => atQty(d, q)).sort((x, y) => y.net - x.net)); } }, payText('Acheter'));
  const show = () => {
    const c0 = cost(q), d = best(q), up = Math.round((d.unit / (c0 / q) - 1) * 100), sea = Math.round(d.est.totalDays);
    const short = shortCash(leftAfter(q), tripCash(state, ship, d.est));
    qtyOut.textContent = tonnes(q); costOut.textContent = money(c0);
    route.replaceChildren(routeChip(d.p, { from: ship.port, eta: state.t + d.est.totalDays * 24, estimate: true }));
    whys.replaceChildren(reasonsEl([
      up >= 0 ? pro(`Se vend ${up} % plus cher là-bas`, `${money(d.unit)}/t au cours d'aujourd'hui.`) : but('Se vend moins cher là-bas', `${money(d.unit)}/t au cours d'aujourd'hui.`),
      d.tender ? pro('Une partie au prix promis de l\'appel d\'offres') : null,
      trendReason(state, ship, d.p, g, q, d.est.totalDays) || (d.tender ? null : but(sea > 1 ? `Le prix peut bouger pendant ces ${sea} jours` : 'Le prix peut bouger d\'ici là')),
      isEmbargoed(d.p) ? embargoRisk(state, ship) : null,
      pirateReason(app, ship, d.est),
      short ? risk('⛽', short) : null,
      respectReason(company, ship.port, d.p),
      partnerReason(state, company, d.p),
      oil ? virtueLine({ good: g }) : null,
    ], oil ? 4 : 3) || '');
    sum.className = `price ${d.after >= 0 ? 'pos' : 'neg'}`; sum.textContent = money(d.after, true);
    forQty.replaceChildren(h('span', d.after === d.net ? {} : { title: shortTip() }, d.after === d.net ? (d.net >= 0 ? 'de bénéfice estimé' : 'de perte estimée') : d.after >= 0 ? 'de bénéfice estimé, prêt payé' : 'de perte estimée, prêt payé'));
    day.textContent = `${money(d.after / Math.max(1, d.est.totalDays), true)}/j`;
    buyBtn.disabled = q > bankMax;
    why.replaceChildren(q > bankMax ? lockEl(purse != null ? `La caisse de ce navire : ${money(Math.max(0, purse))}, ${tonnes(cashMax)} au plus` : `Il manque ${money(c0 - cost(bankMax >= 100 ? bankMax : 100))} : au plus ${tonnes(bankMax)} avec vos moyens`) : '');
  };
  let frame = 0;
  input.addEventListener('input', () => { q = clampQ(+input.value); if (!frame) frame = requestAnimationFrame(() => { frame = 0; show(); }); });
  input.addEventListener('change', () => { memo[key] = q; });
  const jump = (v) => { q = clampQ(v); input.value = q; memo[key] = q; show(); };
  show();
  // Plein d'abord (choix du propriétaire 2026-12-21) : le plein ici, puis le curseur sur ce que la caisse paie encore comptant.
  const refuel = refuelChip(app, ship, (left) => maxWhere((x) => cost(x) <= Math.min(left, box)), full, (v) => { memo[key] = clampQ(v); });
  return h('div.trade-tile', [h('div.card-main', [route, whys]), h('div.card-side', [sum, forQty, day, buyBtn]), h('div.trade-qty', [
    h('div.trade-qty-head', [h('span', 'Quantité :'), ' ', qtyOut, ' ', costOut]),
    input,
    h('div.trade-zones', [
      cashMax >= 100 ? h('span.z-cash', 'comptant') : null,
      loanMax > cashMax ? h('span.z-loan', 'prêt sur cargaison') : null,
      bankMax > loanMax ? h('span.z-bank', 'emprunt bancaire') : null,
      bankMax < full ? h('span.z-out', 'hors de portée') : null,
    ]),
    h('div.chips', [
      paidMax >= 100 && paidMax < full ? h('button.chip', { title: 'La plus grande quantité que votre caisse paie en gardant de quoi faire le voyage : carburant, ports et équipage, jusqu\'à la vente.', onclick: () => jump(paidMax) }, `Max, voyage payé · ${tonnes(paidMax)}`) : null,
      refuel,
      loanMax > cashMax && loanMax < full ? h('button.chip', { onclick: () => jump(loanMax) }, `Max avec prêt · ${tonnes(loanMax)}`) : null,
      h('button.chip', { onclick: () => jump(full) }, `Cale pleine · ${tonnes(full)}`),
    ]),
    why,
  ])]);
}

// « ⛽ Plein + max comptant » d'une marchandise du négoce : soutes (ou batterie) remplies ici au comptant, au prix du
// port, puis le curseur sur la plus grande quantité que la caisse paie encore comptant (`cashFor(reste)`, par 100 t,
// jusqu'à la cale pleine). Rien si les soutes sont pleines ; grisé, avec la somme, si la caisse ne paie pas le plein.
function refuelChip(app, ship, cashFor, full, setQty) {
  const { state } = app;
  const company = state.companies[ship.owner];
  const electric = isElectric(ship), icon = electric ? '🔋' : '⛽';
  const want = tankOf(ship) - ship.fuel;
  if (want < 1) return null;
  const bill = want * eco.fuelPrice(state, ship.port, ship);
  if (bill > company.cash) return h('button.btn.pay.small', { disabled: true, title: `Il faut ${money(bill)} pour ce plein.` }, payText(`${icon} Plein + max comptant`));
  const after = cashFor(company.cash - bill);
  const label = after >= full ? `${icon} Plein + cale pleine · ${tonnes(full)}` : after >= 100 ? `${icon} Plein + max comptant · ${tonnes(after)}` : `${icon} Plein d'abord · ${money(bill)}`;
  const title = after >= 100
    ? (electric ? `Charge la batterie ici pour ${money(bill)}, puis met le curseur sur ce que la caisse paie encore comptant.` : `Fait le plein ici : ${tonnes(want)} pour ${money(bill)}, puis met le curseur sur ce que la caisse paie encore comptant.`)
    : (electric ? `Charge la batterie ici pour ${money(bill)}. Il ne restera pas de quoi acheter comptant.` : `Fait le plein ici : ${tonnes(want)} pour ${money(bill)}. Il ne restera pas de quoi acheter comptant.`);
  return h('button.btn.pay.small', { title, onclick: () => {
    const r = app.act(() => act.buyFuel(state, ship.id, want), { refresh: false, sound: 'fuel' });
    if (!r?.ok) return;
    if (after >= 100) setQty(after); // le curseur, retenu pour cette marchandise, se pose au nouveau maximum
    app.refresh();
  } }, payText(label));
}

// Tris du tableau des destinations (fenêtre d'achat) ; le dernier choix reste pour la session.
const DEST_SORTS = {
  net: { label: 'Résultat', title: 'Le plus rentable en tête', cmp: (a, b) => b.net - a.net },
  days: { label: 'Durée', title: 'Le plus proche en tête', cmp: (a, b) => a.est.totalDays - b.est.totalDays },
  name: { label: 'Nom', title: 'Par ordre alphabétique', cmp: (a, b) => portName(a.p).localeCompare(portName(b.p), 'fr') },
};
let destSort = 'net';

// Achat d'une cargaison : destination visée (pour l'estimation et le financement par ses
// acheteurs), puis mode de paiement : comptant, négociants du port, acheteurs de la destination,
// ou emprunt à votre banque. Tout ce que coûte chaque option est dit avant d'acheter.
async function buyDialog(app, ship, g, q, dests) {
  const { state, ctx } = app;
  const company = state.companies[ship.owner];
  const G = GOODS[g];
  const quote = act.quoteBuy(state, ship, g, q);
  if (!(await embargoOk(app, ship, ship.port, quote.total, dests[0].net))) return;
  const est = (p) => {
    const d = dests.find((x) => x.p === p);
    const fq = quoteSellNow(state, p, g, q, d.est.totalDays, ship.id), sell = fq.total - q * eco.HANDLING_COST[quote.hold];
    return { d, sell, lost: fq.total / (1 - fq.cut) * fq.cut, tender: fq.tenderQty, gang: partnerCut(state, company, p, sell - quote.total) }; // la part du gang (sim/mafia.js PARTNER)
  };
  let dest = dests[0].p, mode = null, buyBtn = null, reveal = false, short = null;
  const body = h('div.buy-dialog');
  const render = () => {
    const e = est(dest), days0 = e.d.est.totalDays;
    // Part financée : celle du prêteur, dans la limite du crédit qui vous reste (core.js creditRoom).
    const withShare = (t) => ({ ...t, share: financedShare(state, company, t, quote.total) });
    const origin = withShare(lenderTerms(company, ship.port)), buyer = withShare(lenderTerms(company, dest, true));
    const room = creditRoom(state, company), loans = cargoLoans(state, company.id), purse = boxLeft(ship); // un navire prêté : la caisse du bord, sans prêt
    const lent = (t) => Math.round((quote.total * t.share) / 1000) * 1000;
    const option = (id, title, lines, terms, enabled, why) => {
      return h('label.fin-option', { class: enabled ? '' : 'disabled' }, [
        h('input', { type: 'radio', name: 'fin', value: id, disabled: !enabled, checked: mode === id, onchange: () => { mode = id; render(); } }),
        h('span.grow', [h('b', title), ...lines.map((l) => h('div.small', l)), !enabled && why ? h('div.small.neg', why) : null]),
        terms ? h('span.fin-figure', [h('span.small.muted', 'apport'), h('b', money(quote.total - lent(terms)))]) : null,
      ]);
    };
    const finCost = (terms) => loanQuote(lent(terms), terms.rate, days0);
    const finLine = (terms) => h('span', { title: shortTip() }, [
      h('span', terms.share < terms.ltv - 0.005
        ? `Prêteraient ${pct(terms.ltv * 100)}, limités à ${pct(terms.share * 100)} (${money(lent(terms))}) par votre plafond de crédit, à ${pct(terms.rate * 100)}/an.`
        : `Prêtent ${pct(terms.ltv * 100)} (${money(lent(terms))}) à ${pct(terms.rate * 100)}/an.`), ' ',
      h('span', tripLoanText(finCost(terms))),
    ]);
    const downOk = (terms) => terms.share >= 0.1 && quote.total - lent(terms) <= company.cash;
    const finWhy = (terms) => (terms.why ? `Ils refusent : ${terms.why}.` : terms.share < 0.1 ? 'Plafond de crédit atteint, dette bancaire et prêts sur cargaison ensemble : remboursez la banque ou vendez une cargaison financée.' : 'Apport supérieur à votre trésorerie.');
    const bankNeed = Math.max(0, Math.ceil((quote.total * 1.01 - company.cash) / 10000) * 10000);
    const opts = [
      option('cash', purse != null ? 'La caisse du bord' : 'Comptant', [`Vous payez ${money(quote.total)} maintenant.`], null, quote.total <= Math.min(company.cash, purse ?? Infinity), purse != null && purse < company.cash ? `Il n'y reste que ${money(Math.max(0, purse))}.` : `Trésorerie insuffisante (${money(company.cash)}).`),
      purse != null ? null : option('origin', `Négociants de ${portName(ship.port)} (${origin.label})`, [finLine(origin), 'Vous vendez où vous voulez.'], origin, !origin.why && downOk(origin), finWhy(origin)),
      purse != null ? null : option('dest', `Acheteurs de ${portName(dest)} (${buyer.label})`, [finLine(buyer), `À condition de vendre à ${portName(dest)} avant le ${date(state.t + FINANCE.dueDays * 24, true)} : ailleurs, ${pct(FINANCE.destFee * 100)} du prêt en frais.`], buyer, !buyer.why && downOk(buyer), finWhy(buyer)),
      bankNeed > 0 && purse == null ? option('bank', 'Votre banque', [`Emprunt de ${money(bankNeed)} à ${pct(interestRate(company) * 100)}/an (intérêts seuls, remboursable quand vous voulez).`], null, room >= bankNeed, `Plafond de crédit atteint (marge : ${money(Math.max(0, room))}).`) : null,
    ].filter(Boolean);
    if (!mode || !opts.some((o) => o.querySelector('input:not(:disabled)')?.value === mode)) {
      const first = opts.map((o) => o.querySelector('input:not(:disabled)')).find(Boolean);
      mode = first?.value || null;
      if (first) first.checked = true;
    }
    // Tableau des destinations : tous les ports importateurs accessibles, toujours ouvert, une barre de
    // résultat par port (une échelle plutôt qu'une colonne de chiffres) et un tri au choix (résultat, durée, nom).
    const prevList = body.querySelector('.dest-list');
    const scroll = prevList ? prevList.scrollTop : 0;
    const sorted = [...dests].sort(DEST_SORTS[destSort].cmp);
    const hi = Math.max(0, ...dests.map((d) => d.net)), lo = Math.max(0, ...dests.map((d) => -d.net));
    const span = hi + lo || 1, zero = (lo / span) * 100; // position du zéro sur la barre, en %
    const destRow = (d) => h('button.dest-row', { type: 'button', class: d.p === dest ? 'on' : '', 'aria-pressed': d.p === dest ? 'true' : 'false', onclick: () => { dest = d.p; render(); } }, [
      flagEl(PORTS[d.p].flag),
      h('span.dest-name', [portName(d.p), d.tender ? ' ' : null, d.tender ? h('span.tag.good', { title: 'Appel d\'offres : une partie payée au prix promis.' }, '📣') : null, feedsGranary(state, d.p, g) ? ' ' : null, grainTag(state, d.p, g), ...trendAfter(state, ship, d.p, g, q, d.est.totalDays), isEmbargoed(d.p) ? ' ' : null, isEmbargoed(d.p) ? EMBARGO_TAG() : null, partnerTag(state, company, d.p) ? ' ' : null, partnerTag(state, company, d.p)].filter(Boolean)),
      h('span.dest-bar', { style: `--zero: ${zero}%` }, h('i', { class: d.net >= 0 ? 'pos' : 'neg', style: d.net >= 0 ? { left: `${zero}%`, width: `${(d.net / span) * 100}%` } : { right: `${100 - zero}%`, width: `${(-d.net / span) * 100}%` } })),
      h('span.dest-days', days(d.est.totalDays)),
      h('b', { class: d.net >= 0 ? 'pos' : 'neg' }, money(d.net, true)),
    ]);
    const board = h('div.dest-board', [
      h('div.dest-head', [
        h('b', 'Destination visée'),
        h('span.muted.grow', dests.length > 1 ? `${dests.length} ports importateurs à portée` : '1 port importateur à portée'),
        h('div.seg', Object.entries(DEST_SORTS).map(([id, o]) => h('button', { type: 'button', class: id === destSort ? 'active' : '', title: o.title, onclick: () => { destSort = id; reveal = true; render(); } }, o.label))),
      ]),
      h('div.dest-list', sorted.map(destRow)),
    ]);
    // Ce qui reste en caisse après l'achat, selon le paiement choisi, face à ce que coûte le voyage jusqu'à la vente.
    const left = !mode ? null : company.cash - quote.total + (mode === 'origin' ? lent(origin) : mode === 'dest' ? lent(buyer) : mode === 'bank' ? bankNeed : 0);
    const trip = tripCash(state, ship, e.d.est);
    short = shortCash(left, trip);
    sync();
    // Le même résultat une fois payé le prêt choisi : ses intérêts et ses frais de prêt court.
    const L = mode === 'origin' ? finCost(origin) : mode === 'dest' ? finCost(buyer) : null, fin = L ? L.interest + L.short : 0;
    const after = e.sell - quote.total - e.d.est.cost - fin - partnerCut(state, company, dest, e.sell - quote.total - fin);
    body.replaceChildren(...[
      h('p', `Prix moyen ${money(quote.avg)}/t, manutention comprise : ${money(quote.total)}.`),
      board,
      h('p.small', [
        `Vente attendue à ${portName(dest)} : ${money(e.sell)}`,
        e.tender ? ` (dont ${tonnes(e.tender)} au prix de l'appel d'offres)` : null,
        `, voyage ≈ ${money(e.d.est.cost)} (${days(days0)}). Résultat avant financement : `,
        h('b', { class: e.d.net >= 0 ? 'pos' : 'neg' }, money(e.sell - quote.total - e.d.est.cost - e.gang, true)),
        e.gang ? ` (${money(e.gang)} pour ${gangName(dest)})` : null,
        '.',
        ...(L ? [' ', h('span', 'Une fois le prêt choisi payé :'), ' ', h('b', { class: after >= 0 ? 'pos' : 'neg', style: 'white-space: nowrap' }, money(after, true)), '.'] : []),
      ]),
      marksLine(state, ship.port, dest, g),
      respectLine(company, ship.port, dest, { lost: e.lost }),
      partnerLine(state, company, dest),
      e.tender >= q ? h('p.small', '📣 Prix fixe de l\'appel d\'offres : il ne bougera pas d\'ici l\'arrivée.')
        : h('p.small', [`Au cours d'aujourd'hui : il peut bouger d'environ ±${swingPct(g, days0)} % d'ici l'arrivée.`, ...trendAfter(state, ship, dest, g, q, days0, true)]),
      piracyLine(ship, e.d.est.route, e.d.est.speed, company, orderK(state, 'pirates'), piracyNow(state, ship)),
      h('h4', 'Paiement'),
      h('div.fin-options', opts),
      mode ? null : h('p.neg', 'Aucun paiement possible pour cette quantité : choisissez-en une plus petite.'),
      short ? h('p.neg', `⛽ ${short}.`) : left == null ? null : h('p.small', `Après l'achat, il vous reste ${money(left)}. Le voyage en prendra ${money(trip.total)} avant la vente.`),
      h('p.small.muted', `Crédit utilisé : ${money(company.debt)} à la banque et ${money(loans)} sur des cargaisons, pour un plafond commun de ${money(creditLimit(state, company))}.`),
      h('p.hint', { title: `Un prêt sur cargaison doit être remboursé dans les ${FINANCE.dueDays} jours (par la vente) ; au-delà, il devient une dette bancaire, majorée de ${pct(FINANCE.lateFee * 100)}. Si la cargaison est perdue, le prêt reste dû (l'assurance rembourse sa part de la marchandise).` }, `Prêt à rembourser sous ${FINANCE.dueDays} jours, par la vente ; dû même si la cargaison est perdue.`),
    ].filter(Boolean));
    // Après un changement de tri, la destination choisie reste en vue ; sinon le défilement ne bouge pas.
    const list = body.querySelector('.dest-list'), on = list.querySelector('.dest-row.on');
    list.scrollTop = reveal && on ? on.offsetTop - (list.clientHeight - on.offsetHeight) / 2 : scroll;
    reveal = false;
  };
  function sync() { if (buyBtn) buyBtn.disabled = !mode; }
  render();
  const pending = dialog({ title: `Acheter ${tonnes(q)} de ${G.name.toLowerCase()} ?`, body, wide: true, buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: 'Acheter', value: 'buy', kind: 'pay', attrs: { 'data-buy': '' } }] });
  buyBtn = document.querySelector('#dialogs .dialog-wrap:last-child [data-buy]');
  sync();
  const v = await pending;
  if (v !== 'buy' || !mode) return;
  // Vendre dans un pays sous embargo : l'amende et la vertu en jeu se disent ici, avant de payer la cargaison (règle n° 1) ; la
  // vente là-bas ne le redemandera pas.
  const aim = est(dest), ask = isEmbargoed(dest) && !isEmbargoed(ship.port);
  if (ask && !(await embargoOk(app, ship, dest, aim.sell, aim.d.net))) return;
  if (mode === 'bank') {
    const need = Math.max(0, Math.ceil((quote.total * 1.01 - company.cash) / 10000) * 10000);
    if (!app.act(() => act.borrow(state, company.id, need))?.ok) return;
  }
  const finance = mode === 'origin' ? { source: 'origin' } : mode === 'dest' ? { source: 'dest', dest } : null;
  const r = app.act(() => act.buyCargo(state, ctx, ship.id, g, q, finance), { sound: 'pay', refresh: false });
  if (!r?.ok) { app.refresh(); return; }
  if (ask) (app.form.embargoSaid ??= new WeakMap()).set(ship.cargo, dest); // la réponse suit cette cargaison : la suivante redemande
  // Achat fait pour une destination : on passe droit à l'appareillage, cap déjà réglé dessus.
  // Le temps reste arrêté tant que ce départ n'est pas donné (voir app.tradeHold dans main.js).
  app.tradeHold = ship.id;
  app.sailTo(ship, dest);
}

// ---------- Équipage : expérience et spécialités ----------
// Nom du capitaine : proposé dès le premier point gagné (jamais imposé), modifiable à tout moment.
function captainCard(app, ship) {
  const { state } = app;
  if (ship.owner !== app.ui.activeCompany) return ship.captainName ? h('p.captain-line', [crewPic('🧑‍✈️'), h('span', 'Capitaine'), h('b', { 'data-no-tr': '' }, ship.captainName)]) : null;
  const rename = async () => {
    const v = await promptBox('Nom du capitaine', ship.captainName || '', `Capitaine du ${ship.name}`);
    if (v && !nameRefused(app, ship, v)) { ship.captainName = v.slice(0, 30); captainNamed(app, ship); app.refresh(); }
  };
  if (ship.captainName) {
    return h('p.captain-line', [crewPic('🧑‍✈️'), h('span', 'Capitaine'), h('b', { 'data-no-tr': '' }, ship.captainName),
      h('button.icon-btn.small', { title: 'Renommer le capitaine', 'aria-label': 'Renommer le capitaine', onclick: rename }, '✎')]);
  }
  if ((ship.xp || 0) < crew.XP_STEPS[0]) return null; // pas encore de premier point : rien à proposer
  const used = new Set(state.ships.map((s) => s.captainName).filter(Boolean));
  const free = CAPTAIN_NAMES.filter((n) => !used.has(n));
  const input = h('input.input', { maxlength: 30, placeholder: 'Nom du capitaine', 'aria-label': 'Nom du capitaine' });
  const save = () => {
    const v = input.value.trim();
    if (v && nameRefused(app, ship, v)) { input.value = ''; return; } // « Half-Life 3 » chez Valve (ui/eggs.js)
    if (v) { ship.captainName = v.slice(0, 30); captainNamed(app, ship); app.refresh(); }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  return h('div.card.captain-card', [crewPic('🧑‍✈️'), h('div.card-main', [
    h('div.card-title', 'Un capitaine qui a fait ses preuves'),
    h('div.card-sub', 'Son équipage vient de gagner son premier point d\'expérience : donnez-lui un nom (facultatif, modifiable plus tard).'),
    h('div.captain-form', [input,
      h('button.btn.small', { title: 'Proposer un nom', onclick: () => { input.value = (free.length ? free : CAPTAIN_NAMES)[Math.floor(Math.random() * (free.length || CAPTAIN_NAMES.length))]; input.focus(); } }, '🎲'),
      h('button.btn.small.primary', { onclick: save }, 'Baptiser')]),
  ])]);
}
function crewSkillsTab(app, ship) {
  const { state } = app;
  const box = h('div');
  const xp = ship.xp || 0, next = crew.nextStep(ship), free = crew.pointsFree(ship);
  const steps = crew.xpSteps(ship), prev = [0, ...steps].filter((x) => x <= xp).pop();
  // Le niveau d'équipage (embauche) vit ici avec les spécialités (revue débutants, 2026-11-30 : il était sous Escale).
  box.append(...crewLevelsSection(app, ship));
  // L'équipage décide (choix du propriétaire 2026-12-14) : devant un ouragan, le choix gardé pour ce navire.
  box.append(h('h3', 'Décisions'), hurricaneSetting(app, ship));
  box.append(h('h3', 'Spécialités'));
  box.append(h('p.hint', { title: tips([
    ship.crew ? `L'équipage apprend d'autant plus vite qu'il est expérimenté (${CREW_LEVELS[ship.crew].name}).` : null,
    seaLearnK(state.companies[ship.owner]) > 1 ? `Nation de marins : vos équipages apprennent ${Math.round((seaLearnK(state.companies[ship.owner]) - 1) * 100)} % plus vite.` : null,
    `La première affaire de votre compagnie dans un port donne ${crew.PORT_XP} jours d'expérience à l'équipage.`,
    `${crew.MAX_RANK} niveaux au plus par spécialité, ${steps.length} points en tout. L'équipage reste avec le navire.`,
    steps.length > crew.XP_STEPS.length ? `L'IA de bord en permet ${steps.length - crew.XP_STEPS.length} de plus, à gagner en mer.` : null,
  ]) }, 'L\'équipage apprend en mer : à chaque palier, un point pour une spécialité.'));
  const cap = captainCard(app, ship);
  if (cap) box.append(cap); // pas encore de premier point : pas de carte (et surtout pas le mot « null »)
  box.append(h('div.xp-line', [
    h('span', next ? `${Math.floor(xp)} jours d'expérience · prochain point à ${next}` : `${Math.floor(xp)} jours d'expérience · tous les points sont gagnés`),
    bar(next ? (xp - prev) / (next - prev) : 1, { good: 0, warn: 0 }),
  ]));
  if (free) box.append(h('p.pos', free === 1 ? 'Un point à attribuer : choisissez une spécialité.' : `${free} points à attribuer : choisissez des spécialités.`));
  const card = (id) => {
    const S = crew.SKILLS[id], r = crew.rank(ship, id);
    return h('div.card', { class: r ? 'owned' : '' }, [crewPic(S.icon),
      h('div.card-main', [
        h('div.card-title', [h('span', S.name), gradeEl(r, { max: crew.MAX_RANK, title: `Niveau ${r} sur ${crew.MAX_RANK}` })]),
        h('div.card-sub', S.text),
      ]),
      h('div.card-side', free && r < crew.MAX_RANK ? [h('button.btn.small.primary', { onclick: () => {
        const was = automationOpen(ship);
        const res = app.act(() => crew.train(state, ship.id, id));
        // Vieux briscards : le film dit que le capitaine est là ; scènes coupées, les notifications d'avant.
        if (res?.promoted && captainArrives(app, ship, () => announceAutomation(app, ship, { ...was, captain: true }))) return;
        if (res?.ok) app.audio.play('skill', id); // le son de la spécialité (ui/audio.js) ; pas sous le film du capitaine, qui a le sien
        if (res?.promoted) app.toast(`🧔 L'équipage du ${ship.name} devient vieux briscards : 4e niveau d'équipage, sans hausse de salaire.`, { kind: 'money', timeout: 6000 });
        announceAutomation(app, ship, was);
      } }, 'Former')] : []),
    ]);
  };
  // Un point à placer : toutes les spécialités, avec leur bouton. Sinon, celles que l'équipage a ; le choix à venir, replié
  // (choix du propriétaire, 2026-12-22).
  if (free) box.append(h('div.list', crew.SKILL_IDS.map(card)));
  else {
    const has = crew.SKILL_IDS.filter((id) => crew.rank(ship, id));
    box.append(has.length ? h('div.list', has.map(card)) : h('p.muted', 'Aucune spécialité pour l\'instant.'),
      fold('specialites', `Les ${crew.SKILL_IDS.length} spécialités à choisir`, () => h('div.list', crew.SKILL_IDS.map(card))));
  }
  box.append(automationLine(ship));
  return box;
}

// Ordres permanents : ce qu'il faut pour les gagner, dit ici ; leurs puces n'apparaissent en haut de la fiche
// qu'une fois gagnées, et le joueur en est prévenu (« l'automatisation se mérite »).
const automationOpen = (ship) => ({ line: canLine(ship), captain: canCaptain(ship) });
function announceAutomation(app, ship, was) {
  const now = automationOpen(ship);
  if (now.line && !was.line) app.toast(`↻ Ligne régulière débloquée pour le ${ship.name} : elle apparaît dans la rangée Ordres, en haut de sa fiche.`, { kind: 'money', timeout: 8000 });
  if (now.captain && !was.captain) app.toast(`🧭 Capitaine à la barre débloqué pour le ${ship.name} : il apparaît dans la rangée Ordres, en haut de sa fiche.`, { kind: 'money', timeout: 8000 });
}
function automationLine(ship) {
  return h('div.risk-box.compact', [
    h('div.risk-line', [h('b', '↻ Ligne régulière : '), canLine(ship) ? 'débloquée (rangée Ordres, en haut de la fiche).' : lineWhy(ship)]),
    h('div.risk-line', [h('b', '🧭 Capitaine à la barre : '), canCaptain(ship) ? 'débloqué (rangée Ordres, en haut de la fiche).' : captainWhy(ship)]),
  ]);
}

// Niveau d'équipage : plus cher, mais moins d'incidents et une meilleure lecture des dangers. Se change au port.
function crewLevelsSection(app, ship) {
  const { state } = app;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const inPort = ship.status === 'port' || ship.status === 'laidup';
  return [h('h3', 'Équipage'), inPort ? null : h('p.hint', 'Le niveau d\'équipage se change au port.'), h('div.list', CREW_LEVELS.map((L, lv) => {
    const cur = (ship.crew || 0) === lv;
    const wage = eco.crewDayCost(T, company.flag, lv);
    const fee = act.crewChangeFee(state, ship, lv);
    // 4e niveau : on ne l'engage pas, la spécialité Vieux briscards au niveau 3 le débloque (montré d'avance).
    const locked = L.unlock && !crew.briscardsUnlocked(ship);
    return h('div.card', { class: cur ? 'owned' : locked ? 'locked' : '' }, [crewPic(L.icon),
      h('div.card-main', [
        h('div.card-title', [L.name, cur ? h('span.tag.good', 'à bord') : null, locked ? h('span.tag', '🔒 spécialité') : null]),
        h('div.card-sub', L.blurb),
        h('div.card-sub.muted', [h('span', `${money(wage)}/jour · incidents ${lv ? `−${Math.round((1 - L.safety) * 100)} %` : 'normaux'}`), L.fight ? ' · ' : null, L.fight ? h('span', `défense +${num1(L.fight)}`) : null]),
        locked ? h('div.card-why', 'Débloqué quand la spécialité Vieux briscards atteint le niveau 3 (plus bas) : sans prime d\'embauche, au salaire de base.') : null,
      ]),
      h('div.card-side', cur || locked || !inPort ? [] : [h('button.btn.small', { class: fee ? 'pay' : '', onclick: () => {
        const was = automationOpen(ship);
        app.act(() => act.setCrew(state, ship.id, lv));
        announceAutomation(app, ship, was);
      } }, fee ? payText(`Engager · ${money(fee)}`) : 'Engager')]),
    ]);
  }))].filter(Boolean);
}

// ---------- Navire ----------
// L'onglet Navire (choix du propriétaire, 2026-12-22, à la place d'Escale et du Journal de bord) : son année, sa fiche, ce
// qu'il a gagné, tout ce qui le change (construction, équipement, équipage), désarmer ou vendre, et son journal replié.
function shipPage(app, ship) {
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
function yardTab(app, ship) {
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

function laidUpTab(app, ship) {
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

function busyTab(app, ship) {
  const { state, ctx } = app;
  const left = Math.max(0, ship.busyUntil - state.t);
  if (ship.seized) return h('div', [h('p', shipStatusText(state, ctx, ship) + '.'), h('div.chips', [h('button.btn.small.danger', { onclick: () => seizedDialog(app, ship.id) }, 'Décider')])]);
  const box = h('div', [h('p', `${cap(ship.busyWhat)} : encore ${duration(left)} (fin le ${date(ship.busyUntil, true)}).`)]);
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

// Livrée à l'heure, cette cargaison fait monter la vertu (sim/game.js deliverContract).
const usefulCargo = (c) => USEFUL_GOODS.includes(c.good) || (c.golden && isCleanGood(c.good));
// La ligne de la vertu d'un contrat (ou du pétrole en négoce) : le cœur à côté du mot, comme sur les opportunités (demandes du propriétaire,
// 2026-12-23 : « on the virtue line, where the word is » ; « a green broken heart »). 💚 elle monte, 💔 (dessiné en vert) elle
// baisse ; null pour les autres cargaisons.
const virtueLine = (c) => (OIL_GOODS.includes(c.good) ? but('Pétrole : votre vertu 💔 baisse un peu', virtueTip(c))
  : usefulCargo(c) ? pro('Marchandise utile : votre vertu 💚 monte un peu', virtueTip(c)) : null);
const imageTip = (c) => (CLIENTS[c.client]?.image ? `${CLIENTS[c.client].name} soigne son image : son fret suit votre vertu, de −${Math.round(IMAGE_PAY.down * 100)} % à vertu 0 à +${Math.round(IMAGE_PAY.up * 100)} % à vertu 100. Compris dans le prix affiché, fixé à la signature.` : null);
// Au survol de cette ligne : pourquoi la marchandise change la vertu, et le chargeur soucieux de son image.
function virtueTip(c) {
  const why = OIL_GOODS.includes(c.good) ? 'Pétrole : chaque départ chargé coûte un peu de vertu (l\'image d\'un transporteur de pétrole).'
    : c.golden && isCleanGood(c.good) ? 'Offre rare sur une marchandise ni fossile ni polluante : livrée à l\'heure, elle rapporte aussi de la vertu.'
      : 'Marchandise utile (céréales, café et cacao, fruits et viandes, bois, vaccins) : livrée à l\'heure, elle rapporte aussi un peu de vertu.';
  return [why, imageTip(c)].filter(Boolean).join(' ');
}
// Chargeur soucieux de son image : son fret suit votre vertu, déjà compris dans le prix. Rien quand la ligne de la vertu le dit
// déjà au survol : une seule marque 💚 par contrat (revue débutants, 2026-11-30).
function imageTag(company, c) {
  if (!CLIENTS[c.client]?.image || OIL_GOODS.includes(c.good) || usefulCargo(c)) return null;
  const d = Math.round((imageFactor(company, c.client) - 1) * 100);
  return h('span.tag', { class: d > 0 ? 'good' : d < 0 ? 'warn' : '', title: imageTip(c) }, d ? `💚 image ${d > 0 ? '+' : '−'}${Math.abs(d)} %` : '💚 image');
}

// Ce que coûte le trajet (act.moveCost) : le total en une ligne, le détail au survol. L'équipage et les frais fixes
// sont dits à part : ils tombent chaque jour, que le navire parte ou non.
function moveCostLine(state, ship, plan) {
  const c = act.moveCost(state, ship, plan);
  const parts = [isSail(ship) ? null : `carburant ${money(c.fuel)}`, c.canals ? `péages ${money(c.canals)}` : null, `frais de port ${money(c.port)}`,
    c.escort ? `brise-glace ${money(c.escort)}` : null, `usure ${money(c.wear)} (réparations à venir)`].filter(Boolean);
  return h('span.move-cost', { title: `${parts.join(' · ')}. Équipage et frais fixes : ${money(c.fixed)} pour ces jours de mer, payés même à quai.` }, [
    h('b', hasCargo(ship) ? `Coût du trajet ≈ ${money(c.total)}` : `Trajet à vide ≈ ${money(c.total)}`),
    h('span.muted', ` · équipage et frais fixes ≈ ${money(c.fixed)}, dus même à quai`),
  ]);
}

// Ce que les avaries coûtent sur ce trajet (jours et carburant), avant de partir et en mer : la raison de réparer.
function defectLossLine(state, ship, need, legDays, port = null) {
  const x = defectLoss(ship, need, legDays);
  if (!x) return null;
  const d = days(x.days), t = isElectric(ship) ? pctOf(x.fuel / tankOf(ship)) : `${num(x.fuel)} t`;
  const what = isSail(ship) ? `+${d} de mer` : x.days < 0.05 ? `+${t} de carburant` : x.fuel < 0.5 ? `+${d} de mer` : `+${d} de mer, +${t} de carburant`;
  return h('span.warn-text', { title: 'Comparé au même navire sans avarie. Déjà compté dans les jours et le carburant affichés. Le carnet d\'avaries dit laquelle réparer.' },
    port && !isSail(ship) ? `🔧 Avaries sur ce trajet : ${what} (≈ ${money(x.fuel * eco.fuelPrice(state, port, ship))})` : `🔧 Avaries sur ce trajet : ${what}`);
}

// Premier choix (port d'attache) : la marchandise phare achetée chez soi se revend plus cher, partout.
function gradeTag(G, k) {
  return h('span.tag.home-tag.pk-grade', { title: `Premier choix (${G.name}) : acheté chez vous, le producteur vous garde le meilleur. Revendu ${Math.round(k * 100)} % plus cher, au marché comme aux appels d'offres (compris dans les estimations).` }, `${G.icon} premier choix +${Math.round(k * 100)} %`);
}

// Ville verte (port d'attache) : marchandise utile depuis ou vers chez soi, plus de vertu à la livraison.
function greenTag(company, c) {
  const k = USEFUL_GOODS.includes(c.good) ? greenVirtueK(company, c) : 1;
  return k > 1 ? h('span.tag.home-tag.pk-green', { title: `Ville verte : une marchandise utile livrée à l'heure depuis ou vers chez vous rapporte ${k} fois plus de vertu.` }, `🌿 vertu × ${k}`) : null;
}

// Records « Réglé comme une horloge », « Le coup de l'année » et « Tout l'avenir à bord » (sim/perks.js) : contrat mieux
// payé (compris dans le prix affiché). Haut fait « Main tendue » : une aide d'urgence payée au prix plein.
function honourPayTag(state, company, c) {
  const k = contractK(state, company.id, c);
  if (k === 1) return null;
  if (c.charity && hasDeed(company, 'aide')) return h('span.tag.good', { title: 'Haut fait « Main tendue » : cette aide d\'urgence vous est payée au prix plein de son voyage. Compris dans le prix affiché, fixé à la signature.' }, '❤️ prix plein');
  return h('span.tag.good', { title: `Avantage de vos records : « Réglé comme une horloge », chaque contrat +${pctOf(PERKS.contracts)} ; « Le coup de l'année », les affaires en or +${pctOf(PERKS.golden)} ; « Tout l'avenir à bord », les contrats d'avenir +${pctOf(PERKS.future)}. Compris dans le prix affiché, fixé à la signature.` }, `🏆 record +${Math.round((k - 1) * 100)} %`);
}
// Transporteur de confiance (sim/clients.js) : dès 60 de réputation, chaque chargeur paie un peu plus (compris dans le prix affiché).
function trustedTag(company, c) {
  const k = trustedK(company, c);
  if (k === 1) return null;
  const next = trustedNext(company.reputation);
  return h('span.tag.good', { title: next ? `Transporteur de confiance : votre réputation vous vaut ${pctOf(k - 1)} de plus chez chaque chargeur, ${pctOf(next[1])} à ${next[0]}. Compris dans le prix affiché, fixé à la signature.`
    : `Transporteur de confiance : votre réputation vous vaut ${pctOf(k - 1)} de plus chez chaque chargeur. Compris dans le prix affiché, fixé à la signature.` }, `🤝 confiance +${Math.round((k - 1) * 100)} %`);
}
// Prime de grand volume (eco.GIANT) : cargaison qu'un seul géant prend d'un coup, déjà comprise dans le prix affiché.
function giantTag(c) {
  if (!c.giantPay) return null;
  const k = Math.round((eco.GIANT.prime - 1) * 100);
  return h('span.tag.good', { title: `Cargaison géante (plus de ${tonnes(eco.GIANT.cargo)}) : un seul très grand navire la prend d'un coup, et le chargeur paie ${k} % de plus pour ne pas la partager entre deux navires. Compris dans le prix affiché.` }, `grand volume +${k} %`);
}
// Port d'hiver : contrat depuis ou vers un port d'hiver mieux payé (déjà compris dans le prix affiché).
function winterTag(company, c) {
  const k = winterPayK(company, c);
  if (k === 1) return null;
  return h('span.tag.good', { title: `Avantage d'un port d'hiver : les contrats depuis ou vers un port d'hiver vous paient ${Math.round((winterPayK(company, { ...c, ice: false }) - 1) * 100)} % de plus${c.ice ? ', sans cumul avec la prime de fin de saison (la plus forte des deux)' : ''}. Compris dans le prix affiché, fixé à la signature.` }, `❄ port d'hiver +${Math.round((k - 1) * 100)} %`);
}

// ---------- Appareiller ----------
let destClick = null; // position du dernier clic dans la liste des destinations
// Vitesse du prochain départ, propre à chaque navire (app.form.speed) : la même réglette dans Appareiller et en tête
// des contrats (choix de Clement, 2026-12-05), avec la ligne de l'allure économique. destNm : milles du trajet, ou 0.

function speedControl(app, ship, speed, destNm) {
  const T = SHIP_TYPES[ship.type];
  if (T.sail) return [h('div.speed-row.later', { title: sailWords() }, destNm ? [h('span', 'Vitesse : '), h('b', `${num1(speed)} nœuds`), h('span.muted.small', 'le vent de ce trajet')] : [h('span', 'Vitesse : '), h('span.muted.small', `le vent décide, ${num(TRIDENT.race.bad)} à ${num(TRIDENT.race.good)} nœuds selon le trajet`)]), null];
  const company = app.state.companies[ship.owner];
  const speedOut = h('b', `${num1(speed)} nœuds`);
  // Allure économique : moins d'émissions, un peu de vertu à l'arrivée (affiché en direct).
  const ecoLine = h('p.eco-line.small'); // cachée au tout début d'une première partie, comme la réglette (.later, .eco-line)
  const showEco = (v) => {
    const share = slowShare(v, T.speed);
    if (share <= 0) { ecoLine.className = 'eco-line small muted'; ecoLine.textContent = `💚 Sous ${num1(T.speed * VIRTUE_SOURCES.slowStart)} nœuds, l'allure économique rapporte un peu de vertu : moins d'émissions.`; return; }
    const cut = Math.round((1 - (v / T.speed) ** 2) * 100);
    const sv = slowVirtue(company, v, T.speed, destNm ? destNm / (24 * v) : VIRTUE_SOURCES.slowDays);
    ecoLine.className = 'eco-line small good';
    ecoLine.textContent = destNm
      ? `💚 Allure économique : environ ${cut} % d'émissions en moins par mille ; vertu +${num1(sv)} à l'arrivée.`
      : `💚 Allure économique : environ ${cut} % d'émissions en moins par mille ; vertu jusqu'à +${num1(sv)} à l'arrivée (voyage de ${VIRTUE_SOURCES.slowDays} jours de mer ou plus).`;
  };
  showEco(speed);
  const slider = speedStrip(app, ship, { min: act.speedMin(T), max: T.maxSpeed, step: 0.5, service: T.speed, value: speed, label: 'Vitesse',
    oninput: (v) => { speedOut.textContent = `${num1(v)} nœuds`; showEco(v); }, onchange: (v) => { app.form.speed[ship.id] = ship.pace = v; app.refresh(); } }); // pace : retrouvée au chargement
  // Ralentir : la consommation suit le cube de la vitesse (dit au survol de la rangée).
  return [h('div.speed-row.later', { title: 'Ralentir économise beaucoup de carburant (consommation ∝ vitesse³) mais allonge le voyage et les frais fixes.' }, [h('span', 'Vitesse : '), speedOut, slider, h('span.muted.small', `service ${num1(T.speed)} · max ${num1(T.maxSpeed)}`),
    techKnots(ship) > 0 ? h('span.small.good', { title: 'Moteurs de sa génération ou moteur renforcé : ce gain s\'ajoute en mer, pour le même carburant.' }, techKnots(ship) >= 2 ? `+${num(techKnots(ship))} nœuds` : `+${num(techKnots(ship))} nœud`) : null]), ecoLine];
}

// Abandon d'urgence d'un contrat (choix du propriétaire, 2026-12-05) : un bouton rouge discret au pied de la carte du
// départ, jamais à côté d'« Appareiller ». La boîte dit tout le prix avant (règle n° 1) et son bouton ne s'active
// qu'au bout de ABANDON_WAIT secondes (un compte à rebours plutôt qu'un appui long, qui ouvre déjà les bulles sur tablette).
const ABANDON_WAIT = 3;
function abandonRow(app, ship, contract) {
  return h('div.abandon-row', [
    h('span.muted.small', 'Urgence seulement : coûte plus cher qu\'un retard.'),
    h('button.btn.small.danger', { onclick: () => abandonFlow(app, ship, contract) }, '⚠ Abandonner le contrat…'),
  ]);
}
async function abandonFlow(app, ship, c) {
  const { state } = app;
  const client = CLIENTS[c.client]?.name;
  const unload = !ship.busyWhat || ship.busyWhat === 'chargement'; // retenu ou en réparation : rendue pendant ce temps
  const line = (icon, main, sub) => h('li', [h('span', icon), h('span', [h('b', main), sub ? h('span.sub', sub) : null])]);
  const answer = dialog({ title: '⚠ Abandonner le contrat ?', cls: 'urgent', body: h('div', [
    h('ul.cost-list', [
      line('💰', `Dédit : ${money(abandonFee(c))}`, client ? `${pctOf(ABANDON.fee)} du fret, versé à ${client}` : `${pctOf(ABANDON.fee)} du fret`),
      line('🤝', `Confiance −${num(ABANDON.trust)}`, 'un gros faux pas aux yeux de tous vos chargeurs'),
      client ? line('⛔', `${client} refuse vos navires jusqu'au ${date(state.t + ABANDON.grudgeDays * 24, true)}`) : null,
      unload ? line('⚓', `Cargaison rendue à quai : ${duration(ABANDON.unloadHours)} de déchargement`) : null,
    ]),
    h('p.hint', `Livrer en retard coûte toujours moins cher (au plus ${pctOf(eco.latePenalty(c, Infinity))} du fret). Le bouton s'active après ${ABANDON_WAIT} s.`),
  ]), buttons: [{ label: 'Garder le contrat', value: false, kind: 'ghost' }, { label: `Abandonner (${ABANDON_WAIT})`, value: true, kind: 'signal', attrs: { disabled: true, 'data-countdown': '' } }] });
  // La boîte est déjà dans la page : compte à rebours sur son bouton rouge.
  const btn = document.querySelector('#dialogs .dialog.urgent [data-countdown]');
  let left = ABANDON_WAIT;
  const timer = setInterval(() => {
    left -= 1;
    if (!btn?.isConnected) { clearInterval(timer); return; }
    if (left > 0) { btn.textContent = `Abandonner (${left})`; return; }
    clearInterval(timer);
    btn.textContent = 'Abandonner';
    btn.disabled = false;
  }, 1000);
  if (!(await answer)) return;
  if (ship.orders?.calling) O.takeBack(state, ship.id); // le capitaine vous a appelé : la main revient sans frais
  app.act(() => act.abandonContract(state, ship.id));
}

// La liste d'Appareiller avant « Tous les ports » : combien de ports au plus par raison d'y aller.
const DEST_SHORT = { fit: 8, buys: 5, near: 5 };
function departTab(app, ship) {
  const { state, ctx } = app;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  let dest = app.form.dest[ship.id] || null;
  const contract = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  if (contract) dest = contract.to;
  const speed = T.sail ? (dest && act.planVoyage(state, ctx, ship, dest).speed) || T.speed : app.form.speed[ship.id] ?? ship.plan?.speed ?? ship.pace ?? T.speed; // à la voile : le vent du trajet (sim/sail.js)
  const autoRefuel = app.form.autoRefuel[ship.id] ?? true;

  // La carte du départ s'ouvre dans la liste, sous la ville choisie (choix de Clement, 2026-12-05) : plus besoin de
  // remonter après avoir fait défiler la liste. Navire chargé pour un contrat : cap imposé, pas de liste.
  const box = h('div');
  const destNm = dest ? (ctx.distanceInfo(ship.port, dest, ctx.closedCanals(state, ship))?.nm || 0) : 0;
  const [speedRow, ecoLine] = speedControl(app, ship, speed, dest ? destNm : 0);
  // Avec une ville choisie dans la liste, la vitesse passe dans la carte du départ (elle change sa durée et ses risques).
  const inList = !!dest && !contract;
  if (!inList) box.append(...[speedRow, ecoLine].filter(Boolean)); // un voilier n'a pas d'allure économique
  else speedRow.dataset.hold = `${ship.id}:${dest}`; // la réglette reste sous la souris quand le panneau se redessine (main.js panelPlace)
  const searchKey = `destSearch${ship.id}`; // propre à chaque navire, effacée une fois la destination choisie
  // Ville déjà choisie (achat, « Y aller », appel d'offres, carte d'opportunité, double clic sur la carte…) :
  // l'onglet s'ouvre sur elle, sa ligne en haut et la carte du départ dessous (demande de Clement, 2026-12-21).
  // À l'ouverture de l'onglet, ou quand la ville change d'ailleurs, jamais à un rafraîchissement ; une recherche
  // restée dans la liste est effacée pour ne pas la cacher. seen : la ville déjà montrée pour ce navire.
  const seen = (app.form.destSeen ??= {});
  if (inList && (app.ui.panel?.fresh || seen[ship.id] !== dest)) {
    seen[ship.id] = dest;
    app.form[searchKey] = '';
    if (app.ui.panel) app.ui.panel.focus = 'sail-pick';
  } else if (!dest) delete seen[ship.id];
  let sailCard = null;

  if (dest) {
    const est = tripEstimate(app, ship, dest, speed, 0, null);
    app.setPreview(est.route || null);
    const toBuy = est.needFuel ? act.fuelToBuy(ship, est.needFuel) : 0, fuelPrice = eco.fuelPrice(state, ship.port, ship);
    // Pas de quoi payer ce carburant (ou plus loin que les soutes à cette allure) : l'allure qui passe, en un bouton. Occupé, il
    // ne part que plus tard : la caisse peut se remplir d'ici là.
    const cash = company.cash, broke = !est.error && autoRefuel && act.fuelTooDear(state, ship, est.needFuel);
    const slow = broke || (est.error && est.needFuel != null) ? act.topSpeed(state, ctx, ship, dest, speed, true) : null;
    const charge = (t) => pctOf(t / tankOf(ship)); // batterie d'un navire électrique
    sailCard = h('div.card.highlight.sail-card', { 'data-search': inList ? searchText(dest) : null }, [
      h('div.card-main', [
        h('div.card-title', `Cap sur ${portName(dest)}`),
        est.error ? null : routeChip(dest, { eta: est.eta, deadline: contract?.deadline ?? null, late: !!contract && est.eta > contract.deadline }),
        inList ? speedRow : null,
        inList ? ecoLine : null,
        est.error ? h('div.card-why', est.error) : h('div.card-sub', [
          `${num(est.nm)} milles · ${days(est.seaDays)} de mer`,
          h('br'),
          isElectric(ship) ? `Batterie nécessaire ${charge(est.needFuel)} (à bord ${charge(ship.fuel)}${toBuy > 1 ? `, recharge ≈ ${money(toBuy * fuelPrice)}` : ''})${canCharge(dest) ? '' : ` · pas de borne à ${portName(dest)} : recharge ×${ELECTRIC.generator}`}`
            : T.sail ? 'Aucun carburant : le vent suffit.' : `Carburant nécessaire ${num(est.needFuel)} t (à bord ${num(ship.fuel)} t${toBuy > 1 ? `, à acheter ≈ ${num(toBuy)} t pour ${money(toBuy * fuelPrice)}` : ''})`,
          fuelTipLine(app, ship, fuelAdvice(state, app.ctx, ship, dest)) || h('br'), // mécaniciens experts (sim/advice.js) : leur ligne passe à la ligne d'elle-même
          ...est.canals.flatMap((c) => [`🚧 Péage du ${CANAL_NAMES[c]} : ${money(eco.canalFee(T, c))}, payé au départ`, h('br')]),
          defectLossLine(state, ship, est.needFuel, est.seaDays, ship.port),
          defectLoss(ship, est.needFuel, est.seaDays) ? h('br') : null,
          moveCostLine(state, ship, est),
          contract ? h('br') : null,
          contract ? h('span', { class: est.eta > contract.deadline ? 'neg' : 'pos' }, est.eta > contract.deadline ? `Attention : arrivée après le délai du ${date(contract.deadline, true)}` : `Dans les délais (avant le ${date(contract.deadline, true)})`) : null,
        ]),
        broke ? h('div.card-why', slow != null ? `Votre caisse (${money(cash)}) ne paie pas ce carburant : ralentissez à ${num1(slow)} nœuds, il en brûlera moins.`
          : ship.cargo && !contract ? `Votre caisse (${money(cash)}) ne paie pas ce carburant, même au plus lent : revendez la cargaison ici (Négoce), ou empruntez au Bureau.` : `Votre caisse (${money(cash)}) ne paie pas ce carburant, même au plus lent : empruntez au Bureau.`) : null,
        est.error ? null : h('div.risk-box.compact', [reefDetour(state, ctx, ship, dest), ...darkLines(state, ship, dest), ...iceLines(state, ship, dest, est), ...riskLines(state, ship, { seaDays: est.seaDays, to: dest, route: est.route }).slice(ship.condition >= 40 ? 1 : 0), piracyLine(ship, est.route, speed, state.companies[ship.owner], orderK(state, 'pirates'), piracyNow(state, ship), app), patrolLine(ship, est.route, speed), ...shadyLines(state, ship, dest, { general: false }), portStormText(state, dest) ? h('div.risk-line.warn', portStormText(state, dest)) : null]),
        T.sail ? null : h('label.check', [
          h('input', { type: 'checkbox', checked: autoRefuel, onchange: (e) => { app.form.autoRefuel[ship.id] = e.target.checked; app.refresh(); } }), // redessiné : la case décide si « Appareiller » attend la caisse
          ' Faire le plein automatiquement si nécessaire',
        ]),
        est.error ? null : lotTick(app, ship, dest, est.eta),
        est.error || ship.plan ? null : errandTick(app, ship, dest), // un drapeau, une fouille à l'arrivée (ui/challenge.js)
        ship.plan ? null : departSpots(app, ship, dest, speed), // un appel au secours, des baleines : un point en mer sur le chemin (ui/aim.js)
        est.error ? null : briefWarning(state, ship, dest, est.seaDays), // la mallette à bord : ce qui la ferait perdre à l'arrivée
        est.error || PORTS[dest].far ? null : lineTick(app, ship, dest), // ↻ ligne régulière (équipage à l'expérience maximale)
        contract ? abandonRow(app, ship, contract) : null, // abandon d'urgence, même quand le port d'arrivée est fermé
      ]),
      h('div.card-side', [slow != null ? slowButton(app, ship, slow) : null, est.error ? null : h('button.btn', { class: broke ? '' : 'primary', 'data-guide': 'sail', disabled: broke && !ship.busyWhat, onclick: async () => {
        if (!(await sailAsk(app, ship))) return; // compagnie « Microsoft » : êtes-vous sûr ? (ui/eggs.js)
        if (!(await vendettaAsk(app, ship, dest))) return; // vendetta de la Mafia à destination : dit avant le départ (règle n° 1)
        // Un départ à la main met fin aux ordres d'un navire qui vous a appelé (sans frais).
        const line = lineWanted(app, ship);
        if (ship.orders?.calling) O.takeBack(state, ship.id);
        // Ligne régulière : l'ordre est donné avant le départ, retiré si le départ échoue.
        if (line && !startLine(app, ship, dest, speed)) { app.refresh(); return; }
        // Le choix de destination est effacé avant de redessiner le panneau : sinon un départ programmé
        // (navire encore en chargement) laissait la carte « Cap sur… » affichée jusqu'au clic suivant.
        act.setLotBuy(state, ship.id, wantedLot(app, ship, dest, est.eta)); // lot soldé à acheter à l'arrivée (coché)
        const r = app.act(() => act.depart(state, ctx, ship.id, dest, speed, app.form.autoRefuel[ship.id] ?? true), { refresh: false });
        if (r?.ok) { if (!r.queued) app.audio.play('depart', ship); delete app.form.dest[ship.id]; delete seen[ship.id]; delete app.form.lotBuy[ship.id]; app.hoverRoute(null); app.setPreview(null); }
        else { act.setLotBuy(state, ship.id, null); if (line) O.takeBack(state, ship.id); }
        app.refresh();
      } }, lineWanted(app, ship) ? 'Lancer la ligne' : 'Appareiller')]),
    ]);
    if (contract) box.append(sailCard);
  } else {
    app.setPreview(null);
    box.append(h('p.muted', lineWanted(app, ship) ? '↻ Ligne régulière : choisissez l\'autre bout de la ligne.' : 'Choisissez une destination :'));
  }

  if (contract) return box;
  // Usé, avec une avarie 🏛 au carnet : inspecté dans un port exigeant, il serait immobilisé (sim/defects.js).
  const worn = ship.condition < inspectionThreshold(eco.ageYears(state, ship)) && holdingDefects(ship, holdSerious(state)).length > 0;
  // Liste des destinations.
  const closed = ctx.closedCanals(state, ship);
  const rows = MAP_IDS.filter((p) => p !== ship.port && (!PORTS[p].far || farOpen(state, ship, p))).map((p) => {
    const info = ctx.distanceInfo(ship.port, p, closed);
    const why = destWhy(state, ship, p, speed, info);
    const nm = info?.nm || 0;
    const seaDays = nm / (24 * realKnots(ship, speed));
    const exp = Object.keys(PORTS[p].exp).filter((g) => eco.holdFor(ship.type, g)).length;
    const famBlock = familyBlocked(state, state.companies[ship.owner], p); // port familial d'un concurrent qui nous vise : rien pour nous
    const here = famBlock ? [] : state.contracts.filter((c) => c.from === p && c.takenBy === null && eco.cargoOpen(c, ship.owner) && eco.holdFor(ship.type, c.good));
    const contracts = here.length;
    // Ceux que ce navire pourrait vraiment prendre en arrivant : les mêmes règles que l'onglet Contrats
    // (capacité, tirant d'eau, vitesse, terminaux, confiance exigée, chargeur fâché ou qui réserve,
    // classe glace, ports fermés), et encore ouverts à son arrivée. Les autres restent comptés à part :
    // ils donnent envie d'un autre navire.
    const arrive = state.t + seaDays * 24;
    const fitList = here.filter((c) => (c.expires ?? Infinity) >= arrive && !act.checkContract(state, ctx, { ...ship, port: p, cargo: null, dark: null }, c));
    const fit = fitList.length;
    const ice = !why && isSeasonal(p) ? iceRisk(state, p, state.t + seaDays * 24, ship) : 0;
    // Ce que coûte d'y aller (carburant, péages, port, usure), comme sur la carte du départ.
    const plan = why ? null : act.planVoyage(state, ctx, ship, p, speed);
    const move = plan && plan.fuelCost != null ? act.moveCost(state, ship, plan).total : 0;
    return { p, nm, seaDays, why, move, contracts, fit, fitList, exp, ice, nsr: info?.canals?.includes('nsr'), reachable: !!info, famBlock };
  }).sort((a, b) => (!!a.why - !!b.why) || a.nm - b.nm);
  // Les ports qui comptent d'abord (choix du propriétaire, 2026-12-22) : la ville choisie, une piste, la livraison noire, les
  // plus proches qui ont un contrat pour ce navire ou qui achètent sa cargaison, et les plus proches tout court. Le reste
  // derrière « Tous les ports » et la recherche.
  const lead = (p) => state.contracts.find((c) => c.prospect && c.reservedFor === ship.owner && c.takenBy === null && c.reservedUntil > state.t && c.from === p);
  const open = rows.filter((r) => !r.why), short = new Set();
  const keep = (list, n = Infinity) => { for (const r of list.slice(0, n)) short.add(r.p); };
  keep(rows.filter((r) => r.p === dest || r.p === ship.dark?.to || lead(r.p)));
  keep(open.filter((r) => r.fit), DEST_SHORT.fit);
  if (!open.some((r) => r.fit)) keep(open.filter((r) => r.contracts), 1);
  if (ship.cargo && !contract) keep(open.filter((r) => buysHere(state, r.p, ship.cargo.good)), DEST_SHORT.buys);
  keep(open, DEST_SHORT.near);
  // Survol : la route vers ce port se dessine sur la carte, comme pour les contrats (tracé calculé
  // au premier survol seulement).
  // Après un clic, la liste se décale (la carte du départ s'insère au-dessus) : le navigateur
  // signale alors un survol de la ligne arrivée sous le curseur immobile, qu'on ignore.
  const hoverOf = (r) => { let route; return (e) => {
    if (destClick && e.clientX === destClick.x && e.clientY === destClick.y) return;
    if (route === undefined) route = r.reachable ? ctx.route(ship.port, r.p, closed) || null : null;
    if (route && app.hoverPreview === route) return; // déjà affichée (mousemove)
    app.hoverRoute(route);
  }; };
  // Ce que rapporte chaque port, chiffré selon l'équipage (avec une phrase qui le rappelle quand il ne chiffre pas tout).
  const pay = destPayInfo(app, ship);
  if (!hasCargo(ship) && pay.info < 2) box.append(h('p.hint.small', pay.info === 0 ? 'Un équipage plus expérimenté saurait chiffrer ce que paient ces contrats.' : 'Un équipage chevronné saurait chiffrer le bénéfice par jour de chaque port.'));
  const search = searchBox(app.form, searchKey);
  box.append(search.input);
  const destList = h('div.list.compact.dest-list', { 'data-scroll': `dest${ship.id}` }, rows.map((r) => { const hover = hoverOf(r); return pressRoute(app, h('button.row.selectable.sail-dest', {
    'data-search': searchText(r.p),
    class: (r.p === dest ? 'selected sail-pick ' : '') + (r.why ? 'disabled ' : '') + (short.has(r.p) ? '' : 'far'),
    disabled: !!r.why, 'data-guide': !r.why && r.contracts > 0 && short.has(r.p) ? 'dest' : null, // visite guidée : un port qui a des contrats
    onclick: (e) => {
      // Choisie ici même : pas de saut en haut de la liste (seen), la carte entre juste dans la vue.
      destClick = { x: e.clientX, y: e.clientY }; app.form.dest[ship.id] = r.p; seen[ship.id] = r.p; app.form[searchKey] = ''; app.hoverRoute(null); app.refresh();
      // La carte du départ s'ouvre sous la ville : on la fait entrer dans la vue si elle dépasse en bas.
      document.querySelector('#panel .sail-card')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    onmouseenter: hover, onmousemove: hover, onmouseleave: () => app.hoverRoute(null),
  }, [
    // Colonnes alignées (choix de Clement, 2026-12-04) : drapeau, port (et son embargo), distance, coût du trajet ;
    // les autres étiquettes sur une seconde ligne, sous les chiffres.
    flagEl(PORTS[r.p].flag),
    h('span.sail-name', [h('span', portName(r.p)), isEmbargoed(r.p) ? EMBARGO_TAG() : null]),
    r.why ? h('span.muted.small.sail-why', r.why) : h('span.muted.small.dest-dist', `${num(r.nm)} milles · ${days(r.seaDays)}`),
    r.why || !r.move ? null : h('span.small.move-cost', { title: hasCargo(ship) ? 'Coût du trajet : carburant, péages, frais de port et usure. L\'équipage et les frais fixes se paient même à quai.' : 'Coût du trajet à vide : carburant, péages, frais de port et usure. L\'équipage et les frais fixes se paient même à quai.' }, `≈ ${money(r.move)}`),
    sailTags([
      !r.why && worn && isStrict(r.p) ? h('span.tag.warn', { title: 'Port exigeant : un navire usé y est souvent inspecté, et immobilisé pour ses avaries 🏛' }, '⚠ contrôles') : null,
      !r.why && r.ice >= 1 ? h('span.tag.warn', { title: 'Port pris par les glaces à votre arrivée : escorte d\'un brise-glace obligatoire.' }, '❄ glaces') : null,
      !r.why && r.ice > 0 && r.ice < 1 ? h('span.tag.warn', { title: 'Le port risque d\'être pris par les glaces à votre arrivée.' }, `❄ risque ${pct(r.ice * 100)}`) : null,
      !r.why && r.nsr ? h('span.tag', { title: 'Route par le passage du Nord-Est, ouvert l\'été.' }, '🧊 Nord-Est') : null,
      grudgeAt(state, company, r.p) ? h('span.tag.bad', { title: 'Un gang de ce port en veut à votre compagnie : risque de saisie à l\'escale.' }, '⚠ gang') : null,
      ship.cargo && !ship.cargo.contractId ? partnerTag(state, company, r.p) : null, // la vente de la cargaison y serait pour le gang (sim/mafia.js PARTNER)
      vendettaOf(state, company, r.p) ? h('span.tag.bad', { title: 'Vendetta de la Mafia : un navire à quai cales vides y explose ou disparaît.' }, '🧨 vendetta') : null,
      ship.dark?.to === r.p ? h('span.tag.bad', 'livraison noire') : null,
      portStormTag(state, r.p), // ouragan : port fermé, annoncé, ou quais engorgés (sim/hurricanes.js)
      lead(r.p) ? h('span.tag.good', { title: `Piste de démarchage : un contrat vous y est réservé jusqu'au ${date(lead(r.p).reservedUntil, true)}.` }, '📋 piste') : null,
      !r.why && !PORTS[r.p].far && !(company.portsServed || []).includes(r.p) ? h('span.tag.good', { title: tips(['Jamais desservi par votre compagnie : y faire affaire (contrat, achat, vente, colis) compte pour le record « Toutes les escales », et donne un peu de confiance.', (ship.xp || 0) < crew.xpCap(ship) ? `L'équipage y gagne ${crew.PORT_XP} jours d'expérience.` : null]) }, '✚ nouveau port') : null,
      r.famBlock ? h('span.tag.warn', { title: `Port familial de ${r.famBlock.name} : son plus grand concurrent n'y trouve ni contrat ni démarchage.` }, '♥ rien pour vous') : null,
      !r.why && r.contracts ? h('span.tag', { class: r.fit ? 'good' : '' }, [h('span', r.contracts > 1 ? `${r.contracts} contrats` : `${r.contracts} contrat`), r.fit ? ' · ' : null, r.fit ? h('span', `${r.fit} pour ce navire`) : null]) : null,
      !r.why && r.fit ? pay.tag(r.p, r.fitList) : null,
    ]),
  ]), () => (r.reachable ? ctx.route(ship.port, r.p, closed) || null : null)); }));
  // La carte du départ juste sous la ville choisie (en tête de liste si cette ville n'y figure pas).
  if (sailCard) {
    const at = rows.findIndex((r) => r.p === dest);
    if (at >= 0) destList.children[at].after(sailCard); else destList.prepend(sailCard);
  }
  const more = h('button.btn.small.ghost', { onclick: () => { app.form.allDest = !app.form.allDest; fold(); } });
  const fold = () => {
    const all = !!app.form.allDest, typed = !!search.input.value.trim();
    destList.classList.toggle('short', !all && !typed);
    more.hidden = typed || short.size === rows.length;
    more.textContent = all ? 'Seulement les ports utiles' : `Tous les ports (${rows.length})`;
  };
  search.input.addEventListener('input', fold);
  box.append(destList, more);
  search.apply(destList);
  fold();
  return box;
}

// Pourquoi ce navire ne peut pas appareiller pour p (tirant d'eau, déchargement, route, autonomie à cette vitesse),
// ou null. La liste d'Appareiller grise la ligne avec ce mot ; le double clic sur la carte le dit (sailFromMap).
// info : ctx.distanceInfo du port du navire à p, canaux fermés compris.
function destWhy(state, ship, p, speed, info) {
  const T = SHIP_TYPES[ship.type];
  if (!eco.fitsPort(p, ship)) return `tirant d'eau ${num1(eco.portDraft(p, ship.type))} m`;
  if (PORTS[p].far && !farOpen(state, ship, p)) return say('isleNo'); // sim/far.js
  if (ship.cargo && !PORTS[p].far && !eco.portHandles(p, ship.cargo.hold)) return 'ne peut pas décharger';
  if (!info) return 'inaccessible';
  const need = eco.burnPerDay(T, speed, eco.ageYears(state, ship)) * techBurn(ship) * (info.nm / (24 * speed)) * 1.08;
  return need > tankOf(ship) ? 'autonomie insuffisante' : null;
}

// Double clic sur une ville de la carte (demande de Clement, 2026-12-21) : le navire choisi, s'il est à vous, ouvre
// son onglet Appareiller sur cette ville (ligne en haut, carte du départ dessous, departTab) ; rien ne part sans le
// bouton « Appareiller ». S'il ne peut pas y aller, un mot dit pourquoi. Vrai si le double clic est pris (pas de zoom).
export function sailFromMap(app, port) {
  const { state, ctx } = app;
  const ship = app.ui.selectedShip != null ? shipById(state, app.ui.selectedShip) : null;
  if (!ship || ship.owner !== app.ui.activeCompany) return false; // aucun de vos navires choisi : le zoom, comme avant
  const contract = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  const T = SHIP_TYPES[ship.type];
  const speed = app.form.speed[ship.id] ?? ship.plan?.speed ?? ship.pace ?? T.speed;
  const why = ship.status === 'sea' ? `Le ${ship.name} est en mer : choisissez sa prochaine destination une fois à quai.`
    : ship.status === 'laidup' ? `Le ${ship.name} est désarmé : réarmez-le avant de lui donner un cap.`
      : onOrders(ship) ? `Le ${ship.name} suit ses ordres : reprenez la barre pour lui donner un cap vous-même.`
        : contract && contract.to !== port ? `Le ${ship.name} est chargé pour ${portName(contract.to)} : son contrat fixe la destination.`
          : port === ship.port ? `Le ${ship.name} est déjà à ${portName(port)}.`
            : null;
  const cant = why || contract ? null : destWhy(state, ship, port, speed, ctx.distanceInfo(ship.port, port, ctx.closedCanals(state, ship)));
  if (why || cant) { app.toast(why || (PORTS[port].far && !farOpen(state, ship, port) ? cant : null) || `Le ${ship.name} ne peut pas appareiller pour ${portName(port)} : ${cant}.`); return true; }
  // La page de la ville que le premier clic a ouverte (un éclair, choix de Clement) ne reste pas dans l'historique :
  // ← revient là où l'on était avant le double clic.
  const blink = app.ui.panel?.type === 'port' && app.ui.panel.id === port;
  const hist = app.ui.history || [];
  if (blink && hist.at(-1)?.type === 'ship' && hist.at(-1).id === ship.id) hist.pop();
  app.sailTo(ship, port, { back: blink });
  return true;
}

// Lot soldé au port de destination, que ce navire peut charger (cales vides) et atteindre avant la fin.
function lotFor(state, ship, dest, eta) {
  if (ship.cargo || ship.dark) return null;
  return (state.lots || []).find((l) => l.port === dest && l.left > 0 && l.until >= eta && lotSeen(state, l, state.companies[ship.owner]) && eco.holdFor(ship.type, l.good) && eco.portHandles(dest, eco.holdFor(ship.type, l.good))) || null;
}
// Le lot coché (la carte d'opportunité « Y aller » le coche d'avance) : son id, ou null.
function wantedLot(app, ship, dest, eta) {
  const lot = lotFor(app.state, ship, dest, eta);
  return lot && app.form.lotBuy[ship.id] === lot.id ? lot.id : null;
}
// « Acheter le lot soldé à l'arrivée » : le navire s'engage au départ (les concurrents le voient venir) et
// achète comptant en arrivant, s'il en reste. Ce qui sera payé est dit ici, avant de partir (règle n° 1).
function lotTick(app, ship, dest, eta) {
  const { state } = app;
  const lot = lotFor(state, ship, dest, eta);
  if (!lot) return null;
  const G = GOODS[lot.good];
  const qty = Math.floor(Math.min(SHIP_TYPES[ship.type].dwt, lotRoom(lot, ship.id)) / 100) * 100;
  const rivals = lot.commits.filter((c) => c.shipId !== ship.id).reduce((s, c) => s + c.qty, 0);
  return h('label.check', [
    h('input', { type: 'checkbox', checked: app.form.lotBuy[ship.id] === lot.id, onchange: (e) => { app.form.lotBuy[ship.id] = e.target.checked ? lot.id : null; } }),
    ' ', h('span', `💰 Acheter le lot soldé à l'arrivée : ${tonnes(qty)} de ${G.name.toLowerCase()} à ${money(lot.unit)}/t (≈ ${money(qty * lot.unit)}, comptant)`),
    rivals ? h('span.muted', ` · ${tonnes(rivals)} déjà promises à des concurrents`) : null,
  ]);
}

// ---------- En mer ----------
// Ouragan (sim/hurricanes.js) : une décision qui attend, une attente, un détour, une traversée, un mouillage.
function hurricaneVoyage(app, ship) {
  const { state } = app, v = ship.voyage, out = [];
  const storm = (id) => state.storms.find((s) => s.id === id);
  if (v.askHurr && storm(v.askHurr.id)) {
    out.push(h('div.risk-box.compact.hur-wait', [
      h('div.risk-line', [stormPill(storm(v.askHurr.id)), ' barre la route : le navire attend votre décision. S\'il est rattrapé, il le traverse.']),
      h('button.btn.small', { type: 'button', onclick: () => hurricaneWindow(app, ship.id) }, 'Contourner ou traverser ?'),
    ]));
  }
  if (v.waitStorm && v.waitStorm.until > state.t && storm(v.waitStorm.id)) out.push(h('p.muted', `Il laisse passer ${stormThe(storm(v.waitStorm.id))} : il repart vers le ${date(v.waitStorm.until, true)}.`));
  for (const [id, x] of Object.entries(v.hurr || {})) {
    const s = storm(+id);
    if (!s) continue;
    if (x.c === 'avoid' && v.path) out.push(h('p.muted', `Il contourne ${stormThe(s)} par la mer.`));
    if (x.c === 'cross' && !x.hit) out.push(h('p.warn-text', `Il traversera ${stormThe(s)} (force ${x.f}) à ${num(HURRICANE.speed * 100)} % de sa vitesse.`));
  }
  const ps = v.anchor && portStormOf(state, v.to);
  if (ps) out.push(h('p.warn-text', `Au mouillage : ${portName(v.to)} est fermé par ${stormThe(ps)} jusqu'au ${date(ps.until, true)}.`));
  return out;
}

function voyageTab(app, ship) {
  const { state, ctx } = app;
  const T = SHIP_TYPES[ship.type];
  const v = ship.voyage;
  const route = ctx.shipRoute(ship);
  const left = route ? Math.max(0, route.nm - v.progress) : 0;
  const pos = route ? pointAlong(route, v.progress) : null;
  const wx = pos ? weatherAt(state, pos.lon, pos.lat, skipOf(ship)) : { force: 4 };
  const contract = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  const eta = etaOf(state, ctx, ship);
  const box = h('div');
  box.append(h('div.voyage', [
    h('div.voyage-ends', [h('span', portName(v.from)), h('span', portName(v.to))]),
    bar(route ? v.progress / route.nm : 0, { good: 0, warn: 0 }),
    h('div.voyage-ends.muted.small', [h('span', `parti le ${date(v.departT, true)}`), h('span', `${num(left)} milles restants`)]),
  ]));
  const weather = wx.force >= 9 ? `Tempête, force ${wx.force}` : wx.force >= 7 ? `Gros temps, force ${wx.force}` : `Mer maniable, force ${wx.force}`;
  box.append(h('div.ship-stats', [
    stat('Arrivée prévue', date(eta, true)),
    stat('Météo', weather),
    stat('Position', pos ? watersLabel(pos.lon, pos.lat) : '—'),
    stat('Vitesse', `${num1(realKnots(ship, v.speed))} nœuds`, Math.abs(realKnots(ship, v.speed) - v.speed) >= 0.05 ? h('span.muted.small', { title: 'Vitesse réelle : l\'allure ordonnée, moins les nœuds perdus aux avaries des machines, plus ceux des mécaniciens et des moteurs.' }, `allure ${num1(v.speed)}`) : null),
    T.sail ? null : stat('Carburant pour finir', `${num(act.fuelToFinish(state, ctx, ship, v.speed))} t`),
  ]));
  const loss = defectLossLine(state, ship, act.fuelToFinish(state, ctx, ship, v.speed), left / (24 * realKnots(ship, v.speed)));
  if (loss) box.append(h('p.small', loss));
  if (contract) {
    const late = eta > contract.deadline;
    // Deux phrases entières : un morceau recollé en fin de phrase échapperait à la traduction anglaise.
    const qty = tonnes(contract.qty), good = GOODS[contract.good].name.toLowerCase(), by = date(contract.deadline, true);
    box.append(h('p', { class: late ? 'neg' : 'pos' }, late
      ? `${qty} de ${good} à livrer avant le ${by} : retard probable (pénalité de 3 % par jour).`
      : `${qty} de ${good} à livrer avant le ${by}.`));
  } else if (ship.cargo?.aim) box.append(tradeAtSea(state, ship));
  else if (ship.cargo) {
    box.append(h('p', `${tonnes(ship.cargo.qty)} de ${GOODS[ship.cargo.good].name.toLowerCase()} à vendre à l'arrivée.`));
  } else if (!ship.dark) box.append(h('p.muted', 'Voyage à vide.')); // affaire noire : dite en haut de la fiche (ui/dark.js darkLines)
  if (v.waitCanal) box.append(h('p.warn-text', `Le ${CANAL_NAMES[v.waitCanal]} est fermé : le navire attend sa réouverture.`));
  box.append(...hurricaneVoyage(app, ship));
  if (T.sail) { box.append(h('p.muted', sailWords())); return box; }

  const speedOut = h('b', `${num1(v.speed)} nœuds`);
  const slider = h('input.range', { type: 'range', min: 6, max: T.maxSpeed, step: 0.5, value: v.speed, 'aria-label': 'Vitesse' });
  const fuelOut = h('span.muted.small');
  const upd = () => {
    const need = act.fuelToFinish(state, ctx, ship, +slider.value);
    speedOut.textContent = `${num1(+slider.value)} nœuds`;
    fuelOut.textContent = `carburant pour finir : ${num(need)} t / ${num(ship.fuel)} t à bord${need > ship.fuel ? ' — insuffisant !' : ''}`;
  };
  slider.addEventListener('input', upd);
  slider.addEventListener('change', () => app.act(() => act.setSpeed(state, ship.id, +slider.value)));
  upd();
  box.append(h('div.later', [h('h3', 'Changer de vitesse'), h('div.speed-row', [speedOut, slider]), fuelOut]));
  return box;
}

// Négoce en mer : prix d'achat, cours visé au départ (gardé sur la cargaison, sim/trade.js aimCargo) et cours du port
// visé aujourd'hui, avec ce qu'il a fait depuis le départ. Le passé seulement : la tendance à venir reste aux vieux
// briscards (trendTag). Le bilan se fait à la vente (ui/salereceipt.js).
function tradeAtSea(state, ship) {
  const c = ship.cargo, G = GOODS[c.good], aim = c.aim;
  const now = cargoUnitNow(state, ship, aim.port), r = now / aim.unit - 1;
  const move = Math.abs(r) < 0.005 ? h('span.muted', 'stable depuis le départ')
    : h('span', { class: r > 0 ? 'pos' : 'neg' }, [`${r > 0 ? '▲ +' : '▼ −'}${pct(Math.abs(r) * 100)}`, ' ', h('span.muted', 'depuis le départ')]);
  return h('div.card.highlight', [h('div.card-main', [
    h('div.card-title', [h('span.good-icon', G.icon), `${G.name} — ${tonnes(c.qty)} à vendre à l'arrivée`]),
    h('div.ship-stats.sale-compare', [
      stat('Acheté', `${money(c.cost / c.qty)}/t`, h('div.stat-sub', portName(c.boughtAt))),
      stat('Visé au départ', `${money(aim.unit)}/t`, h('div.stat-sub', portName(aim.port))),
      stat(`${portName(aim.port)} aujourd'hui`, `${money(now)}/t`, h('div.stat-sub', move)),
    ]),
    c.dubious ? null : respectLine(state.companies[ship.owner], c.boughtAt, aim.port, { counted: false }), // mauvaise réputation, en plus du cours
  ])]);
}
