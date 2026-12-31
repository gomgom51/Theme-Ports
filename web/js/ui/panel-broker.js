// Panneau Courtier, onglet Occasion : les annonces, les premiers navires conseillés, l'alerte du courtier. L'onglet Neuf est
// dans ui/panel-orders.js, l'achat (prix, prêt, grande fiche) dans ui/shipbuy.js.
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import { BROKER_ALERTS_MAX, addBrokerAlert, matchesAlert, removeBrokerAlert } from '../sim/brokeralerts.js';
import { creditRoom, firstSurveyDue, portName } from '../sim/core.js';
import { listingDefects } from '../sim/defects.js';
import { startPort } from '../sim/home.js';
import { refitDue, surveyEstimate } from '../sim/survey.js';
import { PORTS } from '../data/ports.js';
import { SHIP_CATEGORIES, SHIP_TYPES } from '../data/ships.js';
import { alertLabel, alertPicker } from './alertmenu.js';
import { BOTTLE } from './bottlepx.js';
import { BROKER, brokerDesk, brokerLine, brokerTaste } from './broker.js';
import { typePick } from './cargolist.js';
import { crewOnBuying } from './crewnext.js';
import { date, h, money, num, payText, pct, tips, tonnes } from './dom.js';
import { adviceRibbon, adviseShips } from './firstgame.js';
import { fleetTags } from './fleetcost.js';
import { listingLogbook, listingRepairs, listingWear } from './logbook.js';
import { LOGO_IDS } from './logos.js';
import { freightLine } from './panel-markets.js';
import { newTab } from './panel-orders.js';
import { listingRisk } from './risk.js';
import { shipMarkup } from './shipart.js';
import { compareSets, inspectShip, purchase, shortLock, typeSpecs } from './shipbuy.js';
import { SHIP_ROLES, SINGLE_HULL } from './shiproles.js';
import { but, pro, reasonsEl, risk } from './tile.js';

const LIVERIES = ['#5d6b75', '#7a5c3e', '#3f5e4a', '#6b4f6b', '#4a5f7a', '#8a6d2f'];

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

