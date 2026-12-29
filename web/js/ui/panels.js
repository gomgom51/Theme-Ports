// Panneaux : flotte, port, courtier, bureau, marchés, aide (le journal : ui/newspaper.js).
import { homeBonusBox, wonBonusBox } from './homebonus.js';
import { farPanel } from './farport.js';
import { portStormText } from './hurricane.js';
import { depotSection } from './depot.js';
import { HOME, homeKind, embargoedPort, setLender, electricLead, greenTaxCut, taxRate, taxDue, taxDateText } from '../sim/home.js';
import { SHADOW_LENDER, BANK, firstSurveyDue, shadowRateAt, shadowStar } from '../sim/core.js';
import { BLACKLIST } from '../sim/shadow.js';
import { surveyEstimate, refitDue } from '../sim/survey.js';
import { tr } from '../i18n.js';
import { jukeboxDialog } from './jukebox.js';
import { trustEffects, virtueEffects, repQuote, reputationGuide, trustReportBox } from './reputation.js';
import { respectSummary } from './lowrespect.js';
import { PORTS, PORT_IDS, FLAGS, draftParts } from '../data/ports.js';
import { startPort } from '../sim/home.js';
import { SHIP_TYPES, SHIP_CATEGORIES, yardLook } from '../data/ships.js';
import { paintOf, paintInfo, yardPaints } from '../data/paints.js';
import { alertPicker, alertLabel } from './alertmenu.js';
import { GOODS, MARKET_GOODS, HOLDS, FUTURE_ROUTES } from '../data/goods.js';
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import {
  shipsOf, portName, netWorth, assetWorth, imageValue, fleetValue, creditLimit, creditRoom, interestRate, BOOK_LABELS, bookTotal, bookNow, cargoLoans,
  standing, repLimit, trustCap, virtueCap, creditShare,
} from '../sim/core.js';
import { netCash } from '../sim/takeover.js';
import { yearOf } from '../sim/util.js';
import { shipStatusText, shipRoute, contractPay } from './panel-ship.js';
import { waitsForOrders } from '../sim/orders.js';
import { h, money, tonnes, num, num1, pct, date, bar, lineChart, dialog, searchBox, fold, tips, payText } from './dom.js';
import { neutralRule } from './seaorder.js';
import { shipMarkup, artForShip } from './shipart.js';
import { SHIP_ART } from './shipshapes.js';
import { artKey } from './futureships.js';
import { SHOWROOMS, BUILD_STAGES } from './showroompx.js';
import { yardBrand, yardChip, yardPlaque, yardRibbon } from './yards.js';
import { shipStats, radarSVG } from './radar.js';
import { rolesEl, SHIP_ROLES, SINGLE_HULL } from './shiproles.js';
import { LOGO_IDS, logoBadge } from './logos.js';
import { flagEl } from './flags.js';
import { OFFICE_TIERS, shownTier, MUSIC_LOW } from '../data/offices.js';
import { officeRoom } from './officeroom.js';
import { harbourLine } from './challenge.js';
import { newspaperPanel } from './newspaper.js';
import { portSearchPanel } from './portsearch.js';
import { advisorPanel } from './advisorpage.js';
import { looksPanel } from './looks.js';
import { onOfficeArt } from './officepx.js';
import { pendingList, clientLine, loyaltyDots } from './payment.js';
import { typePick } from './cargolist.js';
import { marketTrendTag } from './intel.js';
import { seesTrends, creditBonus, loanCut, yardK, PERKS } from '../sim/perks.js';
import { CLIENTS } from '../data/clients.js';
import { MAFIA } from '../sim/mafia.js';
import { clientRel, clientDown, relationOf, clientDemand, clientState, LOYAL, RESERVE_LOYALTY, imageFactor } from '../sim/clients.js';
import { isStrict, listingRisk } from './risk.js';
import { alertsPanel } from './alerts.js';
import { portShadyInfo, embargoStamp } from './shady.js';
import { portPlaque } from './portplaque.js';
import { portSequels } from './sequels.js';
import { livingHarbour } from './living.js';
import { informantSection, partnerInfo } from './plots.js';
import { PLANS, PLAN_IDS, fleetPremium, planOf } from '../sim/insurance.js';
import { shipResults } from './shipresults.js';
import { gaugeInfo, tankEl, hullBarEl, fuelCaption, hullCaption, hullTitle, fuelTitle } from './gauge.js';
import { listingWear, listingLogbook, listingRepairs } from './logbook.js';
import { listingDefects } from '../sim/defects.js';
import { embargoOn } from '../data/sanctions.js';
import { monthRecap } from './recap.js';
import { periodOf } from '../sim/periods.js';
import { pro, but, risk, reasonsEl, lockEl } from './tile.js';
import { adviseShips, adviceRibbon, isOpen, openGate } from './firstgame.js';
import { victoryHead, raceTab, deedsTab, recordsTab } from './victory.js';
import { stuntsTab, stuntPorts } from './stunts.js';
import { VICTORY_INFO, VICTORY_KINDS } from '../sim/victory.js';
import { NAVY } from '../sim/navy.js';
import { SUPPLY } from '../sim/supplies.js';
import { PIRACY } from '../sim/piracy.js';
import { REOPEN } from '../sim/reopen.js';
import { OWN } from '../sim/owntools.js';
import { SHOW } from '../sim/boatshow.js';
import { REEF } from '../data/reefs.js';
import { DEPOT } from '../data/depot.js';
import { rankingTab } from './rivals.js';
import { warArt, warRoomTab, warRoomBackdrop, warTarget, warEnter } from './warroom.js';
import { warTridents } from './wartridents.js';
import { recordsHeld, honoursHeld, IMAGE } from '../sim/honours.js';
import { techStrip, optionRows, optionName } from './tech.js';
import { brokerDesk, brokerLine, brokerTaste } from './broker.js';
import { BOTTLE } from './bottlepx.js';
import { genNow, goodGen, shipDwt, shipDraft, techBurn, techKnots, isElectric, rangeDays } from '../sim/tech.js';
import { BUILD_OPTIONS, TECH_START, ELECTRIC } from '../data/tech.js';
import { FRAGILE, hullBanUntil } from '../sim/pollution.js';
import { iceOpen, forecastText } from '../sim/ice.js';
import { DARK, grudgeAt, darkPort, darkPorts, vendettaOf } from '../sim/dark.js';
import { worksAt, projectOf, worksEffects } from '../sim/works.js';
import { boardLines, vendettaDialog } from './dark.js';
import { pctOf } from '../sim/format.js';
import { YARD_DEAL, yardDealOpen, yardDealDays, yardDealPrice, yardDealResale, takeYardDeal } from '../sim/yarddeal.js';
import { fleetFee, fleetHint } from './fleetcost.js';
import { pactTab } from './pact.js';
import { WORN } from '../sim/incidents.js';

const badge = (c, size = 28) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, size) });

const LIVERIES = ['#5d6b75', '#7a5c3e', '#3f5e4a', '#6b4f6b', '#4a5f7a', '#8a6d2f'];

// Grande fiche d'un navire : dessin, radar, atouts et défauts, caractéristiques.
// compare : [{ label, stats }] : séries qu'on peut superposer au radar (en pointillés) pour comparer.
export function inspectShip({ typeId, condition = 100, age = 0, name = '', color, logo, laden = false, seed, look = 0, subtitle = '', buy = null, note = null, compare = [], extra = null, ship = null }) {
  const T = SHIP_TYPES[typeId];
  const body = inspectBody({ typeId, condition, age, name, color, logo, laden, seed, look, compare, ship });
  // buy : { label } → boutons « Annuler » et achat ; la promesse renvoie 'buy' si le joueur achète. note : à côté d'eux, le
  // prêt ou la somme qui manque (purchase().note).
  const buttons = buy ? [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: buy.label, value: 'buy', kind: 'pay' }] : [{ label: 'Fermer', value: null, kind: 'shut' }];
  return dialog({ title: name ? `${name} — ${T.name}` : T.name, body: h('div', [subtitle ? h('p.muted', subtitle) : null, extra, body]), buttons, wide: true, foot: buyFoot(note) });
}
// Le dessin, les atouts et défauts, le radar et les chiffres repliés (fiche d'inspection, fenêtre de commande).
// room : la salle d'exposition du chantier derrière le navire (fenêtre de commande d'un navire neuf, showroompx.js) ;
// under : ce qui vient sous l'image (les couleurs du chantier).
function inspectBody({ typeId, condition = 100, age = 0, name = '', color, logo, laden = false, seed, look = 0, compare = [], ship = null, room = null, paint = null, under = null }) {
  const T = SHIP_TYPES[typeId];
  const stats = shipStats(typeId, { condition, age });
  const radar = h('div.radar-wrap', { html: radarSVG(stats, { color, size: 320 }) });
  let picked = null;
  const chips = compare.length ? h('div.chips.compare-chips') : null;
  const drawChips = () => {
    if (!chips) return;
    chips.replaceChildren(h('span.muted.small', 'Comparer avec :'), ...[null, ...compare].map((c, i) => h('button.chip', {
      class: (c ? picked === i - 1 : picked === null) ? 'active' : '',
      onclick: () => {
        picked = c ? i - 1 : null;
        radar.innerHTML = radarSVG(stats, { color, size: 320, compare: c ? c.stats : null });
        drawChips();
      },
    }, c ? c.label : 'rien')));
  };
  drawChips();
  // Revue débutants (2026-11-30) : le dessin, puis les atouts et défauts ; le radar et les chiffres repliés.
  return h('div.inspect', [
    h('div.inspect-art', { html: shipMarkup(typeId, { condition, age, color, logo, name, laden, seed: seed ?? name, gen: ship?.gen, buildOpts: ship?.opts, look, paint, slot: 'big', room }) }),
    under,
    h('div.inspect-specs', [h('p.blurb', T.blurb), rolesEl(typeId, { age, ship })]),
    fold('inspect-carac', 'Caractéristiques', h('div.inspect-row', [
      h('div', [radar, chips]),
      h('div.inspect-specs', [
        h('div.ship-stats', [
          // Chiffres du navire réel ou commandé (génération, options), sinon ceux du modèle.
          ['Longueur', `${SHIP_ART[typeId].L} m`], ['Capacité', tonnes(ship ? shipDwt(ship) : T.dwt)], ['Vitesse', `${num1(T.speed + (ship ? techKnots(ship) : 0))} nœuds (max ${num1(T.maxSpeed + (ship ? techKnots(ship) : 0))})`],
          ...(T.sail ? [['Énergie', 'le vent']] : ship && isElectric(ship) ? [['Énergie', 'électrique'], ['Batterie', `${num(rangeDays(ship))} jours de mer`]]
            : [['Consommation', `${num1(T.burn * (ship ? techBurn(ship) : 1))} t/jour`], ['Soutes', tonnes(T.tank)]]), ['Tirant d\'eau', `${num1(ship ? shipDraft(ship) : T.draft)} m`],
          ['Équipage', `${T.crew} marins`], ['Cales', T.holds.map((x) => HOLDS[x]).join(', ')],
          ['Âge', `${num1(age)} ans`], ['État', pct(condition)],
        ].map(([k, v]) => h('div.stat', [h('div.stat-label', k), h('div.stat-value', v)]))),
      ]),
    ])),
  ]);
}

const REPAIR_LABEL = ['Aucun chantier', 'Petit chantier (jusqu\'à 70 %)', 'Chantier naval', 'Grand chantier naval'];
const SIZE_LABEL = ['', 'Petit port', 'Port moyen', 'Grand port', 'Très grand port', 'Port géant'];

function stat(label, value, extra) {
  return h('div.stat', [h('div.stat-label', label), h('div.stat-value', value), extra || null]);
}

// ---------- Flotte ----------
// Deux pages : les navires (où ils sont, ce qu'ils font), et ce que chacun rapporte et vaudrait à la revente (choix du
// propriétaire, 2026-12-22 : l'ancien « Bureau → Résultats → Par navire » et l'ancien « Courtier → Vendre » en un).
export function fleetPanel(app, _id, tab) {
  const { state } = app, cid = app.ui.activeCompany, ships = shipsOf(state, cid), n = ships.length;
  const past = !!app.company().pastShips?.length;
  // patch : chaque ligne ne parle que de son navire ; au rafraîchissement, seules celles qui ont changé sont refaites (ui/panelkeep.js).
  return { title: 'Ma flotte', patch: true, subtitle: n ? `${n} navire${n > 1 ? 's' : ''} · valeur ${money(fleetValue(state, cid))}` : null,
    ...(n || past ? { tabs: [['navires', 'Navires', () => fleetList(app, ships)], ['gains', 'Gains et revente', () => shipResults(app)]], tab } : { body: fleetList(app, ships) }) };
}
function fleetList(app, ships) {
  const { state, ctx } = app;
  const cid = app.ui.activeCompany;
  const orders = state.orders.filter((o) => o.owner === cid);
  const body = h('div', { 'data-patch': true });
  const pending = pendingList(app);
  if (pending) body.append(pending);
  if (!ships.length && !orders.length) {
    body.append(h('div.empty', [
      h('p', 'Votre compagnie n\'a encore aucun navire.'),
      h('button.btn.primary', { onclick: () => app.open('broker') }, 'Aller chez le courtier'),
    ]));
    return body;
  }
  const groups = [
    ['Attendent vos ordres', ships.filter(waitsForOrders)],
    ['Au port, occupés', ships.filter((s) => s.status === 'port' && !waitsForOrders(s))],
    ['En mer', ships.filter((s) => s.status === 'sea')],
    ['Désarmés', ships.filter((s) => s.status === 'laidup')],
  ];
  for (const [label, list] of groups) {
    if (!list.length) continue;
    body.append(h('h3', [h('span', label), ` (${list.length})`])); // le libellé seul, pour la traduction
    body.append(h('div.list.compact', { 'data-patch': true }, list.map((s) => {
      const T = SHIP_TYPES[s.type];
      return h('button.row.selectable.with-thumb', { onclick: () => { app.open('ship', s.id); app.focusShip(s.id); } }, [
        h('span.thumb', { html: artForShip(state, s, { sky: false, slot: 'thumb' }) }),
        h('span.grow', [h('b.nm', s.name), embargoStamp(state, s), ordersBadge(s), ' ', typePick(state, 'span.muted.small', T.name, s.type, { gen: s.gen || 0, key: `f${s.id}` }), h('div.small.muted', shipStatusText(state, ctx, s)), shipRoute(state, ctx, s, true)]),
        fleetGauges(state, ctx, s),
      ]);
    })));
  }
  if (orders.length) {
    body.append(h('h3', `En construction (${orders.length})`));
    body.append(h('div.list.compact', { 'data-patch': true }, orders.map((o) => h('button.row.selectable.with-thumb', { onclick: () => buildWindow(app, o.id) }, [
      h('span.thumb', { html: buildArt(app, o, 'thumb') }),
      h('span.grow', [h('b', o.name || 'Sans nom'), ' ', typePick(state, 'span.muted.small', SHIP_TYPES[o.type].name, o.type, { gen: o.gen || 0, key: `o${o.id}` }),
        o.gen >= TECH_START + 1 ? h('span.tag', `génération ${o.gen}`) : null,
        o.opts.length ? h('span.small', { title: o.opts.map(optionName).join(', ') }, ` ${o.opts.map((x) => BUILD_OPTIONS[x].icon).join(' ')}`) : null]),
      h('span.build-progress', [h('span.muted.small', `${portName(o.yard)}, livraison le ${date(o.due, true)}`), bar(buildShare(state, o), { good: 0, warn: 0 })]),
    ]))));
  }
  // Rappel de la formule d'assurance (elle se choisit au Bureau, page Argent).
  const c = app.company(), P = planOf(c);
  const prem = fleetPremium(state, c, ships, c.insurance || 'complete');
  body.append(h('div.row.fleet-insurance', [
    h('span.grow', [h('span', 'Assurance :'), ' ', h('b', P.name), P.rate ? h('span.muted.small', ` · ${money(prem)} par an`) : null]),
    h('button.btn.small', { onclick: () => app.open('office', null, 'assurance') }, 'Changer'),
  ]));
  return body;
}

