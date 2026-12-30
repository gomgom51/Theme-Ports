// La file des films au milieu de l'écran et des fenêtres qui s'ouvrent seules : l'une après l'autre, le temps arrêté.
// Un petit film qui ne demande rien joue à gauche sans arrêter la partie (ui/smallfilm.js, choix du propriétaire, 2026-12-25).
// Un grand moment, une décision (`big` ou `next`) ou l'encaissement d'un contrat livré arrêtent le temps ; les fenêtres
// passent l'une après l'autre. Choix du propriétaire (2026-12-07) : une scène au milieu ne relance plus le temps d'elle-même,
// le joueur choisit la vitesse sous la scène (ui/scenes.js, app.sceneSpeed), appliquée quand la dernière fenêtre se
// ferme ; fermée sans choix, le jeu reste en pause. Sans scène dans la file (encaissement seul), le temps repart à la
// vitesse par défaut, sauf si l'une des fenêtres demande de rester en pause (décision prise, navire qui attend ses ordres).
// app.sceneQueue : ce qui attend ; sceneHold : une fenêtre a demandé la pause ; sceneSpeed : la vitesse choisie sous une
// scène ; sceneTimed : une scène proposait ce choix.
import { playsSmall, showScene } from './scenes.js';
import { smallFilm } from './smallfilm.js';
import { awaitingOrders, defaultSpeed } from './pause.js';
import { caught } from './safetynet.js';

// show() ouvre la fenêtre et rend une promesse ; after(réponse) rend true pour garder le temps arrêté.
export function popup(app, show, after = null) {
  app.sceneQueue.push({ show, after });
  app.speed = 0;
  if (app.sceneQueue.length === 1) nextScene(app);
}
export const bigFilm = (app, kind, opts, after = null) => popup(app, () => showScene(app, kind, opts), after);
// Rend true si le film joue en petit : sa légende et son bouton remplacent alors le message.
export function playScene(app, kind, opts, after = null) {
  const small = playsSmall(kind, opts);
  if (small) smallFilm(app, kind, opts, after); else bigFilm(app, kind, opts, after);
  return small;
}
// La partie change (chargée, quittée) : ses fenêtres et ses films s'en vont avec elle, sans réponse. La file est neuve : celle
// d'avant ne peut plus ni bloquer ni vider celle-ci (nextScene).
export function dropScenes(app) {
  document.querySelectorAll('.scene-wrap, .trif, .passing, .passing-all').forEach((w) => w.remove());
  app.sceneQueue = [];
  app.sceneHold = false; app.sceneSpeed = null; app.sceneTimed = false;
}
async function nextScene(app) {
  const queue = app.sceneQueue, s = queue[0];
  if (!s) return;
  const game = app.state;
  let holds = false;
  try {
    const v = await s.show();
    if (s.after && app.state === game) holds = await s.after(v);
  } catch (e) { caught(e, 'window'); } // une fenêtre ou sa suite en échec ne doit jamais bloquer la file
  if (app.sceneQueue !== queue) return; // partie chargée ou quittée entre-temps (dropScenes)
  if (app.state !== game) { dropScenes(app); return; }
  if (holds) app.sceneSpeed = null; // une décision qui demande la pause l'emporte sur une vitesse choisie plus tôt dans la file
  app.sceneHold = app.sceneHold || !!holds;
  app.sceneQueue.shift();
  if (app.sceneQueue.length) { nextScene(app); return; }
  const hold = app.sceneHold, pick = app.sceneSpeed, timed = app.sceneTimed;
  app.sceneHold = false; app.sceneSpeed = null; app.sceneTimed = false;
  if (pick != null && app.mode === 'game' && !app.state.over) { app.setSpeed(pick); return; } // la vitesse choisie sous la scène
  if (timed) return; // une scène fermée sans choisir de vitesse : le jeu reste en pause
  // Tant qu'un navire attend vos ordres (pause auto), aucune fenêtre ne relance le temps : il repart quand le
  // dernier navire en attente reçoit les siens (autoResume), ou quand vous le relancez vous-même.
  if (!hold && !app.moneyHold && app.mode === 'game' && !app.state.over && !(app.state.settings.autoPause && awaitingOrders(app) > 0)) app.speed = defaultSpeed();
}
