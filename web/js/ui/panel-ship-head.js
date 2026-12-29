// Haut de la fiche d'un navire, commun à tous ses onglets : l'image vivante, l'état et la cuve à côté d'elle, une ligne (ce qu'il a à
// bord, l'informateur du port, le point d'équipage à placer), puis sa route et ce qui menace seulement (choix du propriétaire, ligne par
// ligne, 2026-12-29). Où il est se lit à côté de son nom (panel-ship.js).
import * as eco from '../sim/economy.js';
import * as crew from '../sim/crew.js';
import { repairAdvice } from '../sim/advice.js';
import { portName } from '../sim/core.js';
import { escortText, forecastText, iceClass } from '../sim/ice.js';
import { certFine, certOdds } from '../sim/incidents.js';
import { onOrders } from '../sim/orders.js';
import { refitDue, surveyDaysLeft, surveyEstimate, surveyQuote, surveyStage } from '../sim/survey.js';
import { rangeDays, tankOf } from '../sim/tech.js';
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../data/ships.js';
import { TRIDENT } from '../data/trident.js';
import { shipChallenge } from './challenge.js';
import { darkLines } from './dark.js';
import { date, h, money, num, num1, pct, pctOf, tips } from './dom.js';
import { boxLine } from './farport.js';
import { fuelCaption, fuelTitle, gaugeInfo, hullBarEl, hullTitle, qtyText, tankEl } from './gauge.js';
import { livingBerth, livingDock, livingSea } from './living.js';
import { defectWords, openLogbook, speedLossEl } from './logbook.js';
import { ordersRow } from './orders.js';
import { shipRoute, shipStatusText, shipWhere, STATUS_ICON } from './panel-ship-kit.js';
import { portServicesLink } from './plots.js';
import { openPump } from './pump.js';
import { portRiskEl, riskLines } from './risk.js';
import { offersLink, shadyLines } from './shady.js';
import { artForShip } from './shipart.js';
import { SHIP_ART } from './shipshapes.js';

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

// Des points d'équipage à attribuer : un rappel sur les autres onglets, jusqu'à ce qu'ils le soient (demande du propriétaire,
// 2026-12-25 : « so players dont forget to give them ») ; une pastille courte depuis le 2026-12-29 (« doesnt need to take a full line »).
function crewDue(app, ship) {
  const free = crew.pointsFree(ship);
  return free ? h('button.crew-due', { type: 'button', title: 'Votre équipage a appris en mer : choisissez sa spécialité.', onclick: () => app.open('ship', ship.id, 'equipage') }, [h('span', '🧔'), h('b', free === 1 ? '1 point d\'équipage' : `${free} points d'équipage`)]) : null;
}

// L'état, à côté de l'image : le pourcentage, la barre, puis seulement la vitesse perdue et le risque au port (« the speed nerf only […]
// and when there's a risk going in a port ») ; les seuils et les autres effets au survol, le carnet d'avaries au clic. « Réparer » là où
// il y a un chantier.
function hullTile(app, ship, G, mine) {
  const { state, ctx } = app, title = tips([hullTitle(state, ship, G), ...defectWords(ship), mine ? 'Cliquez : le carnet d\'avaries.' : null]);
  const yard = mine && ship.status === 'port' && !ship.busyWhat && !ship.seized && PORTS[ship.port]?.repair && ship.defects?.length;
  return h('div.stat.g-hull', { class: mine ? 'g-click' : null, title,
    onclick: mine ? () => openLogbook(app, ship, repairAdvice(state, ctx, ship, ship.plan?.to || app.form.dest?.[ship.id] || null)) : null },
  [h('div.g-top', [h('span.stat-label', 'État'), h('span.stat-value', pct(ship.condition))]), hullBarEl(ship, G), speedLossEl(ship), portRiskEl(state, ship), yard ? h('button.btn.small.g-fill', 'Réparer') : null]);
}
// Le carburant, à côté de l'image : ce qu'il a et ce que porte la cuve (« That's it »), et ce qui manque pour l'étape (règle n° 1).
function fuelTile(app, ship, G, mine) {
  const { state, ctx } = app, T = SHIP_TYPES[ship.type], quay = mine && ship.status === 'port';
  if (T.sail) return h('div.stat.g-fuel', { title: fuelTitle(state, ctx, ship, G) }, [h('span.stat-label', 'Vent'), h('div.g-tankrow', [tankEl(ship, G), h('div.g-tankinfo', [h('span.stat-value', G.to ? `${num1(G.speed)} nœuds` : `${num(TRIDENT.race.bad)} à ${num(TRIDENT.race.good)} nœuds`), h('span.muted.small', 'aucun carburant')])])]);
  return h('div.stat.g-fuel', { class: quay ? 'g-click' : null, title: quay ? `${fuelTitle(state, ctx, ship, G)} Cliquez : la pompe.` : fuelTitle(state, ctx, ship, G), onclick: quay ? () => openPump(app, ship) : null }, [
    h('div.g-tankrow', [tankEl(ship, G, { w: 28, h: 58 }), h('div.g-tankinfo', [h('span.stat-label', G.electric ? 'Batterie' : 'Carburant'),
      h('span.stat-value', qtyText(G, ship.fuel)),
      G.electric ? h('span.muted.small', { title: `Autonomie : ${num(rangeDays(ship))} jours de mer à la vitesse de service.` }, `sur ${num(rangeDays(ship))} j`) : h('span.muted.small', `sur ${num(T.tank)} t`),
      G.need > ship.fuel && !G.topUp ? fuelCaption(state, ship, G) : null])]),
    // Au port, réservoir entamé : le bouton le dit (la case entière ouvre la pompe ; l'onglet Escale est parti, 2026-12-22).
    quay && ship.fuel < tankOf(ship) * 0.95 ? h('button.btn.small.g-fill', G.electric ? 'Recharger' : 'Faire le plein') : null]);
}

