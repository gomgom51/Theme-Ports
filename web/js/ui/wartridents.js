// La console des tridents, au fond du QG stratégique (choix du propriétaire, 2026-12-26 : « on the wall of the war room ») : dès votre
// premier Trident des Sept Mers, un long buffet bas remplace les fauteuils d'en face (web/img/office/qg-…c.webp). Une place par hôte, un
// socle nu dit qui reste à battre ; au milieu, un globe (qg-…cg.webp) cède la sienne au grand trident tant que « Le grand
// capitaine » est à vous. Seulement les vôtres. Survolés, ils disent leurs années et leurs jeux. Posés sur la pièce par ui/warroom.js.
import { TRIDENT_GAMES, TRIDENT_HOSTS } from '../data/trident.js';
import { RECORDS, recordHolder } from '../sim/honours.js';
import { tr } from '../i18n.js';
import { h, tips } from './dom.js';
import { tridentImage } from './trident.js';

// En pixels du dessin de la pièce (ROOM dans wartable.js) : le milieu de chaque place, la ligne où posent les socles, la découpe du
// globe (GLOBE dans tools/office-rooms/warexport.py) et la taille des tridents.
const AT = { leo: 119, petruta: 200, grace: 281, max: 503, viktor: 584, augustin: 665 }, END = 730, MID = 392, FLOOR = 154; // END : un hôte de passage
const GLOBE = { x: 332, y: 57 }, TALL = 104, GREAT = 150;

/** Vos tridents pour la console, ou null avant le premier : { at : { hôte : x }, wins : { hôte : [victoires] }, great, n, key }. */
export function warTridents(state, me) {
  const all = (state.trident?.wins || []).filter((w) => w.cid === me);
  if (!all.length) return null;
  const at = all.some((w) => w.host === 'guest') ? { ...AT, guest: END } : AT;
  const wins = Object.fromEntries(Object.keys(at).map((id) => [id, all.filter((w) => w.host === id)])), great = recordHolder(state, 'capitaine')?.holder === me;
  return { at, wins, great, n: all.length, key: Object.keys(at).filter((id) => wins[id].length).join('+') + (great ? '!' : '') };
}

// Un trident (ou un socle nu : 'none') posé en x, son ombre sur le feutre, dans la lumière chaude de la pièce.
function stand(g, x, y, tall, host) {
  const wide = tall === GREAT ? 34 : 27;
  g.fillStyle = 'rgba(6, 5, 12, 0.2)';
  for (const k of [1.12, 1, 0.88]) { g.beginPath(); g.ellipse(x + 3, y - 7, wide * k, 10 * k, 0, 0, Math.PI * 2); g.fill(); }
  const im = tridentImage(host, tall, { base: true, lean: 0.4, glint: -0.5 }), c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), q = c.getContext('2d');
  q.drawImage(im, 0, 0);
  q.globalCompositeOperation = 'multiply'; q.fillStyle = '#f7e6e0'; q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0);
  g.drawImage(c, Math.round(x - c.width / 2), y - c.height + 3);
}
// La silhouette seule, aux bords adoucis.
function shade(g, x, y) {
  const im = tridentImage('seas', 117, { base: true, lean: 0.4 }), c = Object.assign(document.createElement('canvas'), { width: im.width, height: Math.round(im.height * 0.74) }), q = c.getContext('2d');
  q.drawImage(im, 0, 0);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgb(4, 3, 10)'; q.fillRect(0, 0, c.width, c.height);
  g.save(); g.globalAlpha = 0.3;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(c, Math.round(x - c.width / 2) + 5 + dx, y - c.height + dy);
  g.restore();
}
/** Peint les tridents sur la pièce déjà peinte dans g ; up : les lignes de mur montrées au-dessus de la ligne 0 ; globe : son image. */
export function paintTridents(g, up, T, globe) {
  if (T.at.guest) shade(g, END, up + FLOOR - 22);
  for (const id of Object.keys(T.at)) stand(g, T.at[id], up + FLOOR, TALL, T.wins[id].length && id !== 'guest' ? id : 'none');
  if (T.great) stand(g, MID, up + FLOOR, GREAT, 'seas'); else if (globe) g.drawImage(globe, GLOBE.x, up + GLOBE.y);
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Ce qui se survole : une case invisible par place. k : pixels de l'écran par pixel du dessin ; left : le bord gauche de la pièce. */
export function tridentSpots(T, up, k, left) {
  const spot = (x, tall, wide, title) => h('div.war-trident', { title, style: { left: `${left + (x - wide / 2) * k}px`, top: `${Math.max(0, up + FLOOR - tall) * k}px`, width: `${wide * k}px`, height: `${Math.min(tall, up + FLOOR) * k}px` } });
  const record = RECORDS.capitaine.name;
  return [
    ...Object.keys(T.at).map((id) => {
      const won = T.wins[id], name = capital(tr(TRIDENT_HOSTS[id].of));
      return spot(T.at[id], won.length ? TALL : 34, 74, [name, ...(won.length ? won.map((w) => `${w.year} · ${tr(TRIDENT_GAMES[w.game].name)}`) : [tr('Pas encore gagné')])].join('\n'));
    }),
    T.great ? spot(MID, GREAT, 84, tips(['Le grand Trident', `Votre record « ${record} » : ${T.n} Tridents gagnés.`])) : spot(MID, 90, 70, tips(['La place du grand Trident', `Il se dresse ici tant que le record « ${record} » est à vous.`])),
  ];
}
