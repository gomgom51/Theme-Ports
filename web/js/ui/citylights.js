// Les villes allumées du côté nuit (☰ → Affichage → Nuit à l'heure réelle ; choix du propriétaire, 2026-12-22) : la photo de la NASA
// et son halo, découpés par la nuit du moment. (En mode sombre, elles sont peintes dans les tuiles, ui/tilechart.js.)
// Le halo d'un écran entier demande près d'une seconde de calcul : peint par la page dès que le zoom se posait, il figeait le jeu
// à chaque zoom (signalé par le propriétaire, 2026-12-30). Un travailleur de fond (ui/citylights-worker.js) le peint, et la page
// n'attend jamais : elle garde le dernier morceau reçu, étiré, ou à défaut le monde entier, plus flou, jusqu'à ce que le bon arrive.
import { TEX } from './maptiles.js';
import { cityGlow } from './tilechart.js';
import { mapWindow, layerSpot, zoomRests } from './maplayer.js';

const GLOW = {
  world: 2048, // largeur du monde entier gardé en secours (pixels)
  margin: 0.25, // le morceau net dépasse de l'écran de cette part de sa largeur (et de sa hauteur), de chaque côté
  early: 0.1, // on en commande un autre quand il ne dépasse plus que de cette part (carte glissée)
};
const pieces = { world: null, near: null }; // { k, x, y, w, h, dpr, c } : w × h pixels, son coin à (x, y) du point (0°, 0°), k pixels par degré
let worker = null; // null : pas encore engagé ; false : impossible ici, la page peint elle-même
let busy = null; // la commande en cours : { name, job, map }

function keep(img) {
  const { name, job, map } = busy, c = document.createElement('canvas');
  c.width = job.w; c.height = job.h;
  c.getContext('2d').drawImage(img, 0, 0);
  pieces[name] = { ...job, c };
  busy = null; map.dirty = true;
}
function hire() {
  if (worker !== null) return worker;
  const fire = () => { if (worker) worker.terminate(); worker = false; if (busy) byPage(); };
  try {
    worker = new Worker(new URL('./citylights-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { if (!data.bmp) { fire(); return; } keep(data.bmp); data.bmp.close(); };
    worker.onerror = (e) => { e.preventDefault?.(); fire(); };
  } catch { worker = false; }
  return worker;
}
let photo = null;
function byPage() {
  const mine = busy;
  if (!photo) { photo = new Image(); photo.src = TEX.lights; }
  photo.decode().then(() => { if (busy === mine) keep(cityGlow(photo, mine.job)); }, () => {}); // photo illisible : une nuit sans villes
}
function order(map, name, job) {
  if (busy) return; // la suivante sera demandée à la livraison : la carte se redessine alors
  busy = { name, job, map };
  if (hire()) worker.postMessage({ photo: new URL(TEX.lights, document.baseURI).href, job }); else byPage();
}
/** La nuit n'est plus affichée : rien n'en reste en mémoire. */
export function forgetCities() {
  if (worker) { worker.terminate(); worker = null; }
  pieces.world = pieces.near = busy = photo = null;
}

// mask : la nuit du moment, étirée à l'écran, fondue au crépuscule.
export function drawCities(map, g, mask) {
  const S = mapWindow(map, g), { k, W, H, X0, Y0 } = S, { dpr } = map, rest = zoomRests(map, k);
  const fresh = (P) => (P?.dpr === dpr ? P : null), world = fresh(pieces.world), near = fresh(pieces.near);
  const around = (part) => ({ x: Math.floor(-X0 - W * part), y: Math.floor(-Y0 - H * part), w: Math.ceil(W * (1 + 2 * part)), h: Math.ceil(H * (1 + 2 * part)) });
  if (!world) { const q = GLOW.world / 360; order(map, 'world', { k: q, x: -180 * q, y: -90 * q, w: GLOW.world, h: GLOW.world / 2, dpr }); }
  else if (rest && !(near?.k === k && layerSpot(near, k, around(GLOW.early)))) order(map, 'near', { k, ...around(GLOW.margin), dpr });
  const spot = near && layerSpot(near, k, around(0)), P = spot ? near : world;
  if (!P) return;

  const t = (map.cityNight ||= document.createElement('canvas'));
  if (t.width !== W || t.height !== H) { t.width = W; t.height = H; }
  const tg = t.getContext('2d'), z = k / P.k;
  tg.globalCompositeOperation = 'source-over'; tg.imageSmoothingEnabled = true;
  tg.clearRect(0, 0, W, H);
  if (spot) tg.drawImage(P.c, X0 + spot[0], Y0 + spot[1], spot[2], spot[3]);
  else for (let o = -720; o <= 720; o += 360) { const x = X0 + P.x * z + o * k; if (x < W && x + P.w * z > 0) tg.drawImage(P.c, x, Y0 + P.y * z, P.w * z, P.h * z); }
  tg.globalCompositeOperation = 'destination-in';
  tg.drawImage(mask, 0, 0, W, H);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
  g.drawImage(t, 0, 0);
  g.restore();
}
