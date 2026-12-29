// Point d'entrée : boucle de jeu, interface principale, notifications, sauvegardes.
import { startPort } from './sim/home.js';
import { makeContext } from './sim/context.js';
import { newGame, tick, ranking } from './sim/game.js';
import { Rng, formatDate, HOURS_PER_DAY } from './sim/util.js';
import { shipsOf, shipById, netWorth, assetWorth, repLimit, portName, STANDING_DRIFT } from './sim/core.js';
import { paintRespect } from './ui/respect.js';
import { PORTS } from './data/ports.js';
import { MapView } from './ui/map.js';
import { h, $, money, toast, dialog, num1, dialogHooks, windowOpen } from './ui/dom.js';
import { place } from './ui/places.js';
import { drawerIn, drawerOutCopy, panelSwapBegin, wipeTab, slideTabLine, applyMotionClass } from './ui/motion.js';
import { ringPaid } from './ui/paybell.js';
import { shipPanel, mapOffers, nextShip, sailFromMap } from './ui/panel-ship.js';
import { PANELS, buildWindow } from './ui/panels.js';
import { titleScreen, hideScreen, endScreen } from './ui/screens.js';
import { playIntro } from './ui/intro.js';
import { sunsetShown } from './ui/sunsetback.js';
import { countNodes, keepPanel, notePrints } from './ui/panelkeep.js';
import { lookAhead, routesReady } from './ui/routeahead.js';
import { letGo } from './ui/bigfilm.js';
import { PACE, nextFrame, mapDue } from './ui/pace.js';
import { stageShown } from './ui/challengefilm.js';
import { saveGame, saveHardcore, loadGame, savedStates, exportFile, importFile, isAndroid } from './ui/save.js';
import { unlockEarned, unlockFromSaves, endSong, blacklistSong, LAWLESS_SONG_ORDER } from './ui/jukebox.js';
import { AudioManager } from './ui/audio.js';
import { renderOpps, oppsTick, pruneDismissed, tenderServable, lotServable, jobServable, breakingNews, showOpp } from './ui/opps.js';
import { guideTick, startGuide } from './ui/guide.js';
import { passingTick } from './ui/guestwords.js';
import { lookTick } from './ui/lookcard.js';
import { advisorSay, advisorTick, updateAdvisorRail, resetAdvisors } from './ui/advisors.js';
import { letterTick, monthNote, resetLetters, leftOff } from './ui/letter.js';
import { adoptGuide, quietNote } from './ui/firstgame.js';
import { logoBadge, shareCertificate, emblemInk } from './ui/logos.js';
import * as eco from './sim/economy.js';
import * as act from './sim/actions.js';
import { openPayment } from './ui/payment.js';
import { markGameFinished } from './ui/profile.js';
import { unreadCounts, markSeen, seenOf } from './ui/alerts.js';
import { openCase } from './ui/shady.js';
import { showBattle, openRansom, showPatrol } from './ui/piracy.js';
import { officeTier, OFFICE_TIERS, musicStep, reachedTier, shownTier, MUSIC_LOW } from './data/offices.js';
import { officeShot, honourSpot } from './ui/officescene.js';
import { warmOffice } from './ui/officepx.js';
import { applyDarkMode } from './ui/darkmode.js';
import { initI18n, getLang, registerGameNames } from './i18n.js';
import { registerStateShips, watchShipNames, onCityClick } from './ui/shipnames.js';
import { initPanelSize, gripAfter } from './ui/panelsize.js';
import { initRail, paintMusic, paintRail } from './ui/rail.js';
import { initWorldNow, stepWorldNow } from './ui/worldnow.js';
import { paintRibbon } from './ui/ribbon.js';
import { stepPen } from './ui/hudpen.js';
import { paintTimeKeys } from './ui/timekeys.js';
import { initSeaOrder, stepSeaOrder } from './ui/seaorder.js';
import { hasUnread } from './ui/newspaper.js';
import { brawlVoices, companiesNamed, eggsDaily, farewell, piratesAttacked, searchQuip, shipHome } from './ui/eggs.js';
import { onBreath } from './ui/mapeggs.js';
import { SCENES, showScene, scenesOn, rivalScenesOn, setRivalScenesOn, crewUpsOn, setCrewUpsOn, brokerScenesOn, setBrokerScenesOn, worldScenesOn, hostileScenesOn, campaignScenesOn, darkNewsOn, councilScenesOn, depotScenesOn, hurricaneScenesOn, brawlScenesOn, voteScenesOn, playsSmall, nextPaid, shipKind } from './ui/scenes.js';
import { nextVoteStyle, voteBallots } from './ui/bigboard.js';
import { hurricaneWindow } from './ui/hurricane.js';
import { reefWindow, openReef } from './ui/reefs.js';
import { pactMeeting, pactIntroText, pactFilm, verdictFilm, pickFilms, paintHudPact } from './ui/pact.js';
import { sceneShipOf, sceneListing, LISTING_COLOR } from './ui/sceneship.js';
import { EVENT_SCENES, BIG_EVENTS } from './ui/scenes-world.js';
import { smallFilm, filmTick, keepSpeed } from './ui/smallfilm.js';
import { spillReport } from './ui/risk.js';
import { escortFee } from './sim/ice.js';
import { techShowDialog } from './ui/tech.js';
import { boatShowDialog } from './ui/boatshow.js';
import { challengeDialog, crateDialog, juneShow, tridentEvening } from './ui/challenge.js';
import { rescueDialog } from './ui/summersea.js';
import { specialEdition } from './ui/specialedition.js';
import { salonCeremony } from './ui/salon.js';
import { onOrders, waitsForOrders } from './sim/orders.js';
import { seizedDialog, darkOfferDialog, vendettaDialog, takeDialog } from './ui/dark.js';
import { favourDialog, partnerDialog } from './ui/mafia.js';
import { parcelLook } from './ui/parcelart.js';
import { bigOfferDialog, watchDialog, dumpDialog } from './ui/bigjob.js';
import { bigJob, watchPrice } from './sim/bigjob.js';
import { supplyJob, supplyWatchPrice } from './sim/supplies.js';
import { watchSupplyDialog, dumpSupplyDialog } from './ui/supplies.js';
import { openTool } from './ui/owntools.js';
import { bidDialog, distressDialog } from './ui/rivals.js';
import { saleDialog } from './ui/forcedsale.js';
import { recordsHeld, RECORDS, EVIL, imageShare } from './sim/honours.js';
import { honourSVG } from './ui/trophyart.js';
import { VICTORY, VICTORY_KINDS, VICTORY_INFO, victoryOn, victoryProgress, roadPct } from './sim/victory.js';
import { orderOf } from './sim/order.js';
import { initTooltips } from './ui/tooltip.js';
import { initBossKey } from './ui/boss.js';
import { initScale, localRect } from './ui/scale.js';
import { gameMenu } from './ui/gamemenu.js';
import { KEYS, read, write } from './ui/storage.js';
import { parcelPay, parcelPayOn } from './ui/parcelpay.js';
import { councilDialog } from './ui/council.js';
import { leaderPortrait } from './ui/leaders.js';
import { LEADER_ROSTER } from './data/leaders.js';
import { initNet, guard, caught } from './ui/safetynet.js';

const HOURS_PER_SECOND = [0, 3, 8, 24];
// Vitesse par défaut, choisie par le joueur (double-clic sur ▶, ▶▶ ou ▶▶▶) et gardée sur l'appareil : c'est à elle que
// le temps repart, quelle que soit la cause (fenêtre fermée, Espace, dernier navire qui reçoit ses ordres).
function defaultSpeed() {
  const v = +read(KEYS.speed);
  return v >= 1 && v <= 3 ? v : 1;
}
const setDefaultSpeed = (v) => write(KEYS.speed, v);
// Sauvegarde automatique : si le stockage est plein ou bloqué, le joueur est prévenu une fois (jusqu'à la
// prochaine sauvegarde réussie), avec de quoi garder sa partie dans un fichier quand c'est possible.
// Issues définitives (state.settings.hardcore) : la partie n'a que sa sauvegarde 'hardcore', réécrite aussi dès
// qu'un événement survient et après chaque tirage fait sur un clic (boucle, app.withRng), pas d'export.
let autoSaveWarned = false, staleTab = false;
function autoSave(state) {
  if (staleTab) return;
  const hard = !!state.settings.hardcore;
  const ok = hard ? saveHardcore(state) : saveGame(state, 'auto');
  if (ok === 'stale') { staleTab = true; staleGame(); return; }
  if (ok) { autoSaveWarned = false; return; }
  if (autoSaveWarned) return;
  autoSaveWarned = true;
  toast('Sauvegarde automatique impossible (stockage plein ou bloqué) : la partie n\'est pas enregistrée.', {
    kind: 'bad', timeout: 0,
    ...(app.canImport && !hard ? { action: 'Exporter un fichier', onAction: () => exportFile(app.state) } : {}),
  });
}
// Issues définitives : la même partie a avancé dans une autre fenêtre depuis ; celle-ci s'arrête sans rien écrire
// (sinon une fenêtre restée en arrière ramènerait la partie avant un coup dur).
function staleGame() {
  app.speed = 0;
  dialog({
    title: 'Partie continuée ailleurs',
    body: 'Cette partie aux issues définitives a avancé dans une autre fenêtre. Celle-ci s\'arrête sans rien enregistrer.',
    buttons: [{ label: 'Menu principal', value: true, kind: 'primary' }],
  }).then(() => app.toTitle());
}
// Pause automatique : navire qui attend des ordres (arrivé à vide, déchargement terminé…) ou coup dur.
// L'arrivée d'un navire qui décharge ne met plus en pause : la cloche suffit.
const INCIDENT_SCENES = { incendie: 'fire', abordage: 'collision', echouement: 'grounding', voie_eau: 'leak', machine: 'breakdown', froid: 'reefer', gros_temps: 'storm' };
const PAUSE_KINDS = new Set(['idle', 'prospect', 'contacts', 'sunk', 'bank', 'banker', 'bankrupt', 'detention', 'pollution', 'sanction', 'threat', 'scandal']);
// Coups durs pour la trésorerie (choix du propriétaire, 2026-12-04) : amendes, saisies, naufrage, marée noire, banque,
// trésorerie sous BANK.lowCash. Le temps s'arrête, pause auto ou non, et ne repart que quand vous le relancez : ni la
// fermeture d'une scène, ni le dernier navire qui reçoit ses ordres ne le relancent (app.moneyHold).
const LOSS_KINDS = new Set(['lowCash', 'sanction', 'detention', 'sunk', 'pollution', 'bank', 'banker', 'bankrupt', 'seized', 'hijack', 'customs', 'depotBank', 'vendetta']);
const lossNote = (n) => LOSS_KINDS.has(n.kind) || (n.kind === 'hushed' && n.step === 'late') || (n.kind === 'patrol' && n.report?.outcome === 'seized');

const ctx = makeContext();
const app = {
  state: null, ctx, speed: 0, mode: 'title', moneyHold: false,
  ui: { activeCompany: 0, selectedShip: null, panel: null },
  form: { dest: {}, speed: {}, autoRefuel: {}, line: {}, lotBuy: {} },
  canImport: !isAndroid(),
  audio: new AudioManager(),
};
initNet(app); // une erreur n'arrête pas la partie (ui/safetynet.js) : posé avant tout le reste

// Boîtes de dialogue : le bruit du tampon, calé sur le contact (volume des bruitages).
dialogHooks.onStamp = (delay) => app.audio.play('stamp', delay);
// Œuf de Pâques : le souffle de dragon de Tatiana sur la carte part avec sa voix (ui/mapeggs.js).
onBreath((egg) => app.audio.playEgg(egg, 0, { file: egg.breathFile, voice: egg.breathVoice }));

// ---------- Carte ----------
initScale(); // taille de l'interface : suit la taille de l'écran (et le réglage du menu ☰), avant tout dessin
app.map = new MapView($('#map'), {
  onShip: (id) => {
    if (app.mode !== 'game') return;
    const ship = shipById(app.state, id);
    if (!ship) return;
    app.ui.selectedShip = id;
    app.open('ship', id);
  },
  // docked : l'étiquette de plusieurs de vos navires à quai, touchée sur la carte : la fiche du port, sur leur liste.
  onPort: (id, docked) => { if (app.mode === 'game') app.open('port', id, null, docked ? { focus: 'port-docked' } : {}); },
  // Double clic sur une ville, un de vos navires choisi : son onglet Appareiller sur cette ville (sinon le zoom).
  onPortDouble: (id) => app.mode === 'game' && sailFromMap(app, id),
  onEmpty: () => { if (app.mode === 'game') { app.ui.selectedShip = null; } },
  // L'étiquette d'un contrat sur la carte (ui/mapoffers.js) : sa tuile, dans l'onglet Contrats déjà ouvert.
  onOffer: (id) => {
    const card = panelEl.querySelector(`[data-contract="${id}"]`);
    if (!card) return;
    lastInteraction = performance.now();
    card.scrollIntoView({ block: 'center' });
    card.classList.remove('focus-flash'); void card.offsetWidth; card.classList.add('focus-flash');
  },
  // Le pavillon d'un récif : son état, et de quoi le replanter (ui/reefs.js).
  onReef: (id) => { if (app.mode === 'game') reefWindow(app, id); },
  onSummer: () => { if (app.mode === 'game') challengeDialog(app); }, // une marque du défi de l'été en mer (ui/mapsummer.js)
  onSanta: () => app.audio.play('santa'), // le père Noël des 23, 24 et 25 décembre (ui/mapsanta.js)
  // l'étiquette grue d'un chantier : le navire en construction
  onBuild: (id) => { if (app.mode === 'game') buildWindow(app, id); },
});

// Partie de démonstration : on ne la voit que derrière le choix du port d'attache (ailleurs, le couchant la cache). Ses 40 premiers
// jours se jouent par petits morceaux une fois l'accueil à l'écran, ses routes cherchées d'avance : joués avant la première
// image, ils faisaient attendre 10 s de plus sur une petite machine (revue de la vitesse, 2026-12-29).
const DEMO = { days: 40, slice: 5, pause: 40 }; // jours d'avance ; ms de calcul à la fois ; ms laissées au reste entre deux
function startDemo() {
  app.demo = newGame({ seed: 7, duration: 0, companies: ['rotterdam', 'singapour', 'houston', 'shanghai'].map((p, i) => ({ name: `Démo ${i}`, human: false, homePort: p })) }, ctx);
  app.previewState = app.demo;
  warmDemo();
}
function warmDemo() {
  if (app.demo.t >= DEMO.days * HOURS_PER_DAY) return;
  if (app.mode === 'title') guard('demo', () => { // pendant une partie, elle attend : une seule partie avance à la fois
    lookAhead(ctx, app.demo);
    for (const end = performance.now() + DEMO.slice; routesReady() && performance.now() < end;) tick(app.demo, ctx, 1);
  });
  setTimeout(warmDemo, app.mode === 'title' ? DEMO.pause : 1000);
}

// ---------- Panneaux ----------
const panelEl = $('#panel');
let lastInteraction = 0;
panelEl.addEventListener('pointerdown', () => { lastInteraction = performance.now(); });
panelEl.addEventListener('input', () => { lastInteraction = performance.now(); });
const scrollMemory = new Map();
// Un panneau redessiné ne bouge pas sous les yeux du joueur. Une liste qui défile dans sa propre boîte (data-scroll : son nom)
// est neuve à chaque dessin et repartait du haut : elle garde sa place. Et ce que le joueur tient (data-hold : la réglette de la
// carte du départ) reste au même endroit de l'écran, même si la vitesse choisie change l'ordre des lignes au-dessus.
// Rend la fonction qui remet tout en place dans le corps redessiné.
function panelPlace(old) {
  const boxes = new Map([...(old?.querySelectorAll('[data-scroll]') || [])].map((el) => [el.dataset.scroll, el.scrollTop]));
  const held = old?.querySelector('[data-hold]'), at = held && localRect(held);
  const inView = at && [held.closest('[data-scroll]'), old].every((box) => { const b = box && localRect(box); return !b || (at.bottom > b.top && at.top < b.bottom); });
  return (body) => {
    for (const el of body.querySelectorAll('[data-scroll]')) if (boxes.has(el.dataset.scroll)) el.scrollTop = boxes.get(el.dataset.scroll);
    const now = inView && [...body.querySelectorAll('[data-hold]')].find((el) => el.dataset.hold === held.dataset.hold);
    if (!now) return;
    for (const box of [now.closest('[data-scroll]'), body]) { // la boîte d'abord, le panneau pour ce qu'elle n'a pas pu rattraper
      const off = localRect(now).top - at.top;
      if (box && Math.abs(off) > 1) box.scrollTop += off;
    }
  };
}

