// Travailleur de fond des routes en mer : il cherche d'avance toutes les routes d'un port (sim/routing.js, pack) pour
// ui/routeahead.js. Une recherche prend 0,05 à 0,1 s (quatre fois plus sur une petite machine) : ici, elle n'arrête personne.
import { Router } from '../sim/routing.js';

const router = new Router();

self.onmessage = ({ data: { from, closed } }) => {
  try {
    const pack = router.pack(from, closed);
    router.known.clear(); router.searches.clear(); // le paquet part à la page : rien n'est gardé deux fois
    self.postMessage({ from, closed, pack }, [pack.at.buffer, pack.pts.buffer, pack.canals.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e?.message || e) }); // la page cherchera elle-même
  }
};
