// Quand le temps s'arrête et quand il repart : la vitesse par défaut, les coups durs, les navires qui attendent vos ordres,
// et les sons du temps. La file des films et des fenêtres est dans ui/popups.js, la boucle du jeu dans main.js.
// app.speed : la vitesse en cours (0 : arrêté). app.moneyHold : un coup dur vient de tomber, vous seul relancez le temps.
import { shipById, shipsOf } from '../sim/core.js';
import { waitsForOrders } from '../sim/orders.js';
import { windowOpen } from './dom.js';
import { KEYS, read, write } from './storage.js';

// Vitesse par défaut, choisie par le joueur (double-clic sur ▶, ▶▶ ou ▶▶▶) et gardée sur l'appareil : c'est à elle que
// le temps repart, quelle que soit la cause (fenêtre fermée, Espace, dernier navire qui reçoit ses ordres).
export function defaultSpeed() {
  const v = +read(KEYS.speed);
  return v >= 1 && v <= 3 ? v : 1;
}
export const setDefaultSpeed = (v) => write(KEYS.speed, v);

// Pause automatique : navire qui attend des ordres (arrivé à vide, déchargement terminé…) ou coup dur.
// L'arrivée d'un navire qui décharge ne met plus en pause : la cloche suffit.
export const PAUSE_KINDS = new Set(['idle', 'prospect', 'contacts', 'sunk', 'bank', 'banker', 'bankrupt', 'detention', 'pollution', 'sanction', 'threat', 'scandal']);
// Coups durs pour la trésorerie (choix du propriétaire, 2026-12-04) : amendes, saisies, naufrage, marée noire, banque,
// trésorerie sous BANK.lowCash. Le temps s'arrête, pause auto ou non, et ne repart que quand vous le relancez : ni la
// fermeture d'une scène, ni le dernier navire qui reçoit ses ordres ne le relancent (app.moneyHold).
const LOSS_KINDS = new Set(['lowCash', 'sanction', 'detention', 'sunk', 'pollution', 'bank', 'banker', 'bankrupt', 'seized', 'hijack', 'customs', 'depotBank', 'vendetta']);
export const isLoss = (n) => LOSS_KINDS.has(n.kind) || (n.kind === 'hushed' && n.step === 'late') || (n.kind === 'patrol' && n.report?.outcome === 'seized');

// Le jeu s'arrête parce qu'un navire attend vos ordres : sa fiche s'ouvre d'elle-même (derrière
// l'encaissement ou la scène s'il y en a une). Sauf si vous donnez déjà vos ordres à un autre navire
// en attente : on ne vous l'arrache pas des mains (le message « Voir » mène au nouveau).
// list : les notifications des navires qui attendent.
export function openWaitingShip(app, list) {
  const cid = app.ui.activeCompany;
  const n = list.find((x) => x.company === cid && shipById(app.state, x.shipId) && waitsForOrders(shipById(app.state, x.shipId)));
  if (!n) return;
  const p = app.ui.panel, cur = p?.type === 'ship' && p.id !== n.shipId ? shipById(app.state, p.id) : null;
  if (cur && cur.owner === cid && (waitsForOrders(cur) || app.tradeHold === cur.id)) return;
  if (p?.type === 'ship' && p.id === n.shipId) p.tab = null; // fiche déjà ouverte (onglet Voyage…) : l'onglet utile à l'escale
  app.open('ship', n.shipId, n.kind === 'prospect' ? 'contrats' : null);
  app.focusShip(n.shipId, { quiet: true });
}

// ---------- Plus aucun navire en attente : le temps repart ----------
// Quand le joueur donne ses ordres au dernier navire qui attendait (temps arrêté), le temps
// repart à la vitesse par défaut. Si une fenêtre est ouverte, on attend qu'elle se ferme.
// Navires des compagnies humaines qui attendent vos ordres (ceux sous ordres permanents repartent seuls et ne
// comptent pas).
export function awaitingOrders(app) {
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
export function autoResume(app) {
  if (app.mode !== 'game' || !app.state || app.state.over) { app.idleSeen = null; return; }
  const idle = awaitingOrders(app);
  const blocked = app.sceneQueue.length > 0 || windowOpen() || !!app.map.aim; // map.aim : on vise un point de la mer (ui/aim.js)
  if (app.speed > 0 || app.idleSeen == null || app.moneyHold) { app.idleSeen = idle; return; } // coup dur : vous seul relancez le temps
  if (blocked) { if (idle > app.idleSeen) app.idleSeen = idle; return; } // on garde « il y en avait » jusqu'à la fermeture
  if (app.idleSeen > 0 && idle === 0) app.setSpeed(defaultSpeed());
  app.idleSeen = idle;
}

// ---------- Sons du temps ----------
// Trois coups de cloche chaque fois que le temps s'arrête (pause automatique, volontaire,
// menu…), tic-tac chaque fois qu'il repart ou change de vitesse (plus rapide à chaque vitesse).
export function timeSounds(app) {
  if (app.mode !== 'game') { app.lastSpeed = null; return; }
  const sp = app.speed, was = app.lastSpeed;
  if (sp === was) return;
  app.lastSpeed = sp;
  if (was == null) return; // début de partie
  // Une scène s'ouvre et arrête le temps : son projecteur (ou son propre son) à la place de la cloche (audio.playScene).
  if (sp === 0 && document.querySelector('.scene-wrap')) return;
  app.audio.play(sp === 0 ? 'pause' : 'time', sp);
}