// Historique des panneaux ouverts (bouton ← et bouton retour d'Android) ; vidé à la fermeture.
const HISTORY_MAX = 30;
// focus : classe d'une section à montrer à l'ouverture (défilement et surbrillance).
app.open = (type, id = null, tab = null, { back = false, focus = null } = {}) => {
  ({ type, tab, focus } = place(type, tab, focus)); // un ancien onglet : la page qui l'a repris (ui/places.js)
  const prev = app.ui.panel;
  if (!back && prev && (prev.type !== type || prev.id !== id)) {
    const hist = (app.ui.history ??= []);
    hist.push({ type: prev.type, id: prev.id, tab: prev.shownTab ?? prev.tab ?? null });
    if (hist.length > HISTORY_MAX) hist.shift();
  }
  app.ui.panel = { type, id, tab: tab ?? (prev && prev.type === type && prev.id === id ? prev.tab : null), focus };
  if (app.mode === 'game') armBrowserBack();
  if (type === 'ship') app.ui.selectedShip = id;
  app.hoverPreview = null;
  if (type !== 'ship') app.setPreview(null); else app.map.preview = app.basePreview || null;
  renderPanel();
};
// Navigateur : le bouton « Précédent » (ou celui de la souris) revient au panneau précédent au
// lieu de quitter la page. Une seule entrée d'historique sert de garde tant qu'un panneau est ouvert.
// Retirer la garde (history.back) prend un instant : un panneau rouvert entre-temps attend que ce soit fait pour poser la
// sienne. Posée trop tôt, elle partait avec l'ancienne, et la fermeture suivante sortait le joueur de la page du jeu.
let backGuard = false, skipPop = false;
function armBrowserBack() {
  if (backGuard || skipPop || isAndroid()) return;
  try { history.pushState({ pda: 'panel' }, ''); backGuard = true; } catch { /* historique indisponible */ }
}
window.addEventListener('popstate', () => {
  if (skipPop) { skipPop = false; if (app.mode === 'game' && app.ui.panel) armBrowserBack(); return; } // garde retirée par la fermeture du panneau
  backGuard = false;
  if (app.boss) { if (app.mode === 'game' && app.ui.panel) armBrowserBack(); return; } // jeu caché (touche patron) : rien ne bouge
  if (app.mode === 'game' && app.ui.panel && !windowOpen()) { app.back(); if (app.ui.panel) armBrowserBack(); }
});
// Revenir au panneau précédent (un navire vendu ou perdu entre-temps est sauté).
app.back = () => {
  const hist = app.ui.history || [];
  while (hist.length) {
    const p = hist.pop();
    if (p.type === 'ship' && !shipById(app.state, p.id)) continue;
    app.open(p.type, p.id, p.tab, { back: true });
    return true;
  }
  app.close();
  return false;
};
app.close = () => {
  app.ui.history = [];
  if (backGuard) { backGuard = false; skipPop = true; history.back(); } // retire la garde
  app.ui.panel = null;
  app.hoverPreview = null;
  app.setPreview(null);
  renderPanel();
};
app.openTab = (tab) => { if (app.ui.panel) { app.ui.panel.tab = tab; renderPanel(); } };
// Un autre écran (achat, « Y aller », opportunité, affaire noire, double clic sur la carte…) a choisi la ville : l'onglet
// Appareiller du navire s'ouvre dessus (departTab), au bruit de la voile (demande de Clement, 2026-12-23). La ville déjà
// montrée est oubliée : redemandée, elle revient en haut de la liste. Contrat à bord : le cap est déjà fixé.
app.sailTo = (ship, port, { back = false } = {}) => {
  if (!ship.cargo?.contractId) { app.form.dest[ship.id] = port; delete app.form.destSeen?.[ship.id]; }
  app.open('ship', ship.id, 'depart', { back });
  if (app.ui.panel?.shownTab === 'depart') app.audio.play('sail');
};
app.refresh = () => { app.alertsAt = 0; renderPanel(); updateHud(); };
app.company = () => app.state.companies[app.ui.activeCompany];
app.toast = (text, opts) => toast(text, opts);
// Route affichée sur la carte : celle du départ en préparation, ou celle survolée à la souris
// (contrat, débouché), qui la remplace le temps du survol.
app.setPreview = (route) => { app.basePreview = route; app.map.preview = app.hoverPreview || route; };
// Au doigt (tablette), une route montrée par un appui long reste jusqu'au toucher suivant (pressRoute dans
// panel-ship.js) : les faux survols que le navigateur simule pour le doigt ne l'effacent pas.
app.hoverRoute = (route, { press = false } = {}) => {
  if (press) app.pressedRoute = !!route;
  else if (!route && app.pressedRoute) return;
  app.hoverPreview = route || null;
  app.map.preview = app.hoverPreview || app.basePreview || null;
  if (route) app.map.fitRoute(route.points); // la route entière, dans la partie visible de la carte
};
panelEl.addEventListener('mouseleave', () => app.hoverRoute(null));
app.withRng = (fn) => {
  const rng = new Rng(app.state.rng);
  const r = fn(rng);
  app.state.rng = rng.s;
  if (app.state.settings.hardcore) autoSave(app.state); // issues définitives : le résultat est gardé avant d'être montré
  return r;
};
// Exécute une action et affiche son erreur éventuelle. Lancée par une touche qui fait payer (.btn.pay), sa cloche sonne, sauf si
// `sound` dit un autre son (null : aucun) ; `bell: false`, rien n'est encore payé (une enchère).
app.act = (fn, opts = {}) => {
  const r = fn();
  const paid = r?.ok && opts.bell !== false && ringPaid();
  const { sound = paid ? 'pay' : null } = opts;
  if (r && r.ok === false) toast(r.msg, { kind: 'bad' });
  if (r?.ok === false && r.why === 'carburant-fonds') app.audio.play('nofuel'); // pas de quoi payer le plein
  if (r?.ok && sound) app.audio.play(typeof sound === 'function' ? sound(r) : sound);
  if (r?.ok && app.state) farewell(app); // un ancien vendu
  if (opts.close && r?.ok) app.close(); else if (opts.refresh !== false) app.refresh();
  return r;
};
app.showOpp = (kind) => showOpp(app, kind); // ui/advisors.js « Montrez-moi »
app.focusShip = (id, { quiet = false } = {}) => {
  const ship = shipById(app.state, id);
  if (!ship) return;
  const pos = ship.status === 'sea' ? ctx.shipPosition(ship) : PORTS[ship.port];
  if (pos) app.map.centerOn(pos.lon, pos.lat, Math.max(app.map.view.scale, 5));
  app.map.flashShip(id); // il clignote : on le repère d'un coup d'œil
  if (!quiet) app.audio.play('ping'); // et un ping de sonar
};
// Nom de ville cliqué (partout dans l'interface, shipnames.js) : elle clignote en vert sur la carte, même ping.
app.focusPort = (id) => {
  if (app.mode !== 'game' || !PORTS[id]) return;
  app.map.flashCity(id);
  app.audio.play('ping');
};
onCityClick((id) => app.focusPort(id));

// auto : le rafraîchissement du temps qui passe ; ce qui n'a pas changé reste en place (ui/panelkeep.js).
function renderPanel(auto = false) {
  const p = app.ui.panel;
  if (!p || app.mode !== 'game') {
    if (app.mode === 'game') drawerOutCopy(panelEl); // le tiroir rentre sous le rail
    paintRail(app);
    panelEl.hidden = true; panelEl.replaceChildren(); panelEl.dataset.ident = ''; document.body.classList.remove('panel-open', 'room-open', 'narrow-open'); app.ui.openedType = null;
    app.map.setMatchPorts(null); // la recherche de ports refermée : plus rien d'allumé
    app.map.setOffers(null);
    return;
  }
  paintRail(app);
  // Ouvrir un panneau, c'est lire : les alertes, la flotte, un navire, les paiements.
  const cid = app.ui.activeCompany;
  if (app.ui.openedType !== p.type) {
    app.ui.openedType = p.type;
    app.ui.newAlerts = p.type === 'alerts' ? unreadCounts(app.state, ctx, cid).unreadKeys : null;
  }
  const what = { alerts: 'alerts', fleet: 'fleet', news: 'news' }[p.type] || (p.type === 'ship' && p.id != null ? `s${p.id}` : null);
  if (what) { markSeen(app.state, ctx, cid, what); app.alertsAt = 0; }
  const fn = p.type === 'ship' ? shipPanel : PANELS[p.type], whole = countNodes(panelEl);
  const def = fn(app, p.id, p.tab);
  const tabs = def.tabs || null;
  let tabId = p.tab || def.tab || (tabs ? tabs[0][0] : null);
  if (tabs && !tabs.some((t) => t[0] === tabId)) tabId = tabs[0][0];
  p.shownTab = tabId; // pour revenir sur le même onglet
  const viaTab = !!p.viaTab; p.viaTab = false; // venu d'un clic sur un onglet du même panneau (l'entrée du QG stratégique)
  const key = `${p.type}:${p.id}:${tabId}`;
  // Champ en cours de saisie (recherche) : on le retrouve après le rafraîchissement, curseur compris.
  const typing = document.activeElement?.closest?.('#panel') && document.activeElement.dataset?.focusKey ? { k: document.activeElement.dataset.focusKey, a: document.activeElement.selectionStart, b: document.activeElement.selectionEnd } : null;
  const oldBody = panelEl.querySelector('.panel-body');
  const oldScroll = oldBody?.scrollTop ?? 0;
  if (oldBody && panelEl.dataset.key) scrollMemory.set(panelEl.dataset.key, oldScroll);
  const putBack = panelPlace(oldBody);
  // Mouvement : seulement si l'on ouvre, change de panneau ou d'onglet (jamais au rafraîchissement).
  const ident = def.ident || `${p.type}:${p.id}`, prevIdent = panelEl.hidden ? '' : (panelEl.dataset.ident || '');
  const prevTab = panelEl.dataset.tab || '', curTab = String(tabId ?? '');
  const motion = !prevIdent ? 'in' : prevIdent !== ident ? 'swap' : prevTab !== curTab ? 'tab' : null;
  p.fresh = !!motion; // l'onglet s'ouvre (pas un rafraîchissement) : Appareiller se place alors sur la ville choisie
  const outMs = motion === 'swap' ? panelSwapBegin(panelEl) : 0; // l'ancien panneau rentre d'abord

  const body = h('div.panel-body', { 'data-patch': !!def.patch });
  if (def.top) body.append(def.top);
  const content = tabs ? tabs.find((t) => t[0] === tabId)[2]() : def.body;
  // Panneau à décor (le Bureau) : le contenu est une feuille posée devant la pièce.
  // Le QG stratégique (def.table) : pas de feuille, ses papiers se posent sur la grande table.
  if (content) body.append(def.room && !def.table ? h('div.panel-sheet', [content]) : content);

  const pieces = [
    h('div.panel-head', { class: def.banner ? 'has-banner' : def.mast ? 'has-mast' : def.headArt ? 'has-art' : null, style: def.color ? { borderTopColor: def.color } : {} }, [
      app.ui.history?.length ? h('button.icon-btn.panel-back', { 'aria-label': 'Retour', title: 'Retour au panneau précédent', onclick: () => app.back() }, '←') : null,
      // Un titre à lui (def.mast, le journal ; def.banner, les victoires) remplace l'icône et le nom ; les boutons restent.
      def.banner || def.mast || def.icon || (def.badge ? h('span.badge-wrap', { html: logoBadge(def.badge[0], def.badge[1], 44) }) : null),
      // ❮ navire précédent (def.titlePrev) : colonne à gauche du nom, à sa hauteur ; la ligne du type reste alignée sous le nom.
      def.banner || def.mast ? null : h('div.panel-titles', { class: def.titlePrev ? 'has-prev' : null }, [def.titlePrev || null, def.titleStamp || def.titleNext ? h('div.panel-title-row', [h('h2', def.title), def.titleStamp, def.titleNext]) : h('h2', def.title), def.subtitle ? h('div.panel-sub', { class: def.nameSub ? 'nm' : '' }, def.subtitle) : null]),
      def.headArt || null, // dessin juste après le nom (plaque d'un port)
      h('div.panel-actions', [...(def.headerActions || []), h('button.icon-btn.shut', { 'aria-label': 'Fermer', title: 'Fermer', onclick: app.close }, '✕')]),
    ]),
    // Quatrième élément d'un onglet : { off, title } grisé mais ouvert (onglet Chantier d'un port sans chantier).
    tabs ? h('div.tabs', { role: 'tablist' }, tabs.map(([id, label, , opt]) => h('button.tab', {
      'data-tab': id, role: 'tab', class: [id === tabId ? 'active' : '', opt?.off ? 'off' : ''].filter(Boolean).join(' '), 'aria-selected': id === tabId ? 'true' : 'false',
      title: opt?.title || null, onclick: () => { app.ui.panel.viaTab = true; app.openTab(id); }, // un clic sur l'onglet : son entrée peut jouer (warEnter)
    }, label))) : null,
    body,
  ].filter(Boolean);
  notePrints(pieces);
  if (auto && !motion && keepPanel(panelEl, pieces, !!def.patch, whole)) return;
  panelEl.replaceChildren(...pieces);
  panelEl.dataset.key = key;
  panelEl.dataset.ident = ident;
  panelEl.dataset.tab = curTab;
  panelEl.hidden = false;
  panelEl.classList.toggle('panel-room', !!def.room);
  panelEl.classList.toggle('panel-table', !!def.table);
  panelEl.classList.toggle('panel-press', !!def.mast); // le journal : tout le panneau est sa page
  document.body.classList.toggle('room-open', !!def.room); // le Bureau s'ouvre plus large (sa pièce, panelsize.js)
  document.body.classList.toggle('narrow-open', !!def.narrow); // la recherche de ports, plus étroite : la carte voit loin
  app.map.setMatchPorts(def.mapPorts || null); // les ports trouvés par la recherche s'allument sur la carte (ui/portsearch.js)
  document.body.classList.add('panel-open');
  app.map.setOffers(p.type === 'ship' && tabId === 'contrats' ? mapOffers() : null, !!motion); // ses contrats, sur la carte
  panelEl._mount = def.mount ? () => def.mount(body) : null;
  panelEl._mount?.(); // la pièce se mesure une fois le panneau affiché
  if (motion === 'in' || (motion === 'swap' && outMs >= 0)) gripAfter(drawerIn(panelEl, Math.max(0, outMs))?.finished);
  else if (motion === 'tab' && tabs) {
    const ix = (id) => tabs.findIndex((t) => t[0] === id);
    // Un onglet qui a son entrée à lui (le QG stratégique, ui/warroom.js warEnter) la joue à la place du balayage.
    if (!(viaTab && def.enterTab?.(panelEl, oldBody, body, oldScroll))) wipeTab(panelEl, oldBody, body, Math.sign(ix(curTab) - ix(prevTab)), oldScroll, def.top instanceof Element ? def.top : null);
    slideTabLine(panelEl.querySelector('.tabs'), prevTab, curTab);
  }
  if (scrollMemory.has(key)) body.scrollTop = scrollMemory.get(key);
  if (!motion) putBack(body);
  if (typing) { const el = body.querySelector(`[data-focus-key="${typing.k}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(typing.a, typing.b); } catch { /* champ sans sélection */ } } }
  // Section demandée (ex. « La Mafia » depuis la fiche d'un navire) : on y va, elle s'illumine.
  // Plusieurs classes : on défile jusqu'à la première trouvée, toutes s'illuminent.
  if (p.focus) {
    const secs = p.focus.split(' ').map((c) => body.querySelector(`.${c}`)).filter(Boolean);
    p.focus = null;
    if (secs.length) { secs[0].scrollIntoView({ block: 'start' }); secs.forEach((sec) => sec.classList.add('focus-flash')); }
  }
}

// ---------- Barre du haut et boutons ----------
// Classement toujours visible (en bas à gauche) : médailles, emblème, nom, valeur nette.
const MEDALS = ['🥇', '🥈', '🥉'];
function updateStandings(s, me) {
  const el = $('#standings');
  const rows = ranking(s);
  const key = rows.map((r) => `${r.company.id}:${Math.round(r.worth / 1e4)}:${r.company.bankrupt}:${Math.floor(r.company.reputation)}:${Math.floor(r.company.confidence ?? 0)}:${Math.floor(r.company.virtue ?? 0)}`).join('|') + `|${me}:${getLang()}`;
  el.hidden = false;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.replaceChildren(...rows.map((r, i) => h('span.standings-row', { class: [r.company.id === me ? 'me' : '', r.company.bankrupt ? 'out' : ''].join(' '), 'data-co': r.company.id }, [
    h('span.standings-rank', MEDALS[i] || `${i + 1}.`),
    h('span.standings-logo', { html: logoBadge(r.company.logo, r.company.color, 22) }),
    h('span.standings-name', r.company.name),
    h('span.standings-worth', r.company.absorbed ? 'rachetée' : r.company.bankrupt ? 'faillite' : money(r.worth)),
    // Réputation (la plus basse des deux), confiance et vertu, une colonne chacune (alignées d'une
    // ligne à l'autre) : la plus basse des deux en rouge.
    ...(r.company.bankrupt ? [h('span'), h('span'), h('span')] : [
      h('span.standings-rep', { title: 'Réputation (la plus basse des deux)' }, [h('span.star', '★'), `${Math.floor(r.company.reputation)}`]),
      h('span.standings-rep', { title: 'Confiance', class: repLimit(r.company) === 'trust' ? 'low' : '' }, `🤝${Math.floor(r.company.confidence)}`),
      h('span.standings-rep', { title: 'Vertu', class: repLimit(r.company) === 'virtue' ? 'low' : '' }, `💚${Math.floor(r.company.virtue)}`),
    ]),
  ])), levelLine(assetWorth(s, me), s.companies[me], imageShare(s, s.companies[me]) > 0));
}
// Médailles de victoire (en bas du panneau de commande) : les lampes autour suivent votre progression (halo à 75 %,
// halo qui respire à 90 %), le point rouge signale un concurrent à 75 % ou plus (il bat à 90 %). Recalculé une fois par jour de jeu.
function updateVictoryRail(s, c) {
  const key = `${c.id}:${Math.floor(s.t / 24)}:${s.victoryClaimed ? 1 : 0}:${getLang()}`;
  const rail = $('.vic-rail');
  if (!rail || rail.dataset.key === key) return;
  rail.dataset.key = key;
  for (const b of rail.querySelectorAll('[data-victory]')) {
    const k = b.dataset.victory, info = VICTORY_INFO[k];
    const on = victoryOn(s, k);
    const mine = on ? victoryProgress(s, c, k).frac : 0;
    let rival = 0;
    if (on) for (const o of s.companies) if (o.id !== c.id && !o.bankrupt) rival = Math.max(rival, victoryProgress(s, o, k).frac);
    const f = Math.max(0, Math.min(1, mine));
    b.dataset.p = roadPct(f); // les lampes (ui/rail.js)
    b.classList.toggle('off', !on);
    b.classList.toggle('warm', on && f >= VICTORY.alerts[0] && f < VICTORY.alerts[1]);
    b.classList.toggle('hot', on && f >= VICTORY.alerts[1]);
    b.querySelector('.vic-dot').hidden = !(on && rival >= VICTORY.alerts[0]);
    b.querySelector('.vic-dot').classList.toggle('hot', on && rival >= VICTORY.alerts[1]);
    const label = !on ? `${info.name} : ${s.victoryClaimed ? 'une victoire a déjà été remportée' : 'désactivée pour cette partie'}`
      : `${info.name} : vous en êtes à ${roadPct(f)} %, le concurrent le plus avancé à ${roadPct(rival)} %`;
    b.title = label;
    b.setAttribute('aria-label', label);
  }
}
// Niveau de la compagnie (le bureau) et ce qu'il faut pour le suivant. Un niveau atteint est
// acquis ; seul le niveau 0 (la compagnie perd de l'argent) le fait oublier, le temps de remonter.
function levelLine(worth, company, image) { // image : le classement ajoute l'image de ses distinctions, le niveau du bureau non
  const bar = (k) => h('span.level-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` } })]);
  if (worth < MUSIC_LOW) return h('span.standings-level', { title: OFFICE_TIERS[0].name }, [h('span', `🏢 Niveau 0/${OFFICE_TIERS.length} · remonter à ${money(MUSIC_LOW)}`), bar(worth / MUSIC_LOW)]);
  const tier = reachedTier(company, worth), next = OFFICE_TIERS[tier + 1];
  return h('span.standings-level', { title: OFFICE_TIERS[tier].name }, [
    h('span', next ? image ? `🏢 Niveau ${tier + 1}/${OFFICE_TIERS.length} · prochain à ${money(next.min)} hors distinctions` : `🏢 Niveau ${tier + 1}/${OFFICE_TIERS.length} · prochain à ${money(next.min)}` : `🏢 Niveau ${tier + 1}/${OFFICE_TIERS.length} · le sommet !`),
    bar(next ? (worth - OFFICE_TIERS[tier].min) / (next.min - OFFICE_TIERS[tier].min) : 1),
  ]);
}
// Nouveau niveau atteint : le bureau se transforme (scène). Un niveau reste acquis.
function checkLevels(s) {
  for (const co of s.companies) {
    if (!co.human || co.bankrupt) continue;
    const t = officeTier(assetWorth(s, co.id));
    if (co.level == null) { co.level = t; continue; } // nouvelle partie ou ancienne sauvegarde : sans fanfare
    if (t <= co.level) continue;
    const from = co.level;
    co.level = t;
    levelUp(co, from, t);
  }
}
// Thème de situation : une victoire en vue pour vous (75 %), la liste noire, ou un concurrent
// tout près de gagner (90 %). Sous LAWLESS_SONG_ORDER, l'ordre des mers effondré prend le pas sur tous, « La flotte
// fantôme » en vue comprise : son thème à 75 %, puis « The Harbour March » sous 20 (choix du propriétaire, 2026-12-13).
// Calculé une fois par jour de jeu.
// Morceau du niveau (musicStep) : celui qui joue déjà sert de point de départ, pour la marge avant de redescendre.
// Gardé par partie et par compagnie : un chargement ou une autre compagnie repartent de leur propre valeur nette.
let tierCache = { s: null, c: null, step: null };
function musicTier(s, c) {
  const prev = tierCache.s === s && tierCache.c === c.id ? tierCache.step : null;
  const worth = assetWorth(s, c.id), step = musicStep(worth, c.level ?? 0, prev);
  tierCache = { s, c: c.id, step };
  if (prev != null && step === prev + 1 && step % 2 === 1) halfwayNote(worth, (step - 1) / 2);
  return [step, prev != null && step > prev]; // le morceau, et s'il vient de monter
}
// Mi-parcours d'un niveau : la seconde chanson du niveau commence (ensuite, elle et la première passent à tour de rôle).
// Un mot d'encouragement dit pourquoi la musique change (choix du propriétaire, 2026-12-13), sans son à lui : la nouvelle
// chanson suffit. Musique coupée : rien à annoncer.
function halfwayNote(worth, tier) {
  if (!app.audio.settings.music) return;
  toast(`🎵 Vous y arrivez : plus que ${money(Math.max(0, OFFICE_TIERS[tier + 1].min - worth))} avant le niveau ${tier + 2}. Voici une nouvelle chanson !`, { kind: 'money', timeout: 9000 });
}
let moodCache = { key: null, mood: null };
function musicMood(s, c) {
  const key = `${c.id}:${Math.floor(s.t / 24)}`;
  if (moodCache.key === key) return moodCache.mood;
  let mood = null, best = 0, rival = 0;
  for (const k of VICTORY_KINDS) {
    if (!victoryOn(s, k)) continue;
    const f = victoryProgress(s, c, k).frac;
    if (f >= VICTORY.alerts[0] && f > best) { best = f; mood = k; }
    for (const o of s.companies) if (o.id !== c.id && !o.bankrupt) rival = Math.max(rival, victoryProgress(s, o, k).frac);
  }
  if (orderOf(s) < LAWLESS_SONG_ORDER) mood = 'lawless'; // le monde entier l'entend, la flotte fantôme aussi
  if (!mood && c.blacklisted) mood = blacklistSong(s, c, reachedTier(c, assetWorth(s, c.id))); // selon son bureau de l'ombre
  if (!mood && rival >= VICTORY.alerts[1]) mood = 'menace';
  moodCache = { key, mood };
  return mood;
}
// Haut fait, record ou méfait : un mot, et (records, méfaits) la scène de la remise puis l'étagère.
function honourNote(n, scenes, prefix) {
  // Haut fait → « La plus respectée », record → « Compagnie légendaire », méfait → « La flotte fantôme ».
  const [vk, vt, label] = n.kind === 'deed' ? ['reputation', 'hauts-faits', 'Hauts faits'] : n.kind === 'evil' ? ['shadow', 'mefaits', 'Méfaits'] : ['legend', 'records', 'Records'];
  const open = () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('victory', vk, vt); };
  const co = app.state.companies[n.company];
  if (n.kind !== 'evil') app.audio.play('cash');
  else if (!scenes || !co) app.audio.play('bell'); // la scène du méfait s'ouvre sur le projecteur, sans cloche
  if (!scenes || n.kind === 'deed' || !co) { toast(prefix + n.text, { kind: n.kind === 'evil' ? 'warn' : 'money', timeout: 12000, action: label, onAction: open }); return; }
  const kind = n.kind === 'evil' ? 'evil' : 'record';
  const tier = shownTier(co, assetWorth(app.state, co.id));
  const held = { record: recordsHeld(app.state, co.id), evil: recordsHeld(app.state, co.id, 'evil') };
  held[kind] = held[kind].filter((id) => id !== n.record); // l'objet n'est pas encore à sa place : il y vole
  held.table = kind === 'evil'; // le premier méfait : sa table l'attend déjà (elle n'est dressée que pour un méfait exposé)
  const office = officeOf(co, tier, !!co.blacklisted, held);
  const item = new Image(); item.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(honourSVG(kind, n.record, { size: 192 }));
  const logo = new Image(); logo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoBadge(co.logo, co.color, 96).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
  const name = (kind === 'evil' ? EVIL : RECORDS)[n.record]?.name || '';
  playScene(kind === 'evil' ? 'grim' : 'trophy', { title: kind === 'evil' ? `Méfait : « ${name} »` : `Record : « ${name} »`, text: prefix + n.text, color: co.color, variant: { office, item, logo, slot: honourSpot(tier, !!co.blacklisted, kind, n.record, held[kind]), id: n.record }, buttons: [{ label, value: 'see', kind: 'ghost' }] }, (v) => { if (v !== 'see') return false; open(); return true; });
}
// Le navire le plus cher d'une compagnie : la maquette du bureau, et celui qui la représente dans un film.
const flagship = (co) => shipsOf(app.state, co.id).sort((a, b) => eco.shipValue(app.state, b) - eco.shipValue(app.state, a))[0];
// Le bureau d'une compagnie à un niveau donné, pour une scène (la maquette : son navire le plus cher).
// held : les records et méfaits exposés (par défaut, tous ceux de la compagnie).
function officeOf(co, tier, shadow = !!co.blacklisted, held = { record: recordsHeld(app.state, co.id), evil: recordsHeld(app.state, co.id, 'evil') }) {
  const best = flagship(co);
  const model = best ? { typeId: best.type, color: co.color, logo: co.logo, name: best.name } : null;
  return officeShot({ tier, shadow, color: co.color, logo: co.logo, model, held });
}
// Nouveau niveau : la scène de l'ascenseur (scenes-office.js), qui passe par les pièces des niveaux franchis. Le son
// de la scène, s'il est fourni (sons/scene-office.mp3), remplace la caisse.
function levelUp(co, from, to) {
  const T = OFFICE_TIERS[to], n = OFFICE_TIERS.length;
  const several = app.state.companies.filter((c) => c.human).length > 1; // partie à plusieurs : à qui est le bureau
  if (!scenesOn()) { app.audio.play('cash'); toast(several ? `🏢 ${co.name} atteint le niveau ${to + 1}/${n} : ${T.name}.` : `🏢 Niveau ${to + 1}/${n} atteint : ${T.name}.`, { kind: 'money', timeout: 9000 }); return; }
  if (!app.audio.hasSceneSound('office')) app.audio.play('cash');
  const rooms = [];
  for (let t = from; t <= to; t++) rooms.push(officeOf(co, t));
  playScene('office', { title: several ? `Un nouveau bureau pour ${co.name} !` : 'Un nouveau bureau !', text: `Niveau ${to + 1}/${n} atteint : ${T.name}. ${T.text}`, color: co.color, variant: { rooms, from, to, levels: n } });
}

