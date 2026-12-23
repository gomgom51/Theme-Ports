// Travailleur de la vue de l'avant (shipbow.js) : la maquette et son image (0,2 à 0,5 s) se calculent ici, hors de la
// page, qui ne se fige plus à l'ouverture des onglets Désarmé et Chantier (pixelship.js lui confie les images fixes et
// fait passer la brume du port pendant ce temps, shipmist.js). Message : { id, key, o, t, logo } → { id, w, h, buf }.
import { bowImage } from './shipbow.js';
import { setEmblemAlpha } from './pixelship.js';

self.onmessage = (e) => {
  const { id, key, o, t, logo } = e.data;
  try {
    if (logo) setEmblemAlpha(o.logo || 'ancre', logo); // l'emblème de la cheminée, lu par la page (pas d'images ici)
    const img = bowImage(key, o, t);
    self.postMessage({ id, w: img.width, h: img.height, buf: img.data.buffer }, [img.data.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) }); // la page dessinera elle-même
  }
};