// En-tête commun à tous les onglets : l'image, l'état et le carburant, puis des lignes courtes, et le point d'équipage à placer.
// La fiche complète (radar, points forts, chiffres) vit sur l'onglet Navire (shipDetails).
export function shipHead(app, ship, tab) {
  const { state, ctx } = app;
  const T = SHIP_TYPES[ship.type];
  const mine = ship.owner === app.ui.activeCompany;

  const at = ship.status === 'sea' ? ship.voyage.to : null;
  // Jauges (ui/gauge.js) : barre de coque marquée aux seuils, cuve graduée avec le besoin de l'étape ; le détail au survol.
  const G = gaugeInfo(state, ctx, ship);
  // Où il est : à côté de son nom (choix du propriétaire, 2026-12-29) ; ce qu'il fait d'autre (chargement, glaces, rançon…) garde sa
  // pastille bleue sur la rangée de la cargaison.
  const status = shipWhere(ship) ? null : h('span.status-line.status-pill', [STATUS_ICON[ship.status] + ' ', shipStatusText(state, ctx, ship)]);
  // L'image vit (ui/living.js) : la côte, le temps et l'heure du voyage en mer, le quai de son port à l'escale, la cale sèche
  // sur l'onglet Chantier là où il y en a un (choix du propriétaire, 2026-12-23). Sans animations, le dessin fixe : la vue de
  // l'avant sur l'onglet Chantier. Un navire désarmé garde toujours cette vue.
  const laidUp = ship.status === 'laidup', bowTab = tab === 'chantier' || laidUp, artTitle = `${T.name} — ${SHIP_ART[ship.type].L} m`;
  const inDock = tab === 'chantier' && ship.status === 'port' && PORTS[ship.port]?.repair;
  const live = laidUp ? null : (ship.status === 'sea' ? livingSea : inDock ? livingDock : livingBerth)(app, ship, artTitle);
  const glance = h('div.ship-glance', [
    live ? h('div.ship-hero-art', [live]) : h('div.ship-hero-art', { html: artForShip(state, ship, { slot: 'hero', ...(bowTab ? { view: 'bow' } : {}) }), title: artTitle }),
    // Un clic sur l'état ouvre le carnet d'avaries, sur la cuve la pompe (au port) : choix du propriétaire, 2026-12-19. À côté de l'image,
    // avec leurs boutons (sa demande, 2026-12-29 : passés dessous dans la v0.104).
    h('div.ship-gauges', [hullTile(app, ship, G, mine), fuelTile(app, ship, G, mine)]),
  ]);
  // Onglet Chantier (choix du propriétaire 2026-12-13) : l'image et les jauges seules, ni l'état du navire, ni
  // l'informateur, ni la cargaison, ni l'assurance : le chantier a sa propre carte juste en dessous.
  const yardOpen = mine && tab === 'chantier' && ship.status !== 'laidup';
  const header = yardOpen ? h('div.ship-head', [glance]) : h('div.ship-head', [
    glance,
    // Une ligne : ce qu'il fait, sa cargaison, l'informateur du port (un clic mène à sa fiche), les offres discrètes (leur onglet), le point
    // d'équipage ; dessous, les ordres permanents (joueur à la barre, ligne régulière, capitaine à la barre).
    // Navire d'un rival ou désarmé : pas de rangée d'ordres, l'état seul.
    (mine && ordersRow(app, ship, status, [portServicesLink(app, ship), !ship.busyWhat && !onOrders(ship) ? offersLink(app, ship) : null, tab !== 'equipage' ? crewDue(app, ship) : null])) || (status ? h('div.chips.orders-row', [status]) : null),
    shipRoute(state, ctx, ship), // destination et dates bien en vue
    boxLine(app, ship), // ui/farport.js
    shipChallenge(app, ship), // le défi de l'été (ui/challenge.js) : un drapeau à planter, un port à fouiller, le tour du monde
    mine ? boxOf([...riskLines(state, ship, { route: at != null ? ctx.shipRoute(ship) : null, short: true }), ...shadyLines(state, ship, at, { short: true }),
      ship.contraband ? h('div.risk-line', { title: `Colis discret à bord pour ${portName(ship.contraband.to)} : ${money(ship.contraband.pay)} à la livraison, avant le ${date(ship.contraband.deadline, true)}.` }, `📦 Colis pour ${portName(ship.contraband.to)} · ${money(ship.contraband.pay)} · avant le ${date(ship.contraband.deadline, true)}`) : null,
      ...darkLines(state, ship, at, { short: true }),
      ...surveyLines(state, ship),
      ship.iced && ship.status !== 'sea' ? h('div.risk-line.warn-text', { title: `Pris par les glaces à ${portName(ship.port)} (${forecastText(state, ship.port, ship)}) : pour partir avant, un brise-glace coûte ${escortText(ship, state)}${iceClass(ship) ? ' (classe glace)' : ''}. Sinon, le désarmer pour l'hiver réduit les frais.` }, `🧊 Pris par les glaces · brise-glace ${escortText(ship, state)}`) : null]) : null,
  ]);
  return header;
}
// Les lignes de risque, seulement quand il y en a une.
const boxOf = (lines) => { const all = lines.flat().filter(Boolean); return all.length ? h('div.risk-box.oneliners', all) : null; };