// ---------- Port ----------
export function portPanel(app, id) {
  const { state } = app;
  const P = PORTS[id];
  if (P.far) return farPanel(app, id); // ui/farport.js
  const F = FLAGS[P.flag];
  const body = h('div');
  body.append(h('p.blurb', (!embargoOn(P.flag) && P.blurbFree) || P.blurb)); // blurbFree : sanctions levées (data/sanctions.js)
  body.append(h('div.ship-stats', [
    stat('Pays', F.name),
    stat('Tirant d\'eau max', draftParts(P)),
    stat('Carburant', `${num(eco.fuelPrice(state, id))} $/t`),
    stat('Taxes portuaires', P.fees > 1.05 ? 'élevées' : P.fees < 0.92 ? 'faibles' : 'moyennes'),
    stat('Inspections', isStrict(id) ? 'sévères' : 'rares'),
  ]));
  body.append(...portSequels(app, id)); // activité fermée, pirates autour du port, ville qui a grandi (ui/sequels.js)
  body.append(...portShadyInfo(id, state, state.companies[app.ui.activeCompany]));
  const intel = informantSection(app, id);
  if (intel) body.append(intel);
  const ban = app.company()?.bans?.[P.flag];
  if (ban > state.t) body.append(h('p.warn-text', `⛔ ${F.name} interdit ses ports à votre compagnie jusqu'au ${date(ban, true)} (pollution).`));
  if (P.fragile) body.append(h('p.hint', { title: `Côte fragile (${P.fragile}) : une marée noire à l'approche coûte ${FRAGILE.virtue} points de vertu et un nettoyage bien plus cher, et la ville ferme son port ${Math.round(FRAGILE.banDays / 30.4)} mois aux pétroliers sans coque renforcée du pollueur.` }, `Côte fragile : marée noire = vertu −${FRAGILE.virtue}, ville fermée aux pétroliers sans coque renforcée du pollueur.`));
  const hullBan = hullBanUntil(app.company(), id);
  if (hullBan > state.t) body.append(h('p.warn-text', `🐦 Marée noire : ${P.name} refuse vos pétroliers sans coque renforcée jusqu'au ${date(hullBan, true)}.`));
  if (isStrict(id)) body.append(h('p.hint', { title: `Port exigeant : les navires usés (sous ${WORN.below} %, ${WORN.belowOld} % après ${WORN.oldAge} ans) y sont souvent inspectés ; une avarie 🏛 au carnet les fait immobiliser, mettre à l'amende et réparer d'office aux frais de l'armateur.` }, `Port exigeant : navires usés inspectés (sous ${WORN.below} %, ${WORN.belowOld} % après ${WORN.oldAge} ans), immobilisés pour une avarie 🏛.`));
  body.append(h('p', ['Terminaux : ', ...P.terminals.map((t) => h('span.tag', HOLDS[t]))]));
  const owned = harbourLine(state, id, app.ui.activeCompany); // un port gagné la nuit du Trident (ui/challenge.js)
  if (owned) body.append(owned);
  if (state.strikes[id] > state.t) body.append(h('p.warn-text', `Grève des dockers jusqu'au ${date(state.strikes[id], true)}.`));
  if (portStormText(state, id)) body.append(h('p.warn-text', portStormText(state, id))); // ouragan sur le port (sim/hurricanes.js)
  // Grands travaux (sim/works.js) : annoncés, puis ouverts ; ce qui change et quand.
  const works = worksAt(state, id), wp = works && projectOf(works);
  if (wp) body.append(h('p.hint', works.done ? `🚧 Grands travaux : ${wp.name}, ouvert le ${date(works.open, true)}. Ce qui change : ${worksEffects(wp).join(', ')}.` : `🚧 Grands travaux : ${wp.name}, ouverture prévue le ${date(works.open, true)}. Ce qui change : ${worksEffects(wp).join(', ')}.`));
  // Le détail des états soulignés sur la carte (la bulle de la carte n'en donne que le nom) : glaces et gang hostile.
  if (P.ice && !iceOpen(state, id)) body.append(h('p.warn-text', `❄ Pris par les glaces : ${forecastText(state, id)}.`));
  const grudge = grudgeAt(state, app.company(), id);
  if (grudge) body.append(h('p.warn-text', `⚠ Un gang de ${P.name} en veut à votre compagnie jusqu'au ${date(grudge, true)} : ${pctOf(DARK.grudgeSeize)} de risque de saisie à chaque escale.`));
  const vend = vendettaOf(state, app.company(), id); // vendetta de la Mafia (passager de marque arrêté) : le détail et le prix du sang
  if (vend) body.append(h('p.warn-text', [`🧨 Vendetta : jusqu'au ${date(vend.until, true)}, un de vos navires à quai cales vides ici explosera ou disparaîtra. `, h('button.btn.small', { onclick: () => vendettaDialog(app, P.flag) }, 'Prix du sang…')]));
  // Port noir : l'étoile de son gang et ses avantages (sim/mafia.js, choix du propriétaire 2026-12-10) ; les missions et les
  // affaires ne se voient qu'à quai.
  if (darkPort(id) && app.company()) body.append(...boardLines(state, app.company(), id));
  // Icône à gauche, nom (le stock dessous, en petit), prix à droite sur une ligne : la colonne est étroite,
  // les noms longs sont abrégés (le nom entier au survol).
  const goodRow = (g, kind) => h('div.row.goods-row', [
    h('span.goods-icon', GOODS[g].icon),
    h('span.grow', [h('span', GOOD_SHORT[g] ? { title: GOODS[g].name } : {}, GOOD_SHORT[g] || GOODS[g].name), kind === 'exp' ? h('span.muted.small', `stock ${tonnes(eco.availableStock(state, id, g))}`) : null]),
    h('b', `${money(kind === 'exp' ? eco.buyPrice(state, id, g) : eco.sellPrice(state, id, g))}/t`),
  ]);
  const exp = Object.keys(P.exp), imp = Object.keys(P.imp);
  body.append(h('div.two-cols', [
    h('div', [h('h3', 'Exporte'), exp.length ? h('div.list.compact', exp.map((g) => goodRow(g, 'exp'))) : h('p.muted', 'Rien')]),
    h('div', [h('h3', 'Importe'), imp.length ? h('div.list.compact', imp.map((g) => goodRow(g, 'imp'))) : h('p.muted', 'Rien')]),
  ]));
  if (app.company()?.human && id === app.company().homePort) body.append(depotSection(app)); // entrepôt (ui/depot.js)
  const contracts = state.contracts.filter((c) => c.from === id && c.takenBy === null && eco.cargoOpen(c, app.ui.activeCompany));
  body.append(h('h3', `Contrats au départ (${contracts.length})`));
  body.append(contracts.length ? h('div.list.compact', contracts.slice(0, 8).map((c) => h('div.row', [
    h('span.grow', `${GOODS[c.good].icon} ${GOODS[c.good].name} · ${tonnes(c.qty)} → ${portName(c.to)}`),
    h('b', money(contractPay(state, app.company(), c))),
  ])), contracts.length > 8 ? h('div.muted.small', `+${contracts.length - 8}`) : null) : h('p.muted', 'Aucun pour le moment.'));
  // Tous les navires à quai, les vôtres d'abord : sur la carte, l'étiquette d'une compagnie au bout du nom du port
  // (ui/map.js) ouvre ce port sur cette liste quand elle compte plusieurs navires.
  const me = app.ui.activeCompany;
  const here = state.ships.filter((s) => s.port === id && s.status !== 'sea').sort((a, b) => (b.owner === me) - (a.owner === me));
  if (here.length) {
    body.append(h('div.port-docked', [
      h('h3', 'Navires à quai'),
      h('div.list.compact', here.map((s) => h('button.row.selectable', { onclick: () => app.open('ship', s.id) }, [
        badge(state.companies[s.owner], 26),
        h('span.grow', [h('b', s.name), h('span.muted.small', ` ${SHIP_TYPES[s.type].name}`)]),
        h('span.muted.small', state.companies[s.owner].name),
      ]))),
    ]));
  }
  // La plaque dit la taille et le chantier (les mots au survol) : plus besoin de leurs cases.
  const headArt = portPlaque(P, `${SIZE_LABEL[P.size]} · ${REPAIR_LABEL[P.repair]}`);
  const view = livingHarbour(app, id, P.name); // le port vivant, sous son nom (ui/living.js)
  if (view) body.prepend(view);
  return { title: P.name, subtitle: `${F.name} · ${SIZE_LABEL[P.size]}`, icon: flagEl(P.flag, F.name), headArt, body };
}

// Cuve et barre de coque d'une ligne de la flotte (ui/gauge.js) ; le détail au survol.
function fleetGauges(state, ctx, s) {
  const G = gaugeInfo(state, ctx, s);
  return h('span.fleet-gauges', [
    h('span', { title: fuelTitle(state, ctx, s, G) }, tankEl(s, G, { w: 26, h: 50 })),
    h('span.fg-col', [
      h('span', { title: fuelTitle(state, ctx, s, G) }, fuelCaption(state, s, G)),
      h('span.fg-hull', { title: hullTitle(state, s, G) }, [h('span.g-ic', '🔧'), hullBarEl(s, G), hullCaption(s, G)]),
    ]),
  ]);
}

// ---------- Courtier ----------
export function brokerPanel(app, _id, tab) {
  return {
    title: 'Courtier maritime',
    tabs: [
      ['occasion', 'Occasion', () => usedTab(app)],
      ['neuf', 'Neuf', () => newTab(app)],
    ],
    tab,
  };
}

// ship : un navire à commander ({ type, gen, opts }) dont la génération et les options changent les chiffres.
function typeSpecs(T, ship = null) {
  const dwt = ship ? shipDwt(ship) : T.dwt, speed = T.speed + (ship ? techKnots(ship) : 0);
  const burn = T.burn * (ship ? techBurn(ship) : 1), draft = ship ? shipDraft(ship) : T.draft;
  const holds = T.holds.map((x) => HOLDS[x].toLowerCase()).join(', ');
  if (T.sail) return `${tonnes(dwt)} · ${num1(speed)} nœuds en moyenne · à la voile, sans carburant · tirant d'eau ${num1(draft)} m · ${holds}`;
  if (ship && isElectric(ship)) return `${tonnes(dwt)} · ${num1(speed)} nœuds · électrique, ${num(rangeDays(ship))} j d'autonomie · tirant d'eau ${num1(draft)} m · ${holds}`;
  return `${tonnes(dwt)} · ${num1(speed)} nœuds · ${num1(burn)} t/j · tirant d'eau ${num1(draft)} m · ${holds}`;
}

// Séries à superposer au radar de la fiche : le même modèle neuf (navire d'occasion), puis vos navires.
function compareSets(app, typeId, used) {
  const { state } = app;
  const out = [];
  if (used) out.push({ label: 'le même, neuf', stats: shipStats(typeId) });
  for (const s of shipsOf(state, app.ui.activeCompany).slice(0, 5)) {
    out.push({ label: s.name, stats: shipStats(s.type, { condition: s.condition, age: eco.ageYears(state, s) }) });
  }
  return out;
}

// Remise en état à 85 % à prévoir après l'achat (au prix d'un chantier courant).
// Visite du chantier à prévoir d'une annonce (sim/survey.js) : un navire fictif à sa date, avec les avaries de l'annonce (une
// refonte les répare : sans elles, son prix serait trop bas) ; soon = sous un an (rouge),
// refit = la grande refonte de fin de vie. Pour sa ligne sur la carte et la note du courtier.
function listingVisit(state, l) {
  const builtT = state.t - l.age * 365 * 24;
  const fake = { type: l.type, builtT, condition: l.condition, surveyDue: firstSurveyDue(state.t, builtT, act.listingGrace(l)), warrantyUntil: 0, defects: listingDefects(l, state.t) };
  return { fake, soon: fake.surveyDue - state.t < 365 * 24, refit: refitDue(fake) };
}
// Visite du chantier à prévoir : la date et son prix, rouge sous un an.
function listingSurvey(state, l) {
  const { fake, soon, refit } = listingVisit(state, l);
  return h(`div.card-sub${soon ? '.warn-text' : '.muted'}`, { title: 'Inspection au chantier : tous les cinq ans ; en fin de vie, une grande refonte. En retard, les chargeurs refusent le navire.' },
    refit ? `🔧 Grande refonte avant le ${date(fake.surveyDue, true)} · ≈ ${money(surveyEstimate(state, fake).cost)}` : `🔧 Inspection au chantier avant le ${date(fake.surveyDue, true)} · ≈ ${money(surveyEstimate(state, fake).cost)}`);
}

// Bouton d'achat du courtier : comptant ; avec un prêt de la banque (« Emprunter X et acheter ») ;
// ou grisé, avec la somme qui manque même avec le crédit et le temps qu'il faudrait pour la gagner. Ce qu'il vous reste
// après l'achat est dit avant de payer, comme au Négoce (choix du propriétaire 2026-12-28 : le prêt ne couvre que ce qui
// manque, et quatre joueurs sur cinq finissaient sans un sou pour le carburant).
function purchase(app, price, order = false) {
  const company = app.company();
  const p = act.buyingPower(app.state, company, price);
  const verb = order ? 'Commander' : 'Acheter';
  // `why` : la ligne de la carte (prêt, somme qui manque). `note` : la même pour la fenêtre d'inspection, où l'on décide,
  // avec les frais de grande flotte du navire de plus (ui/fleetcost.js ; sur la liste, la ligne en tête d'onglet les dit une fois).
  const fee = fleetFee(app.state, company.id), out = (r) => ({ ...r, note: r.why && fee ? h('div.buy-notes', [r.why.cloneNode(true), fee]) : r.why?.cloneNode(true) || fee });
  const left = h('div', `Après l'achat, il vous reste ${money(company.cash + p.miss - price)}.`);
  if (!p.miss) return out({ ok: true, loan: false, label: verb, dialogLabel: `${verb} · ${money(price)}`, why: h('div.card-sub.buy-why', left) });
  if (!p.short) {
    const label = order ? `Emprunter ${money(p.miss)} et commander` : `Emprunter ${money(p.miss)} et acheter`;
    return out({ ok: true, loan: true, label, dialogLabel: label, why: h('div.card-sub.buy-why.loan', [h('div', ['💳 Prêt de ', h('b', money(p.miss)), ` · ≈ ${money(p.interestDay)} d'intérêts par jour`]), left]) });
  }
  const profit = bookTotal(company.lastMonth), months = profit > 0 ? Math.ceil(p.short / profit) : 0;
  return out({ ok: false, label: verb, why: h('div.card-sub.buy-why', ['🔒 Il manque ', h('b', money(p.short)), ' même avec le crédit', months ? h('span.muted', ` · ≈ ${months} mois de bénéfices`) : null]) });
}
// Le pied des fenêtres d'achat : cette note à gauche des boutons, qui ne défilent jamais (dialog({ foot }), ui/dom.js).
const buyFoot = (note) => h('div.buy-foot', note);
const resaleEl = (v) => h('div.resale', ['revente ', h('b', money(v))]);