// Alertes du courtier : un modèle ou toute une catégorie (menu ui/alertmenu.js), un prix maximum facultatif (en M$) ; la
// liste des alertes en dessous. forSale : les annonces ouvertes à la compagnie (usedTab).
function brokerAlertBox(app, forSale) {
  const { state } = app;
  const company = app.company();
  const pick = SHIP_TYPES[app.form.alertPick] || SHIP_CATEGORIES[app.form.alertPick] ? app.form.alertPick : Object.keys(SHIP_TYPES)[0];
  const create = () => {
    const max = parseFloat(String(app.form.alertMax || '').replace(',', '.')) * 1e6;
    const r = app.act(() => addBrokerAlert(state, company.id, pick, max));
    if (r?.ok) app.form.alertMax = '';
  };
  const full = company.brokerAlerts.length >= BROKER_ALERTS_MAX;
  // Le formulaire s'ouvre au bouton « 🔔 Alerte » ; les alertes posées restent visibles.
  if (!app.form.alertOpen && !company.brokerAlerts.length) return null;
  return h('div.broker-alerts', [
    app.form.alertOpen ? h('div.broker-alert-form', [
      h('span.ba-title', '🔔 Alerte courtier'),
      ...alertPicker(app, pick, forSale),
      h('input.input.ba-max', { type: 'text', inputmode: 'decimal', placeholder: 'Prix max. en M$ (facultatif)', 'aria-label': 'Prix maximum en M$ (facultatif)', value: app.form.alertMax || '', 'data-focus-key': 'alertMax', oninput: (e) => { app.form.alertMax = e.target.value; } }),
      h('button.btn.small', { disabled: full, title: full ? `${BROKER_ALERTS_MAX} alertes au plus` : SHIP_TYPES[pick] ? 'Le courtier vous prévient dès qu\'un navire de ce modèle est à vendre' : 'Le courtier vous prévient dès qu\'un navire de cette catégorie est à vendre', onclick: create }, 'Créer l\'alerte'),
    ]) : null,
    company.brokerAlerts.length ? h('div.ba-list', company.brokerAlerts.map((a, i) => {
      const found = forSale.filter((l) => matchesAlert(a, l)).length;
      return h('span.ba-chip', [
        h('b', alertLabel(a.cat || a.type)), a.max ? h('span.muted', ` · ${money(a.max)} max.`) : null,
        found ? h('span.tag.good', `${found} à vendre`) : h('span.muted', ' · en veille'),
        h('button.ba-del', { 'aria-label': 'Supprimer l\'alerte', title: 'Supprimer l\'alerte', onclick: () => app.act(() => removeBrokerAlert(state, company.id, i)) }, '✕'),
      ]);
    })) : null,
  ]);
}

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
// craindre (règle n° 1 : un risque n'est jamais écarté, même s'il fait une ligne de plus). Les réparations : sous le prix, « remis en état ».
function listingReasons(app, l, look) {
  const { state } = app, R = SHIP_ROLES[l.type], V = listingVisit(state, l), danger = listingRisk(state, look);
  const due = date(V.fake.surveyDue, true), fee = money(surveyEstimate(state, V.fake).cost);
  return [
    pro(R.pros[0]), but(R.cons[0]),
    V.soon ? risk('📋', V.refit ? `Grande refonte avant le ${due} : ≈ ${fee}` : `Inspection au chantier avant le ${due} : ≈ ${fee}`, 'Inspection au chantier en retard : les chargeurs refusent le navire.') : null,
    danger.insured ? danger.level >= 2 ? risk('⚠', `Risque d'incident ${danger.label}`, 'Avis de l\'expert maritime. Le réparer le fait baisser.') : null
      : risk('⚠', 'Trop usé pour être assuré : réparez-le d\'abord', 'Sans assurance, un naufrage ne serait pas remboursé.'),
    SHIP_TYPES[l.type].singleHull ? risk('⚠', 'Simple coque : amendes dans les ports exigeants', SINGLE_HULL) : null,
  ];
}

const wearText = (W) => (W.serious > 1 ? `Réparations à prévoir, dont ${W.serious} graves : ≈ ${money(W.cost)}` : W.serious ? `Réparations à prévoir, dont ${W.serious} grave : ≈ ${money(W.cost)}` : `Réparations à prévoir : ≈ ${money(W.cost)}`);

