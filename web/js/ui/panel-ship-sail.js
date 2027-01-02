// Fiche d'un navire, onglets Appareiller (la destination, la vitesse, le coût du voyage) et Voyage (en mer).
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import * as crew from '../sim/crew.js';
import * as O from '../sim/orders.js';
import { fuelAdvice } from '../sim/advice.js';
import { ABANDON, abandonFee } from '../sim/clients.js';
import { CANAL_NAMES } from '../sim/context.js';
import { contractById, hasCargo, portName, shipById, slowGain, slowMiles } from '../sim/core.js';
import { grudgeAt, vendettaOf } from '../sim/dark.js';
import { holdingDefects } from '../sim/defects.js';
import { weatherAt } from '../sim/events.js';
import { farOpen } from '../sim/far.js';
import { familyBlocked } from '../sim/home.js';
import { HURRICANE, portStormOf, skipOf, stormThe } from '../sim/hurricanes.js';
import { iceRisk, isSeasonal } from '../sim/ice.js';
import { holdSerious, inspectionThreshold } from '../sim/incidents.js';
import { orderK } from '../sim/order.js';
import { onOrders } from '../sim/orders.js';
import { piracyNow } from '../sim/piracy.js';
import { pointAlong } from '../sim/routing.js';
import { isEmbargoed } from '../sim/shady.js';
import { canCharge, isElectric, realKnots, tankOf, techBurn } from '../sim/tech.js';
import { buysHere, lotRoom, lotSeen } from '../sim/trade.js';
import { feedsGranary } from '../sim/trident/grainprice.js';
import { CLIENTS } from '../data/clients.js';
import { GOODS } from '../data/goods.js';
import { say } from '../data/guest.js';
import { MAP_IDS, PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { ELECTRIC } from '../data/tech.js';
import { departSpots } from './aim.js';
import { wreckTick } from './deadship.js';
import { darkLines, vendettaAsk } from './dark.js';
import { date, days, dialog, duration, h, money, num, num1, numMax1, pct, pctOf, searchBox, tips, tonnes } from './dom.js';
import { sailAsk } from './eggs.js';
import { flagEl } from './flags.js';
import { flagOf, routeLine } from './fleetrow.js';
import { defectLoss, sailWords } from './gauge.js';
import { hurricaneWindow, portStormTag, portStormText, stormPill } from './hurricane.js';
import { destPayInfo, fuelTipLine } from './intel.js';
import { partnerTag } from './mafia.js';
import { lineTick, lineWanted, startLine } from './orders.js';
import { stat } from './panel-kit.js';
import { factIcon } from './tile.js';
import { defectLossLine, dueAt, ecoHint, EMBARGO_TAG, iceLines, moveCostLine, pressRoute, sailTags, slowButton, speedControl, speedRow, tripEstimate } from './panel-ship-kit.js';
import { tradeAtSea } from './panel-ship-trade.js';
import { patrolLine, piracyLine } from './piracy.js';
import { searchText } from './portsearch.js';
import { reefDetour } from './reefs.js';
import { isStrict, riskLines } from './risk.js';
import { routeChip } from './route.js';
import { shadyLines } from './shady.js';
import { fuelLoan } from './shipbuy.js';
import { stopFromMap } from './stoprow.js';
import { errandTick, grainCity, grainCityLine, voteCity } from './summerkit.js';
import { briefWarning } from './summersea.js';
import { viktorBlock } from './viktorcall.js';
import { watersLabel } from './waters.js';

// ---------- Appareiller ----------
let destClick = null; // position du dernier clic dans la liste des destinations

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
export function departTab(app, ship) {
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
  const speedRow = speedControl(app, ship, speed, dest ? destNm : 0);
  // Avec une ville choisie dans la liste, la vitesse passe dans la carte du départ (elle change sa durée et ses risques).
  const inList = !!dest && !contract;
  if (!inList) box.append(speedRow);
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
    // Ni la caisse ni le crédit ne paient ce carburant (ou plus loin que les soutes à cette allure) : l'allure qui passe, en un bouton. Occupé, il
    // ne part que plus tard : la caisse peut se remplir d'ici là.
    const purse = Math.max(0, act.fuelPurse(state, company)), broke = !est.error && autoRefuel && act.fuelTooDear(state, ship, est.needFuel);
    const slow = broke || (est.error && est.needFuel != null) ? act.topSpeed(state, ctx, ship, dest, speed, true) : null;
    const charge = (t) => pctOf(t / tankOf(ship)); // batterie d'un navire électrique
    sailCard = h('div.card.highlight.sail-card', { 'data-search': inList ? searchText(dest) : null }, [
      h('div.card-main', [
        h('div.card-title', [h('span', `Cap sur ${portName(dest)}`), grainCity(state, ship, dest), voteCity(state, ship, dest)]),
        est.error ? null : routeChip(dest, { eta: est.eta, deadline: contract?.deadline ?? null, late: !!contract && est.eta > contract.deadline }),
        inList ? speedRow : null,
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
        est.error || !autoRefuel ? null : fuelLoan(state, company, toBuy * fuelPrice), // ce que le crédit en paiera, dit avant le départ (règle n° 1)
        broke ? h('div.card-why', slow != null ? `Caisse et crédit (${money(purse)}) ne paient pas ce carburant : ralentissez à ${num1(slow)} nœuds, il en brûlera moins.`
          : ship.cargo && !contract ? `Caisse et crédit (${money(purse)}) ne paient pas ce carburant, même au plus lent : revendez la cargaison ici (Négoce).` : `Caisse et crédit (${money(purse)}) ne paient pas ce carburant, même au plus lent : attendez un paiement, ou vendez un navire.`) : null,
        est.error ? null : h('div.risk-box.compact', [reefDetour(state, ctx, ship, dest), ...darkLines(state, ship, dest), ...iceLines(state, ship, dest, est), ...riskLines(state, ship, { seaDays: est.seaDays, to: dest, route: est.route }).slice(ship.condition >= 40 ? 1 : 0), piracyLine(ship, est.route, speed, state.companies[ship.owner], orderK(state, 'pirates'), piracyNow(state, ship), app), patrolLine(ship, est.route, speed), ...shadyLines(state, ship, dest, { general: false }), portStormText(state, dest) ? h('div.risk-line.warn', portStormText(state, dest)) : null]),
        est.error || onOrders(ship) ? null : viktorBlock(app, ship, dest, { route: est.route, speed, seaDays: est.seaDays }), // ce que Viktor Grom sait de ce voyage (ui/viktorcall.js)
        T.sail ? null : h('label.check', [
          h('input', { type: 'checkbox', checked: autoRefuel, onchange: (e) => { app.form.autoRefuel[ship.id] = e.target.checked; app.refresh(); } }), // redessiné : la case décide si « Appareiller » attend la caisse
          ' Faire le plein automatiquement si nécessaire',
        ]),
        est.error ? null : lotTick(app, ship, dest, est.eta),
        est.error || ship.plan ? null : errandTick(app, ship, dest), // un drapeau, une voix, une fouille à l'arrivée (ui/summerkit.js)
        est.error ? null : grainCityLine(app, ship, dest, est.eta), // du grain acheté, vers un port du grenier vide
        ship.plan ? null : departSpots(app, ship, dest, speed), // un appel au secours, des baleines : un point en mer sur le chemin (ui/aim.js)
        ship.plan ? null : wreckTick(app, ship, dest, speed), // plonger sur une épave choisie sur la carte (ui/deadship.js)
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
  if (ship.cargo && !contract) { keep(open.filter((r) => buysHere(state, r.p, ship.cargo.good)), DEST_SHORT.buys); keep(open.filter((r) => feedsGranary(state, r.p, ship.cargo.good))); }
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
  if (!hasCargo(ship) && pay.info < 2) box.append(h('p.hint.small', pay.info === 0 ? 'Un équipage mieux formé saurait chiffrer ce que paient ces contrats.' : 'Un équipage d\'élite saurait chiffrer le bénéfice par jour de chaque port.'));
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
    h('span.sail-name', [h('span', portName(r.p)), grainCity(state, ship, r.p), voteCity(state, ship, r.p), isEmbargoed(r.p) ? EMBARGO_TAG() : null]),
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
  if (stopFromMap(app, ship, port)) return true; // une escale en chemin pour le défi de l'été (ui/stoprow.js)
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

// Le voyage en cours. L'arrivée, la date limite, la cargaison et le réservoir sont dits en haut de la fiche, sur tous les onglets : ici,
// seulement ce que l'en-tête ne dit pas (choix du propriétaire, 2027-01-01). La route se dessine comme dans Ma flotte, la vitesse se
// règle comme au port.
export function voyageTab(app, ship) {
  const { state, ctx } = app, T = SHIP_TYPES[ship.type], v = ship.voyage, route = ctx.shipRoute(ship);
  const left = route ? Math.max(0, route.nm - v.progress) : 0, pos = route ? pointAlong(route, v.progress) : null;
  const wx = pos ? weatherAt(state, pos.lon, pos.lat, skipOf(ship)) : { force: 4 };
  const contract = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  const end = (port, word) => h('span.fw-port', [flagOf(port), h('b', portName(port)), h('span.fw-when', word)]);
  const box = h('div', [h('div.fw-way.voyage-way', [end(v.from, `parti le ${date(v.departT, true)}`), routeLine(state, ctx, ship), end(v.to, `${num(left)} milles restants`)])]);
  const weather = wx.force >= 9 ? `Tempête, force ${wx.force}` : wx.force >= 7 ? `Gros temps, force ${wx.force}` : `Mer maniable, force ${wx.force}`;
  box.append(h('div.ship-stats.two', [stat('Météo', weather), stat('Position', pos ? watersLabel(pos.lon, pos.lat) : '—')]));
  const loss = defectLossLine(state, ship, act.fuelToFinish(state, ctx, ship, v.speed), left / (24 * realKnots(ship, v.speed)));
  if (loss) box.append(h('p.small', loss));
  if (contract && dueAt(state, ctx, ship) > contract.deadline) box.append(h('p.neg', `Retard probable : pénalité de ${pctOf(eco.LATE.day)} du fret par jour.`)); // règle n° 1
  else if (!contract && ship.cargo?.aim) box.append(tradeAtSea(state, ship));
  if (v.waitCanal) box.append(h('p.warn-text', `Le ${CANAL_NAMES[v.waitCanal]} est fermé : le navire attend sa réouverture.`));
  box.append(...hurricaneVoyage(app, ship));
  if (T.sail) { box.append(h('p.muted', sailWords())); return box; }

  // L'allure réelle, écrite quand elle diffère de l'allure ordonnée ; le carburant pour finir et la vertu à l'arrivée (les milles faits, puis
  // le reste à cette allure : sim/core.js slowMiles) suivent la réglette.
  const real = Math.abs(realKnots(ship, T.maxSpeed) - T.maxSpeed) < 0.05 ? null
    : h('span.muted.small.speed-real', { title: 'Vitesse réelle : l\'allure ordonnée, moins les nœuds perdus aux avaries des machines, plus ceux des mécaniciens et des moteurs.' });
  const fuelOut = h('div.small.later'), virtue = h('span.speed-virtue'), company = state.companies[ship.owner];
  const upd = (q) => {
    virtue.replaceChildren(factIcon('💚', `+${numMax1(slowGain(company, slowMiles(v.slow, left, q, T.speed)))}`, 'Vertu à l\'arrivée, si le navire garde cette allure. Chaque mille compte à l\'allure où il est fait.'));
    const need = act.fuelToFinish(state, ctx, ship, q), short = need > ship.fuel;
    if (real) real.textContent = `réelle : ${num1(realKnots(ship, q))}`;
    fuelOut.className = `small later ${short ? 'neg' : 'muted'}`;
    // Dans l'unité du réservoir, en haut de la fiche : des tonnes, ou la part de la batterie.
    const what = isElectric(ship) ? `Batterie pour finir : ${pctOf(need / tankOf(ship))}` : `Carburant pour finir : ${num(need)} t`;
    fuelOut.replaceChildren(what, ...(short ? [', ', h('b', 'insuffisant !')] : []));
  };
  upd(v.speed);
  box.append(speedRow(app, ship, { min: 6, speed: v.speed, words: () => ecoHint(T), extra: [virtue, real], onmove: upd, onset: (q) => app.act(() => act.setSpeed(state, ship.id, q)) }), fuelOut);
  return box;
}