// Alertes du courtier : un modèle ou toute une catégorie (menu ui/alertmenu.js), un prix maximum facultatif (en M$) ; la
// liste des alertes en dessous. forSale : les annonces ouvertes à la compagnie (usedTab).
function brokerAlertBox(app, forSale) {
  const { state } = app;
  const company = app.company();
  const pick = SHIP_TYPES[app.form.alertPick] || SHIP_CATEGORIES[app.form.alertPick] ? app.form.alertPick : Object.keys(SHIP_TYPES)[0];
  const create = () => {
    const max = parseFloat(String(app.form.alertMax || '').replace(',', '.')) * 1e6;
    const r = app.act(() => act.addBrokerAlert(state, company.id, pick, max));
    if (r?.ok) app.form.alertMax = '';
  };
  const full = company.brokerAlerts.length >= act.BROKER_ALERTS_MAX;
  // Le formulaire s'ouvre au bouton « 🔔 Alerte » ; les alertes posées restent visibles.
  if (!app.form.alertOpen && !company.brokerAlerts.length) return null;
  return h('div.broker-alerts', [
    app.form.alertOpen ? h('div.broker-alert-form', [
      h('span.ba-title', '🔔 Alerte courtier'),
      ...alertPicker(app, pick, forSale),
      h('input.input.ba-max', { type: 'text', inputmode: 'decimal', placeholder: 'Prix max. en M$ (facultatif)', 'aria-label': 'Prix maximum en M$ (facultatif)', value: app.form.alertMax || '', 'data-focus-key': 'alertMax', oninput: (e) => { app.form.alertMax = e.target.value; } }),
      h('button.btn.small', { disabled: full, title: full ? `${act.BROKER_ALERTS_MAX} alertes au plus` : SHIP_TYPES[pick] ? 'Le courtier vous prévient dès qu\'un navire de ce modèle est à vendre' : 'Le courtier vous prévient dès qu\'un navire de cette catégorie est à vendre', onclick: create }, 'Créer l\'alerte'),
    ]) : null,
    company.brokerAlerts.length ? h('div.ba-list', company.brokerAlerts.map((a, i) => {
      const found = forSale.filter((l) => act.matchesAlert(a, l)).length;
      return h('span.ba-chip', [
        h('b', alertLabel(a.cat || a.type)), a.max ? h('span.muted', ` · ${money(a.max)} max.`) : null,
        found ? h('span.tag.good', `${found} à vendre`) : h('span.muted', ' · en veille'),
        h('button.ba-del', { 'aria-label': 'Supprimer l\'alerte', title: 'Supprimer l\'alerte', onclick: () => app.act(() => act.removeBrokerAlert(state, company.id, i)) }, '✕'),
      ]);
    })) : null,
  ]);
}

// Noms abrégés des marchandises, là où la place manque (colonnes Exporte / Importe d'un port).
const GOOD_SHORT = { raffines: 'P. raffinés', chimie: 'P. chimiques' };

// Un navire ouvert chez le courtier : si un dirigeant de l'ordinateur l'achète avant vous, il vous le dit (sim/leadersay.js leaderTook).
const looked = (state, company, l) => { (company.seenOpps ??= {})[`used:${l.id}`] ??= state.t; };

// Première partie, premier navire : trois annonces, ce qu'il faut en savoir en trois lignes, et un bouton. L'image ouvre la
// fiche complète ; « Voir tous les navires » rend la liste entière.
const portShare = (T) => { const all = Object.values(PORTS); return all.filter((p) => p.draft >= T.draft).length / all.length; };
function firstShips(app, list, { pick, three }) {
  const { state, ctx } = app, company = app.company();
  return h('div', [
    brokerDesk(brokerLine(state, 'greet', { n: 0, port: '', company: company.name }), []),
    h('div.list.first-ships', three.map((l) => {
      const T = SHIP_TYPES[l.type], look = { typeId: l.type, condition: l.condition, age: l.age, name: l.name, color: LIVERIES[l.id % LIVERIES.length], logo: LOGO_IDS[l.id % LOGO_IDS.length], seed: l.id + l.name, gen: l.gen || 0, look: l.look, opts: [] };
      const p = purchase(app, l.price), R = listingRepairs(state, l), V = listingVisit(state, l), danger = listingRisk(state, look);
      const away = l.port !== startPort(company.homePort);
      const see = () => { looked(state, company, l); inspectShip({ ...look, ship: l.gen ? { type: l.type, gen: l.gen, opts: [] } : null, compare: compareSets(app, l.type, true), subtitle: `À vendre à ${portName(l.port)} pour ${money(l.price)}. Il vous attend dans ce port.` }); };
      const buy = () => {
        const r = app.act(() => app.withRng((rng) => act.buyUsedShip(state, ctx, rng, company.id, l.id, { loan: p.loan })), { sound: 'pay' });
        if (r?.ok) { app.open('ship', r.ship.id); app.focusShip(r.ship.id, { quiet: true }); app.boughtShip?.(r.ship); }
      };
      return h(`div.card.with-art.listing-${l.id}`, { class: l.id === pick ? 'advised' : '' }, [
        l.id === pick ? adviceRibbon() : null,
        h('button.card-art', { title: 'Inspecter le navire', 'aria-label': `Inspecter le ${l.name}`, onclick: see, html: shipMarkup(l.type, { ...look, slot: 'card', room: BOTTLE }) }),
        h('div.card-main', [
          h('div.card-title', [h('span.nm', l.name), typePick(state, 'span.tag', T.name, l.type, { gen: l.gen || 0, key: `l${l.id}` })]),
          l.id === pick ? h('div.adv-why', away ? 'Le moins cher une fois réparé.' : 'Le moins cher une fois réparé, et il est déjà ici.') : null, // la raison du conseil (ui/firstgame.js adviseShips)
          reasonsEl([
            portShare(T) >= 0.85 ? pro('Entre dans presque tous les ports', 'Son faible tirant d\'eau lui ouvre aussi les petits ports et les canaux.') : null,
            T.crew <= 12 ? pro('Coûte peu à faire tourner', `${T.crew} marins à payer, un petit moteur.`) : null,
            T.holds.includes('divers') && T.holds.includes('vrac') ? pro('Transporte presque tout') : null,
            T.vintage ? but('Gourmand en carburant et en marins') : null,
            away ? risk('⚓', `Vous attend à ${portName(l.port)}, pas chez vous`, 'Le navire est à quai là-bas : ses premiers contrats partent de ce port.') : null,
            V.soon ? risk('📋', `Inspection au chantier avant le ${date(V.fake.surveyDue, true)} : ≈ ${money(surveyEstimate(state, V.fake).cost)}`, 'Inspection au chantier en retard : les chargeurs refusent le navire.') : null,
            danger.insured ? danger.level >= 2 ? risk('⚠', `Risque d'incident ${danger.label}`, 'Avis de l\'expert maritime. Le réparer le fait baisser.') : null
              : risk('⚠', 'Trop usé pour être assuré : réparez-le d\'abord', 'Sans assurance, un naufrage ne serait pas remboursé.'),
            R > 0 ? risk('🔧', `Réparations à prévoir : ≈ ${money(R)}`, 'Ce que coûterait sa remise en état complète. Rien n\'oblige à tout réparer avant de partir.') : null,
          ].filter(Boolean), 3),
          p.ok ? p.why : null,
        ]),
        h('div.card-side', [h('div.price', money(l.price)), h('button.btn.pay', { 'data-guide': 'buy', disabled: !p.ok, onclick: buy }, payText('Acheter'))]),
      ]);
    })),
    h('div.center-row', h('button.btn.small', { onclick: () => { app.form.brokerAll = true; app.refresh(); } }, `Voir les ${list.length} navires à vendre`)),
  ]);
}

// Une annonce en trois raisons (ui/tile.js) : le meilleur atout du modèle, son défaut, puis tout ce qu'il faudra payer ou
// craindre (règle n° 1 : un risque n'est jamais écarté, même s'il fait une ligne de plus).
function listingReasons(app, l, look) {
  const { state } = app, R = SHIP_ROLES[l.type], V = listingVisit(state, l), W = listingWear(state, l), danger = listingRisk(state, look);
  const due = date(V.fake.surveyDue, true), fee = money(surveyEstimate(state, V.fake).cost);
  return [
    pro(R.pros[0]), but(R.cons[0]),
    V.soon ? risk('📋', V.refit ? `Grande refonte avant le ${due} : ≈ ${fee}` : `Inspection au chantier avant le ${due} : ≈ ${fee}`, 'Inspection au chantier en retard : les chargeurs refusent le navire.') : null,
    danger.insured ? danger.level >= 2 ? risk('⚠', `Risque d'incident ${danger.label}`, 'Avis de l\'expert maritime. Le réparer le fait baisser.') : null
      : risk('⚠', 'Trop usé pour être assuré : réparez-le d\'abord', 'Sans assurance, un naufrage ne serait pas remboursé.'),
    SHIP_TYPES[l.type].singleHull ? risk('⚠', 'Simple coque : amendes dans les ports exigeants', SINGLE_HULL) : null,
    W.cost > 0 ? risk('🔧', W.serious > 1 ? `Réparations à prévoir, dont ${W.serious} graves : ≈ ${money(W.cost)}` : W.serious ? `Réparations à prévoir, dont ${W.serious} grave : ≈ ${money(W.cost)}` : `Réparations à prévoir : ≈ ${money(W.cost)}`, 'Le carnet d\'avaries passe avec le navire : la liste dans la fenêtre d\'inspection. Prix : tout réparer dans un grand chantier, aux cours d\'aujourd\'hui.') : null,
  ];
}
// Trop cher : la somme qui manque en une ligne, et la part déjà couverte par la trésorerie et le crédit.
function shortLock(app, price) {
  const q = act.buyingPower(app.state, app.company(), price), profit = bookTotal(app.company().lastMonth), months = profit > 0 ? Math.ceil(q.short / profit) : 0;
  const have = 100 * (price - q.short) / price, near = have >= 60; // la jauge seulement quand c'est à portée de quelques voyages
  return lockEl(`Il manque ${money(q.short)}, crédit compris`, { have: near ? have : null, need: near ? 100 : null, icon: null, hint: months === 1 ? 'Environ un mois de bénéfices comme le dernier.' : months && months <= 24 ? `≈ ${months} mois de bénéfices comme le dernier.` : null });
}

function usedTab(app) {
  const { state, ctx } = app;
  const company = app.company();
  // Les annonces de départ d'un rival lui restent réservées un mois (actions.listingOpen).
  const alerted = (l) => company.brokerAlerts.some((a) => act.matchesAlert(a, l));
  const list = state.used.filter((l) => act.listingOpen(state, l, company.id))
    .sort((a, b) => (alerted(b) - alerted(a)) || ((b.port === company.homePort) - (a.port === company.homePort)) || a.price - b.price);
  const room = creditRoom(state, company);
  // Par défaut, seulement ce que la trésorerie et le crédit permettent (et les navires de vos alertes).
  const all = app.form.brokerAll, within = list.filter((l) => alerted(l) || purchase(app, l.price).ok);
  // Première partie : trois navires, celui que Petruța conseille en tête (assurable, remise en état comprise).
  const first = adviseShips(app, within, (l) => ({ cost: l.price + listingRepairs(state, l), safe: listingRisk(state, { typeId: l.type, condition: l.condition, age: l.age }).insured && !listingVisit(state, l).soon }));
  if (first) return firstShips(app, list, first);
  // Rien à votre portée : le moins cher reste montré, avec la somme à atteindre (« Montrez-moi » ne mène jamais à un écran vide).
  const least = list.reduce((a, b) => (!a || b.price < a.price ? b : a), null), shown = all ? list : within.length ? within : [least].filter(Boolean);
  const filter = (on, label, n) => h('button.chip', { class: on === !!all ? 'active' : '', onclick: () => { app.form.brokerAll = on; app.refresh(); } }, `${label} (${n})`);
  // Augustin, le courtier (ui/broker.js) : sa réplique suit ce que montre la liste ; sous sa bulle, à côté du buste, les
  // deux lignes d'aide et les filtres (Abordables, Tous, Alerte).
  const kept = list.filter((l) => act.reservedFor(state, l) === company.id);
  const tasted = new Map(); // ses notes de dégustation alternent le long de la liste (brokerTaste)
  const say = list.some(alerted) ? 'alert' : !within.length ? 'none' : kept.length ? 'kept' : 'greet';
  return h('div', [
    brokerDesk(brokerLine(state, say, { n: kept.length, port: kept.length ? portName(kept[0].port) : '', company: company.name }), [
      h('p.hint', { title: `Indice des prix des navires : ${num(state.market.shipIndex * 100)} (100 = prix habituel)` }, `Trésorerie : ${money(company.cash)} · crédit disponible : ${money(room)}. Un navire d'occasion vous attend dans le port où il est à vendre.`),
      fleetHint(state, company.id),
      h('div.chips.broker-bar', [
        filter(false, 'Abordables', within.length), filter(true, 'Tous', list.length),
        h('button.chip.ba-open', { class: app.form.alertOpen ? 'active' : '', title: 'Le courtier vous prévient dès qu\'un navire du modèle ou de la catégorie choisis est à vendre', onclick: () => { app.form.alertOpen = !app.form.alertOpen; app.refresh(); } }, '🔔 Alerte'),
      ]),
    ]),
    brokerAlertBox(app, list),
    shown.includes(least) && !within.length ? h('p.hint', `Aucun navire à votre portée. Le moins cher : le ${least.name}, ${money(least.price)} ; il vous manque ${money(act.buyingPower(state, company, least.price).short)}, crédit compris.`) : null,
    h('div.list', shown.map((l) => {
      const T = SHIP_TYPES[l.type];
      // Livrée de l'ancien propriétaire.
      const look = { typeId: l.type, condition: l.condition, age: l.age, name: l.name, color: LIVERIES[l.id % LIVERIES.length], logo: LOGO_IDS[l.id % LOGO_IDS.length], seed: l.id + l.name, gen: l.gen || 0, look: l.look, opts: [] };
      const p = purchase(app, l.price);
      const resale = eco.resaleAt(state, l.type, { age: l.age, condition: l.condition, gen: l.gen || 0 });
      const mine = act.reservedFor(state, l) === company.id;
      const buy = async () => {
        looked(state, company, l);
        const v = await inspectShip({ ...look, ship: l.gen ? { type: l.type, gen: l.gen, opts: [] } : null, compare: compareSets(app, l.type, true), subtitle: `À vendre à ${portName(l.port)} pour ${money(l.price)} (revente ${money(resale)}). Il vous attend dans ce port.`, extra: h('div', [listingSurvey(state, l), listingLogbook(state, l)]), note: p.note?.cloneNode(true), buy: p.ok ? { label: p.dialogLabel } : null });
        if (v !== 'buy') return;
        const r = app.act(() => app.withRng((rng) => act.buyUsedShip(state, ctx, rng, company.id, l.id, { loan: p.loan })), { sound: 'pay' });
        if (r?.ok) { app.open('ship', r.ship.id); app.focusShip(r.ship.id, { quiet: true }); app.boughtShip?.(r.ship); }
      };
      return h(`div.card.with-art.listing-${l.id}`, { class: p.ok ? '' : 'disabled' }, [
        h('button.card-art', { title: 'Inspecter le navire', 'aria-label': `Inspecter le ${l.name}`, onclick: buy, html: shipMarkup(l.type, { ...look, slot: 'card', room: BOTTLE }) }),
        h('div.card-main', [
          h('div.card-title', [alerted(l) ? h('span.tag.good', '🔔 votre alerte') : null, h('span.nm', l.name), typePick(state, 'span.tag', T.name, l.type, { gen: l.gen || 0, key: `l${l.id}` }), l.gen ? h('span.tag', `génération ${l.gen}`) : null, mine ? h('span.tag.good', `réservé pour vous · ${Math.ceil((l.forUntil - state.t) / 24)} j`) : null]),
          // La note de dégustation d'Augustin (ui/broker.js), tirée de ce que la carte montre.
          brokerTaste(l, listingVisit(state, l), listingRisk(state, look).level, tasted),
          reasonsEl(listingReasons(app, l, look), 3),
          h('div.card-facts', { title: typeSpecs(T, l.gen ? { type: l.type, gen: l.gen, opts: [] } : null) }, [`${num(Math.round(l.age))} ans · état ${pct(l.condition)} · ${tonnes(T.dwt)} · à ${portName(l.port)}`, l.port === company.homePort ? ' ' : null, l.port === company.homePort ? h('span.tag.good', 'votre port') : null]),
          freightLine(state, T),
          p.ok ? p.why : null,
          p.ok ? null : shortLock(app, l.price),
        ]),
        h('div.card-side', [
          h('div.price', { title: `Revente aujourd'hui : ${money(resale)}` }, money(l.price)),
          listingRepairs(state, l) > 0 ? h('div.keep', { title: 'Le prix, plus les réparations à prévoir.' }, [h('span', 'remis en état ≈'), ' ', h('b', money(l.price + listingRepairs(state, l)))]) : null,
          h('button.btn.pay.small', { 'data-guide': 'buy', disabled: !p.ok, onclick: buy }, payText(p.label)),
        ]),
      ]);
    })),
  ]);
}

