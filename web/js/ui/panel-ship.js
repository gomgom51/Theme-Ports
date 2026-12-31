// Fiche d'un navire : ce qui s'ouvre d'un clic sur un navire. Ici, l'assemblage seul : le titre, les onglets selon ce qu'il fait (au port,
// en mer, occupé, désarmé, sous ordres). Chaque morceau a son fichier :
//   panel-ship-head.js       le haut, commun à tous les onglets (image, jauges, lignes courtes)
//   panel-ship-contracts.js  Contrats        panel-ship-sail.js   Appareiller et Voyage
//   panel-ship-trade.js      Négoce          panel-ship-yard.js   Chantier, Navire, En cours, Désarmé
//   panel-ship-crew.js       Équipage        orders.js            Ordres (sous un capitaine ou une ligne)
//   shady.js                 Offres discrètes  depot.js           Entrepôt (à quai là où est le vôtre)
//   panel-ship-kit.js        ce que ces onglets partagent ; panel-ship-tags.js : les étiquettes d'un contrat
import * as act from '../sim/actions.js';
import * as crew from '../sim/crew.js';
import { portName, shipById, shipsOf } from '../sim/core.js';
import { onOrders } from '../sim/orders.js';
import { EQUIPMENT } from '../data/equipment.js';
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { typePick } from './cargolist.js';
import { depotTabDef } from './depot.js';
import { h, promptBox } from './dom.js';
import { nameRefused, shipNamed } from './eggs.js';
import { gearMini } from './gear.js';
import { ordersTab } from './orders.js';
import { contractsTab } from './panel-ship-contracts.js';
import { crewSkillsTab } from './panel-ship-crew.js';
import { shipHead } from './panel-ship-head.js';
import { shipWhere } from './panel-ship-kit.js';
import { departTab, voyageTab } from './panel-ship-sail.js';
import { tradeTab } from './panel-ship-trade.js';
import { busyTab, laidUpTab, shipDetails, shipPage, yardTab } from './panel-ship-yard.js';
import { embargoStamp, hasOffersTab, offersTab } from './shady.js';
import { stampBeingCut } from './torchcut.js';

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

// Où il est, après sa compagnie (choix du propriétaire, 2026-12-29 : « beside the ship's name »).
const whereBits = (ship) => { const w = shipWhere(ship); return w ? [' · ', h('span', w)] : []; };

export function shipPanel(app, id, tab) {
  const { state, ctx } = app;
  const ship = shipById(state, id);
  if (!ship) return { title: 'Navire disparu', body: h('p.muted', 'Ce navire n\'existe plus.') };
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const mine = ship.owner === app.ui.activeCompany;

  const header = shipHead(app, ship, tab);
  const titleStamp = stampBeingCut(ship) || embargoStamp(state, ship); // navire marqué par un embargo : tampon à côté du nom
  const { titlePrev, titleNext } = shipFlipBtns(app, ship); // ❮ avant le nom, ❯ après le nom (et le tampon)
  if (!mine) {
    return {
      title: shipTitle(app, ship), titleStamp, titlePrev, titleNext, subtitle: [typePick(state, 'span', T.name, ship.type, { gen: ship.gen || 0, key: `h${ship.id}` }), ` — ${company.name}`, ...whereBits(ship)], color: company.color,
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
      depotTabDef(app, ship),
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
    subtitle: [typePick(state, 'span', T.name, ship.type, { gen: ship.gen || 0, key: `h${ship.id}` }), ` — ${company.name}`, ...whereBits(ship)],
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
