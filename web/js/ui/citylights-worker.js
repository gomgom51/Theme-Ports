// Travailleur de fond des villes de la nuit : il peint leur halo, un morceau du monde à la fois, pour ui/citylights.js.
import { cityGlow } from './tilechart.js';

let file = null; // la photo telle qu'elle arrive : ouverte, elle pèserait 33 Mo entre deux commandes

self.onmessage = async ({ data: { photo, job } }) => {
  try {
    file ||= await fetch(photo).then((r) => { if (!r.ok) throw new Error(`${photo} ${r.status}`); return r.blob(); });
    const img = await createImageBitmap(file), bmp = cityGlow(img, job).transferToImageBitmap();
    img.close();
    self.postMessage({ bmp }, [bmp]);
  } catch (e) {
    self.postMessage({ error: String(e?.message || e) }); // la page peindra elle-même
  }
};