function newTab(app) {
  const { state } = app;
  const company = app.company();
  const yards = act.yardsFor(company); // chantier national : le port d'attache en plus (sim/home.js)
  const yard = yards[app.form.yard] ? app.form.yard : act.homeYard(company);
  const box = h('div');
  const F = FLAGS[company.flag];
  // Course technologique (ui/tech.js) : génération de l'année, salon naval à rouvrir. Les options de construction se
  // choisissent dans la fenêtre de commande du modèle (orderWindow) : la liste montre le prix sans option.
  const gen = genNow(state);
  box.append(techStrip(app));
  box.append(h('p.hint', `Un navire neuf consomme moins, tombe rarement en panne et se revend bien. Réparations gratuites la première année. Livraison au chantier choisi.${F.subsidy ? ` Votre pavillon (${F.name}) paie ${pct(F.subsidy * 100)} du prix : revendu avant ${eco.NEWBUILD_AID.years} ans, le navire lui en rend une part.` : ''}`));
  // Les chantiers comme des marques (ui/yards.js) : l'icône de leur spécialité sur le bouton, la plaque du chantier choisi.
  box.append(h('div.chips.yard-chips', Object.entries(yards).map(([y, info]) => yardChip(y, info, act.buildDays(state, company, y), y === yard, () => { app.form.yard = y; app.refresh(); }))));
  box.append(yardPlaque(yard, yards[yard], act.buildDays(state, company, yard)));
  if (yardK(state, company.id) < 1) box.append(h('p.hint', `🏆 Record « La flotte complète » : vos navires neufs coûtent ${pctOf(PERKS.newShip)} de moins et sont livrés ${pctOf(PERKS.yard)} plus vite, compris dans ces prix et délais.`));
  const lead = electricLead(company); // ville verte : l'électrique en avance (sim/home.js)
  if (lead) box.append(h('p.hint', `🌿 Ville verte : vos chantiers ont ${lead} ans d'avance sur l'électrique (dès ${ELECTRIC.from - lead}, les gros navires dès ${ELECTRIC.bigFrom - lead}, batterie d'avance d'autant).`));
  box.append(fleetHint(state, company.id));
  for (const [id, T] of Object.entries(SHIP_TYPES)) {
    if (T.vintage) continue; // plus construit
    const { price, aid, opts: gift } = act.newBuildQuote(state, company, id, yard); // sans option, sauf celle offerte par le chantier
    const model = { type: id, gen, opts: gift };
    const look = { typeId: id, condition: 100, age: 0, name: '', color: company.color, logo: company.logo, laden: true, seed: id, gen, buildOpts: gift, look: yardLook(id, gen, yard) };
    const p = purchase(app, price, true);
    const resale = eco.resaleAt(state, id, { yardK: yards[yard].factor, aid, gen, opts: [] }); // l'option offerte est hors de la cote
    const order = () => orderWindow(app, id, yard);
    box.append(h('div.card.with-art', { class: p.ok ? '' : 'disabled' }, [
      h('button.card-art', { title: 'Inspecter', 'aria-label': `Inspecter : ${T.name}`, onclick: order, html: shipMarkup(id, { ...look, slot: 'card' }) }),
      h('div.card-main', [
        h('div.card-title', [T.name, typePick(state, 'span.tag', T.category, id, { gen, key: 'neuf' })]),
        reasonsEl(((R) => [...R.pros.slice(0, 2).map((x) => pro(x)), but(R.cons[0])])(SHIP_ROLES[id]), 3),
        h('div.card-facts', { title: `${T.blurb}\n${typeSpecs(T, model)}` }, `${tonnes(T.dwt)} · ${num1(T.speed)} nœuds · livré en ${act.buildDays(state, company, yard)} jours`),
        freightLine(state, T),
        p.ok ? p.why : null,
        p.ok ? null : shortLock(app, price),
      ]),
      h('div.card-side', [
        h('div.price', { title: `Revente aujourd'hui : ${money(resale)}` }, money(price)),
        h('button.btn.pay.small', { disabled: !p.ok, onclick: order }, payText(p.label)),
      ]),
    ]));
  }
  return box;
}

// Fenêtre de commande d'un navire neuf (proposition du 28 novembre, choix du propriétaire) : le navire à gauche, tel
// qu'il serait livré, les options de construction à cocher à droite ; prix, délai, revente et bouton suivent.
// ---------- Suivi d'une commande ----------
// Le navire commandé dans la salle de son chantier, bassin vidé : il y prend forme au fil du délai (showroompx.js).
// Une commande annulée rachetée (sim/yarddeal.js) part d'un navire déjà à moitié construit (o.startShare).
const buildShare = (state, o) => { const s0 = o.startShare || 0; return Math.max(0, Math.min(1, s0 + (1 - s0) * (state.t - o.start) / Math.max(1, o.due - o.start))); };
function buildArt(app, o, slot) {
  const c = app.state.companies[o.owner], p = Math.floor(buildShare(app.state, o) * 100) / 100;
  const room = SHOWROOMS.includes(o.yard) ? `showroom:${o.yard}@${p}` : null;
  return shipMarkup(o.type, { color: c.color, logo: c.logo, name: o.name || '', seed: o.type, gen: o.gen, buildOpts: o.opts, look: yardLook(o.type, o.gen, o.yard), paint: o.paint, slot, room, sky: slot !== 'thumb' });
}
export function buildWindow(app, orderId) {
  const { state } = app;
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return;
  const T = SHIP_TYPES[o.type], share = buildShare(state, o), left = Math.max(0, Math.ceil((o.due - state.t) / 24));
  const at = BUILD_STAGES.findLastIndex(([from]) => share >= from);
  const model = { type: o.type, gen: o.gen, opts: o.opts, elecAhead: o.elecAhead };
  const inspect = inspectBody({ typeId: o.type, color: app.state.companies[o.owner].color, logo: app.state.companies[o.owner].logo, name: o.name || '', seed: o.type, ship: model });
  inspect.querySelector('.inspect-art').innerHTML = buildArt(app, o, 'big');
  const side = h('div.order-side', [
    h('div.order-head', 'Au chantier'),
    h('p.muted.small', [h('span', { 'data-no-tr': '' }, yardBrand(o.yard)), h('span', `, commandé le ${date(o.start, true)}`)]),
    // les marques de « La route » des conseillers : ✓ fait, numéro sinon, l'étape en cours en sarcelle
    h('div.build-stages', BUILD_STAGES.map(([, name], i) => h('div.build-stage', { class: i < at ? 'done' : i === at ? 'now' : 'later' }, [h('span.build-dot', i < at ? '✓' : String(i + 1)), h('span', name)]))),
    bar(share, { good: 0, warn: 0 }),
    h('div.order-sum', [
      h('div.order-total', [h('span', 'Livraison'), h('b', date(o.due, true))]),
      h('div.order-line', left > 1 ? `Dans ${left} jours` : 'Demain'),
      o.opts.length ? h('div.order-line', o.opts.map((x) => `${BUILD_OPTIONS[x].icon} ${optionName(x)}`).join(' · ')) : h('div.order-line.muted', 'Modèle de série'),
      o.paint ? h('div.order-line', ['Peinture : ', h('span', paintInfo(o.paint)?.name || '')]) : null,
      h('div.order-line', o.warranty ? `🔧 Réparations gratuites pendant ${Math.round(o.warranty / 365)} ans` : '🔧 Réparations gratuites la première année'),
      h('div.order-line.muted', `Payé à la commande : ${money(o.paid)}`),
    ]),
  ]);
  dialog({ title: o.name || T.name, body: h('div', [h('p.muted', o.paint ? `${T.name} neuf, génération ${o.gen}, peint aux couleurs du chantier.` : `${T.name} neuf, génération ${o.gen}, aux couleurs de ${app.state.companies[o.owner].name}.`), h('div.order-cols', [h('div.order-ship', inspect), side])]), cls: 'order', buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}

// L'en-tête des fenêtres de commande : titre et sous-titre à gauche, la marque du chantier à droite.
const orderTop = (title, sub, tag) => h('div.order-top', [h('div', [h('h2', title), h('p.muted', sub)]), tag]);

// Les couleurs du chantier (data/paints.js, choix du propriétaire 2026-12-24), sous le navire : la livrée du modèle d'abord,
// puis les trois du chantier. now : la peinture choisie, null pour la livrée du modèle.
function paintPicker(app, { id, gen, yard, opts, now, pick }) {
  const company = app.company(), look = yardLook(id, gen, yard);
  const card = (paint, name) => h('button.paint-card', { type: 'button', class: now === paint ? 'on' : '', 'aria-pressed': String(now === paint), onclick: () => pick(paint) }, [
    h('span.paint-pic', { html: shipMarkup(id, { color: company.color, logo: company.logo, laden: true, seed: id, gen, buildOpts: opts, look, paint, slot: 'thumb', sky: true }) }),
    now === paint ? h('span.opt-check', '✔') : null,
    h('span.paint-name', name),
  ]);
  return h('div.paint-box', [
    h('div.paint-top', [h('span.order-head', 'Peinture'), h('span.muted.small', 'Aux couleurs du chantier, sans supplément')]),
    h('div.paint-cards', [card(null, 'De série'), ...yardPaints(yard).map((s) => card(s.id, s.name))]),
  ]);
}

async function orderWindow(app, id, yard) {
  const { state } = app;
  const company = app.company();
  const T = SHIP_TYPES[id], gen = genNow(state), lead = electricLead(company);
  const yards = act.yardsFor(company);
  let on = app.form.buildOpts || [];
  const optsOf = (list) => act.buildOpts(state, id, list, lead); // ce que ce modèle prend cette année
  const quote = (list) => act.newBuildQuote(state, company, id, yard, list);
  // Ce qu'une option ajoute à ce navire, les autres cochées ou non.
  const cost = (x) => {
    const without = on.filter((y) => y !== x), a = quote(without), b = quote([...without, x]);
    return { price: b.price - a.price, days: b.days - a.days };
  };
  const free = yards[yard].free || null; // l'option offerte par le chantier : cochée, sans prix ni délai
  const closed = (x) => (optsOf([x]).length ? null : `Pas de version électrique avant ${ELECTRIC.bigFrom - lead} pour ce modèle.`);
  const nameIn = h('input.input.order-name', { type: 'text', maxlength: 24, placeholder: 'Nom du navire (facultatif)', 'aria-label': 'Nom du navire (facultatif)', autocomplete: 'off' });
  const left = h('div.order-ship'), right = h('div.order-side'), sub = h('span'), foot = buyFoot(null);
  let p = null, o = [], paint = null;
  const draw = () => {
    const q = quote(optsOf(on));
    o = q.opts; // avec l'option offerte
    const { price, aid, days, warranty } = q;
    p = purchase(app, price, true);
    paint = paintOf(yard, app.form.paint); // celle d'un autre chantier ne compte pas
    const model = { type: id, gen, opts: o, elecAhead: o.includes('electrique') ? lead : 0 }; // le navire tel qu'il serait livré
    left.replaceChildren(inspectBody({ typeId: id, color: company.color, logo: company.logo, laden: true, seed: id, look: yardLook(id, gen, yard), paint, compare: compareSets(app, id, false), ship: model, room: SHOWROOMS.includes(yard) ? `showroom:${yard}` : null,
      under: paintPicker(app, { id, gen, yard, opts: o, now: paint, pick: (v) => { app.form.paint = v; draw(); left.querySelector('.paint-card.on')?.focus(); } }) }));
    sub.textContent = paint ? `Neuf, génération ${gen}, peint aux couleurs du chantier. Payé à la commande.` : `Neuf, génération ${gen}, aux couleurs de ${company.name}. Payé à la commande.`;
    right.replaceChildren(
      h('div.order-head', 'Options de construction'),
      h('p.muted.small', 'Seulement au chantier, à la commande.'),
      optionRows(app, { on: o, cost, closed, free: free && { id: free, text: 'offert par le chantier' }, toggle: (x) => { if (x === free) return; on = on.includes(x) ? on.filter((y) => y !== x) : [...on, x]; app.form.buildOpts = on; draw(); } }),
      h('div.order-sum', [
        h('div.order-total', [h('span', 'Prix'), h('b', money(price))]),
        resaleEl(eco.resaleAt(state, id, { yardK: yards[yard].factor, aid, gen, opts: o, freeOpt: free })),
        h('div.order-line', `🏗 Livraison à ${portName(yard)} dans ${days} jours`),
        h('div.order-line', warranty ? `🔧 Réparations gratuites pendant ${Math.round(warranty / 365)} ans` : '🔧 Réparations gratuites la première année'),
        aid ? h('div.order-line.muted', `Aide de l'État : ${money(aid)}, en partie à rendre si vous le revendez avant ${eco.NEWBUILD_AID.years} ans.`) : null,
      ]),
      nameIn,
    );
    foot.replaceChildren(...[p.note].filter(Boolean));
    const btn = right.closest('.dialog')?.querySelector('[data-order-buy]');
    if (btn) { btn.replaceChildren(...payText(p.ok ? p.dialogLabel : 'Commander')); btn.disabled = !p.ok; }
  };
  draw();
  // La marque du chantier en haut à droite, face au titre (choix du propriétaire 2026-12-13 : jamais sur la photo).
  const body = h('div', [orderTop(T.name, sub, yardRibbon(yard, yards[yard])), h('div.order-cols', [left, right])]);
  const opened = dialog({ title: null, body, foot, cls: 'order order-build', buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: p.ok ? p.dialogLabel : 'Commander', value: 'buy', kind: 'pay', attrs: { 'data-order-buy': '', disabled: !p.ok } }] });
  const v = await opened;
  if (v === 'buy' && p.ok) app.act(() => act.orderNewShip(state, company.id, id, yard, nameIn.value, { loan: p.loan, opts: o, paint }), { sound: 'pay' });
}

// Commande annulée (sim/yarddeal.js) : le navire dans la salle de son chantier, bassin à moitié vidé ; à droite ce
// qu'il a, son prix, sa revente, sa livraison, un nom, et l'achat (prêt de la banque possible).
export async function dealWindow(app) {
  const { state } = app;
  const d = state.yardDeal, company = app.company();
  if (!yardDealOpen(state)) return;
  const T = SHIP_TYPES[d.type], days = yardDealDays(state, d, company.id);
  const price = yardDealPrice(state, d, company.id), p = purchase(app, price, false);
  const model = { type: d.type, gen: d.gen, opts: d.opts };
  const inspect = inspectBody({ typeId: d.type, color: company.color, logo: company.logo, seed: d.type, compare: compareSets(app, d.type, false), ship: model });
  const room = SHOWROOMS.includes(d.yard) ? `showroom:${d.yard}@${YARD_DEAL.half}` : null;
  inspect.querySelector('.inspect-art').innerHTML = shipMarkup(d.type, { color: company.color, logo: company.logo, seed: d.type, gen: d.gen, buildOpts: d.opts, look: yardLook(d.type, d.gen, d.yard), slot: 'big', room, sky: true });
  const nameIn = h('input.input.order-name', { type: 'text', maxlength: 24, placeholder: 'Nom du navire (facultatif)', 'aria-label': 'Nom du navire (facultatif)', autocomplete: 'off' });
  const side = h('div.order-side', [
    h('div.order-head', 'Commande annulée'),
    h('p.muted.small', [h('span', { 'data-no-tr': '' }, yardBrand(d.yard)), h('span', ` : ${d.why}. À moitié construit.`)]),
    d.opts.length ? h('div.order-line', d.opts.map((x) => `${BUILD_OPTIONS[x].icon} ${optionName(x)}`).join(' · ')) : h('div.order-line.muted', 'Modèle de série'),
    h('div.order-sum', [
      h('div.order-total', [h('span', 'Prix'), h('b', money(price))]),
      resaleEl(yardDealResale(state, d)),
      h('div.order-line', `🏗 Livraison à ${portName(d.yard)} dans ${days} jours`),
      h('div.order-line', '🔧 Réparations gratuites la première année'),
      h('div.order-line.muted', `${pctOf(YARD_DEAL.cut)} sous le prix du chantier, sans aide de l'État. En vente jusqu'au ${date(d.until, true)} ; vos concurrents peuvent l'acheter avant vous.`),
    ]),
    nameIn,
  ]);
  const tag = yardRibbon(d.yard, null, `Commande annulée : −${pctOf(YARD_DEAL.cut)}, livré en ${days} jours.`);
  const v = await dialog({ title: null, body: h('div', [orderTop(T.name, `Neuf, génération ${d.gen}, aux couleurs de ${company.name}. Payé à l'achat.`, tag), h('div.order-cols', [h('div.order-ship', inspect), side])]), foot: buyFoot(p.note), cls: 'order',
    buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: p.ok ? p.dialogLabel : 'Acheter', value: 'buy', kind: 'pay', attrs: { disabled: !p.ok } }] });
  if (v === 'buy' && p.ok) app.act(() => takeYardDeal(state, company.id, { loan: p.loan, name: nameIn.value }), { sound: 'pay' });
}