// Confiance et vertu : chaque événement ponctuel (pétrole au départ, amende, aide…) fait descendre sous la réputation un
// chiffre et sa cause (choix du propriétaire 2026-12-24 : la note bougeait sans qu'on sache pourquoi), avec son son (hausse
// ou baisse), même sous un point. La lente dérive quotidienne (conduite propre, oubli) reste muette : son chiffre et sa
// cause n'apparaissent qu'à chaque point cumulé.
const standingSeen = new WeakMap();
function standingFloats(c) {
  const pings = c.standingPings || {};
  c.standingPings = null;
  const prev = standingSeen.get(c);
  if (!prev) { standingSeen.set(c, { t: c.confidence, v: c.virtue, slow: { t: {}, v: {} } }); return; }
  // La cause qui a le plus pesé dans le sens du chiffre montré (« Bureau → Réputation » les donne toutes).
  const why = (by, d) => Object.entries(by).filter(([, v]) => v * d > 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0]?.[0];
  let delay = 0;
  const float = (d, icon, cause) => {
    const r = localRect($('#hud-rep')); // en px de l'interface (zoom de ui/scale.js)
    const f = h('span.float-delta', { class: d > 0 ? 'pos' : 'neg', style: { left: `${Math.round(r.left + r.width / 2)}px`, top: `${Math.round(r.bottom + 6 + (delay / 180) * 34)}px` } }, [h('b', `${d > 0 ? '+' : '−'}${num1(Math.abs(d))} ${icon}`), cause ? h('span', cause) : null]);
    document.body.append(f);
    setTimeout(() => f.remove(), 4600);
    delay += 180;
  };
  for (const [k, key, icon, up, down] of [['t', 'confidence', '🤝', 'trustUp', 'trustDown'], ['v', 'virtue', '💚', 'virtueUp', 'virtueDown']]) {
    const all = Object.entries(pings[key] || {}), now = Object.fromEntries(all.filter(([src]) => !STANDING_DRIFT.has(src)));
    for (const [src, v] of all) if (STANDING_DRIFT.has(src)) prev.slow[k][src] = (prev.slow[k][src] || 0) + v;
    const e = Object.values(now).reduce((a, v) => a + v, 0);
    if (Math.abs(e) >= 0.05) {
      float(e, icon, why(now, e));
      app.audio.play(e > 0 ? up : down); // la file de ui/audio.js joue cloche, puis confiance, puis vertu
    }
    prev[k] += e;
    const d = c[key] - prev[k]; // dérive lente, sans son
    if (Math.abs(d) < 1) continue;
    prev[k] += d;
    float(d, icon, why(prev.slow[k], d));
    prev.slow[k] = {};
  }
}

function updateHud() {
  if (app.mode !== 'game') return;
  const s = app.state, c = app.company();
  const logoKey = c.logo + c.color;
  const logoEl = $('#hud-company-logo');
  if (logoEl.dataset.key !== logoKey) { logoEl.innerHTML = logoBadge(c.logo, c.color, 42); logoEl.dataset.key = logoKey; }
  $('#hud-company-name').textContent = c.name;
  paintRibbon(app, c); // l'argent, la date et le navire sélectionné, sur leurs tambours (ui/ribbon.js)
  paintRespect(app, c); // la confiance, la vertu et l'étoile de la réputation (ui/respect.js)
  standingFloats(c);
  paintHudPact(app, c); // la promesse aux actionnaires, dans son cadre (ui/pact.js)
  paintMusic(app); // aussi coupée ou remise par ☰ → Son ou le juke-box
  paintTimeKeys($('#hud .speed'), app.speed, defaultSpeed());
  // Compteurs rouges (comme des courriels non lus), notifications importantes et standing
  // (musique) : recalculés au plus deux fois par seconde.
  const now = performance.now();
  if (!app.alertsAt || now - app.alertsAt > 500 || app.alertsKey !== c.id) {
    app.alertsAt = now;
    app.alertsKey = c.id;
    const u = unreadCounts(s, ctx, c.id);
    // Bouton Flotte (choix du propriétaire 2026-12-10) : combien de vos navires attendent vos ordres à quai, toujours
    // affiché tant qu'il y en a (lu ou pas), dans la couleur de la compagnie. Les paiements restent dans les Alertes.
    const idle = shipsOf(s, c.id).filter(waitsForOrders).length, badge = $('#badge-fleet');
    const bKey = `${idle}|${c.color}`;
    if (badge.dataset.key !== bKey) {
      badge.dataset.key = bKey;
      badge.textContent = idle || '';
      badge.style.background = c.color;
      badge.style.color = emblemInk(c.color);
      badge.title = idle > 1 ? `${idle} navires à quai attendent vos ordres` : '1 navire à quai attend vos ordres';
    }
    badge.hidden = !idle;
    const ab = $('#badge-alerts');
    ab.textContent = u.alerts || '';
    ab.hidden = !u.alerts;
    ab.classList.toggle('urgent', u.urgent);
    $('#news-new').hidden = !hasUnread(s, seenOf(s, c.id).news); // losange sarcelle sur le 📰 de la barre : du nouveau dans le journal
    checkLevels(s);
    warmOffice(shownTier(c, assetWorth(s, c.id)), !!c.blacklisted, { evil: recordsHeld(s, c.id, 'evil') }); // le panneau Bureau s'ouvre alors sans attendre ses images
    renderOpps(app); // cartes d'opportunité (affaires en or, aide d'urgence)
    app.audio.setMusicTier(...musicTier(s, c));
    app.audio.setMusicMood(musicMood(s, c));
    // Juke-box : les chansons méritées se débloquent pour toutes les parties, même sans le son.
    const day = Math.floor(s.t / HOURS_PER_DAY);
    if (app.unlockDay !== day) { app.unlockDay = day; unlockEarned(s, (x) => netWorth(s, x.id)); }
    updateStandings(s, c.id);
    updateVictoryRail(s, c);
    updateAdvisorRail(app); // bouton « Conseil » : point vert s'il a du nouveau
  }
  paintRail(app); // le panneau de commande : boutons allumés, lampes, interrupteur
  $('#hud-company').classList.toggle('switchable', otherPlayer() != null);
}

app.defaultSpeed = defaultSpeed; // lue par les boutons du temps sous une scène (ui/scenes.js)
app.setSpeed = (v) => {
  app.speed = v;
  if (v > 0) app.moneyHold = false; // vous relancez le temps : la pause d'un coup dur est levée
  if (v > 0 && app.state && shipsOf(app.state, app.ui.activeCompany).length === 0 && app.state.orders.every((o) => o.owner !== app.ui.activeCompany) && app.state.t < 24 * 3) {
    toast('Astuce : achetez d\'abord un navire chez le courtier 🏗️.', { action: 'Courtier', onAction: () => app.open('broker') });
  }
  updateHud();
};

// Une vitesse choisie à la main l'emporte sur le ralenti d'un petit film (ui/smallfilm.js) ; la pause, non.
const pickSpeed = (v) => { if (v) keepSpeed(); app.setSpeed(v); };
$('#hud').addEventListener('click', (e) => {
  const b = e.target.closest('[data-speed]');
  if (b) pickSpeed(+b.dataset.speed);
});
// Double-clic sur ▶, ▶▶ ou ▶▶▶ : devient la vitesse par défaut (contour rouge sombre). La pause ne peut pas l'être.
$('#hud').addEventListener('dblclick', (e) => {
  const b = e.target.closest('[data-speed]');
  const v = b ? +b.dataset.speed : 0;
  if (v < 1 || v > 3) return;
  setDefaultSpeed(v);
  updateHud();
  toast(`Vitesse par défaut : ${'▶'.repeat(v)}`, { timeout: 2000 });
});
$('#hud-company').addEventListener('click', () => {
  const next = otherPlayer();
  if (next != null) switchCompany(next); else app.open('office');
});
// La réputation ouvre l'onglet Réputation du bureau (détail de la confiance et de la vertu).
const openStanding = (e) => { e.stopPropagation(); app.open('office', null, 'compagnie'); };
// Phrase coupée (une ligne, « … ») : la bulle au survol la donne en entier ; entière, pas de bulle (celle de la réputation).
// Mesurée à l'entrée de la souris, avant la bulle du jeu (ui/tooltip.js écoute pointerover sur le document) :
// entière, le title (déjà traduit) est mis de côté le temps du survol, puis remis.
$('#hud-quote').addEventListener('pointerover', (e) => {
  const q = e.currentTarget, cut = q.scrollWidth > q.clientWidth + 1;
  if (cut && !q.hasAttribute('title') && q.dataset.tip) q.title = q.dataset.tip;
  else if (!cut && q.hasAttribute('title')) { q.dataset.tip = q.title; q.removeAttribute('title'); }
});
$('#hud-quote').addEventListener('pointerout', (e) => {
  const q = e.currentTarget;
  if (q.contains(e.relatedTarget)) return;
  if (q.dataset.tip && !q.hasAttribute('title')) q.title = q.dataset.tip;
  delete q.dataset.tip;
});
// Ce qui est emprunté ouvre l'onglet Argent (emprunter, rembourser).
const openMoney = (e) => { e.stopPropagation(); app.open('office', null, 'finances'); };
for (const [id, go] of [['#hud-rep', openStanding], ['#hud-debt', openMoney]]) {
  $(id).addEventListener('click', go);
  $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
}
$('#hud-menu').addEventListener('click', () => gameMenu(app)); // menu ☰ : ui/gamemenu.js
document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => {
  const type = b.dataset.panel;
  if (app.ui.panel?.type === type) app.close(); else app.open(type);
}));
document.querySelectorAll('[data-victory]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.victory;
  if (app.ui.panel?.type === 'victory' && app.ui.panel.id === k) app.close(); else app.open('victory', k);
}));