function usedTab(app) {
  const { state, ctx } = app;
  const company = app.company();
  // Les annonces de départ d'un rival lui restent réservées un mois (actions.listingOpen).
  const alerted = (l) => company.brokerAlerts.some((a) => matchesAlert(a, l));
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
      // Une ligne : ce que vous pouvez dépenser, le pacte (choix du propriétaire, 2026-12-29).
      h('div.chips.broker-means', [h('span', { title: tips([`Trésorerie : ${money(company.cash)} · crédit disponible : ${money(room)}.`, 'Un navire d\'occasion vous attend dans le port où il est à vendre.', `Indice des prix des navires : ${num(state.market.shipIndex * 100)} (100 = prix habituel)`]) },
        [h('span', 'Vous pouvez dépenser'), ' ', h('b', money(Math.max(0, company.cash) + room))]), ...fleetTags(state, company.id)]),
      h('div.chips.broker-bar', [
        filter(false, 'Abordables', within.length), filter(true, 'Tous', list.length),
        h('button.chip.ba-open', { class: app.form.alertOpen ? 'active' : '', title: 'Le courtier vous prévient dès qu\'un navire du modèle ou de la catégorie choisis est à vendre', onclick: () => { app.form.alertOpen = !app.form.alertOpen; app.refresh(); } }, '🔔 Alerte'),
      ]),
    ]),
    brokerAlertBox(app, list),
    h('div.list', shown.map((l) => {
      const T = SHIP_TYPES[l.type];
      // Livrée de l'ancien propriétaire.
      const look = { typeId: l.type, condition: l.condition, age: l.age, name: l.name, color: LIVERIES[l.id % LIVERIES.length], logo: LOGO_IDS[l.id % LOGO_IDS.length], seed: l.id + l.name, gen: l.gen || 0, look: l.look, opts: [] };
      const p = purchase(app, l.price);
      const resale = eco.resaleAt(state, l.type, { age: l.age, condition: l.condition, gen: l.gen || 0 });
      const mine = act.reservedFor(state, l) === company.id, wear = listingWear(state, l);
      // La note de dégustation d'Augustin (ui/broker.js), tirée de ce que la carte montre : dans la grande fiche, au premier clic (« should
      // still be visible when having the full ship on screen […] I personally read it more than the rest », le propriétaire, 2026-12-29).
      const taste = brokerTaste(l, listingVisit(state, l), listingRisk(state, look).level, tasted);
      const buy = async () => {
        looked(state, company, l);
        const pick = { bench: false }; // l'équipage qui attend, laissé à terre (ui/crewnext.js)
        const v = await inspectShip({ ...look, ship: l.gen ? { type: l.type, gen: l.gen, opts: [] } : null, compare: compareSets(app, l.type, true), subtitle: `À vendre à ${portName(l.port)} pour ${money(l.price)} (revente ${money(resale)}). Il vous attend dans ce port.`, extra: h('div', [h('div.bk-note', [h('b', BROKER.name), taste.cloneNode(true)]), listingSurvey(state, l), listingLogbook(state, l), crewOnBuying(state, company, l.type, pick)]), note: p.note?.cloneNode(true), buy: p.ok ? { label: p.dialogLabel } : null });
        if (v !== 'buy') return;
        const r = app.act(() => app.withRng((rng) => act.buyUsedShip(state, ctx, rng, company.id, l.id, { loan: p.loan, bench: pick.bench })), { sound: 'pay' });
        if (r?.ok) { app.open('ship', r.ship.id); app.focusShip(r.ship.id, { quiet: true }); app.boughtShip?.(r.ship); }
      };
      return h(`div.card.with-art.listing-${l.id}`, { class: p.ok ? '' : 'disabled' }, [
        h('button.card-art', { title: 'Inspecter le navire', 'aria-label': `Inspecter le ${l.name}`, onclick: buy, html: shipMarkup(l.type, { ...look, slot: 'card', room: BOTTLE }) }),
        h('div.card-main', [
          h('div.card-title', [alerted(l) ? h('span.tag.good', '🔔 votre alerte') : null, h('span.nm', l.name), typePick(state, 'span.tag', T.name, l.type, { gen: l.gen || 0, key: `l${l.id}` }), l.gen ? h('span.tag', `génération ${l.gen}`) : null, mine ? h('span.tag.good', `réservé pour vous · ${Math.ceil((l.forUntil - state.t) / 24)} j`) : null]),
          reasonsEl(listingReasons(app, l, look), 3),
          h('div.card-facts', { title: typeSpecs(T, l.gen ? { type: l.type, gen: l.gen, opts: [] } : null) }, [`${num(Math.round(l.age))} ans · état ${pct(l.condition)} · ${tonnes(T.dwt)} · à ${portName(l.port)}`, l.port === company.homePort ? ' ' : null, l.port === company.homePort ? h('span.tag.good', 'votre port') : null]),
          freightLine(state, T),
          p.ok ? p.why : null,
          p.ok ? null : shortLock(app, l.price),
        ]),
        h('div.card-side', [
          h('div.price', { title: `Revente aujourd'hui : ${money(resale)}` }, money(l.price)),
          wear.cost > 0 ? h('div.keep', { title: tips(['Le prix, plus les réparations à prévoir.', wearText(wear), 'Le carnet d\'avaries passe avec le navire : la liste dans la fenêtre d\'inspection. Prix : tout réparer dans un grand chantier, aux cours d\'aujourd\'hui.']) }, [h('span', 'remis en état ≈'), ' ', h('b', money(l.price + wear.cost))]) : null,
          h('button.btn.pay.small', { 'data-guide': 'buy', disabled: !p.ok, onclick: buy }, payText(p.label)),
        ]),
      ]);
    })),
  ]);
}
