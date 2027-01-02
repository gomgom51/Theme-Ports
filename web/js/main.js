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
import { shipPanel, nextShip } from './ui/panel-ship.js';
import { mapOffers } from './ui/panel-ship-contracts.js';
import { sailFromMap } from './ui/panel-ship-sail.js';
import { PANELS } from './ui/panels.js';
import { buildWindow } from './ui/panel-orders.js';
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
import { renderOpps, oppsTick, pruneDismissed, showOpp } from './ui/opps.js';
import { guideTick, startGuide } from './ui/guide.js';
import { passingTick } from './ui/guestwords.js';
import { lookTick } from './ui/lookcard.js';
import { advisorTick, updateAdvisorRail, resetAdvisors } from './ui/advisors.js';
import { letterTick, resetLetters, leftOff } from './ui/letter.js';
import { adoptGuide } from './ui/firstgame.js';
import { logoBadge, emblemInk } from './ui/logos.js';
import * as eco from './sim/economy.js';
import * as act from './sim/actions.js';
import { markGameFinished } from './ui/profile.js';
import { unreadCounts, markSeen, seenOf } from './ui/alerts.js';
import { officeTier, OFFICE_TIERS, musicStep, reachedTier, shownTier, MUSIC_LOW } from './data/offices.js';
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
import { companiesNamed, eggsDaily, farewell } from './ui/eggs.js';
import { onBreath } from './ui/mapeggs.js';
import { scenesOn, shipKind } from './ui/scenes.js';
import { reefWindow } from './ui/reefs.js';
import { wreckWindow } from './ui/deadship.js';
import { paintHudPact } from './ui/pact.js';
import { sceneShipOf } from './ui/sceneship.js';
import { filmTick, keepSpeed } from './ui/smallfilm.js';
import { challengeDialog } from './ui/challenge.js';
import { waitsForOrders } from './sim/orders.js';
import { recordsHeld, imageShare } from './sim/honours.js';
import { VICTORY, VICTORY_KINDS, VICTORY_INFO, victoryOn, victoryProgress, roadPct } from './sim/victory.js';
import { orderOf } from './sim/order.js';
import { initTooltips } from './ui/tooltip.js';
import { initBossKey } from './ui/boss.js';
import { initScale, localRect } from './ui/scale.js';
import { gameMenu } from './ui/gamemenu.js';
import { companyColor } from './ui/notekit.js';
import { showNotes } from './ui/notes.js';
import { levelUp } from './ui/notes-office.js';
import { autoResume, defaultSpeed, setDefaultSpeed, timeSounds } from './ui/pause.js';
import { bigFilm, dropScenes, playScene } from './ui/popups.js';
import { initNet, guard } from './ui/safetynet.js';

const HOURS_PER_SECOND = [0, 3, 8, 24];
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
  onFar: (id) => app.focusPort(id), // l'étiquette en flèche d'un port hors de vue (ui/mapprices.js)
  // Le pavillon d'un récif : son état, et de quoi le replanter (ui/reefs.js).
  onReef: (id) => { if (app.mode === 'game') reefWindow(app, id); },
  onWreck: (id) => { if (app.mode === 'game') wreckWindow(app, id); }, // la croix d'une épave (ui/mapwrecks.js)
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
// Exécute une action et affiche son erreur éventuelle. Lancée par une touche qui fait payer (.btn.pay), sa cloche sonne ; par celle qui
// emprunte (.btn.sign), le stylo signe ; sauf si `sound` dit un autre son (null : aucun). `bell: false`, rien n'est encore payé (une enchère).
app.act = (fn, opts = {}) => {
  const r = fn();
  const paid = r?.ok && opts.bell !== false ? ringPaid() : null;
  const { sound = paid } = opts;
  if (r && r.ok === false) toast(r.msg, { kind: 'bad' });
  if (r?.ok === false && r.why === 'carburant-fonds') app.audio.play('nofuel'); // pas de quoi payer le plein
  if (r?.ok && sound) app.audio.play(typeof sound === 'function' ? sound(r) : sound);
  if (r?.ok && app.state) farewell(app); // un ancien vendu
  if (opts.close && r?.ok) app.close(); else if (opts.refresh !== false) app.refresh();
  return r;
};
app.showOpp = (kind, pick) => showOpp(app, kind, pick); // ui/advisors.js « Montrez-moi »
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
  const cargoes = p.type === 'ship' && tabId === 'contrats';
  if (cargoes && motion) app.setPreview(null); // la ville choisie dans Appareiller passerait pour le contrat sous le pointeur
  app.map.setOffers(cargoes ? mapOffers() : null, !!motion); // ses contrats, sur la carte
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
  if (typing) { const el = panelEl.querySelector(`[data-focus-key="${typing.k}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(typing.a, typing.b); } catch { /* champ sans sélection */ } } }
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
    levelUp(app, co, from, t);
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
// Confiance et vertu : chaque événement ponctuel (pétrole au départ, amende, aide…) fait descendre sous la réputation un
// chiffre et sa cause (choix du propriétaire 2026-12-24 : la note bougeait sans qu'on sache pourquoi), avec son son (hausse
// ou baisse), même sous un point. La lente dérive quotidienne (conduite propre, oubli) reste muette : son chiffre et sa
// cause n'apparaissent qu'à chaque point cumulé.
const standingSeen = new WeakMap();
function standingFloats(c) {
  // Première partie : la livraison qui ouvre la barre de la confiance (ui/firstgame.js) l'annonçait avant qu'elle soit à l'écran, et le chiffre
  // sortait coupé dans le coin en haut à gauche. Il attend qu'elle y soit.
  if (c.standingPings && !localRect($('#hud-rep')).width) return;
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

// ---------- Films, fenêtres et notifications ----------
app.sceneQueue = []; // les films et les fenêtres qui attendent (ui/popups.js)
app.switchCompany = switchCompany;
app.bigFilm = (kind, opts, after = null) => bigFilm(app, kind, opts, after);
// Les notes d'une heure de jeu, à l'écran (ui/notes.js) ; rend true si le temps doit s'arrêter. Appelée aussi par les fenêtres
// qui font arriver quelque chose (entrepôt, conseil maritime, démarchage) et par les outils de test.
app.handleNotes = (notes) => showNotes(app, notes);
// Partie terminée (note « over ») : l'écran de fin et sa chanson.
app.gameOver = () => {
  app.speed = 0;
  unlockEarned(app.state);
  markGameFinished();
  autoSave(app.state);
  endScreen(app);
  app.mode = 'end';
  app.audio.setScene('end', endSong(app.state));
};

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
  guard('resume', () => autoResume(app));
  guard('sounds', () => timeSounds(app));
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
  guard('guest', () => passingTick(app)); // l'hôte de passage (ui/guestwords.js)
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
      if (notes.length && app.handleNotes(notes)) { acc = 0; break; }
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
  dropScenes(app);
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
  dropScenes(app);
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
  playScene(app, 'buyship', { text: `Le ${ship.name} est à vous : l'équipage hisse vos couleurs à ${PORTS[ship.port]?.name || ''}.`, color: companyColor(app, ship.owner), logo: app.state.companies[ship.owner]?.logo, ship: sceneShipOf(app.state, ship), variant: shipKind(ship.type) });
};
window.__app = app; // pratique pour le débogage dans la console