function turnBanner(company) {
  const el = h('div.turn-banner', [h('div.turn-card', [
    h('span.badge-wrap', { html: logoBadge(company.logo, company.color, 96) }),
    h('div', [h('h2', company.name), h('p', 'À vous de jouer')]),
  ])]);
  document.body.append(el);
  setTimeout(() => el.remove(), 2000);
}

// À plusieurs : le joueur suivant encore en course, ou null. Une compagnie en faillite à l'écran laisse toujours la place à
// un joueur qui reste, même seul (sinon il ne retrouvait plus sa compagnie).
function otherPlayer() {
  const list = app.state.companies.filter((c) => c.human && !c.bankrupt), i = list.findIndex((c) => c.id === app.ui.activeCompany);
  return i < 0 ? list[0]?.id ?? null : list.length > 1 ? list[(i + 1) % list.length].id : null;
}
function switchCompany(id, { banner = true } = {}) {
  app.ui.activeCompany = id;
  app.ui.selectedShip = null;
  registerStateShips(app.state, id); // son nom perd le surligneur dans les phrases, celui du joueur d'avant le reprend
  if (banner) turnBanner(app.company());
  if (app.ui.panel && app.ui.panel.type !== 'port' && app.ui.panel.type !== 'markets' && app.ui.panel.type !== 'news' && app.ui.panel.type !== 'help') app.close();
  const home = PORTS[app.company().homePort];
  app.map.centerOn(home.lon, home.lat, app.map.view.scale);
  app.refresh();
}

// ---------- Notifications ----------
// ---------- Scènes d'événements et fenêtres qui s'ouvrent seules ----------
// Un petit film qui ne demande rien joue à gauche sans arrêter la partie (ui/smallfilm.js, choix du propriétaire, 2026-12-25).
// Un grand moment, une décision (`big` ou `next`) ou l'encaissement d'un contrat livré arrêtent le temps ; les fenêtres
// passent l'une après l'autre. Choix du propriétaire (2026-12-07) : une scène au milieu ne relance plus le temps d'elle-même,
// le joueur choisit la vitesse sous la scène (ui/scenes.js, app.sceneSpeed), appliquée quand la dernière fenêtre se
// ferme ; fermée sans choix, le jeu reste en pause. Sans scène dans la file (encaissement seul), le temps repart à la
// vitesse par défaut, sauf si l'une des fenêtres demande de rester en pause (décision prise, navire qui attend ses ordres).
app.sceneQueue = [];
function popup(show, after = null) {
  app.sceneQueue.push({ show, after });
  app.speed = 0;
  if (app.sceneQueue.length === 1) nextScene();
}
app.bigFilm = (kind, opts, after = null) => popup(() => showScene(app, kind, opts), after);
// Rend true si le film joue en petit : sa légende et son bouton remplacent alors le message.
function playScene(kind, opts, after = null) {
  const small = playsSmall(kind, opts);
  if (small) smallFilm(app, kind, opts, after); else app.bigFilm(kind, opts, after);
  return small;
}
// La partie change (chargée, quittée) : ses fenêtres et ses films s'en vont avec elle, sans réponse. La file est neuve : celle
// d'avant ne peut plus ni bloquer ni vider celle-ci (nextScene).
function dropScenes() {
  document.querySelectorAll('.scene-wrap, .trif, .passing, .passing-all').forEach((w) => w.remove());
  app.sceneQueue = [];
  app.sceneHold = false; app.sceneSpeed = null; app.sceneTimed = false;
}
async function nextScene() {
  const queue = app.sceneQueue, s = queue[0];
  if (!s) return;
  const game = app.state;
  let holds = false;
  try {
    const v = await s.show();
    if (s.after && app.state === game) holds = await s.after(v);
  } catch (e) { caught(e, 'window'); } // une fenêtre ou sa suite en échec ne doit jamais bloquer la file
  if (app.sceneQueue !== queue) return; // partie chargée ou quittée entre-temps (dropScenes)
  if (app.state !== game) { dropScenes(); return; }
  if (holds) app.sceneSpeed = null; // une décision qui demande la pause l'emporte sur une vitesse choisie plus tôt dans la file
  app.sceneHold = app.sceneHold || !!holds;
  app.sceneQueue.shift();
  if (app.sceneQueue.length) { nextScene(); return; }
  const hold = app.sceneHold, pick = app.sceneSpeed, timed = app.sceneTimed;
  app.sceneHold = false; app.sceneSpeed = null; app.sceneTimed = false;
  if (pick != null && app.mode === 'game' && !app.state.over) { app.setSpeed(pick); return; } // la vitesse choisie sous la scène
  if (timed) return; // une scène fermée sans choisir de vitesse : le jeu reste en pause
  // Tant qu'un navire attend vos ordres (pause auto), aucune fenêtre ne relance le temps : il repart quand le
  // dernier navire en attente reçoit les siens (autoResume), ou quand vous le relancez vous-même.
  if (!hold && !app.moneyHold && app.mode === 'game' && !app.state.over && !(app.state.settings.autoPause && awaitingOrders() > 0)) app.speed = defaultSpeed();
}
const companyColor = (id) => app.state.companies[id ?? app.ui.activeCompany]?.color || '#c0392b';
// Le navire d'une notification, pour la scène : celui de la partie, ou sa fiche d'ancien navire
// s'il vient de disparaître (naufrage, saisie).
function noteShip(n) {
  if (n.shipId == null) return null;
  const ship = shipById(app.state, n.shipId);
  if (ship) return sceneShipOf(app.state, ship);
  const past = app.state.companies[n.company]?.pastShips?.find((p) => p.id === n.shipId);
  return past ? sceneShipOf(app.state, { ...past, owner: n.company, condition: 40, cargo: true }) : null;
}

// Votre compagnie dans un film qui montre d'abord le navire d'une autre.
function ownOf(id) {
  const co = app.state.companies[id ?? app.ui.activeCompany], ship = flagship(co);
  return { color: co.color, logo: co.logo, ship: ship ? sceneShipOf(app.state, ship) : null };
}

// Un coup de « Frapper ses affaires » contre une rivale : son vrai navire, à ses couleurs (la note porte le détail, sim/warroom.js).
// Cargaison noire livrée : le film de ce qui a vraiment été livré (choix du propriétaire : « ce n'est pas qu'un colis »).
// Entrepôt : la note → [variante du film, titre].
const depotFilm = (n) => ({
  'entrepot-construit': ['built', 'Votre entrepôt ouvre'],
  'entrepot-vol': ['theft', 'Vol à l\'entrepôt'],
  'entrepot-avarie': [{ eau: 'water', feu: 'fire', nuisibles: 'pests' }[n.cause] || 'water', 'Marchandises abîmées'],
  'entrepot-degats': [n.cause === 'feu' ? 'blaze' : 'storm', 'Entrepôt endommagé'],
})[n.kind] || null;
const DARK_TITLES = { armes: 'Armes livrées', drogue: 'Drogue livrée', migrants: 'Passagers débarqués', contrefacons: 'Contrefaçons livrées', cigarettes: 'Cigarettes livrées', dechets: 'Déchets déversés' };
const CAMPAIGN_TITLES = { sabotage: 'Sabotage', sabotageSea: 'Sabotage en mer', pirates: 'Pirates payés', officials: 'Fonctionnaires achetés', price: 'Guerre des prix', press: 'Campagne de presse' };
function campaignSceneOpts(hit, payer) {
  return { variant: hit.kind, own: ownOf(payer), logo: app.state.companies[hit.target]?.logo, title: CAMPAIGN_TITLES[hit.kind] || 'Vous frappez ses affaires', color: companyColor(hit.target), ship: noteShip({ shipId: hit.shipId, company: hit.target }) };
}

// Bagarre d'équipage sur les quais (sim/brawl.js) : votre navire et celui de la rivale, à quai dans ce port ; la fin du
// film dit qui l'a emporté (variante win / lose).
function brawlSceneOpts(n) {
  const rival = shipById(app.state, n.rivalShipId);
  return { variant: n.won ? 'win' : 'lose', title: n.won ? 'Bagarre gagnée' : 'Bagarre perdue', rival: sceneShipOf(app.state, rival), rivalColor: rival ? companyColor(rival.owner) : null };
}

// Le vote des actionnaires sur une offre de rachat (sim/takeover.js, note.vote) : un film puis l'autre (ui/bigboard.js),
// aux couleurs et emblèmes des deux compagnies ; les bulletins suivent la chance annoncée, la majorité le verdict.
function voteSceneOpts(n, text) {
  const v = n.vote, b = app.state.companies[v.by], t = app.state.companies[v.target], style = nextVoteStyle();
  const title = n.company === v.target ? (v.yes ? 'Vos actionnaires vendent' : 'Vos actionnaires refusent')
    : v.yes ? `Les actionnaires de ${t.name} acceptent` : `Les actionnaires de ${t.name} refusent`;
  return { title, text, color: b.color, variant: { style, yes: v.yes, votes: voteBallots(style === 'balls' ? 7 : 6, v.odds ?? 0.5, v.yes, v.id ?? 0), buyer: { color: b.color, logo: b.logo }, target: { color: t.color, logo: t.logo } } };
}