// ---------- Bureau ----------
// Le bureau s'embellit avec la valeur nette ; il est le fond du panneau, derrière tous les onglets
// (officeroom.js). La maquette est celle du plus beau navire.
// Une image d'une pièce vient d'arriver (pièce, emblème, trophées) : on repeint.
const redrawOffice = (app) => onOfficeArt(() => { if (app.ui.panel?.type === 'office') app.refresh(); });
function officeBackdrop(app) {
  const { state } = app;
  const c = app.company();
  const worth = assetWorth(state, c.id); // le bureau suit les actifs (pas l'image)
  const tier = shownTier(c, worth), low = worth < MUSIC_LOW, N = OFFICE_TIERS.length;
  const best = shipsOf(state, c.id).sort((a, b) => eco.shipValue(state, b) - eco.shipValue(state, a))[0];
  const model = best ? { typeId: artKey(best.type, best.gen, best.opts, best.look, best.paint), color: c.color, logo: c.logo, name: best.name } : null; // clé de dessin (futureships.js)
  const next = OFFICE_TIERS[tier + 1];
  const plate = {
    name: OFFICE_TIERS[tier].name,
    level: `Niveau ${low ? 0 : tier + 1}/${N}`,
    fill: low ? worth / MUSIC_LOW : next ? (worth - OFFICE_TIERS[tier].min) / (next.min - OFFICE_TIERS[tier].min) : null,
    title: low ? `Niveau 0/${N} · la compagnie perd de l'argent : retour au cagibi jusqu'à ${money(MUSIC_LOW)} de valeur nette, vous en êtes à ${money(worth)}`
      : next ? `Niveau ${tier + 1}/${N} · prochain bureau à ${money(next.min)} de valeur nette hors distinctions, vous en êtes à ${money(worth)}` : `Niveau ${N}/${N} : le sommet !`,
  };
  redrawOffice(app);
  warArt(tier, !!c.blacklisted, warTridents(state, c.id)); // la pièce du QG, chargée d'avance : le sas s'ouvre dessus sans attendre
  return officeRoom(
    app,
    { tier, shadow: !!c.blacklisted, watch: !!c.pact?.watch, color: c.color, logo: c.logo, model, held: { record: recordsHeld(state, c.id), evil: recordsHeld(state, c.id, 'evil'), deed: Object.keys(c.hon?.deeds || {}) } },
    plate,
    { on: !!app.audio.juke, open: () => jukeboxDialog(app) },
  );
}

// La pièce du QG stratégique : la matière suit le niveau du bureau, la nuit la liste noire ; sur l'écran de la table, vos
// unités et celles des concurrents à leurs couleurs.
function warBackdrop(app) {
  const { state } = app, c = app.company();
  const tier = shownTier(c, assetWorth(state, c.id)); // comme le bureau
  redrawOffice(app);
  return warRoomBackdrop({ tier, shadow: !!c.blacklisted, tridents: warTridents(state, c.id), state, ctx: app.ctx, me: c.id, target: warTarget(app)?.id });
}

// Formule d'assurance de la compagnie : une vraie décision, prime contre protection (Bureau → Argent). La formule et son
// prix en une ligne ; les trois formules dessous, repliées.
function insuranceSection(app) {
  const { state } = app;
  const c = app.company();
  const ships = shipsOf(state, c.id), now = planOf(c);
  const box = h('div');
  box.append(h('p.hint', `Quelle que soit la formule, l'assureur ne paie rien pour un navire parti avec moins de 40 % d'état. Les primes sont prélevées chaque jour.`));
  for (const id of PLAN_IDS) {
    const P = PLANS[id], cur = (c.insurance || 'complete') === id;
    const prem = fleetPremium(state, c, ships, id);
    box.append(h('div.card', { class: cur ? 'owned' : '' }, [
      h('div.card-main', [
        h('div.card-title', [P.name, cur ? h('span.tag.good', 'votre formule') : null]),
        h('div.card-sub', P.blurb),
        h('div.card-sub.muted', P.rate ? `${String(P.rate * 100).replace('.', ',')} % de la valeur des navires par an : ${money(prem)} par an pour votre flotte actuelle.` : 'Aucune prime.'),
      ]),
      h('div.card-side', cur ? [] : [h('button.btn.small', { onclick: () => { c.insurance = id; app.refresh(); } }, 'Choisir')]),
    ]));
  }
  return h('div.insurance', fold('assurance', [h('span', 'Assurance :'), ' ', h('b', now.name), now.rate ? h('span.fold-sub', ` · ${money(fleetPremium(state, c, ships, c.insurance || 'complete'))} par an`) : null], box));
}

export function officePanel(app, _id, tab) {
  const c = app.company();
  // Première partie : le pacte et le QG stratégique arrivent quand ils servent (ui/firstgame.js) ; un bouton qui y mène
  // (la pastille du pacte, la page 🚩) les ouvre pour de bon.
  if (tab === 'actionnaires') openGate(app, 'pact');
  if (tab === 'concurrents') openGate(app, 'war');
  // Le QG stratégique a sa pièce à lui : la grande table vue d'en haut (ui/warroom.js), les papiers posés dessus.
  const war = tab === 'concurrents';
  const room = war ? warBackdrop(app) : officeBackdrop(app);
  return {
    title: 'Bureau', subtitle: c.name, nameSub: true, color: c.color, badge: [c.logo, c.color],
    top: room.top || null, mount: room.mount, room: true, table: war, enterTab: war ? (...a) => warEnter(app, ...a) : null,
    tabs: [
      ['finances', 'Argent', () => moneyTab(app)],
      // Le pacte des actionnaires (sim/pact.js, choix du propriétaire 2026-12-19) : limites, promesse, réunion de fin juin.
      isOpen(app, 'pact') ? ['actionnaires', 'Actionnaires', () => pactTab(app)] : null,
      ['compagnie', 'Réputation', () => reputationTab(app)],
      // Les coups contre un concurrent (choix du propriétaire, 2026-12-10 ; le nom, 2026-12-20 : « QG stratégique », « War
      // room » en anglais). Racheter ou briser se fait sur la page 🚩.
      isOpen(app, 'war') ? ['concurrents', 'QG stratégique', () => warRoomTab(app)] : null,
    ].filter(Boolean),
    tab,
  };
}

// Une victoire (médailles de l'écran principal) : une seule page (choix du propriétaire, 2026-12-22), sous le même en-tête à la
// matière de sa médaille (2026-12-27) : la course puis ce qui s'y rattache. « Records » ou « Classement » dans un lien mènent
// à leur partie de la page (ui/places.js).
const VICTORY_PARTS = {
  domination: (app) => [rankingTab(app)],
  reputation: (app) => [raceTab(app, 'reputation'), deedsTab(app)],
  legend: (app) => [raceTab(app, 'legend'), stuntsTab(app), recordsTab(app, 'record')],
  shadow: (app) => [raceTab(app, 'shadow'), recordsTab(app, 'evil')],
};
export function victoryPanel(app, kind) {
  const k = VICTORY_INFO[kind] ? kind : 'domination';
  return {
    banner: victoryHead(app, k),
    body: h('div.victory-page', { 'data-vic': k }, VICTORY_PARTS[k](app)),
    // La flotte fantôme : les ports noirs s'allument sur la carte (comme la recherche de ports). La légende, quand il lui faut une bagarre :
    // les ports où des équipages rivaux sont à quai.
    ...(k === 'shadow' ? { mapPorts: darkPorts() } : k === 'legend' ? { mapPorts: stuntPorts(app.state, app.ui.activeCompany) } : {}),
  };
}

// Les chargeurs, sur la page Réputation : leur note du moment, votre fidélité, leurs exigences, leurs rancunes. Les
// premiers en vue, les autres repliés, comme ceux des concurrents.
const SHIPPERS_SHOWN = 5;
function shippers(app) {
  const { state } = app;
  const c = app.company();
  // D'abord ceux avec qui il s'est passé quelque chose (livraisons, incidents, brouille), puis les autres.
  const known = (r) => (r.deliveries || r.incidents || r.grudgeUntil > state.t ? 1 : 0);
  const rows = Object.keys(CLIENTS).map((id) => ({ id, r: relationOf(c, id), rel: clientRel(state, id) }))
    .sort((a, b) => (known(b.r) - known(a.r)) || (b.r.loyalty - a.r.loyalty) || (b.r.deliveries - a.r.deliveries) || (b.rel - a.rel));
  const row = ({ id, r }) => {
    const C = CLIENTS[id], need = clientDemand(state, id), cs = clientState(state, id);
    const goods = C.goods.map((g) => GOODS[g].icon).join(' ');
    const tags = [
      clientDown(state, id) ? h('span.tag.bad', `en redressement jusqu'au ${date(cs.downUntil, true)}`) : null,
      r.grudgeUntil > state.t ? h('span.tag.bad', `vous boude jusqu'au ${date(r.grudgeUntil, true)}`) : null,
      need && standing(c).confidence < need && r.loyalty < LOYAL ? h('span.tag.warn', `exige une confiance de ${need}`) : null,
      cs.named ? h('span.tag', { title: 'Nombre de fois où une compagnie l\'a dénoncé publiquement.' }, `dénoncé ×${cs.named}`) : null,
      CLIENTS[id].image ? h('span.tag', { class: imageFactor(c, id) > 1 ? 'good' : imageFactor(c, id) < 1 ? 'warn' : '', title: 'Soigne son image : son fret suit votre vertu (−6 % à vertu 0, +12 % à vertu 100).' }, `💚 soigne son image : fret ${imageFactor(c, id) >= 1 ? '+' : '−'}${Math.abs(Math.round((imageFactor(c, id) - 1) * 100))} %`) : null,
    ];
    return h('div.row.client-row', [
      h('span.grow', [clientLine(state, c, id), partnerInfo(app, id), h('div.small.muted', [`${goods} · `, r.deliveries > 1 ? `${r.deliveries} livraisons pour lui` : r.deliveries === 1 ? '1 livraison pour lui' : 'jamais travaillé ensemble', ...tags.filter(Boolean).flatMap((t) => [' ', t])])]),
    ]);
  };
  const mine = rows.filter((x) => known(x.r)), others = [...mine.splice(SHIPPERS_SHOWN), ...rows.filter((x) => !known(x.r))];
  return [
    h('h3.shippers-head', 'Qui vous fait confiance'),
    h('p.hint', { title: `Les livraisons à l'heure et sans avarie rendent un chargeur fidèle : moins de litiges et de retards de paiement, et à partir de ${RESERVE_LOYALTY}/10 il vous propose en priorité une partie de ses contrats. Les meilleurs payeurs exigent une bonne confiance, sauf de leurs partenaires fidèles (${LOYAL}/10). Un chargeur qui vous paie mal, vous pouvez le dénoncer… ou rester discret.` },
      `Livrez à l'heure et sans avarie : un chargeur fidèle paie sans litige et vous réserve des contrats dès ${RESERVE_LOYALTY}/10.`),
    mine.length ? h('div.list.compact', mine.map(row)) : h('p.muted', 'Aucun chargeur servi pour l\'instant.'),
    others.length ? fold('chargeurs-autres', `Les autres chargeurs (${others.length})`, () => h('div.list.compact', others.map(row))) : null,
    rivalShippers(app),
  ].filter(Boolean);
}

// Les chargeurs fidèles de chaque concurrent (idée du propriétaire : voir qui a bâti beaucoup de confiance).
function rivalShippers(app) {
  const { state } = app, me = app.ui.activeCompany;
  const rivals = state.companies.filter((x) => x.id !== me && !x.bankrupt && !x.absorbed);
  if (!rivals.length) return null;
  return h('div.rival-shippers', [
    fold('chargeurs-rivaux', 'Les chargeurs fidèles de vos concurrents', () => h('div.list.compact', rivals.map((co) => {
      const loyal = Object.keys(CLIENTS).map((id) => ({ id, l: relationOf(co, id).loyalty })).filter((x) => x.l >= 2).sort((a, b) => b.l - a.l);
      return h('div.row.rival-shippers-row', [
        badge(co, 26),
        h('span.grow', [
          h('b', co.name), h('span.muted.small', loyal.length > 1 ? ` · ${loyal.length} chargeurs fidèles` : loyal.length ? ' · 1 chargeur fidèle' : ' · aucun chargeur fidèle pour l\'instant'),
          loyal.length ? h('div.rs-list', loyal.map(({ id, l }) => h('span.rs-chip', { class: l >= LOYAL ? 'partner' : null }, [h('span', CLIENTS[id].name), loyaltyDots(l)]))) : null,
        ]),
      ]);
    }))),
  ]);
}

// L'impôt du 1er qui vient (sim/home.js taxDue, le calcul même du prélèvement), sur la page Argent. En couleur
// d'alerte s'il dépasse la trésorerie ; la règle au survol.
function taxLine(state, c) {
  const T = taxDue(state, c), when = taxDateText(state);
  const rule = `Le 1er de chaque mois, l'impôt prend ${pctOf(T.rate)} du bénéfice du mois écoulé (les comptes plus bas, sans les rachats de compagnies ; les achats et ventes de navires n'y sont pas). Un mois en perte ne paie rien, et sa perte se déduit des bénéfices suivants. Une marchandise pas encore vendue compte à son prix d'achat : l'impôt ne prend que sur votre marge, le mois de la vente.`;
  const text = T.tax > 0
    ? (T.used ? `Impôts du ${when} : environ ${money(T.tax)}, ${pctOf(T.rate)} du bénéfice de ce mois (${money(T.result)}) moins ${money(T.used)} de pertes reportées.` : `Impôts du ${when} : environ ${money(T.tax)}, ${pctOf(T.rate)} du bénéfice de ce mois (${money(T.result)}).`)
    : T.result > 0 ? `Pas d'impôt le ${when} pour l'instant : ${money(T.used)} de pertes reportées couvrent le bénéfice de ce mois.`
      : T.carryAfter > 0 ? `Pas d'impôt le ${when} pour l'instant : mois en perte. ${money(T.carryAfter)} de pertes à déduire des prochains bénéfices.`
        : `Pas d'impôt le ${when} pour l'instant : pas de bénéfice ce mois-ci.`;
  return h(T.tax > Math.max(0, c.cash) ? 'p.hint.warn-text' : 'p.hint', { title: rule }, [h('span', '🏛'), ' ', h('span', text)]);
}

