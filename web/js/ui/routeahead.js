// Les routes en mer cherchées d'avance (revue de la vitesse, 2026-12-29) : la première fois qu'un navire quittait un port, tout
// l'océan était fouillé pendant que le jeu attendait (0,05 s sur un bon PC, 0,2 s sur un petit). Un travailleur de fond
// (ui/routes-worker.js) le fait maintenant avant le départ : dès qu'un navire est en route vers un port, ou à quai, toutes les
// routes de ce port sont demandées pour lui (canaux fermés, tirant d'eau), les départs les plus proches d'abord.
// Rien ne change dans la partie : les routes sont les mêmes au mille près, et une route pas encore prête, ou sans travailleur
// (navigateur ancien, erreur), est cherchée par la page comme avant (sim/routing.js, route).
let worker = null; // null : pas encore engagé ; false : impossible ici
let busy = null; // le port en cours de recherche
let seen = null; // { ctx, state } : la partie dont on prépare les routes

function hire() {
  if (worker !== null) return worker;
  const fire = () => { if (worker) worker.terminate(); worker = false; busy = null; };
  try {
    worker = new Worker(new URL('./routes-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (!data.pack) { fire(); return; }
      busy?.ctx.router.learn(data.from, data.closed, data.pack);
      busy = null;
      next();
    };
    worker.onerror = (e) => { e.preventDefault?.(); fire(); };
  } catch { worker = false; }
  return worker;
}

// Le prochain port où un navire partira et dont les routes manquent : { from, closed }, ou null.
function wanted({ ctx, state }) {
  let best = null;
  for (const ship of state.ships) {
    const v = ship.voyage, from = v ? v.to : ship.port, at = v ? v.eta : 0;
    if (!from || (best && at >= best.at)) continue;
    const closed = ctx.closedCanals(state, ship);
    if (!ctx.router.knows(from, closed)) best = { from, closed, at };
  }
  return best;
}
function next() {
  if (busy || !seen || !hire()) return;
  const job = wanted(seen);
  if (!job) return;
  busy = { ctx: seen.ctx };
  worker.postMessage({ from: job.from, closed: job.closed });
}

// Appelé chaque seconde par la boucle du jeu : la partie en cours, ou la démonstration de l'accueil.
export function lookAhead(ctx, state) {
  if (seen?.state !== state) seen = { ctx, state };
  next();
}
// Toutes les routes demandées sont là (ou la page devra les chercher) : la démonstration peut avancer sans à-coup.
export const routesReady = () => worker === false || (!!worker && !busy);