// Une notification qui échoue ne perd pas les suivantes ; le temps s'arrête, une décision a pu passer à la trappe.
let noteAt = null;
function safeNotes(notes) {
  noteAt = null;
  try { return handleNotes(notes); } catch (e) {
    caught(e, `note ${noteAt?.kind ?? ''}`);
    const rest = notes.slice(notes.indexOf(noteAt) + 1);
    if (noteAt && rest.length) safeNotes(rest);
    app.speed = 0;
    return true;
  }
}
function handleNotes(notes) {
  let paused = false, switched = false;
  const scenes = scenesOn();
  const prefixOf = (n) => (n.company != null && app.state.companies.filter((c) => c.human).length > 1 ? `${app.state.companies[n.company].name} : ` : '');
  const sceneOpts = (n, extra = {}) => ({ text: prefixOf(n) + n.text, color: companyColor(n.company), logo: app.state.companies[n.company ?? app.ui.activeCompany]?.logo, ship: noteShip(n), ...extra });
  const parcelOf = (n) => { const o = n.offer || n.report?.offer; return o && parcelLook(o); }; // le colis de l'offre, le même dans tous ses films
  const paidScene = (n, extra = {}) => n.darkKind ? ['darkpaid', sceneOpts(n, { variant: n.darkKind, title: DARK_TITLES[n.darkKind], ...extra })] : ['paid', sceneOpts(n, { variant: nextPaid(), parcel: parcelOf(n), ...extra })];
  // Un navire qui vient de livrer : le message de paiement suffit.
  const delivered = new Set(notes.filter((n) => n.kind === 'payment').map((n) => n.shipId));
  const crewUps = []; // points de spécialité gagnés : une scène par compagnie (ou rien de plus que la ligne de nouvelles)
  const iceChanges = []; // gel et dégel du jour : une scène par sorte (port ou passage, gel ou dégel)
  const waiting = notes.filter((n) => n.kind === 'idle' || n.kind === 'prospect' || n.kind === 'contacts'); // navires qui attendent vos ordres
  for (const n of notes) {
    noteAt = n;
    if (quietNote(app, n)) continue; // première partie : une affaire à saisir attend que son coin de l'écran soit ouvert
    if (lossNote(n)) { app.moneyHold = true; paused = true; } // coup dur : le temps attend que vous le relanciez
    if (n.kind === 'crew') { crewUps.push(n); continue; }
    // Conseiller : un cap franchi, le conseil du mois, un concurrent à freiner. La boîte qui parle, sans arrêter le temps.
    if (n.kind === 'advisor' && n.tip && !app.state.settings.noLetter && notes.some((x) => x.kind === 'month' && x.company === n.company)) continue; // dans la lettre du mois
    if (n.kind === 'advisor' || n.kind === 'leader') { advisorSay(app, n); continue; } // un dirigeant de l'ordinateur parle dans la même boîte (sim/leadersay.js)
    if (n.kind === 'ice') { if (scenes && worldScenesOn()) iceChanges.push(n); else toast(`❄ ${n.text}`, { timeout: 9000 }); continue; }
    if (n.kind === 'iceSoon') { toast(`❄ ${prefixOf(n)}${n.text}`, { kind: 'warn', timeout: 10000 }); continue; }
    // La lettre du mois (ui/letter.js) : le résultat, ce qui a compté, et le conseil du mois (note « advisor » du même jour).
    if (n.kind === 'month') { monthNote(app, n, notes.find((x) => x.kind === 'advisor' && x.tip && x.company === n.company)); continue; }
    // Affaires noires : la proposition, les saisies, et ce qu'on lit ensuite dans les nouvelles.
    // Le tableau d'un gang, à quai, cales vides (sim/dark.js) : la scène du marché, puis les affaires au choix.
    if (n.kind === 'darkoffer') {
      const cid = n.company;
      popup(async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); await darkOfferDialog(app, n); }, () => { const s = shipById(app.state, n.shipId); return !s || s.status !== 'port' || s.port !== n.port || !!s.dark || !!s.cargo || !!s.seized; });
      continue;
    }
    // Vos contacts reviennent (sim/mafia.js) : la scène du gang qui a trouvé (SCENES.contacts, du fil des scènes ; sinon un
    // mot), puis l'affaire ou le service ; bredouilles, un mot. Le navire attend ensuite vos ordres, comme après un démarchage.
    if (n.kind === 'contacts') {
      const cid = n.company, wait = app.state.settings.autoPause;
      const go = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('ship', n.shipId, 'contrats'); app.focusShip(n.shipId); };
      if (wait) { paused = true; if (cid !== app.ui.activeCompany && !switched) { switchCompany(cid); switched = true; } }
      if (!n.found) { toast(prefixOf(n) + n.text, { timeout: 10000, action: 'Voir', onAction: go }); continue; }
      app.audio.play('opportunity');
      const open = async () => {
        if (cid !== app.ui.activeCompany) switchCompany(cid);
        const ship = shipById(app.state, n.shipId), j = app.state.companies[cid]?.darkBoard?.[n.port]?.find((x) => x.id === n.jobId);
        if (n.what === 'job' && ship && j) await takeDialog(app, ship, j);
        else if (n.favourId != null) await favourDialog(app, n.favourId);
        return wait;
      };
      if (scenes && SCENES.contacts) playScene('contacts', sceneOpts(n, { variant: { flag: PORTS[n.port]?.flag }, next: true }), open);
      else { toast(prefixOf(n) + n.text, { kind: 'money', timeout: 10000, action: 'Voir', onAction: go }); popup(open, () => wait); }
      continue;
    }
    // Une étoile gagnée ou perdue auprès d'un gang (sim/mafia.js) : la scène du pays (SCENES.gangLevel), sinon un mot.
    if (n.kind === 'gangLevel') {
      const cid = n.company, up = n.to > n.from, variant = `${n.flag}-${up ? n.to : `down-${n.from}`}`;
      if (!(scenes && app.audio.sceneSong('gangLevel', variant))) app.audio.play(up ? 'cash' : 'bell'); // la quatrième étoile a sa chanson : pas de caisse par-dessus
      const see = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('port', n.port); };
      if (scenes && SCENES.gangLevel) playScene('gangLevel', sceneOpts(n, { variant }));
      else toast(prefixOf(n) + n.text, { kind: up ? 'money' : 'warn', timeout: 12000, action: 'Voir', onAction: see });
      continue;
    }
    // Le partenariat d'un gang (sim/mafia.js PARTNER) : la fenêtre des trois sorties quand il commence, un mot sinon
    // (l'avertissement à la deuxième vente, une cargaison livrée, la fin, le retard).
    if (n.kind === 'partner') {
      const cid = n.company, see = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('port', n.port); };
      if (n.step === 'start') {
        app.audio.play('bell');
        toast(prefixOf(n) + n.text, { kind: 'bad', timeout: 15000, action: 'Décider', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); partnerDialog(app, n.port); } });
        const decide = async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); await partnerDialog(app, n.port); return true; };
        // le film d'abord (le bar du quai, un billet rendu, le sourire), la fenêtre des trois sorties ensuite
        if (scenes && SCENES.partner) playScene('partner', sceneOpts(n, { variant: PORTS[n.port]?.flag, title: 'Le partenariat', next: true }), decide);
        else popup(decide);
      } else toast(prefixOf(n) + n.text, { kind: n.step === 'done' ? 'money' : 'warn', timeout: n.step === 'warn' ? 15000 : 10000, action: 'Voir', onAction: see });
      continue;
    }
    // La première prise étouffée par la Mafia (sim/cover.js) : le film (SCENES.hushed) quand elle étouffe l'affaire, sinon un mot ;
    // un mot aussi quand la compagnie devient couverte, quand la mission due est faite, ou quand l'addition arrive.
    if (n.kind === 'hushed') {
      const cid = n.company, see = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('alerts'); };
      if (n.step === 'late') { app.speed = 0; app.audio.play('sunk'); } else app.audio.play('bell');
      if (n.step === 'found' && scenes && SCENES.hushed) playScene('hushed', sceneOpts(n, { variant: n.flag, parcel: n.offer && parcelLook(n.offer), cargo: n.darkKind }));
      else toast(prefixOf(n) + n.text, { kind: n.step === 'late' ? 'bad' : n.step === 'found' ? 'warn' : 'info', timeout: n.step === 'found' ? 20000 : 14000, action: n.step === 'found' ? 'Voir' : null, onAction: see });
      continue;
    }
    // Un service rendu, payé, en retard, ou la police à la planque (sim/mafia.js) : un mot.
    if (n.kind === 'favour') {
      if (n.amount) app.audio.play('cash');
      toast(prefixOf(n) + n.text, { kind: n.raid || n.warn ? 'warn' : n.amount ? 'money' : 'info', timeout: 10000, action: n.shipId != null && shipById(app.state, n.shipId) ? 'Voir' : null, onAction: () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('ship', n.shipId); app.focusShip(n.shipId); } });
      continue;
    }
    // La grosse affaire de l'année (sim/bigjob.js) : même voiture noire, trois affaires au choix.
    if (n.kind === 'bigoffer') {
      const cid = n.company;
      popup(async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); await bigOfferDialog(app, n); }, () => !!shipById(app.state, n.shipId)?.dark || !!shipById(app.state, n.shipId)?.seized);
      continue;
    }
    // Passager de marque arrêté (la vendetta commence : la fenêtre du prix du sang suit) ou la Mafia qui frappe (sim/dark.js).
    if (n.kind === 'vendetta') {
      const cid = n.company;
      app.speed = 0;
      app.audio.play('sunk');
      toast(prefixOf(n) + n.text, { kind: 'bad', timeout: 20000 });
      popup(async () => {
        if (cid !== app.ui.activeCompany) switchCompany(cid);
        if (n.caught) await vendettaDialog(app, n.flag);
        else await dialog({ title: n.struck === 'blast' ? 'Explosion à quai' : 'Navire disparu', body: h('p', n.text), buttons: [{ label: 'Compris', value: 'ok', kind: 'primary' }] });
      }, () => true); // une perte : le jeu reste en pause
      continue;
    }
    if (n.kind === 'seized') {
      const cid = n.company;
      app.speed = 0;
      app.audio.play('sunk');
      toast(prefixOf(n) + n.text, { kind: 'bad', timeout: 20000, action: 'Décider', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); seizedDialog(app, n.shipId); } });
      const decide = async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); await seizedDialog(app, n.shipId); return true; };
      if (scenes) playScene(n.seized?.by === 'justice' ? 'customs' : 'gang', sceneOpts(n, { title: n.seized?.by === 'justice' ? 'Navire confisqué' : n.seized?.kind === 'crew' ? 'Équipage enlevé' : 'Navire aux mains d\'un gang', next: true }), decide);
      else popup(decide);
      continue;
    }
    // Alerte du courtier : « Voir » ouvre l'onglet Occasion sur l'annonce trouvée.
    if (n.kind === 'broker') {
      // Alerte du courtier : la scène du quai avec le navire de l'annonce (choix du propriétaire : l'avis passait
      // inaperçu) ; « Voir l'annonce » ouvre le courtier dessus, le temps reste arrêté. Case « ne plus montrer » :
      // l'alerte revient en notification (une alerte est privée : elle ne va pas dans le journal, public).
      const cid = n.company, listing = app.state.used.find((l) => l.id === n.listingId);
      const see = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('broker', null, 'occasion', { focus: `listing-${n.listingId}` }); };
      if (scenes && listing && brokerScenesOn()) {
        const mute = h('label.check', { title: 'À réactiver dans le menu ☰ (Alertes du courtier).' }, [
          h('input', { type: 'checkbox', onchange: (e) => setBrokerScenesOn(!e.target.checked) }), ' Ne plus montrer ces scènes (juste une notification)']);
        playScene('brokerfound', { content: [h('p', `${prefixOf(n)}${n.text}`), mute], color: LISTING_COLOR, ship: sceneListing(listing), buttons: [{ label: 'Voir l\'annonce', value: 'see', kind: 'primary' }] },
          async (v) => { if (v !== 'see') return false; see(); return true; });
      } else toast(`🔔 ${prefixOf(n)}${n.text}`, { timeout: 15000, action: 'Voir', onAction: see });
      continue;
    }
    // La suite d'une opportunité (sim/sequels.js) : ce qui est arrivé à un port ; sa page dit comment en sortir.
    if (n.kind === 'sequel' || n.kind === 'piratePort') {
      toast(prefixOf(n) + n.text, { kind: n.tone === 'bad' ? 'warn' : 'info', timeout: 14000, action: 'Le port', onAction: () => app.open('port', n.port) });
      continue;
    }
    // Grands travaux (sim/works.js) : un port s'agrandit pour tout le monde. Le film de l'ouverture (ui/bigworks.js, selon
    // n.works : le projet, son port, sa sorte, la marchandise ou la cale qu'il ouvre), « Le port » à portée de main ;
    // sans les scènes ou en « nouvelle » pour les événements du monde (menu ☰ → Scènes), la nouvelle seule.
    if (n.kind === 'works') {
      const see = () => app.open('port', n.port);
      if (scenes && worldScenesOn()) playScene('portWorks', { variant: n.works, text: n.text, buttons: [{ label: 'Le port', value: 'see', kind: 'primary' }] }, async (v) => { if (v !== 'see') return false; see(); return true; });
      else toast(n.text, { kind: 'info', timeout: 12000, action: 'Le port', onAction: see });
      continue;
    }
    // Le Trident des Sept Mers (sim/trident.js) : l'annonce du 1er juin et la nuit du 15 septembre, plein écran, une fois pour tous
    // les joueurs (le vainqueur aux commandes, s'il doit choisir son prix) ; la caisse trouvée ; le reste, un mot.
    if (n.kind === 'trident') {
      const here = () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); };
      if (n.step === 'open' || n.step === 'gala' || n.step === 'closed') {
        const all = notes.filter((m) => m.kind === 'trident' && m.step === n.step), lead = all.find((m) => m.company === n.winner) || all.find((m) => m.company === app.ui.activeCompany) || all[0];
        if (n !== lead) continue;
        popup(async () => { if (n.company === n.winner) here(); if (n.step === 'open') await juneShow(app, n); else if (n.step === 'gala') await tridentEvening(app); else { await specialEdition(app); await crateDialog(app); } });
        continue;
      }
      if (n.quiet) continue; // la carte et la fenêtre du défi suffisent
      if (n.step === 'rescue') { popup(async () => { here(); await rescueDialog(app); }); continue; } // premier à un appel : l'équipage ou la cargaison
      const good = n.good || n.step === 'country' || n.step === 'flag' || n.step === 'grain' || n.step === 'granaryFull' || n.step === 'favour';
      const loud = n.step === 'clue' || n.step === 'raceAsk' || n.step === 'call';
      if (loud) app.audio.play('bell');
      toast(prefixOf(n) + n.text, { kind: good ? 'money' : n.warn || n.step === 'flagLost' || n.step === 'flagLight' ? 'warn' : 'info', timeout: loud ? 15000 : 9000, action: n.step === 'favour' ? null : 'Voir', onAction: () => { here(); if (!challengeDialog(app)) app.open('news'); } });
      continue;
    }
    // Défilé du salon naval annoncé (sim/boatshow.js) : la nouvelle, « Inscrire » ouvre la fenêtre des inscriptions ; la
    // carte reste dans la colonne des opportunités jusqu'au 1er janvier. Le rappel, un mois avant (n.remind) : la carte
    // revient même fermée et arrive avec son flash ; « Voir » si vous avez déjà des inscrits.
    if (n.kind === 'boatshow') {
      if (n.remind) delete app.state.companies[n.company]?.dismissedOpps?.[`show:${n.year}`];
      if (n.company !== app.ui.activeCompany) continue;
      app.audio.play('opportunity');
      if (n.remind) breakingNews(app, n.company, `show:${n.year}`);
      toast(n.text, { kind: 'info', timeout: 15000, action: n.entered ? 'Voir' : 'Inscrire', onAction: () => boatShowDialog(app) });
      continue;
    }
    // Salon naval de janvier (course technologique) : la fenêtre de l'année, « Voir » ouvre l'onglet Neuf. L'année d'un
    // défilé (sim/boatshow.js, jugé le même jour), la cérémonie à la place : les progrès, puis les notes et la parade,
    // sans détour vers l'onglet Neuf (ui/salon.js).
    if (n.kind === 'techshow') {
      const L = app.state.boatShowLast, parade = L?.year === n.year && (Object.keys(L.results).length > 0 || !!L.fireship); // un brûlot : la cérémonie le montre
      popup(async () => { if (parade) await salonCeremony(app, n.year); else if (await techShowDialog(app, n.year)) app.open('broker', null, 'neuf'); });
      continue;
    }
    // Un équipement d'avenir arrive (sim/game.js gearArrives) : son film (scène « newGear »), une seule fois même à
    // plusieurs joueurs ; « Chantier » ouvre l'onglet Chantier d'un de vos navires à quai (dans un port à chantier s'il y
    // en a un). Sans les scènes, ou les événements du monde en « nouvelle », le message sans pause.
    if (n.kind === 'newgear') {
      if (notes.findIndex((m) => m.kind === 'newgear' && m.gear === n.gear) !== notes.indexOf(n)) continue;
      const see = () => {
        const mine = app.state.ships.filter((s) => s.owner === app.ui.activeCompany && s.status === 'port');
        const ship = mine.find((s) => PORTS[s.port]?.repair) || mine[0] || app.state.ships.find((s) => s.owner === app.ui.activeCompany);
        if (ship) app.open('ship', ship.id, 'chantier');
      };
      if (scenes && worldScenesOn() && SCENES.newGear) playScene('newGear', { variant: n.gear, text: n.text, buttons: [{ label: 'Chantier', value: 'see', kind: 'primary' }] }, async (v) => { if (v !== 'see') return false; see(); return true; });
      else toast(n.text, { kind: 'info', timeout: 12000, action: 'Chantier', onAction: see });
      continue;
    }
    // Une marchandise d'avenir arrive (sim/game.js goodsArrive) : son film (ui/bigwares.js), une seule fois même à
    // plusieurs joueurs (une note par compagnie) ; « Marchés » ouvre la marchandise. Sans les scènes, ou les événements du monde
    // en « nouvelle » (menu ☰ → Scènes), le message sans pause.
    if (n.kind === 'newgood') {
      if (notes.findIndex((m) => m.kind === 'newgood' && m.good === n.good) !== notes.indexOf(n)) continue;
      const see = () => { app.form.good = n.good; app.open('markets', null, 'produits'); };
      if (scenes && worldScenesOn()) playScene('newGood', { variant: n.good, text: n.text, buttons: [{ label: 'Marchés', value: 'see', kind: 'primary' }] }, async (v) => { if (v !== 'see') return false; see(); return true; });
      else toast(n.text, { kind: 'info', timeout: 12000, action: 'Marchés', onAction: see });
      continue;
    }
    // Trésorerie sous BANK.lowCash, la banque qui tire sur votre crédit, l'impôt annoncé une semaine
    // avant (plus que la trésorerie : le temps s'arrête si l'arrêt automatique est choisi) : un mot, et le Bureau à portée de main.
    if (n.kind === 'lowCash' || n.kind === 'bankDraw' || n.kind === 'taxWarn') {
      const cid = n.company;
      if (n.kind === 'taxWarn' && app.state.settings.autoPause) paused = true;
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000, action: 'Bureau', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('office', null, 'finances'); } });
      continue;
    }
    // Pacte des actionnaires (sim/pact.js) : le conseil se présente (an 1), la réunion de fin juin (verdict, dédommagement,
    // promesse) ; le temps s'arrête pour elles. La lettre du conseil (promesse en retard) et la réunion close sans réponse :
    // un mot, et l'onglet Bureau → Actionnaires à portée de main.
    // Réunion de fin juin : le film du verdict (tenue, à la limite, rompue), ou à la première (an 1) celui où le conseil se
    // présente ; la fenêtre du choix, puis le chèque s'il y en a un et le tampon sur la promesse choisie. « Plus tard » :
    // la promesse reste à choisir, au Bureau, jusqu'à la date dite.
    if (n.kind === 'pactMeeting') {
      const cid = n.company, co = app.state.companies[cid], V = verdictFilm(co);
      paused = true;
      if (scenes && n.first) playScene('pact', { ...pactFilm(co, 'welcome', { text: prefixOf(n) + n.text }), content: pactIntroText(app.state, co), buttons: [{ label: 'Compris', value: true, kind: 'primary' }] });
      else if (scenes && V) playScene('pact', V.opts);
      popup(() => { if (cid !== app.ui.activeCompany) switchCompany(cid); return pactMeeting(app); },
        async (r) => { if (r && scenes) for (const f of pickFilms(co, r, V?.sheet)) playScene('pact', f); return false; });
      continue;
    }
    if (n.kind === 'pactLetter' || n.kind === 'pactAuto' || n.kind === 'pactSale') { // pactSale : le navire vendu par le conseil vient de partir (sim/pact.js boardSales)
      const cid = n.company, co = app.state.companies[cid], open = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('office', null, 'actionnaires'); };
      if (n.kind === 'pactLetter' && scenes) playScene('pact', { ...pactFilm(co, 'letter', { text: prefixOf(n) + n.text }), buttons: [{ label: 'Actionnaires', value: 'office', kind: 'ghost' }] }, async (v) => { if (v === 'office') open(); return false; });
      else {
        if (n.kind === 'pactLetter' && app.state.settings.autoPause) paused = true;
        toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 16000, action: 'Actionnaires', onAction: open });
      }
      continue;
    }
    // Entrepôt du port d'attache (sim/depot.js) : ouverture, vol, marchandise abîmée, bâtiment endommagé, stock vendu
    // par la banque. « Entrepôt » ouvre la page du port d'attache.
    // Ouragan droit devant (sim/hurricanes.js) : la fenêtre du choix, le temps arrêté jusqu'à la décision.
    if (n.kind === 'hurricane') {
      const cid = n.company;
      paused = true;
      popup(() => { if (cid !== app.ui.activeCompany) switchCompany(cid); return hurricaneWindow(app, n.shipId); }, (decided) => !decided);
      continue;
    }
    // Le choix gardé ou le capitaine ont décidé : un mot, sans arrêter le temps.
    if (n.kind === 'hurricaneAuto') { toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 9000, action: 'Voir', onAction: () => app.focusShip(n.shipId) }); continue; }
    // Ouragan sur un de vos ports : annoncé 24 h avant (un mot), puis il frappe (le film, si le fil des scènes l'a dessiné).
    if (n.kind === 'portStorm') {
      const cid = n.company, open = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('port', n.port); };
      // Le film (ui/bigclime.js) : la ville et ses tours pour un grand port, les palmiers ailleurs ; votre navire à quai s'il y en a un.
      const docked = app.state.ships.find((s) => s.owner === cid && s.port === n.port && s.status !== 'sea');
      if (n.phase === 'fermé' && scenes && SCENES.hurricanePort && hurricaneScenesOn()) playScene('hurricanePort', { force: n.force, variant: (PORTS[n.port]?.size || 0) >= 4 ? 'city' : 'tropical', ship: docked ? sceneShipOf(app.state, docked) : null, title: `${n.storm} sur ${portName(n.port)}`, text: prefixOf(n) + n.text, color: companyColor(cid), logo: app.state.companies[cid]?.logo });
      else toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 12000, action: 'Port', onAction: open });
      continue;
    }
    if (n.kind?.startsWith('entrepot-') || n.kind === 'depotBank') {
      const cid = n.company, see = () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('port', n.port); return true; };
      const film = !n.hurricane && depotFilm(n); // le petit film (ui/scenes.js, scène « warehouse ») ; la vente par la banque n'en a pas, l'ouragan a le sien
      if (scenes && film && depotScenesOn()) playScene('warehouse', { variant: film[0], title: film[1], text: prefixOf(n) + n.text, color: companyColor(cid), logo: app.state.companies[cid]?.logo, buttons: [{ label: 'Entrepôt', value: 'see', kind: 'ghost' }] }, (v) => v === 'see' && see());
      else toast(prefixOf(n) + n.text, { kind: n.kind === 'entrepot-construit' ? 'money' : n.kind === 'depotBank' ? 'bad' : 'warn', timeout: 12000, action: 'Entrepôt', onAction: see });
      continue;
    }
    if (n.kind === 'aftermath') {
      toast(`📰 ${prefixOf(n)}${n.text}`, { kind: 'bad', timeout: 16000 });
      const co = app.state.companies[n.company];
      if (scenes && n.dark && n.key !== 'vip' && darkNewsOn() && co) playScene('darknews', { variant: { key: n.key, office: officeOf(co, shownTier(co, assetWorth(app.state, co.id))) }, text: n.text, color: co.color }); // les suites d'une affaire noire, au journal du soir, dans votre bureau
      continue;
    }
    if (n.kind === 'reef') { app.audio.play('cash'); toast(prefixOf(n) + n.text, { kind: 'money', timeout: 9000 }); continue; } // jeunes coraux livrés (sim/reefs.js)
    if (n.kind === 'charity') { app.audio.play('cash'); if (scenes) playScene('charity', sceneOpts(n)); else toast(prefixOf(n) + n.text, { kind: 'money', timeout: 9000 }); continue; }
    if (n.kind === 'icecaught') {
      // Navire pris par les glaces : attendre (désarmé pour l'hiver) ou partir avec un brise-glace.
      const ship = shipById(app.state, n.shipId);
      if (!ship) continue;
      const cid = n.company;
      const choose = async (v) => {
        if (!shipById(app.state, n.shipId)) return false;
        if (cid !== app.ui.activeCompany) switchCompany(cid);
        if (v === 'layup') { app.act(() => act.layUp(app.state, n.shipId)); app.open('ship', n.shipId); return false; }
        if (v === 'go') { app.open('ship', n.shipId, 'depart'); app.focusShip(n.shipId); return true; } // le temps reste arrêté pendant le choix
        return false;
      };
      const buttons = [{ label: 'Désarmer pour l\'hiver', value: 'layup', kind: 'ghost' }, { label: `Brise-glace · ${money(escortFee(ship))}`, value: 'go', kind: 'pay' }];
      toast(prefixOf(n) + n.text, { kind: 'bad', timeout: 15000, action: 'Voir', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('ship', n.shipId); app.focusShip(n.shipId); } });
      if (scenes) playScene('icecaught', sceneOpts(n, { variant: shipKind(ship.type), buttons }), choose);
      else popup(async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); return dialog({ title: 'Pris par les glaces', body: h('p', n.text), buttons }); }, choose);
      continue;
    }
    if (n.kind === 'idle' && delivered.has(n.shipId)) {
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    if (n.kind === 'over') { app.speed = 0; unlockEarned(app.state); markGameFinished(); autoSave(app.state); endScreen(app); app.mode = 'end'; app.audio.setScene('end', endSong(app.state)); return true; }
    if (n.kind === 'event') {
      // Pas de bulle : la plaque « En ce moment » paraît dans la barre du haut (ui/worldnow.js), la nouvelle fait la une du journal.
      // Sous l'image : l'événement, puis ce qu'il change pour vous (« Pour vous : … »).
      if (!worldScenesOn()) continue; // « nouvelle » (menu ☰ → Scènes) : la plaque et le journal suffisent, pas de pause
      const film = EVENT_SCENES[n.reef ? `${n.id}_${n.variant}` : n.id];
      if (scenes && film) playScene(film, { big: BIG_EVENTS.has(n.id), title: n.title, text: n.body, content: n.you ? [h('p', n.body), h('p.scene-you', `Pour vous : ${n.you}`)] : null, variant: n.variant, color: companyColor() });
      else {
        if (n.reef) toast(`${n.title}. ${n.body}`, { timeout: 12000, action: 'Voir', onAction: () => openReef(app, n.reef) });
        if (app.state.settings.autoPause) paused = true;
      }
      continue;
    }
    if (n.kind === 'depart') { app.audio.play('depart', shipById(app.state, n.shipId)); continue; }
    if (n.kind === 'hijack') {
      app.speed = 0;
      app.audio.play('sunk');
      toast(n.text, { kind: 'bad', timeout: 20000, action: 'Décider', onAction: () => openRansom(app, n.shipId, n.report) });
      if (scenes) playScene('hijack', sceneOpts(n, { next: true }), async () => { await openRansom(app, n.shipId, n.report); return true; });
      else openRansom(app, n.shipId, n.report);
      continue;
    }
    if (n.kind === 'patrol') {
      const out = n.report?.outcome;
      if (out === 'seized') { app.speed = 0; app.audio.play('sunk'); }
      const quip = out === 'searched' ? searchQuip(app.state, n.company) : null; // œuf de Pâques : « Rien à déclarer » (ui/eggs.js)
      // Colis saisi : la scène de la saisie ; fouille sans résultat : l'équipage éclate de rire (choix du propriétaire).
      const small = scenes && (out === 'seized' || out === 'searched') && playScene(out === 'seized' ? 'patrol' : 'searched', sceneOpts(n, { parcel: parcelOf(n), buttons: [{ label: 'Le contrôle', value: 'more', kind: 'ghost' }], content: quip ? [h('p', prefixOf(n) + n.text), h('p.scene-you', quip)] : null }), async (v) => { if (v === 'more') await showPatrol(app, n); return false; });
      if (!small) toast(quip ? h('span', [h('span', n.text), ' ', h('span', quip)]) : n.text, { kind: out === 'seized' ? 'bad' : 'info', timeout: 12000, action: 'Le contrôle', onAction: () => showPatrol(app, n) });
      continue;
    }
    if (n.kind === 'pirates') {
      const small = scenes && n.report && playScene(n.report.outcome === 'repelled' ? 'repelled' : 'looted', sceneOpts(n, { buttons: [{ label: 'Le combat', value: 'more', kind: 'ghost' }] }), async (v) => { if (v === 'more') await showBattle(app, n); return false; });
      if (!small) toast(n.text, { kind: n.report?.outcome === 'repelled' ? 'info' : 'warn', timeout: 12000, action: 'Le combat', onAction: () => showBattle(app, n) });
      if (n.report) piratesAttacked(app, shipById(app.state, n.shipId), n.report.outcome === 'repelled'); // œufs de Pâques : Goku, Vegeta, Ichigo (ui/eggs.js)
      continue;
    }
    if (n.kind === 'customs') {
      app.speed = 0;
      toast(n.text, { kind: 'bad', timeout: 20000, action: 'Décider', onAction: () => openCase(app, n.caseId) });
      if (scenes) playScene('customs', sceneOpts(n, { next: true, parcel: parcelOf(n) }), async () => { await openCase(app, n.caseId); return true; });
      else openCase(app, n.caseId);
      continue;
    }
    if (n.kind === 'rivalship') {
      // Un concurrent agrandit ou renouvelle sa flotte (navire neuf, ou occasion au plus une fois par mois). La scène a une
      // case « ne plus montrer » (choix du propriétaire) : cochée, ces annonces deviennent une ligne de nouvelles.
      const rival = app.state.companies[n.rival];
      const mute = h('label.check', { title: 'À réactiver dans le menu ☰ (Navires des concurrents).' }, [
        h('input', { type: 'checkbox', onchange: (e) => setRivalScenesOn(!e.target.checked) }), ' Ne plus montrer ces scènes (juste une ligne de nouvelles)']);
      // Sans la scène : rien de plus, la nouvelle va dans le journal (ui/newspaper.js, losange sur son bouton).
      // Son dirigeant (sim/leaders.js) : sa photo épinglée sur le film, comme dans un dossier (choix du propriétaire, 2026-12-21).
      const L = rival?.ai?.leader ? LEADER_ROSTER[rival.ai.leader.id] : null;
      const pin = L ? h('div.scene-pin', { 'aria-hidden': 'true' }, [h('span.scene-clip'), leaderPortrait(rival.ai.leader.id, 132), h('b', L.name), h('small', `« ${L.nick} »`)]) : null;
      const say = L && n.say ? h('p.scene-say', { style: { borderColor: rival.color } }, n.say) : null; // sa phrase, dans le film même (choix du propriétaire, 2026-12-29)
      // Combien de navires il a maintenant, compté à l'écran (demande du propriétaire, 2026-12-21).
      const fleet = rival ? shipsOf(app.state, rival.id).length : 0;
      const count = fleet ? h('p.scene-fleet', `🚢 Sa flotte compte maintenant ${fleet} navire${fleet > 1 ? 's' : ''}.`) : null;
      if (scenes && rival && rivalScenesOn()) playScene('rivalship', { title: n.newbuild ? 'Un concurrent lance un navire neuf' : 'Un concurrent agrandit sa flotte', content: [pin, h('p', n.text), say, count, mute], color: rival.color || n.color, ship: noteShip({ ...n, company: n.rival }) || { type: n.shipType, logo: rival.logo }, logo: rival.logo, own: ownOf(), variant: shipKind(n.shipType) + (n.newbuild ? '/new' : '') });
      continue;
    }
    // Une affaire en or vue sur la fiche d'un navire, puis prise par un concurrent : la concurrence se voit.
    if (n.kind === 'goldenTaken') {
      const viewer = app.state.companies[app.ui.activeCompany];
      if (n.by !== app.ui.activeCompany && viewer?.human && viewer.seenOpps?.[`golden:${n.contractId}`] != null) toast(n.text, { kind: 'warn', timeout: 8000 });
      continue;
    }
    // Mission spéciale de l'ordre des mers (sim/seajobs.js) : seulement si l'un de vos navires peut la prendre ; puis, si un
    // concurrent la prend après que vous en avez vu la carte.
    if (n.kind === 'seajob') {
      const c = app.state.contracts.find((x) => x.id === n.contractId);
      if (c && jobServable(app.state, n.company, c)) { app.audio.play('opportunity'); breakingNews(app, n.company, `${c.special.kind}:${c.id}`); toast(prefixOf(n) + n.text, { timeout: 9000 }); }
      continue;
    }
    if (n.kind === 'jobTaken') {
      const viewer = app.state.companies[app.ui.activeCompany], seen = viewer?.seenOpps || {};
      if (n.by !== app.ui.activeCompany && viewer?.human && (seen[`convoy:${n.contractId}`] ?? seen[`state:${n.contractId}`]) != null) toast(n.text, { kind: 'warn', timeout: 8000 });
      continue;
    }
    if (n.kind === 'aid') { toast(prefixOf(n) + n.text, { timeout: 9000 }); continue; }
    if (n.kind === 'order') { toast(prefixOf(n) + n.text, { kind: n.up ? 'info' : 'warn', timeout: 12000 }); continue; } // ordre des mers : palier franchi (sim/order.js)
    if (n.kind === 'council') { // conseil maritime : mesure annoncée à tous (sim/council.js) ; le film du papier qui glisse jusqu'à vous (ui/councilscene.js, table)
      if (scenes && councilScenesOn()) playScene('council', { title: 'Conseil maritime', variant: { view: 'table', logo: app.state.companies[n.company]?.logo }, text: prefixOf(n) + n.text, color: companyColor(n.company) });
      else toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000 });
      continue;
    }
    if (n.kind === 'councilSeat') { // conseil maritime : votre mesure de l'année (ui/council.js)
      const cid = n.company;
      app.audio.play('bell');
      toast(prefixOf(n) + n.text, { timeout: 15000, action: 'Choisir', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); councilDialog(app); } });
      continue;
    }
    // Maturité de la compagnie, hauts faits, records, méfaits, approche d'une victoire.
    if (n.kind === 'level') { const co = app.state.companies[n.company]; if (co && !co.bankrupt) levelUp(co, n.from, n.to); continue; }
    if (n.kind === 'deed' || n.kind === 'record' || n.kind === 'evil') { honourNote(n, scenes, prefixOf(n)); continue; }
    // Rachats : une offre sur votre compagnie (réagir ; la première de la partie, la scène du bureau : le certificat aux
    // armes de la rivale s'abat sur le bureau, choix du propriétaire, 2026-12-01), un rachat conclu, votre compagnie rachetée.
    if (n.kind === 'bid') {
      const cid = n.company, co = app.state.companies[cid], rival = app.state.companies[n.by];
      const react = async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); await bidDialog(app, n.bidId); };
      app.speed = 0;
      toast(prefixOf(n) + n.text, { kind: 'bad', timeout: 20000, action: 'Réagir', onAction: react });
      if (n.first && scenes && hostileScenesOn() && co && rival) {
        const tier = shownTier(co, assetWorth(app.state, co.id));
        const cert = new Image(); cert.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(shareCertificate(rival.logo, rival.color));
        playScene('hostile', { title: `${rival.name} veut racheter ${co.name}`, text: prefixOf(n) + n.text, color: co.color, variant: { office: officeOf(co, tier), cert, rival: rival.color }, buttons: [{ label: 'Réagir', value: 'go', kind: 'primary' }] }, async (v) => { if (v === 'go') await react(); return true; });
      } else { app.audio.play('pause'); popup(react); }
      continue;
    }
    // Le verdict des actionnaires : le film (☰ → Scènes « Vote des actionnaires »), sinon la notification d'avant.
    const voteFilm = n.vote && scenes && voteScenesOn() && app.state.companies[n.vote.by] && app.state.companies[n.vote.target];
    if (n.kind === 'takeover') {
      if (voteFilm) playScene('vote', voteSceneOpts(n, prefixOf(n) + n.text));
      else { app.audio.play('cash'); toast(prefixOf(n) + n.text, { kind: 'money', timeout: 10000 }); }
      continue;
    }
    if (n.vote && n.kind === 'info' && voteFilm) { playScene('vote', voteSceneOpts(n, prefixOf(n) + n.text)); continue; } // un refus
    if (n.kind === 'absorbed') {
      if (voteFilm) playScene('vote', voteSceneOpts(n, prefixOf(n) + n.text));
      app.speed = 0;
      app.audio.play('sunk');
      const title = n.broken ? 'Vos créanciers vous ont cédé' : n.dismantled ? 'Votre compagnie est démantelée' : 'Votre compagnie est rachetée';
      popup(() => dialog({ title, body: h('p', n.text), buttons: [{ label: 'Compris', value: 'ok', kind: 'primary' }] }));
      continue;
    }
    if (n.kind === 'bidRisk') { // votre offre ne tient plus d'ici le vote (sim/takeover.js)
      app.audio.play('bell');
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000, action: 'Classement', onAction: () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('victory', 'domination', 'classement'); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    if (n.kind === 'breakClaim') { // une créance déposée sur votre compagnie : 30 jours pour repasser sous votre limite (sim/takeover.js)
      app.audio.play('bell');
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 20000, action: 'Classement', onAction: () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('victory', 'domination', 'classement'); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    if (n.kind === 'takeoverRisk') {
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000, action: 'Classement', onAction: () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('victory', 'domination', 'classement'); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    // Liste noire : l'avertissement à 60 d'infamie, puis l'entrée sur la liste (pour toujours).
    if (n.kind === 'blacklistWarn') { app.audio.play('bell'); toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 16000 }); if (app.state.settings.autoPause) paused = true; continue; }
    if (n.kind === 'blacklisted') {
      // La scène du tableau des départs : le bureau se retourne vers sa version de la liste noire (choix du
      // propriétaire, 2026-11-30). Son fourni (sons/scene-blacklist.mp3) : il remplace le coup sourd.
      const co = app.state.companies[n.company];
      app.speed = 0;
      if (!scenes || !co || !app.audio.hasSceneSound('blacklist')) app.audio.play('sunk');
      if (scenes && co) {
        const tier = shownTier(co, assetWorth(app.state, co.id));
        playScene('blacklist', { content: [h('p', prefixOf(n) + n.text)], color: co.color, variant: { from: officeOf(co, tier, false), to: officeOf(co, tier, true) }, buttons: [{ label: 'Compris', value: 'ok', kind: 'primary' }] });
      } else popup(() => dialog({ title: '⛔ Liste noire internationale', body: h('p', prefixOf(n) + n.text), buttons: [{ label: 'Compris', value: 'ok', kind: 'primary' }] }));
      continue;
    }
    if (n.kind === 'recordLost') {
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 10000, action: n.evil ? 'Méfaits' : 'Records', onAction: () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('victory', n.evil ? 'shadow' : 'legend', n.evil ? 'mefaits' : 'records'); } });
      continue;
    }
    if (n.kind === 'victoryAlert') {
      const good = n.about === n.company && !n.lost && !n.warn; // votre propre course qui avance (pas un recul ni un délai)
      if (!n.voiced) app.audio.play(good ? 'cash' : 'bell'); // un dirigeant de l'ordinateur la dit de sa voix : sa boîte sonne
      toast(prefixOf(n) + n.text, { kind: good ? 'money' : 'warn', timeout: 15000, action: 'Voir la course', onAction: () => { if (n.company !== app.ui.activeCompany) switchCompany(n.company); app.open('victory', n.victory, 'course'); } });
      if (!good && app.state.settings.autoPause) paused = true;
      continue;
    }
    // Fin du démarchage : un contrat (ici ou dans un port proche), ou rien.
    if (n.kind === 'prospect') {
      const cid = n.company;
      if (n.contractId) { app.audio.play('opportunity'); breakingNews(app, cid, `lead:${n.contractId}`); }
      toast(prefixOf(n) + n.text, { kind: n.contractId ? 'money' : 'info', timeout: 10000, action: 'Voir', onAction: () => {
        if (cid !== app.ui.activeCompany) switchCompany(cid);
        if (n.port && n.port !== shipById(app.state, n.shipId)?.port) app.open('port', n.port); else { app.open('ship', n.shipId, 'contrats'); app.focusShip(n.shipId); }
      } });
      if (app.state.settings.autoPause) { paused = true; if (cid !== app.ui.activeCompany && !switched) { switchCompany(cid); switched = true; } } // le navire attend ses ordres
      continue;
    }
    // Appels d'offres : l'annonce, puis les engagements et livraisons des concurrents.
    // Appel d'offres : alerte seulement si l'un de vos navires peut le servir (il reste dans les nouvelles).
    if (n.kind === 'tender') {
      const t = (app.state.tenders || []).find((x) => x.id === n.tenderId);
      if (t && tenderServable(app.state, n.company, t)) { app.audio.play('opportunity'); breakingNews(app, n.company, `tender:${t.id}`); toast(prefixOf(n) + n.text, { timeout: 9000 }); }
      continue;
    }
    // Un concurrent s'engage sur un appel d'offres ou le livre : seulement si vous en avez vu la carte.
    if (n.kind === 'tenderCommit' || n.kind === 'tenderDelivered') {
      const viewer = app.state.companies[app.ui.activeCompany];
      // Seulement pour un appel d'offres que vous suivez (carte vue) ou visez (engagement, marchandise à bord) : moins de messages.
      if (n.by !== app.ui.activeCompany && viewer?.human && (viewer.seenOpps?.[`tender:${n.tenderId}`] != null || chasesTender(app.state, viewer.id, n.tenderId))) toast(n.text, { kind: n.kind === 'tenderCommit' ? 'warn' : 'info', timeout: 8000 });
      continue;
    }
    // Lots soldés : l'annonce (seulement si l'un de vos navires peut le charger), puis les engagements et
    // achats des concurrents (seulement pour un lot dont vous avez vu la carte, ou que vous visez).
    if (n.kind === 'lot') {
      const l = (app.state.lots || []).find((x) => x.id === n.lotId);
      if (l && lotServable(app.state, n.company, l)) { app.audio.play('opportunity'); breakingNews(app, n.company, `lot:${l.id}`); toast(prefixOf(n) + n.text, { timeout: 9000 }); }
      continue;
    }
    if (n.kind === 'lotCommit' || n.kind === 'lotSold') {
      const viewer = app.state.companies[app.ui.activeCompany];
      const l = (app.state.lots || []).find((x) => x.id === n.lotId);
      const mine = l && l.commits.some((c) => c.company === viewer?.id);
      if (n.by !== app.ui.activeCompany && viewer?.human && (viewer.seenOpps?.[`lot:${n.lotId}`] != null || mine)) toast(n.text, { kind: n.kind === 'lotCommit' ? 'warn' : 'info', timeout: 8000 });
      continue;
    }
    // Lot louche : seulement si l'un de vos navires peut le charger (rien dans les nouvelles, c'est discret).
    if (n.kind === 'dubious') {
      const l = (app.state.dubiousLots || []).find((x) => x.id === n.lotId);
      if (l && lotServable(app.state, n.company, l)) toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 9000 });
      continue;
    }
    // Vente aux enchères d'un navire (très rare) : un coup de cloche, la carte attend dans la colonne.
    if (n.kind === 'auction') { app.audio.play('opportunity'); if (app.state.auction) breakingNews(app, n.company, `auction:${app.state.auction.id}`); toast(prefixOf(n) + n.text, { timeout: 10000 }); continue; }
    // Commande annulée dans un chantier (sim/yarddeal.js) : de même.
    if (n.kind === 'yarddeal') { app.audio.play('opportunity'); if (app.state.yardDeal) breakingNews(app, n.company, `yarddeal:${app.state.yardDeal.id}`); toast(prefixOf(n) + n.text, { timeout: 10000 }); continue; }
    // Une ville vous remercie d'avoir servi son appel d'offres ; si elle était dans le besoin, la scène du quai.
    if (n.kind === 'thanks') {
      if (n.need && scenes) playScene('charity', sceneOpts(n, { title: `${portName(n.port)} vous remercie` }));
      else toast(prefixOf(n) + n.text, { kind: 'money', timeout: 8000 });
      continue;
    }
    // Votre navire charge le lot soldé choisi au départ : le son de l'arrivée et le message, sans pause.
    if (n.kind === 'lotBought') { app.audio.play('arrive', shipById(app.state, n.shipId)); shipHome(app, shipById(app.state, n.shipId)); toast(prefixOf(n) + n.text, { kind: 'money', timeout: 9000 }); continue; }
    // Grosse affaire : la rumeur (payer la douane pour guetter) ou, pour le transporteur, la douane qui guette (jeter ?).
    if (n.kind === 'threat' && n.bigJob != null) {
      const j = bigJob(app.state, n.bigJob), cid = n.company, mine = j?.by === cid;
      const action = !j || j.status !== 'open' ? null : mine ? (n.shipId != null ? 'Jeter la cargaison' : null) : !j.watch ? `Guetter · ${money(watchPrice(j))}` : null;
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000, action, onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); if (mine) dumpDialog(app, n.shipId); else watchDialog(app, n.bigJob); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    // Pirates ravitaillés (sim/supplies.js) : la rumeur (payer la marine ?) ou, pour le transporteur, la marine payée (jeter ?).
    if (n.kind === 'threat' && n.supply != null) {
      const j = supplyJob(app.state, n.supply), cid = n.company, mine = j?.by === cid;
      const action = j?.status !== 'open' ? null : mine ? 'Jeter la cargaison' : !j.watch ? `Payer la marine · ${money(supplyWatchPrice(j))}` : null;
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000, action, onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); if (mine) dumpSupplyDialog(app, n.shipId); else watchSupplyDialog(app, n.supply); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    // La marine demande de l'aide (sim/navy.js) : la feuille d'ordre du QG stratégique répond.
    if (n.kind === 'navy') {
      const cid = n.company;
      app.audio.play('opportunity');
      toast(prefixOf(n) + n.text, { timeout: 15000, action: 'Répondre', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); openTool(app, 'libere'); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    // Une compagnie en difficulté à vendre (sim/chest.js), pour qui a une tentative de rachat.
    if (n.kind === 'distress') {
      const cid = n.company;
      app.audio.play('opportunity');
      toast(prefixOf(n) + n.text, { timeout: 15000, action: 'Voir', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); distressDialog(app); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    // Un concurrent force la vente d'un de vos navires (sim/forcedsale.js) : une semaine pour le garder ou le laisser partir.
    // Le temps s'arrête, comme pour une offre de rachat : un navire est en jeu (règle n° 1).
    if (n.kind === 'threat' && n.saleId != null) {
      const cid = n.company, react = async () => { if (cid !== app.ui.activeCompany) switchCompany(cid); await saleDialog(app, n.saleId); };
      app.speed = 0;
      toast(prefixOf(n) + n.text, { kind: 'bad', timeout: 20000, action: 'Répondre', onAction: react });
      app.audio.play('pause'); popup(react);
      continue;
    }
    // QG stratégique : un coup contre vous (sim/warroom.js) : ce qui frappe, et ce qu'il faut faire (le temps s'arrête).
    if (n.kind === 'threat' && n.warId != null) {
      const cid = n.company;
      toast(prefixOf(n) + n.text, { kind: 'warn', timeout: 15000, action: 'QG stratégique', onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); app.open('office', null, 'concurrents'); } });
      if (app.state.settings.autoPause) paused = true;
      continue;
    }
    if (n.kind === 'paid') {
      // Colis caché ou cargaison noire livrés : la scène, puis le papier sans reçu ou l'enveloppe (ui/parcelpay.js),
      // dont le bouton joue la caisse ; ☰ → Scènes « Paie discrète : message » garde le message d'avant.
      if (n.parcel && parcelPayOn()) {
        const cid = n.company, film = scenes && !n.noFilm, small = film && !n.darkKind && playsSmall('paid');
        popup(async () => {
          if (cid !== app.ui.activeCompany) switchCompany(cid);
          if (film && !small) await showScene(app, ...paidScene(n, { next: true })); // la scène se ferme seule, la paie suit ; pas de film pour le brut volé ni la grève (sim/bigjob.js)
          await parcelPay(app, n);
        });
        if (small) playScene(...paidScene(n)); // un simple colis : la paie tout de suite, le petit film ensuite
        continue;
      }
      app.audio.play('cash');
      const small = scenes && n.parcel && !n.noFilm && playScene(...paidScene(n, n.gang ? { content: [h('p', prefixOf(n) + n.text), h('p.scene-you', n.gang)] } : {}));
      if (!small) toast(n.gang ? h('span', [h('span', n.text), ' ', h('span', n.gang)]) : n.text, { kind: 'money', timeout: n.gang ? 12000 : 7000 });
      continue;
    }
    if (n.kind === 'payment') {
      const cid = n.company;
      // Le bouton reste dans le message si l'on choisit « Plus tard ».
      toast(n.text, {
        kind: 'money', timeout: 15000, action: 'Encaisser', tag: `pay-${n.paymentId}`,
        onAction: () => { if (cid !== app.ui.activeCompany) switchCompany(cid); openPayment(app, n.paymentId); },
      });
      // L'encaissement s'ouvre de lui-même, au nom de la compagnie (partie à plusieurs : c'est
      // son tour). Ensuite, avec la pause auto, le temps reste arrêté : le navire attend ses ordres
      // (sauf un navire sous ordres permanents, qui repart seul : l'encaissement reste au joueur).
      popup(async () => {
        if (cid !== app.ui.activeCompany) switchCompany(cid);
        await openPayment(app, n.paymentId);
      }, () => { const sh = shipById(app.state, n.shipId); return app.state.settings.autoPause && !(sh && onOrders(sh)); });
      continue;
    }
    if (n.kind === 'arrival' || (n.kind === 'idle' && / est arrivé /.test(n.text))) {
      const sh = n.shipId != null ? shipById(app.state, n.shipId) : null;
      app.audio.play('arrive', sh);
      shipHome(app, sh); // œuf de Pâques : le capitaine Ulysse rentre au port d'attache (ui/eggs.js)
    }
    // « Arrivé et décharge » : le son suffit, l'encaissement le dira (le message reste en cas de grève au port).
    if (n.kind === 'arrival') { const sh = shipById(app.state, n.shipId); if (!sh || !(app.state.strikes[sh.port] > app.state.t)) continue; }
    if (n.noFuelCash) app.audio.play('nofuel'); // départ programmé impossible : pas de quoi payer le plein
    if (n.kind === 'sunk') { app.audio.play('sunk'); farewell(app, { shipId: n.shipId, delay: 4 }); }
    // Scène illustrée : naufrage, marée noire, détention ou saisie, banquier, et tempête quand
    // elle compte : cyclone tropical, force 11 et plus, ou cargaison avariée (un simple coup de
    // vent sans dégâts ne mérite pas d'arrêter le jeu). L'image suit la force de la tempête.
    const bigStorm = n.storm && (/^(Ouragan|Typhon|Cyclone)/.test(n.storm) || n.force >= 11 || n.lost);
    // Incidents en mer : incendie, abordage, échouement, voie d'eau, avarie de machine, panne
    // des frigos ; la cargaison qui ripe ou des conteneurs perdus par gros temps : la tempête.
    const incShip = n.incident ? shipById(app.state, n.shipId) : null;
    const incScene = INCIDENT_SCENES[n.incident];
    const [scene, extra] = !scenes ? [null] : n.kind === 'sunk' ? [n.titanic && SCENES.titanic ? 'titanic' : 'sunk'] : n.kind === 'pollution' ? ['pollution', { big: true, ...(n.spill ? { content: spillReport(n.spill) } : {}) }] // la vôtre
      : incScene === 'storm' ? ['storm', { variant: n.lost, force: Math.max(n.force || 8, 8) }]
      : incScene && incShip ? [incScene, { variant: shipKind(incShip.type) }]
      : n.kind === 'detention' ? [n.seizure ? 'customs' : 'detention', { parcel: parcelOf(n), ...(n.sceneTitle ? { title: n.sceneTitle } : {}) }]
      : bigStorm ? ['storm', { variant: n.lost === 'boxes' ? 'boxes' : n.lost ? 'cargo' : null, force: n.force }]
      : n.kind === 'scandal' ? ['scandal'] : n.kind === 'banker' ? ['banker'] : n.kind === 'bank' ? ['seizure']
      : n.kind === 'sanction' && n.fine ? ['sanction'] // les trois amendes de l'embargo (la coque simple n'a pas de scène)
      : n.kind === 'campaign' && n.hit && campaignScenesOn() ? ['campaign', campaignSceneOpts(n.hit, n.company)] // un coup de « Frapper ses affaires », sur son navire
      : n.kind === 'brawl' && SCENES.brawl && brawlScenesOn() ? ['brawl', brawlSceneOpts(n)] // bagarre sur les quais (sim/brawl.js) : gagnée ou perdue
      : n.newbuild && shipById(app.state, n.shipId) ? ['newbuild', { variant: shipKind(shipById(app.state, n.shipId).type) }] : [null];
    const go = () => {
      if (n.company != null && n.company !== app.ui.activeCompany) switchCompany(n.company);
      // Départ annulé faute d'argent pour le carburant : il part plus lentement, avec ce qu'il a (sim/game.js, note slow).
      if (n.slow) app.act(() => act.depart(app.state, ctx, n.shipId, n.to, n.slow));
      app.open('ship', n.shipId);
      app.focusShip(n.shipId);
    };
    const action = !n.shipId || !shipById(app.state, n.shipId) ? null : n.slow ? `Ralentir à ${num1(n.slow)} nœuds` : 'Voir';
    const small = scene && playScene(scene, sceneOpts(n, { ...extra, ...(action && playsSmall(scene, extra) ? { buttons: [{ label: action, value: 'see', kind: 'ghost' }] } : {}) }), (v) => { if (v !== 'see') return false; go(); return true; });
    if (n.kind === 'brawl') brawlVoices(app, shipById(app.state, n.shipId), shipById(app.state, n.rivalShipId), n.won, scene === 'brawl'); // œufs de Pâques : Goku, Vegeta, Ichigo (ui/eggs.js)
    const company = n.company != null ? app.state.companies[n.company] : null;
    const prefix = company && app.state.companies.filter((c) => c.human).length > 1 ? `${company.name} : ` : '';
    const kind = ['sunk', 'bankrupt', 'bank', 'banker', 'detention', 'pollution', 'sanction', 'scandal'].includes(n.kind) ? 'bad' : ['storm', 'breakdown', 'fuel', 'incident', 'threat', 'campaignHit'].includes(n.kind) || (n.kind === 'brawl' && !n.won) ? 'warn' : 'info';
    if (!small) toast(prefix + n.text, { kind, timeout: PAUSE_KINDS.has(n.kind) ? 12000 : 7000, action, onAction: go });
    if (PAUSE_KINDS.has(n.kind) && app.state.settings.autoPause) {
      paused = true;
      // Partie à plusieurs : c'est au tour de la compagnie dont le navire attend.
      if (company && company.id !== app.ui.activeCompany && !switched) { switchCompany(company.id); switched = true; }
    }
  }
  // Le grand gel ou le grand dégel (une annonce générale, plus une par port).
  for (const change of ['freeze', 'thaw']) {
    const n = iceChanges.find((x) => x.change === change);
    if (n) playScene(change, { title: change === 'freeze' ? 'Les glaces reviennent' : 'Le dégel', text: n.text, color: companyColor() });
  }
  // Point d'équipage : la scène de l'équipage décoré (une par compagnie), comme celle des navires des concurrents (choix
  // du propriétaire, 2026-11-29). Une case pour ne plus la montrer ; coupée (case, menu ☰ ou Illustrations), le point
  // n'est plus qu'une ligne du journal (sim/game.js) et reste dans les notifications importantes.
  for (const cid of scenes && crewUpsOn() ? new Set(crewUps.map((n) => n.company)) : []) {
    const list = crewUps.filter((n) => n.company === cid), first = list[0];
    const names = list.map((n) => shipById(app.state, n.shipId)?.name).filter(Boolean);
    if (!names.length) continue;
    const text = names.length === 1 ? first.text : `Les équipages de ${names.join(', ')} ont gagné en expérience : une spécialité à choisir pour chacun (fiche du navire → Équipage).`;
    const mute = h('label.check', { title: 'À réactiver dans le menu ☰ (Points d\'équipage).' }, [
      h('input', { type: 'checkbox', onchange: (e) => setCrewUpsOn(!e.target.checked) }), ' Ne plus montrer ces scènes (juste une ligne de nouvelles)']);
    const crewLevel = shipById(app.state, first.shipId)?.crew || 0; // l'équipage se range sur le pont selon son niveau
    playScene('crewxp', { ...sceneOpts(first), variant: String(crewLevel), content: [h('p', prefixOf(first) + text), mute], buttons: [{ label: 'Choisir la spécialité', value: 'go', kind: 'primary' }] }, async (v) => {
      if (v !== 'go' || !shipById(app.state, first.shipId)) return false;
      if (cid !== app.ui.activeCompany) switchCompany(cid);
      app.open('ship', first.shipId, 'equipage');
      app.focusShip(first.shipId);
      return true; // le temps reste arrêté pendant le choix
    });
  }
  if (app.sceneQueue.length) paused = true; // une scène est ouverte : on n'avance plus
  if (paused) app.speed = 0;
  if (paused && app.state.settings.autoPause) openWaitingShip(waiting);
  return paused;
}

