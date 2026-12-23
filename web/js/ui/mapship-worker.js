// Travailleur de fond des navires de la carte : il peint les navires et les sillages que ui/mapheading.js lui commande
// (ui/shiprender.js), à côté de la boucle du jeu, pour que la carte glisse et zoome sans à-coups.
import { paintJob } from './shiprender.js';

self.onmessage = ({ data }) => {
  try {
    const out = paintJob(data.job);
    self.postMessage({ id: data.id, out }, out.parts.map((p) => p.data.buffer));
  } catch (e) {
    self.postMessage({ id: data.id, error: String(e?.message || e) });
  }
};