// Pays sous embargo : la banque (chère) ou le prêteur de l'ombre, contre quelques colis discrets.
function lenderCard(app, c) {
  const { state } = app;
  if (!embargoedPort(c.homePort)) return null;
  const L = c.lender, bank = FLAGS[c.flag].rate, rate = shadowRateAt(shadowStar(c)); // le taux de l'ombre à votre étoile
  return h('div.card.lender-card', [h('div.card-main', [
    h('div.card-title', L ? '💀 Prêteur de l\'ombre' : '🏦 Banque de votre pays'),
    h('div.card-sub', { title: `Pays sous embargo : la banque prête à ${num1(bank * 100)} % de base. Un prêteur de l'ombre prête de ${num1(shadowRateAt(1) * 100)} % (✮1) à ${num1(shadowRateAt(4) * 100)} % (✮4) selon vos étoiles auprès du gang de votre ville, sans regarder la confiance, tant que vous lui livrez ${SHADOW_LENDER.quota} colis discrets tous les ${Math.round(SHADOW_LENDER.days / 30)} mois ; sinon, le taux de la banque jusqu'à ce que vous rattrapiez le quota.` },
      `Banque à ${num1(bank * 100)} % · prêteur de l'ombre à ${num1(rate * 100)} % contre ${SHADOW_LENDER.quota} colis discrets tous les ${Math.round(SHADOW_LENDER.days / 30)} mois.`),
    L ? h('div.card-sub', [h('span', 'Colis livrés :'), ' ', h('b', `${L.done} / ${SHADOW_LENDER.quota}`), ' ', h('span', `avant le ${date(L.due, true)}`), ' · ', h('span', { class: L.good ? 'pos' : 'neg' }, L.good ? `taux de ${num1(rate * 100)} %` : `quota manqué : taux de la banque, ${num1(bank * 100)} %`)]) : null,
    L ? h('div.card-sub.muted', { title: 'Les colis se trouvent dans les ports louches (onglet Offres discrètes du navire) : la douane peut les trouver, et ils coûtent de la vertu.' }, 'Colis dans les ports louches · risque de douane, coûte de la vertu.') : null,
  ]), h('div.card-side', [h('button.btn.small', { onclick: () => app.act(() => setLender(state, c, !L)) }, L ? 'Revenir à la banque' : 'Passer au prêteur')])]);
}

// Quand la dette serait remboursée au rythme du mois dernier (au survol du taux).
function repayPace(c) {
  const profit = bookTotal(c.lastMonth), months = profit > 0 ? Math.ceil(c.debt / profit) : null;
  return months == null ? 'Au rythme du mois dernier, vos bénéfices ne suffisent pas encore à le rembourser.'
    : months > 120 ? `Au rythme du mois dernier (${money(profit)} de bénéfice), il faudrait plus de dix ans pour le rembourser.`
      : `Au rythme du mois dernier (${money(profit)} de bénéfice), il serait remboursé en ${months} mois environ.`;
}

// Bureau → Argent (choix du propriétaire, 2026-12-22 : Finances et Résultats en une page) : ce qui a compté le mois dernier,
// quatre chiffres (le reste au survol), l'impôt qui vient, emprunter, rembourser, l'assurance en une ligne, puis les comptes.
// Les paiements à encaisser sont dans la Flotte ; ce que rapporte chaque navire aussi (Gains et revente).
function moneyTab(app) {
  const { state } = app;
  const c = app.company();
  const limit = creditLimit(state, c), room = creditRoom(state, c), rate = interestRate(c);
  const loans = cargoLoans(state, c.id), net = netCash(state, c), n = honoursHeld(state, c);
  // La part de la flotte que prête la banque : celle du pacte des actionnaires, du prêteur de l'ombre ou de la banque de
  // l'ombre de la liste noire (sim/core.js creditShare).
  const share = pctOf(creditShare(state, c)), who = c.blacklisted ? 'la banque de l\'ombre de la liste noire, qui ignore le pacte des actionnaires' : c.lender ? 'le prêteur de l\'ombre, qui ignore le pacte des actionnaires' : c.pact?.bank != null ? 'votre pacte des actionnaires (Bureau → Actionnaires)' : 'la règle d\'avant le pacte, jusqu\'à la réunion de fin juin';
  const tile = (label, value, sub, tip) => h('div.stat', { title: tip }, [h('div.stat-label', label), h('div.stat-value', value), sub ? h('div.stat-sub', sub) : null]);
  const box = h('div.money-page', [
    monthRecap(c),
    h('div.ship-stats', [
      tile('Trésorerie', h('span', { class: c.cash < 0 ? 'neg' : '' }, money(c.cash)), Math.abs(net - c.cash) >= 1 ? h('span', { class: net < 0 ? 'neg' : '' }, `nette : ${money(net)}`) : null,
        tips([`Trésorerie nette : ${money(net)}. Liquidités moins dette bancaire et prêts sur cargaison (${money(loans)}) : ce qui paie un rachat, comptant.`,
          `Un découvert coûte 20 %/an ; trop profond, la banque tire sur votre crédit libre, puis vous laisse ${BANK.noticeDays} jours avant de saisir un navire.`])),
      tile('Dette bancaire', money(c.debt), loans ? `+ ${money(loans)} sur cargaisons · plafond ${money(limit)}` : `plafond ${money(limit)}`,
        tips([`La banque prête jusqu'à ${share} de la valeur de votre flotte (${who}), plus une part selon votre confiance.`,
          'Un seul plafond pour la banque et les prêts sur cargaison : ce que vous devez sur des marchandises ne s\'emprunte plus pour un navire, et l\'inverse.',
          creditBonus(c) ? `✨ Haut fait « Sans tache » : la banque vous prête ${pctOf(PERKS.credit)} de votre flotte en plus, compris dans ce crédit.` : null])),
      tile('Valeur nette', money(netWorth(state, c.id)), `flotte ${money(fleetValue(state, c.id))}`,
        tips([`Dont image : ${money(imageValue(state, c))}, pour ${n} distinction${n > 1 ? 's' : ''}.`,
          `Image : chaque haut fait, record ou méfait tenu ajoute ${pctOf(IMAGE.k)} × n² de vos actifs à votre valeur (1 : ${pctOf(IMAGE.k)}, 3 : ${pctOf(IMAGE.k * 9)}, au plus ${pctOf(IMAGE.cap)}). Elle compte pour le classement et les rachats, pas pour la banque ni le bureau.`,
          'En fin de partie, la dette restante est déduite de votre valeur nette.'])),
      tile('Taux d\'intérêt', `${num1(rate * 100)} %/an`, c.debt ? `≈ ${money(c.debt * rate / 12)} par mois` : null,
        tips(['Prêt « intérêts seuls » : le capital est remboursable quand vous voulez.', c.debt ? repayPace(c) : `Environ ${money(1e6 * rate / 12)} par mois pour 1 M$ emprunté.`,
          loanCut(c) ? `⚖️ Haut fait « Le Juste » : ${num(PERKS.loan * 100)} points de moins sur votre taux, compris.` : null])),
    ]),
    taxLine(state, c), fleetHint(state, c.id), lenderCard(app, c),
  ]);
  box.append(h('h3', 'Emprunter'));
  const borrowAmounts = [1e6, 5e6, 20e6].filter((a) => a <= room);
  box.append(room >= 10000 ? h('div.chips', [
    ...borrowAmounts.map((a) => h('button.btn.small', { title: `Emprunter ${money(a)}`, onclick: () => app.act(() => act.borrow(state, c.id, a)) }, `+ ${money(a)}`)),
    h('button.btn.small', { title: `Emprunter ${money(room)}, tout votre crédit libre`, onclick: () => app.act(() => act.borrow(state, c.id, room)) }, `Maximum · ${money(room)}`),
  ]) : h('p.muted', loans ? 'Plafond atteint, prêts sur cargaison compris.' : 'Plafond atteint.'));
  box.append(h('h3', 'Rembourser'));
  const repayable = Math.min(c.debt, Math.max(0, c.cash));
  box.append(repayable >= 10000 ? h('div.chips', [
    ...[1e6, 5e6].filter((a) => a <= repayable).map((a) => h('button.btn.small', { title: `Rembourser ${money(a)}`, onclick: () => app.act(() => act.repay(state, c.id, a)) }, `− ${money(a)}`)),
    h('button.btn.small', { title: `Rembourser ${money(repayable)}`, onclick: () => app.act(() => act.repay(state, c.id, repayable)) }, `Tout · ${money(repayable)}`),
  ]) : h('p.muted', c.debt ? 'Pas assez de trésorerie.' : 'Aucune dette.'));
  box.append(insuranceSection(app), ...accounts(app, c));
  return box;
}

// Les comptes de la compagnie, par mois ou par an : les mêmes trois colonnes, un seul des deux à la fois.
function accounts(app, c) {
  const byYear = app.form.resultsBy === 'an' && !!c.marks, Y = byYear ? periodOf(app.state, c, c.marks.y).book : null, all = bookNow(app.state, c, 'total');
  const cols = byYear ? [['Cette année', Y], ['L\'an dernier', c.marks.y.prev?.book || {}], ['Depuis le début', all]] : [['Ce mois', bookNow(app.state, c)], ['Mois dernier', c.lastMonth], ['Depuis le début', all]];
  const rows = Object.entries(BOOK_LABELS).filter(([k]) => cols.some(([, b]) => b[k]));
  const cell = (v) => h('td', { class: v > 0 ? 'pos' : v < 0 ? 'neg' : 'muted' }, v ? money(v, true) : '—');
  return [
    h('h3.accounts-head', 'Comptes'),
    c.marks ? h('div.chips', [['mois', 'Par mois'], ['an', 'Par année']].map(([k, label]) => h('button.chip', { class: (k === 'an') === byYear ? 'active' : '', onclick: () => { app.form.resultsBy = k; app.refresh(); } }, label))) : null,
    h('table.table', [
      h('thead', h('tr', [h('th', ''), ...cols.map(([t]) => h('th', t))])),
      h('tbody', [
        ...rows.map(([k, label]) => h('tr', [h('td', label), ...cols.map(([, b]) => cell(b[k]))])),
        h('tr.total', [h('td', 'Résultat'), ...cols.map(([, b]) => cell(bookTotal(b)))]),
      ]),
    ]),
    h('p.hint', 'Une marchandise achetée et pas encore vendue compte à son prix d\'achat : seule la vente change le résultat, de votre marge. Les achats et ventes de navires n\'apparaissent pas ici : ils changent la valeur de la flotte.'),
  ].filter(Boolean);
}

// Bureau → Réputation (choix du propriétaire, 2026-12-22 : Compagnie, Chargeurs et l'onglet Réputation du guide en une
// page) : la note et ses deux moitiés (confiance et vertu, toujours séparées), qui vous fait confiance ; repliés, les
// chargeurs fidèles des concurrents, comment marchent les deux notes avec vos points, le rapport du trimestre, et tout en
// bas votre pavillon et votre port d'attache, qui ne changent pas.
const kv = (label, value, sub = null) => h('div.kv', [h('span.kv-label', label), h('span.kv-value', value), sub ? h('span.kv-sub', sub) : null]);
const KIND_CHIP = { ombre: '💀 Port de l\'ombre', place: '$ Place financière', hiver: '❄ Port d\'hiver', famille: '♥ Famille d\'abord', mafia: '🕴 La Mafia', marins: '👨 Nation de marins', oreille: '📣 L\'oreille des villes', chantier: '🏗 Chantier national', verte: '🌿 Ville verte' };
const kindChip = (p) => (homeKind(p) === 'choix' ? `${HOME.grade[p].map((g) => GOODS[g].icon).join('')} Premier choix` : KIND_CHIP[homeKind(p)]);
// Votre pavillon et votre port d'attache : la carte d'identité, et l'avantage du port s'il y en a un.
function identity(c) {
  const F = FLAGS[c.flag];
  const kind = homeKind(c.homePort);
  const box = h('div');
  // Carte d'identité : nom, port, pavillon ; puis le pavillon et l'activité, alignés en deux colonnes.
  const onTime = c.delivered ? Math.round(((c.delivered - c.late) / c.delivered) * 100) : null;
  box.append(h('div.co-card', [
    h('div.co-head', [
      badge(c, 44),
      h('div.grow', [
        h('div.co-name', c.name),
        h('div.co-where', [flagEl(c.flag, F.name), ' ', h('span', `${portName(c.homePort)} · pavillon ${F.name}`)]),
      ]),
      kind ? h('span.tag.co-kind', kindChip(c.homePort)) : null,
    ]),
    h('div.co-cols', [
      h('div.co-col', [
        h('div.co-col-title', 'Pavillon'),
        kv('Impôt sur les bénéfices', greenTaxCut(c) > 0 ? `${pct(taxRate(c) * 100)} (ville verte : ${pctOf(greenTaxCut(c))} de moins grâce à votre vertu)` : pct(F.tax * 100)),
        kv('Coût des équipages', `× ${num1(F.crew)}`),
        kv('Aide aux navires neufs', F.subsidy ? pct(F.subsidy * 100) : 'aucune'),
        kv('Qualité du registre', `${F.rating}/100`),
      ]),
      h('div.co-col', [
        h('div.co-col-title', 'Activité'),
        kv('Livraisons', num(c.delivered)),
        kv('À l\'heure', onTime == null ? '—' : pct(onTime)),
        kv('Ports desservis', num(c.portsServed.length)),
      ]),
    ]),
  ]));
  if (kind) box.append(homeBonusBox(c.homePort, c)); // l'avantage du port d'attache, s'il y en a un
  for (const p of c.harbours) if (p !== c.homePort) box.append(wonBonusBox(p, c) || ''); // et ceux des ports gagnés la nuit du Trident
  return box;
}
function reputationTab(app) {
  const { state } = app;
  const c = app.company();
  const box = h('div.company-tab');
  // Réputation : la note, ce qu'elle veut dire dans le milieu, puis les deux notes et leurs effets du jour.
  standing(c);
  const lim = repLimit(c);
  const q = repQuote(c);
  const R = Math.min(c.confidence, c.virtue); // = c.reputation
  // Notes arrondies vers le bas, comme partout ailleurs (barre du haut, classement, victoires) : 99,6 n'affiche pas 100.
  const scoreCol = (icon, label, v, cap, low, effects) => h('div.rep-col', { class: low ? 'low' : '' }, [
    h('div.rep-col-head', [h('span', icon), ' ', h('b', label), h('b.rep-col-val', `${num(Math.floor(v))}`), h('span.muted.small', cap > 100 ? `/${num(cap)}` : '/100')]), // « Mers propres » : vertu sur 110
    icon === '🤝' ? h('div.bar-trust', bar(v / 100)) : bar(v / 100, { good: 0.6, warn: 0.35 }),
    h('div.rep-col-tags', [low ? h('span.tag.warn', 'retient votre réputation') : null, cap < 100 ? h('span.muted.small', `plafond ${num(cap)}`) : null]),
    h('div.rep-effects', effects.map(([l, val, sub]) => kv(l, val, sub))),
  ]);
  box.append(h('div.rep-summary', [
    h('div.rep-summary-head', [
      h('span.star.rep-star', '★'),
      h('div.grow', [h('div.rep-summary-title', 'Réputation'), h('div.rep-summary-val', [h('b', num(Math.floor(R))), h('span.muted', ' /100')])]),
    ]),
    h('div.bar-star', bar(R / 100)),
    h('p.rep-quote', q.main),
    q.gap ? h('p.rep-gap', q.gap) : null,
    respectSummary(c), // sous LOW_RESPECT.from : ce qu'elle coûte au négoce (ui/lowrespect.js)
    h('div.rep-cols', [
      scoreCol('🤝', 'Confiance', c.confidence, trustCap(c), lim === 'trust', trustEffects(c, state)),
      scoreCol('💚', 'Vertu', c.virtue, virtueCap(c), lim === 'virtue', virtueEffects(c)),
    ]),
    c.infamy ? h('p.warn-text.small', `☠ Infamie ${num(c.infamy)} : vos deux notes ne pourront plus dépasser ${100 - Math.min(80, c.infamy)}, pour toujours.`) : null,
    c.secretInfamy ? h('p.warn-text.small', `☠ Dossier secret : infamie ${num(c.secretInfamy)}. Personne ne sait encore : il sort si la douane trouve une cargaison noire, ou de lui-même à ${BLACKLIST.infamy}.`) : null,
  ]));
  box.append(...shippers(app),
    fold('comprendre-notes', 'Comment marchent la confiance et la vertu, avec vos points', () => reputationGuide(app)),
    trustReportBox(app), // rapport du trimestre (confiance et vertu)
    fold('pavillon', [h('span', 'Votre pavillon et votre port d\'attache :'), ' ', h('b', portName(c.homePort))], () => identity(c)));
  return box;
}