// Le jeu s'arrête parce qu'un navire attend vos ordres : sa fiche s'ouvre d'elle-même (derrière
// l'encaissement ou la scène s'il y en a une). Sauf si vous donnez déjà vos ordres à un autre navire
// en attente : on ne vous l'arrache pas des mains (le message « Voir » mène au nouveau).
function openWaitingShip(list) {
  const cid = app.ui.activeCompany;
  const n = list.find((x) => x.company === cid && shipById(app.state, x.shipId) && waitsForOrders(shipById(app.state, x.shipId)));
  if (!n) return;
  const p = app.ui.panel, cur = p?.type === 'ship' && p.id !== n.shipId ? shipById(app.state, p.id) : null;
  if (cur && cur.owner === cid && (waitsForOrders(cur) || app.tradeHold === cur.id)) return;
  if (p?.type === 'ship' && p.id === n.shipId) p.tab = null; // fiche déjà ouverte (onglet Voyage…) : l'onglet utile à l'escale
  app.open('ship', n.shipId, n.kind === 'prospect' ? 'contrats' : null);
  app.focusShip(n.shipId, { quiet: true });
}

// ---------- Sons du temps ----------
// Trois coups de cloche chaque fois que le temps s'arrête (pause automatique, volontaire,
// menu…), tic-tac chaque fois qu'il repart ou change de vitesse (plus rapide à chaque vitesse).
function timeSounds() {
  if (app.mode !== 'game') { app.lastSpeed = null; return; }
  const sp = app.speed, was = app.lastSpeed;
  if (sp === was) return;
  app.lastSpeed = sp;
  if (was == null) return; // début de partie
  // Une scène s'ouvre et arrête le temps : son projecteur (ou son propre son) à la place de la cloche (audio.playScene).
  if (sp === 0 && document.querySelector('.scene-wrap')) return;
  app.audio.play(sp === 0 ? 'pause' : 'time', sp);
}

