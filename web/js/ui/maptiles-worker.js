// Travailleur de fond des styles de carte : il peint les tuiles que ui/mapstyle.js lui commande
// (ui/maptiles.js), à côté de la boucle du jeu, pour que la carte glisse et zoome sans à-coups pendant qu'elles se
// calculent. Il charge lui-même les textures dont le style a besoin ; la page lui envoie le calque des eaux nationales.
import { paintTile, styleData, TEX, NEED } from './maptiles.js';

let base = ''; // adresse de la page : les textures se lisent à côté d'elle
let waters = null;
const tex = {};
const load = (k) => (tex[k] ||= fetch(new URL(TEX[k], base)).then((r) => {
  if (!r.ok) throw new Error(`${TEX[k]} ${r.status}`);
  return r.blob();
}).then((b) => createImageBitmap(b)));

self.onmessage = async ({ data }) => {
  if (data.init) { base = data.base; waters = data.waters; return; }
  try {
    const src = { waters };
    for (const k of NEED[data.st]) src[k] = await load(k);
    await styleData(data.st);
    const bmp = paintTile(data, src).transferToImageBitmap();
    self.postMessage({ key: data.key, bmp }, [bmp]);
  } catch (e) {
    self.postMessage({ key: data.key, error: String(e?.message || e) });
  }
};