// ---------- Marchés ----------
// Une page (choix du propriétaire, 2026-12-22) : les marchandises, et repliés dessous le fret, le fuel et le prix des navires.
export function marketsPanel(app) {
  return { title: 'Marchés', body: h('div', [goodsTab(app), fold('courbes-marche', h('span.market-charts', 'Fret, carburant et prix des navires : chiffres et courbes'), () => indicesTab(app))]) };
}

function trendOf(history, pick) {
  if (!history || history.length < 5) return null;
  const now = pick(history[history.length - 1]), before = pick(history[Math.max(0, history.length - 5)]);
  return (now / before - 1) * 100;
}
// Le taux de fret des cales d'un navire à vendre (100 = normal), et où il va depuis un mois : ce que paieraient ses contrats.
function freightLine(state, T) {
  const at = (k) => num((state.market.freight[k] / 1.3) * 100), k = T.holds[0], v = trendOf(state.marketHistory, (x) => x.freight[k]);
  const way = v == null || Math.abs(v) < 2 ? null : v > 0 ? h('span.up', '▲ en hausse') : h('span.down', '▼ en baisse');
  return h('div.card-freight', { title: tips(['Taux de fret, 100 = normal : plus il est haut, plus les contrats de ces cales paient.', ...T.holds.map((x) => `${tr(HOLDS[x])} : ${at(x)}`)]) },
    [h('span', 'Taux de fret'), ' · ', h('span', HOLDS[k]), ' ', h('b', at(k)), way ? ' ' : null, way]);
}
function trendTag(v) {
  if (v == null) return null;
  return h('span', { class: v > 0.5 ? 'up' : v < -0.5 ? 'down' : 'muted' }, `${v > 0 ? '▲' : v < 0 ? '▼' : '■'} ${num1(Math.abs(v))} % sur un mois`);
}

function indicesTab(app) {
  const { state } = app;
  const m = state.market;
  const hist = state.marketHistory || [];
  const box = h('div');
  box.append(h('div.ship-stats', [
    stat('Carburant marin', `${num(eco.worldFuelPrice(state))} $/t`, trendTag(trendOf(hist, (x) => x.fuel))),
    stat('Navires (occasion)', num(m.shipIndex * 100), trendTag(trendOf(hist, (x) => x.ships))),
    stat('Coût des réparations', num(eco.repairIndex(state) * 100)),
  ]));
  box.append(h('h3', 'Taux de fret (100 = normal)'));
  box.append(h('div.ship-stats', eco.HOLD_TYPES.map((k) => stat(HOLDS[k], num((m.freight[k] / 1.3) * 100), trendTag(trendOf(hist, (x) => x.freight[k])))))); // fermetures de canaux et grèves : la barre du haut les dit (ui/worldnow.js)
  box.append(h('p.hint', 'Un taux de fret élevé rend les contrats plus généreux. Le prix du carburant suit celui des produits pétroliers et réagit aux crises.'));
  if (hist.length > 2) {
    box.append(h('h3', 'Carburant marin ($/t)'));
    box.append(lineChart([{ color: '#f2b544', points: hist.map((x) => [x.t, x.fuel]) }], { height: 140, yFormat: (v) => num(v), xFormat: (t) => String(yearOf(t)) }));
    box.append(h('h3', 'Taux de fret'));
    const colors = {
      vrac: '#3a7ca5', liquide: '#c4362c', divers: '#5f8f3e', conteneurs: '#8a5aa8',
      chimique: '#2f9c95', gpl: '#e08a1e', gnl: '#1c2a33', vehicules: '#b0476d', frigo: '#62a8d6', lourd: '#8a6a3a',
    };
    const chart = (keys) => {
      box.append(lineChart(keys.map((k) => ({ color: colors[k], points: hist.filter((x) => x.freight[k]).map((x) => [x.t, (x.freight[k] / 1.3) * 100]) })), { height: 140, yFormat: (v) => num(v), xFormat: (t) => String(yearOf(t)) }));
      box.append(h('div.legend', keys.map((k) => h('span', [h('span.dot', { style: { background: colors[k] } }), HOLDS[k]]))));
    };
    chart(eco.HOLD_TYPES.slice(0, 4));
    box.append(h('h3', 'Fret spécialisé'));
    chart(eco.HOLD_TYPES.slice(4));
  }
  return box;
}

// Texte de recherche d'un port : son nom (français et traduit) et son pays.
export function searchText(p) {
  const name = portName(p), country = FLAGS[PORTS[p].flag]?.name || '';
  return `${name} ${tr(name)} ${country} ${tr(country)}`;
}
// Rayons des marchandises (Marchés) : [famille, marchandises, nom affiché].
const GOOD_SHELVES = [
  ['vrac', ['cereales', 'minerai', 'charbon', 'engrais'], 'Vrac sec'],
  ['citernes', ['brut', 'raffines', 'chimie', 'gpl', 'gnl'], 'Citernes'],
  ['divers', ['manufactures', 'machines', 'cafe_cacao', 'acier', 'bois'], 'Conteneurs et divers'],
  ['speciaux', ['fruits', 'vehicules', 'camions', 'colis'], 'Navires spéciaux'],
];
function goodsTab(app) {
  const { state } = app;
  const g = app.form.good || 'cereales';
  const G = GOODS[g];
  const box = h('div');
  // Rayons par navire qui les porte (une couleur chacun) : on reconnaît une marchandise sans lire.
  const placed = new Set(GOOD_SHELVES.flatMap(([, ids]) => ids));
  const shelves = GOOD_SHELVES.map(([fam, ids, name]) => [fam, ids.filter((id) => GOODS[id]), name]);
  shelves[shelves.length - 1][1].push(...MARKET_GOODS.filter((id) => !placed.has(id))); // une marchandise ajoutée sans rayon (pas celles d'avenir : contrats seulement)
  // Les marchandises d'avenir arrivées (state.goodsOpen) : leur rayon, leurs routes, pas de cours (contrats seulement).
  const fut = (state.goodsOpen || []).filter((id) => GOODS[id]);
  if (fut.length) shelves.push(['avenir', fut, 'Marchandises d\'avenir']);
  box.append(h('div.goods-shelves', shelves.flatMap(([fam, ids, name]) => [h('div.goods-fam', { 'data-fam': fam }, name),
    h('div.chips', { 'data-fam': fam }, ids.map((id) => h('button.chip.good-tile', { class: id === g ? 'active' : '', onclick: () => { app.form.good = id; app.refresh(); } },
      [h('span.gi', { 'aria-hidden': 'true' }, GOODS[id].icon), h('span.gn', GOODS[id].name)])))])));
  if (G.future) { // ni achat ni vente : qui l'envoie, qui la reçoit (FUTURE_ROUTES), et pour quels navires
    const R = FUTURE_ROUTES[g] || { exp: {}, imp: {} };
    box.append(h('p', `Contrats d'avenir seulement, pas de négoce : pour les navires de ${goodGen(g)} ou plus récents.`));
    box.append(h('table.table', [
      h('thead', h('tr', [h('th', 'Port'), h('th', 'Rôle')])),
      h('tbody', [...Object.keys(R.exp).map((p) => [p, true]), ...Object.keys(R.imp).map((p) => [p, false])].filter(([p]) => PORTS[p])
        .map(([p, exp]) => h('tr', [h('td', portName(p)), h('td', exp ? h('span.tag.good', 'exporte') : h('span.tag', 'importe'))]))),
    ]));
    return box;
  }
  box.append(h('p', [h('span', 'Cours mondial :'), ' ', h('b', `${money(G.price * state.market.world[g])}/t`), ' · ', h('span', 'transport :'), ' ', ...G.holds.flatMap((x, i) => [i ? ' ' : null, i ? h('span', 'ou') : null, i ? ' ' : null, h('span', HOLDS[x])])]));
  const search = searchBox(app.form, 'marketSearch');
  box.append(search.input);
  const rows = PORT_IDS.map((p) => ({ p, role: eco.role(p, g), exp: eco.exportsGood(p, g), buy: eco.buyPrice(state, p, g), sell: eco.sellPrice(state, p, g), stock: eco.availableStock(state, p, g) }))
    .filter((r) => r.exp || (PORTS[r.p].imp[g] > 0))
    .sort((a, b) => a.buy - b.buy);
  // Record « Tout ce qui flotte » : la tendance à un mois de chaque cours de vente (ui/intel.js marketTrendTag).
  const cid = app.company()?.id, trends = seesTrends(state, cid);
  if (trends) box.append(h('p.hint.small', 'Votre record « Tout ce qui flotte » : ▲ ▼ montrent où va chaque cours de vente d\'ici un mois. Une tendance, pas une promesse.'));
  box.append(h('table.table', [
    h('thead', h('tr', [h('th', 'Port'), h('th', 'Rôle'), h('th', 'Achat'), h('th', 'Vente'), h('th', 'Stock')])),
    h('tbody', rows.map((r) => h('tr', { 'data-search': searchText(r.p) }, [
      h('td', portName(r.p)),
      h('td', r.exp ? h('span.tag.good', 'exporte') : h('span.tag', 'importe')),
      h('td', r.exp ? `${money(r.buy)}` : '—'),
      h('td', [h('span', money(r.sell)), trends ? ' ' : null, trends ? marketTrendTag(state, cid, r.p, g) || h('span.tag.trend', { style: 'visibility:hidden', 'aria-hidden': 'true' }, '■') : null]), // stable : la place de la flèche reste, les prix restent alignés
      h('td.muted', r.exp ? tonnes(r.stock) : '—'),
    ]))),
  ]));
  box.append(h('p.hint', { title: `On ne peut acheter que dans les ports exportateurs. Vendre en masse fait baisser le prix local, acheter beaucoup le fait monter : la trace s'efface peu à peu, la moitié en ${Math.round(eco.TRADE_MARK.days * Math.LN2)} jours environ.` }, 'Achat dans les ports exportateurs · les gros volumes font bouger les prix.'));
  search.apply(box);
  return box;
}