// ---------- Plus aucun navire en attente : le temps repart ----------
// Quand le joueur donne ses ordres au dernier navire qui attendait (temps arrêté), le temps
// repart à la vitesse par défaut. Si une fenêtre est ouverte, on attend qu'elle se ferme.
// Navires des compagnies humaines qui attendent vos ordres (ceux sous ordres permanents repartent seuls et ne
// comptent pas).
function awaitingOrders() {
  const s = app.state;
  let idle = s.companies.filter((c) => c.human && !c.bankrupt).reduce((n, c) => n + shipsOf(s, c.id).filter(waitsForOrders).length, 0);
  // Cargaison achetée pour une destination, départ pas encore donné : le navire (en chargement)
  // attend toujours ses ordres tant que son écran d'appareillage reste ouvert.
  if (app.tradeHold != null) {
    const sh = shipById(s, app.tradeHold), p = app.ui.panel;
    if (sh && sh.status === 'port' && sh.busyWhat && !sh.plan && p?.type === 'ship' && p.id === sh.id && p.shownTab === 'depart') idle++;
    else app.tradeHold = null;
  }
  return idle;
}
function autoResume() {
  if (app.mode !== 'game' || !app.state || app.state.over) { app.idleSeen = null; return; }
  const idle = awaitingOrders();
  const blocked = app.sceneQueue.length > 0 || windowOpen() || !!app.map.aim; // map.aim : on vise un point de la mer (ui/aim.js)
  if (app.speed > 0 || app.idleSeen == null || app.moneyHold) { app.idleSeen = idle; return; } // coup dur : vous seul relancez le temps
  if (blocked) { if (idle > app.idleSeen) app.idleSeen = idle; return; } // on garde « il y en avait » jusqu'à la fermeture
  if (app.idleSeen > 0 && idle === 0) app.setSpeed(defaultSpeed());
  app.idleSeen = idle;
}

// ---------- Boucle principale ----------
// Le rythme de la carte : 15 images par seconde derrière un film ou une fenêtre, 30 quand le temps est arrêté, sinon entier (null).
const mapPace = () => (app.map.stirred ? null : windowOpen() ? PACE.behind : app.boss || (app.mode === 'game' && app.speed === 0) ? PACE.paused : null);
// Le panneau ouvert se redessine toutes les 1,2 s ; sur une machine lente, moins souvent : `rest` fois le temps qu'il a fallu pour
// le composer, au moins. Une nouvelle qui arrive le redessine aussitôt.
const REFRESH = { every: 1200, rest: 30 };
let refreshGap = REFRESH.every;
let last = performance.now(), acc = 0, lastRefresh = 0, lastNames = 0, lastMap = 0;
// Chaque morceau tourne sous guard (ui/safetynet.js) et l'image suivante est demandée d'abord : une erreur dans l'un n'arrête
// ni les autres ni le jeu.
function loop(now) {
  nextFrame(loop); // 60 images par seconde, ou autant que l'écran (ui/pace.js)
  const step = now - last, dt = Math.min(0.25, step / 1000);
  last = now;
  // Touche patron (ui/boss.js) : la carte nue, rien d'autre ne tourne (temps, scènes, barre du haut, visite guidée).
  if (app.boss) { if (mapDue(now, step, mapPace())) guard('map', () => app.map.frame(0, false)); return; }
  // Noms de navires et de compagnies : la traduction les reconnaît, quels qu'ils soient.
  if (now - lastNames > 1000) {
    lastNames = now;
    guard('names', () => { registerGameNames(app.mode === 'game' ? app.state : app.demo); if (app.mode === 'game') registerStateShips(app.state, app.ui.activeCompany); });
    guard('routes', () => lookAhead(ctx, app.mode === 'game' ? app.state : app.demo)); // les routes des prochains départs (ui/routeahead.js)
    letGo(); // les images des films passés (ui/bigfilm.js)
  }
  guard('time', () => playTime(dt, now));
  if (app.mode === 'game' && app.speed === 0) acc = 0;
  guard('resume', autoResume);
  guard('sounds', timeSounds);
  // Cachée par le couchant (accueil, fin de partie), la carte ne se dessine qu'une fois par seconde : ses tuiles restent prêtes. Sous un film du
  // Trident, le temps est arrêté et rien ne se voit : elle attend la fin, sinon elle prend plus de la moitié de chaque image dans Firefox.
  // En pause ou derrière une fenêtre, elle ralentit (mapPace), et la barre du haut, le panneau de commande et la boussole avec elle.
  const due = mapDue(now, step, mapPace());
  if (!stageShown() && (sunsetShown() ? now - lastMap > 1000 : due)) { lastMap = now; guard('map', () => app.map.frame(app.mode === 'game' && app.speed > 0 ? acc : 0, app.mode === 'game' && app.speed > 0)); }
  if (due) guard('top bar', updateHud);
  guard('news', () => stepWorldNow(app, now)); // les nouvelles, puis la plume, qui prend la place qu'elles laissent
  guard('pen', () => stepPen(app, now, app.speed > 0 ? acc : 0));
  if (due) guard('compass', () => stepSeaOrder(app)); // l'ordre des mers, à droite du classement (ui/seaorder.js)
  guard('small films', () => filmTick(app, dt)); // les petits films, et la vitesse du temps pendant qu'ils jouent
  guard('letter', () => letterTick(app)); // la lettre du mois, avant la carte de la première partie : une seule à la fois
  guard('opportunities', () => oppsTick(app)); // les opportunités se replient pendant « Là où vous en étiez »
  if (app.mode === 'game') guard('guide', () => guideTick(app));
  guard('look card', () => lookTick(app)); // une fois : l'apparence du jeu se choisit (ui/lookcard.js)
  guard('guest', () => passingTick(app)); // l'hôte de passage, dans un coin de la carte (ui/guestwords.js)
  guard('advisor', () => advisorTick(app)); // paroles du conseiller, fenêtre « Quelle victoire visez-vous ? » après le premier contrat encaissé
}
// Le temps qui passe : la démonstration derrière le choix du port, ou la partie heure par heure, arrêtée par ce qui demande le joueur.
function playTime(dt, now) {
  if (app.mode === 'title') {
    if (sunsetShown()) { acc = 0; return; } // on ne la voit pas
    acc += dt * 10;
    const n = Math.floor(acc);
    if (n > 0) { acc -= n; tick(app.demo, ctx, n); }
  } else if (app.mode === 'game' && app.speed > 0 && !app.state.over) {
    acc += dt * HOURS_PER_SECOND[app.speed];
    let n = Math.floor(acc);
    acc -= n;
    let changed = false;
    while (n-- > 0) {
      const day = Math.floor(app.state.t / HOURS_PER_DAY);
      const notes = tick(app.state, ctx, 1);
      if (notes.length) changed = true;
      if (Math.floor(app.state.t / HOURS_PER_DAY) !== day) guard('eggs', () => eggsDaily(app)); // œufs de Pâques : le jour dit de Cyberdyne, le pari du tour du monde
      if (Math.floor(app.state.t / HOURS_PER_DAY) !== day && (app.state.t / HOURS_PER_DAY) % 7 === 0) autoSave(app.state);
      else if (notes.length && app.state.settings.hardcore) autoSave(app.state); // issues définitives : enregistré avant d'être montré
      if (staleTab) { acc = 0; break; }
      if (notes.length && safeNotes(notes)) { acc = 0; break; }
      if (app.speed === 0) { acc = 0; break; } // arrêté par le filet de sécurité
    }
    if ((changed || now - lastRefresh > refreshGap) && now - lastInteraction > 2500 && !windowOpen()) {
      lastRefresh = now;
      const from = performance.now();
      guard('panel', () => renderPanel(true));
      refreshGap = Math.max(REFRESH.every, (performance.now() - from) * REFRESH.rest);
    }
  }
}

// ---------- Démarrage d'une partie ----------
function enterGame(state) {
  dropScenes();
  pruneDismissed(state);
  resetAdvisors(); // rien ne reste des paroles de la partie précédente
  resetLetters();
  adoptGuide(state);
  registerGameNames(state);
  registerStateShips(state);
  app.state = state;
  app.mode = 'game';
  app.speed = 0;
  staleTab = false;
  app.idleSeen = null;
  app.moneyHold = false;
  app.form = { dest: {}, speed: {}, autoRefuel: {}, line: {}, lotBuy: {} };
  app.ui = { activeCompany: state.companies.find((c) => c.human && !c.bankrupt)?.id ?? 0, selectedShip: null, panel: null };
  app.map.setGame(state, ctx, app.ui);
  app.unlockDay = null; // juke-box : ce que la partie a déjà mérité (anciennes sauvegardes comprises)
  document.body.classList.add('in-game');
  app.audio.setScene('game');
  hideScreen();
  const home = PORTS[app.company().homePort];
  app.map.centerOn(home.lon, home.lat, Math.max(app.map.minScale, 3));
  app.refresh();
}

// Mot d'accueil d'une partie aux issues définitives : ce qui change pour les sauvegardes.
const hardcoreLine = (state) => (state.settings.hardcore ? h('p', [h('b', 'Issues définitives :'), ' ', h('span', 'la partie s\'enregistre seule dès que quelque chose arrive, et n\'a pas d\'autre sauvegarde. Un coup dur ne s\'efface pas en rechargeant.')]) : null);
app.newGame = (opts) => {
  const state = newGame(opts, ctx);
  if (opts.guide) startGuide(state);
  enterGame(state);
  companiesNamed(app); // œufs de Pâques : un nom de compagnie qui cache quelque chose (ui/eggs.js)
  autoSave(state);
  const humans = state.companies.filter((c) => c.human);
  // Première partie : la carte de Petruța accueille le joueur (ui/guide.js), sans fenêtre ; seules les issues définitives
  // se disent avant de commencer.
  if (opts.guide) {
    if (state.settings.hardcore) dialog({ title: 'Bienvenue, armateur !', body: h('div', [hardcoreLine(state)]), buttons: [{ label: 'C\'est parti', value: true, kind: 'primary' }] });
    return;
  }
  dialog({
    title: 'Bienvenue, armateur !',
    body: h('div', [
      h('p', `Vous disposez de ${money(app.company().cash)} pour fonder votre empire maritime${humans.length > 1 ? ' (chaque compagnie joue à son tour quand ses navires attendent des ordres)' : ''}.`),
      h('ol', [
        startPort(app.company().homePort) !== app.company().homePort
          ? h('li', `Achetez un premier navire chez le courtier 🏗️ : votre port est pris par les glaces, deux bateaux abordables vous attendent à ${portName(startPort(app.company().homePort))}.`)
          : h('li', 'Achetez un premier navire chez le courtier 🏗️ : deux bateaux abordables attendent dans votre port.'),
        h('li', 'Touchez votre navire puis acceptez un contrat : il chargera et partira tout seul.'),
        h('li', 'Lancez le temps avec ▶. Le jeu se met en pause quand un navire attend vos ordres, et repart tout seul quand le dernier les a reçues (vitesse par défaut : double-clic sur la vitesse).'),
        h('li', 'Survolez un bouton ou un chiffre pour une explication. Sur téléphone ou tablette : gardez le doigt appuyé dessus.'),
      ]),
      hardcoreLine(state),
    ]),
    buttons: [{ label: 'Comment jouer', value: 'help', kind: 'ghost' }, { label: 'Ouvrir le courtier', value: 'broker', kind: 'primary' }],
  }).then((v) => {
    if (v === 'help') app.open('help'); else if (v) app.open('broker');
    const home = PORTS[app.company().homePort];
    app.map.centerOn(home.lon, home.lat, Math.max(app.map.minScale, 3));
  });
};

app.loadSlot = (slot) => {
  const state = loadGame(slot);
  if (!state) { toast('Impossible de charger cette sauvegarde.', { kind: 'bad' }); return; }
  enterGame(state);
  leftOff(app); // « Là où vous en étiez » (ui/letter.js)
  toast(`Partie chargée : ${formatDate(state.t)}.`, { timeout: 3000 });
};

app.importSave = async () => {
  try { enterGame(await importFile()); leftOff(app); } catch (e) { toast(e.message || 'Fichier invalide.', { kind: 'bad' }); }
};

app.toTitle = () => {
  if (app.state && app.mode === 'game') autoSave(app.state);
  dropScenes();
  app.mode = 'title';
  app.state = null;
  app.ui.panel = null;
  renderPanel();
  document.body.classList.remove('in-game');
  app.map.setGame(app.demo, ctx, { activeCompany: -1 });
  app.map.fitWorld();
  app.audio.setScene('title');
  titleScreen(app);
};

app.continueEndless = () => {
  app.state.settings.duration = 0;
  app.state.over = null;
  app.mode = 'game';
  app.audio.setScene('game'); // la musique de la partie revient (niveau, thèmes) : sinon la fin de partie restait en boucle
  hideScreen();
  app.refresh();
};

// ---------- Clavier, bouton retour Android, mise en veille ----------
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea')) return;
  if (app.mode !== 'game') return;
  // Une fenêtre ou la soirée du Trident devant la carte : le temps ne repart pas derrière (les jours passaient sans être vus).
  if ((e.key === ' ' || (e.key >= '1' && e.key <= '3')) && document.querySelector('.dialog-wrap, .trif')) { if (e.key === ' ' && !e.target.closest('button, summary, a')) e.preventDefault(); return; }
  if (e.key === ' ') { e.preventDefault(); app.setSpeed(app.speed ? 0 : defaultSpeed()); }
  else if (e.key >= '1' && e.key <= '3') pickSpeed(+e.key);
  else if (e.key === 'Escape') {
    // Échap : ferme le panneau ouvert ; rien d'ouvert, il ouvre le menu ☰, et le referme comme « Reprendre ».
    const menu = document.querySelector('.game-menu');
    if (menu) { menu.querySelector('.dialog-buttons .btn.primary')?.click(); return; }
    if (windowOpen()) return;
    if (app.ui.panel) app.close(); else gameMenu(app);
  } else if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) $('#hud-music').click(); // M : la musique, comme l'interrupteur du panneau
  else if (e.key === 'Backspace' && app.ui.panel && !windowOpen()) { e.preventDefault(); app.back(); }
  else if (e.key === 'Tab' && !windowOpen() && !app.sceneQueue.length) { e.preventDefault(); nextWaitingShip(e.shiftKey ? -1 : 1); }
});

// Tab : sur la fiche d'un navire, le navire suivant de sa flotte, comme le bouton ❯ après son nom (demande du
// propriétaire 2026-12-19) ; ailleurs, le navire suivant qui attend vos ordres. Maj+Tab : le précédent.
function nextWaitingShip(dir) {
  const ship = app.ui.panel?.type === 'ship' ? shipById(app.state, app.ui.panel.id) : null;
  if (ship && shipsOf(app.state, ship.owner).length > 1) { nextShip(app, ship, dir); return; }
  const list = shipsOf(app.state, app.ui.activeCompany).filter(waitsForOrders);
  if (!list.length) { toast('Aucun navire n\'attend vos ordres.', { timeout: 2500 }); return; }
  const p = app.ui.panel, at = p?.type === 'ship' ? list.findIndex((s) => s.id === p.id) : -1;
  const next = list[at < 0 ? (dir > 0 ? 0 : list.length - 1) : (at + dir + list.length) % list.length];
  app.open('ship', next.id);
  app.focusShip(next.id, { quiet: true });
}

// Un appel d'offres que la compagnie vise : un engagement, ou la marchandise déjà à bord d'un de ses navires.
function chasesTender(state, cid, tenderId) {
  const t = (state.tenders || []).find((x) => x.id === tenderId);
  if (!t) return false;
  return t.commits.some((c) => c.company === cid) || shipsOf(state, cid).some((sh) => sh.cargo && !sh.cargo.contractId && sh.cargo.good === t.good);
}

window.handleBack = () => {
  const d = [...document.querySelectorAll('.dialog-wrap')].pop();
  if (d) { if (d.giveUp) d.giveUp(); else d.remove(); return true; } // comme Annuler : la fenêtre répond, sinon les suivantes l'attendraient toujours
  if (app.mode === 'game' && app.ui.panel) { app.back(); return true; } // panneau précédent, ou fermer
  if (app.mode === 'game') { gameMenu(app); return true; }
  if (app.mode === 'end') { app.toTitle(); return true; }
  const scr = document.getElementById('screen');
  if (scr.classList.contains('setup')) { titleScreen(app); return true; }
  return false;
};
const pauseAndSave = () => { if (app.mode === 'game' && app.state) { app.speed = 0; autoSave(app.state); } };
window.onAppPause = () => { pauseAndSave(); app.audio.suspend(); };
window.onAppResume = () => app.audio.resume();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pauseAndSave(); app.audio.suspend(); } else app.audio.resume();
});
window.addEventListener('beforeunload', () => { if (app.mode === 'game' && app.state) autoSave(app.state); });

// Version navigateur : installable comme une application et jouable hors ligne.
if ('serviceWorker' in navigator && !isAndroid() && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

$('#standings').addEventListener('click', () => app.open('victory', 'domination', 'classement'));

// ---------- Lancement ----------
initTooltips();
initBossKey(app); // touche A : cacher le jeu derrière une simple carte, et le retrouver tel quel
initI18n(); // langue : français, ou anglais (choix enregistré, sinon langue de l'appareil)
watchShipNames(); // noms de navires au pochoir, jusque dans les phrases (après la traduction)
applyDarkMode(); // mode sombre choisi par le joueur (html.dark, ui/darkmode.js)
applyMotionClass(); // animations coupées par le joueur : CSS aussi (html.no-motion)
// Largeur du panneau, réglable à sa poignée ; le décor du Bureau suit (une fois par image).
let refitting = 0;
const refitRoom = () => { if (!refitting) refitting = requestAnimationFrame(() => { refitting = 0; panelEl._mount?.(); }); };
initPanelSize(refitRoom);
initRail(app); // le panneau de commande à droite
initWorldNow(app); // « En ce moment » dans la barre du haut
initSeaOrder(app); // l'ordre des mers, en bas à droite du classement
window.addEventListener('uiscale', refitRoom);
window.addEventListener('resize', refitRoom);
// Le journal raccourcit ses phrases dans la langue affichée : le panneau ouvert se redessine.
window.addEventListener('langchange', () => { app.map.dirty = true; if (app.mode === 'game') app.refresh(); });
startDemo();
app.map.setGame(app.demo, ctx, { activeCompany: -1 });
app.map.fitWorld();
app.audio.setScene('title');
titleScreen(app);
playIntro(app); // au lancement seulement : le caboteur quitte le port, puis le menu
// Juke-box, une fois par profil : les chansons méritées dans toutes les sauvegardes (même d'avant le juke-box).
(window.requestIdleCallback || setTimeout)(() => unlockFromSaves(savedStates));
nextFrame(loop);
// Navire d'occasion acheté : la scène de la remise des papiers (le temps repart ensuite).
app.boughtShip = (ship) => {
  if (!scenesOn() || !ship) return;
  playScene('buyship', { text: `Le ${ship.name} est à vous : l'équipage hisse vos couleurs à ${PORTS[ship.port]?.name || ''}.`, color: companyColor(ship.owner), logo: app.state.companies[ship.owner]?.logo, ship: sceneShipOf(app.state, ship), variant: shipKind(ship.type) });
};
window.__app = app; // pratique pour le débogage dans la console
app.handleNotes = safeNotes; // idem : rejouer une notification (scènes, tests)