// ---------- Aide ----------
// Comment jouer : l'essentiel d'abord (but, premiers pas, contrats et négoce, commandes) ; le reste replié par thème.
export function helpPanel(app) {
  const p = (t) => h('p', t);
  return {
    title: 'Comment jouer',
    body: h('div.help', [
      h('h3', 'Le but'),
      p(`Faire de votre compagnie maritime la plus riche (valeur nette : trésorerie + navires − dettes) à la fin du temps imparti, ou finir la partie plus tôt par l\'une des quatre victoires : seul maître à bord (racheter ou briser tous vos concurrents), la plus respectée (réputation parfaite), compagnie légendaire (cinq records en même temps, puis trois exploits) ou flotte fantôme (faire tomber le cap moral depuis la liste noire). En chemin, des hauts faits à décrocher, des trophées pour vos records… et des méfaits pour les autres.`),
      h('div.chips', VICTORY_KINDS.map((k) => h('button.chip', { onclick: () => app.open('victory', k) }, [VICTORY_INFO[k].icon, ' ', h('span', VICTORY_INFO[k].name)]))),
      h('h3', 'Démarrer'),
      p('1. Ouvrez le Courtier 🏗️ et achetez un premier navire d\'occasion : deux bateaux abordables vous attendent dans votre port d\'attache.'),
      p('2. Touchez votre navire (sur la carte ou dans la Flotte 🚢). Dans l\'onglet Contrats, acceptez un transport : le chargement commence et le navire partira tout seul, plein compris.'),
      p('3. Lancez le temps avec ▶. Le jeu se met en pause dès qu\'un de vos navires attend des ordres (arrivé à vide, déchargement terminé) ou qu\'un événement survient : trois coups de cloche annoncent la pause, un tic-tac le retour du temps. Dès que le dernier navire en attente a reçu ses ordres, le temps repart tout seul, à la vitesse par défaut, choisie d\'un double-clic sur ▶, ▶▶ ou ▶▶▶ (Espace aussi).'),
      p('Info-bulles : survolez un bouton, un chiffre ou une icône pour une explication. Sur téléphone ou tablette, gardez le doigt appuyé dessus.'),
      p('Ce qui compte ou demande une décision (naufrage, douane, affaires noires, banquier, crises mondiales…) s\'affiche en scène animée au milieu de l\'écran et arrête le temps. En bas de la scène, choisissez la vitesse pour repartir (❚❚ ▶ ▶▶ ▶▶▶, ou les touches 1 à 3) ; la croix (✕) la ferme en laissant le jeu en pause. Quand une fenêtre suit toujours la scène (colis livré, navire détourné, douane…), la scène se ferme seule et la fenêtre s\'ouvre. Les autres films jouent en petit sur le côté pendant que le temps continue : touchez l\'image pour l\'arrêter, encore une fois pour repartir. Menu ☰ → Scènes : « Illustrations » les coupe tous, « Événements du monde » ne garde que ceux de vos navires, et « Les petits films jouent » les remet au milieu.'),
      p('Première partie guidée : l\'écran s\'ouvre au fil du jeu, et Petruța explique chaque chose le jour où elle sert. Répondez « Oui » à « Est-ce votre première partie ? » sur l\'écran « Nouvelle partie » ; le menu ☰ permet de tout montrer, ou d\'y revenir, à tout moment.'),
      h('h3', 'Gagner de l\'argent'),
      p('Contrats : un chargeur vous paie pour transporter sa marchandise. Revenu garanti, à condition d\'arriver avant la date limite (3 % de pénalité par jour de retard).'),
      p('Négoce : achetez une cargaison dans un port exportateur et revendez-la dans un port importateur. Les estimations donnent le cours attendu à l\'arrivée, mais il peut encore bouger : c\'est le risque, et la chance, du négoce. Les appels d\'offres des villes (📣) achètent une quantité à prix fixe jusqu\'à une date, au premier arrivé : les navires concurrents en route s\'annoncent, avec leur date d\'arrivée. Pour remplir une cale, les négociants du port de chargement ou les acheteurs de la destination avancent une part de la cargaison (prudents dans les grandes places, généreux et chers dans les ports louches et sous embargo) : le prêt est remboursé à la vente, et chaque prêt remboursé améliore les conditions de ce port. Plus le prêt est court, plus ses frais sont lourds, et il compte dans le même plafond que la banque. Chaque achat, chaque vente laisse sa trace sur le prix du port pendant des semaines : variez les ports et les marchandises.'),
      p('Rien ne convient au port ? « Démarcher les chargeurs » (onglet Contrats) : vos commerciaux proposent le navire pendant un à deux jours. Les chances sont annoncées (taille du port, confiance, chargeurs fidèles, niveau du bureau, beaux parleurs à bord) ; en cas de succès, un contrat taillé pour ce navire, ou une piste dans un port proche, réservée le temps d\'y aller. Une fois par escale.'),
      h('h3', 'Commandes'),
      p('Carte : glisser pour se déplacer, pincer ou molette pour zoomer, toucher un navire ou un port pour l\'ouvrir. Clavier : Espace = pause, 1 à 3 = vitesse, Échap = fermer (rien d\'ouvert : le menu ☰), Retour arrière = panneau précédent, Tab = navire suivant qui attend vos ordres (sur la fiche d\'un navire : le navire suivant de la flotte, comme le bouton ❯ après son nom ; Maj+Tab ou ❮ avant le nom : le précédent), M = musique, A = cacher le jeu (la carte seule, sans le son) puis le retrouver tel quel.'),
      p('Ports, sur le panneau de commande à droite : choisissez des filtres (marchandise exportée ou importée, chantier, taille, terminaux, navire, statut) et les ports qui conviennent s\'allument sur la carte.'),
      p('Les navires à quai ne sont pas dessinés sur l\'eau : au bout du nom de leur port, une étiquette 🚢 par compagnie, à ses couleurs, avec leur nombre. La vôtre, plus grande, porte la pastille de ce que fait le plus pressé (! = en attente d\'ordres). Touchez une étiquette : le navire s\'ouvre, ou la liste du port s\'ils sont plusieurs.'),
      h('h3', 'Pour aller plus loin'),
      fold('aide-revenus', 'Autres revenus', [
        p('Affaires en or (★) : un chargeur pressé paie presque le double. Rien ne les annonce : vous les découvrez au port, dans l\'onglet Contrats d\'un navire qui peut arriver à temps. Si un concurrent prend celle que vous avez vue, vous le saurez.'),
        p('Équipage : il apprend en mer et gagne des points de spécialité (combattants, entretien, mécanique, contrebande, logistique, beaux parleurs, vieux briscards), à choisir dans l\'onglet Équipage du navire.'),
        p(`La Mafia : chaque ville d'un pays sous embargo (Iran, Venezuela, Russie, Corée du Nord) a son gang, qui vous donne de une à quatre étoiles : ✮1 Coursier, ✮2 Homme de confiance, ✮3 Associé, ✮4 De la famille. Deux colis discrets partis de chez lui font ✮2 ; deux services et un colis, ✮3 ; trois affaires noires, un service et un colis, ✮4. Votre port de l'ombre vous met à ✮2 d'emblée. Chaque étoile a son avantage dans sa ville : papiers réécrits moins chers (✮2), un retard pardonné (✮3), plus aucune fouille (✮4). Dès ✮2, à quai cales vides chez le gang, « Activer vos contacts » (onglet Contrats) : quelques jours d'attente, puis souvent une mission pour vous seul. Les services (✮2) : un prêt, une enveloppe à porter, une planque à quai ; peu payés, peu risqués, sans infamie. Dès ✮3, le gang propose aussi ses affaires à l'arrivée : contrefaçons, cigarettes, armes, passagers clandestins, déchets toxiques, cargaisons sous sanctions ; à ✮4, la drogue, le brut et le gaz sous sanctions, le passager de marque et la grosse affaire de l'année. Énormément payées, mais c'est un point de non-retour : chaque affaire ajoute de l'infamie, qui abaisse pour toujours le plafond de votre confiance et de votre vertu. Trouvée par la douane, une affaire coûte une étoile, sauf à ✮3, où seules vos missions vers ✮4 repartent de zéro (un colis, une mission). Prise par un rival au QG stratégique, une étoile revient plus vite : ${MAFIA.regain} missions pour ce gang, colis, service ou affaire. Laisser une affaire ne coûte rien ; la livrer en retard ne paie rien. Ce que vous livrez finit parfois dans les nouvelles. À l'inverse, après une catastrophe, des associations cherchent des navires pour l'aide d'urgence : contrats à perte, mais qui rendent de la vertu.`),
        p(`Entrepôt (fiche de votre port d\'attache) : gardez-y des marchandises, jusqu\'à ${tonnes(DEPOT.sizes[1].cap)} une fois agrandi, en attendant un meilleur cours. Il coûte chaque mois, plein ou vide.`),
        p('Ligne régulière (onglet Appareiller) : un navire à l\'équipage confirmé ou mieux, à l\'expérience au maximum, fait seul l\'aller-retour entre deux ports, avec les contrats et le négoce qu\'il y trouve. Vous reprenez la barre quand vous voulez.'),
        p('Glaces : Churchill, Nome, Sabetta et Prudhoe Bay ne sont ouverts que l\'été, et le passage du Nord-Est (raccourci entre l\'Europe et l\'Asie) aussi. Le dégel et le retour des glaces tombent chaque année dans les mêmes semaines, à quelques jours près : la fenêtre est affichée, la date exacte est annoncée quinze jours avant. Un navire pris par les glaces peut attendre le dégel (désarmé, il coûte moins) ou partir avec un brise-glace. La coque de classe glace (équipement) allonge la saison de trois semaines à chaque bout et rend le brise-glace moins cher ; certains contrats de fin de saison lui sont réservés.'),
        p('Chargeurs : chaque contrat affiche les risques à l\'encaissement (impayé, litige, retard de paiement). Livrer à l\'heure rend un chargeur fidèle : moins d\'ennuis, et ses contrats vous sont proposés en priorité. Un chargeur qui vous paie mal, vous pouvez le dénoncer (il perd la confiance du marché, vous gagnez en vertu, moitié moins à chaque nouvelle fois dans l\'année, il vous boude quatre mois) ou rester discret (certains vous en remercient). Bureau → Réputation.'),
        p('QG stratégique (Bureau) : sur la grande table, le dossier de chaque concurrent et cinq coups. Quatre visent chacun un chemin de victoire : contester un de ses records (s\'il lui en reste moins de cinq sûrs, son compte à rebours de la légende attend qu\'il refasse la preuve), semer le doute (sa confiance ou sa vertu baisse, sa tenue à 100 attend), barrer ses rachats (des points en moins au vote de sa prochaine offre), faire tomber un contact (une étoile de gang de moins, qui revient après quelques missions pour ce gang ; seulement quand il a ✮4 dans les quatre pays, une fois par pays) ; le cinquième frappe ses affaires (de l\'argent perdu sur ses navires). Ils se paient officiellement (public, votre nom dessus) ou sous la table (une rumeur, qui peut s\'ébruiter), avec une, deux ou trois sortes de ressources : argent, confiance, vertu, infamie, un honneur mis en gage (son avantage coupé six mois), une tentative de rachat, une place de navire, un navire prêté, l\'usure d\'un navire, l\'expérience d\'un équipage, la fidélité d\'un chargeur, une étoile de gang. Plus de sortes, plus fort (1x, 1,5x, 2x). Un même coup contre la même compagnie : une fois tous les six mois ; un attaquant à la fois par levier. Pour vous protéger : avocats, service de presse ou sûreté, pour un an.'),
        p(`Pour votre propre victoire (QG stratégique, sous les cinq coups) : quatre outils, un par chemin, ouverts à toutes les compagnies. Forcer une vente : prendre un navire à un concurrent, très cher, presque tout à l'équipage : ses actionnaires prennent peur, et votre prochaine offre de rachat a plus de chances. Appeler la marine : ${NAVY.cargoes} cargaisons à lui porter en ${Math.round(NAVY.days / 30)} mois, au fret d'habitude ; les pirates d'une mer, ou le gang d'un port, s'en vont pour ${Math.round(NAVY.gone / 30)} mois, et le cap moral monte de ${NAVY.order} points. Rouvrir un record : la première des deux compagnies qui refait la preuve en ${Math.round(REOPEN.days / 30)} mois le garde ; vous laissez un de vos records en gage. Coups de la famille : pour la flotte fantôme, contre ce qui fait remonter le cap moral. Appeler la marine et rouvrir un record coûtent chacun ${pctOf(OWN.share)} de la valeur de votre compagnie, une fois par an.`),
        p(`Les pirates contre la marine : avec ✮${SUPPLY.star} auprès d'un gang, un cargo ou un porte-conteneurs peut livrer armes et carburant aux pirates d'une mer au choix (onglet Contrats, « Vos contacts ») : le cap moral baisse de ${Math.abs(SUPPLY.order)} points, et les attaques y sont plus fréquentes pendant ${PIRACY.supply.days} jours. En face, tous les ${Math.round(NAVY.every / 30)} mois, la marine demande l'aide de la compagnie la mieux réputée. La dernière venue l'emporte.`),
        p(neutralRule()),
      ]),
      fold('aide-annee', 'Au fil de l\'année', [
        p('Pacte des actionnaires (Bureau → Actionnaires) : votre conseil fixe combien de navires vous pouvez avoir sans lui verser de part, et combien la banque vous prête. À la réunion de fin juin, vous choisissez une promesse pour l\'année : elle relève ces limites tout de suite. Rompue, elle les fait redescendre, et le conseil peut vendre un de vos navires.'),
        p(`Salon naval (1er janvier) : les chantiers y montrent leurs nouveautés, et vous pouvez y faire défiler jusqu\'à ${SHOW.max} navires, à quai dans le port du salon avant le jour dit. Les plus beaux l\'emportent, et la vertu suit. Ne pas y aller ne coûte rien.`),
        p('Le Trident des Sept Mers : chaque été, un conseiller lance un défi à toutes les compagnies, du 1er juin au 31 août. Le vainqueur reçoit le trident et une récompense la nuit du 15 septembre. Ne pas jouer ne coûte rien.'),
      ]),
      fold('aide-couts', 'Les coûts', [
        p('Carburant (consommation ∝ vitesse³ : ralentir économise beaucoup), équipage (selon votre pavillon), entretien, taxes portuaires et canaux, réparations. Un navire âgé consomme et coûte plus.'),
      ]),
      fold('aide-contraintes', 'Les contraintes', [
        p('Chaque port a un tirant d\'eau maximal et des terminaux (vrac, liquide, marchandises diverses, conteneurs). Chaque navire a des cales adaptées à certaines marchandises et une autonomie limitée par ses soutes.'),
        p(`Récifs de corail, dessinés sur la carte : un navire de plus de ${REEF.draft} m de tirant d\'eau en fait le tour. Abîmé, un récif devient gris ; le replanter fait monter votre vertu.`),
      ]),
      fold('aide-risques', 'Les risques', [
        p('En mer : avaries de machine, incendies, abordages, échouements, voies d\'eau, cargaisons abîmées par la tempête (les masses de nuages sur la carte ; leur force est en Beaufort). Un navire vieux ou usé en subit bien plus ; même un bon navire peut sombrer, mais il est alors assuré.'),
        p(`Assurance (Bureau → Argent) : formule complète, coque seule ou rien ; moins de prime, moins de protection. L'assurance ne couvre le navire et sa cargaison que s'il quitte le port avec au moins 40 % d'état. Les ports exigeants (Europe, Amérique du Nord, Japon, Corée, Australie, Singapour) retiennent les navires usés (sous ${WORN.below} %, ${WORN.belowOld} % après ${WORN.oldAge} ans) : amende et réparations d'office.`),
        p('Pollution : une cargaison polluante (pétrole, produits, chimie) qui se déverse lors d\'un naufrage, d\'un échouement ou d\'un abordage coûte un nettoyage, plus cher près des côtes. L\'assurance paie si le navire était en état ; sinon tout est à vos frais. Quelques ports sont sur une côte fragile (fiche du port) : une marée noire à l\'approche y coûte cher en vertu, la ville ferme alors son port aux pétroliers sans coque renforcée du pollueur, et le pays les ferme un an au pollueur dont le navire n\'était pas en état. Le départ et le contrat le disent, avec le pire cas.'),
        p('Commerce gris : l\'Iran, le Venezuela, la Russie et la Corée du Nord sont sous embargo (les sanctions contre les deux premiers sont parfois levées pour un temps). Leurs ports paient cher ce qui leur manque, bradent leur brut, et le fret y est mieux payé, mais un navire qui y commerce est marqué un an : en Europe, en Amérique du Nord, au Japon, en Corée et en Océanie, il risque une amende (plus lourde si votre pavillon applique lui-même les sanctions).'),
        p('Commerce noir : dans certains ports, des intermédiaires proposent des colis discrets, payés en liquide à la livraison. La douane de chaque escale peut les trouver : saisie, amende, immobilisation, sauf arrangement dans un port accommodant : la chance dépend du pays, du cap moral, de vos liens avec le gang de la ville et de l\'enveloppe, et le douanier s\'en souvient un an. Les cargos les cachent mieux que les pétroliers.'),
        p('Garde-côtes : près des côtes d\'Europe, d\'Amérique du Nord, du Japon, de Corée et d\'Océanie, et partout dans les Caraïbes, les garde-côtes contrôlent les navires suspects. Seul un colis caché à bord vous expose : filer (la vitesse et un transpondeur discret aident), puis espérer que la fouille ne trouve rien (cachettes, équipage). Ils ne se laissent pas acheter.'),
        p('Pirates : là où la mer noircit sous un pavillon noir (golfe d\'Aden, golfe de Guinée, Malacca, mer de Sulu, côtes du Venezuela), un navire peut être attaqué. Le combat se joue en trois phases : approche (la vitesse et les vigies aident), abordage (barbelés, lances à eau, équipage), combat à bord (gardes armés). Abordé, un navire sans « Protection anti-pirates » (équipement) est détourné : rançon à payer ou à négocier. Le départ indique le risque et vos chances.'),
        p('Votre équipage évalue les dangers : un équipage de base donne un avis général, un équipage confirmé des fourchettes, un équipage chevronné des chiffres précis voyage par voyage. Les meilleurs équipages coûtent plus cher mais provoquent moins d\'incidents. Choisissez-le à l\'escale.'),
        p('Le marché du fret suit des cycles : des années fastes, puis des années maigres où désarmer un navire (à l\'escale) coûte moins cher que de le faire travailler à perte. Aussi : grèves, fermeture du canal de Suez, sécheresse à Panama, chocs pétroliers… En vigueur : en pastilles dans la barre du haut ; le reste dans Le Perroquet bourré 📰, le journal.'),
      ]),
      fold('aide-reputation', 'Réputation : ★, 🤝 et 💚', [
        p('En haut à gauche, à droite de votre trésorerie, trois chiffres. Chacun répond à une question.'),
        p('🤝 La confiance : peut-on compter sur vous ? C\'est elle qui fait tourner vos affaires : contrats premium, exigences des chargeurs, litiges, taux et plafond de la banque, prêts sur cargaison, démarchage. Elle monte quand vous livrez à l\'heure et tenez parole.'),
        p('💚 La vertu : que dit la presse de vous ? Votre image, qui compte pour la victoire « La plus respectée », pour quelques chargeurs soucieux de leur image et dans quelques ports (moins d\'inspections). Elle monte avec l\'aide d\'urgence, les marchandises utiles et une conduite propre ; elle baisse avec le pétrole, les marées noires, la contrebande et les coups bas.'),
        p('★ La réputation : la plus basse des deux (celle qui la retient s\'affiche en rouge). Elle mène à la victoire « La plus respectée », et dès 60 chaque chargeur paie un peu plus, davantage à 70, 80 et 90. Elle retient aussi vos actionnaires face à une offre de rachat. Trop basse, elle coûte cher au négoce honnête : vos acheteurs paient moins. Touchez-la pour le détail au Bureau ; chaque mois, un court bilan dit ce qui a fait bouger vos notes.'),
        h('button.btn.small', { onclick: () => app.open('office', null, 'reputation') }, 'Comprendre la réputation, avec vos chiffres'),
      ]),
      fold('aide-banque', 'La banque', [
        p('Empruntez au Bureau 💼 pour grandir plus vite, mais un découvert trop profond entraîne la saisie d\'un navire. Plus votre confiance 🤝 est haute, plus le crédit est large et bon marché.'),
      ]),
    ]),
  };
}

export const PANELS = {
  fleet: fleetPanel, port: portPanel, broker: brokerPanel, office: officePanel,
  markets: marketsPanel, ports: portSearchPanel, news: newspaperPanel, help: helpPanel, alerts: alertsPanel, victory: victoryPanel,
  advisor: advisorPanel, looks: looksPanel,
};

// Ordres permanents dans la liste de la flotte : ↻ ligne régulière, 🧭 capitaine à la barre (📣 s'il vous appelle).
function ordersBadge(s) {
  if (!s.orders) return null;
  const line = s.orders.kind === 'line';
  return h('span.tag.orders-tag', { title: s.orders.calling ? `Il vous appelle : ${s.orders.calling}.` : line ? 'Ligne régulière' : 'Capitaine à la barre' },
    `${s.orders.calling ? '📣 ' : ''}${line ? '↻' : '🧭'}`);
}
