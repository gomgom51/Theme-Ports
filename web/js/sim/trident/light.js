// Le grand ouvrage (Petruța) : neuf pièces attendent dans neuf ports, trois près (1 point), trois plus loin (2), trois très loin
// (3). Une pièce par navire, sur le pont, à côté de sa cargaison ; deux en mer par compagnie ; une demi-journée pour la charger
// (sim/trident/acts.js). Elle compte à l'arrivée au chantier. Si les neuf y sont le 31 août, le vainqueur choisit ce que le port
// devient (prizes.js) ; sinon rien n'est bâti, et celui qui a le plus aidé gagne quand même le port.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { GOODS } from '../../data/goods.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { portName, shipById } from '../core.js';
import { isSeasonal } from '../ice.js';
import { alive, byCount, draw, harbourOwner, live, oneOf, NOT_HERE } from './kit.js';

const L = TRIDENT.light;
export const PIECE = 'pièce'; // ship.busyWhat pendant qu'on la charge
// Ce qu'un nouveau terminal apporte : la cale, et la marchandise que le port se met à importer (comme les grands travaux).
const DOCKS = [['vehicules', 'vehicules'], ['frigo', 'fruits'], ['conteneurs', 'manufactures'], ['chimique', 'chimie'], ['gpl', 'gpl'], ['gnl', 'gnl'], ['lourd', 'colis']];
// Ce que le vainqueur peut bâtir dans ce port : { k, … ce que works.js y ajoute }.
export function lightWorks(port) {
  const P = PORTS[port], dock = DOCKS.find(([hold, good]) => !P.terminals.includes(hold) && GOODS[good]);
  return [{ k: 'deep', draft: L.draft }, ...(P.repair < 3 ? [{ k: 'yard', repair: 3 }] : []), ...(dock ? [{ k: 'dock', terminals: [dock[0]], imp: { [dock[1]]: L.trade } }] : [])];
}
const open = (p) => !isSeasonal(p) && !embargoOn(PORTS[p].flag);
const bands = (state, ctx, to) => {
  const far = PORT_IDS.filter((p) => p !== to && open(p)).map((p) => ({ p, nm: ctx.distanceInfo(to, p)?.nm ?? Infinity })).filter((x) => x.nm < Infinity);
  return [far.filter((x) => x.nm < L.near), far.filter((x) => x.nm >= L.near && x.nm <= L.far), far.filter((x) => x.nm > L.far)];
};
const sites = (state, ctx) => PORT_IDS.filter((p) => PORTS[p].size <= L.big && PORTS[p].terminals.length > 1 && open(p) && !harbourOwner(state, p) && bands(state, ctx, p).every((b) => b.length >= L.each));
export const LIGHT = {
  id: 'light',
  fits: (state, year, ctx) => sites(state, ctx).length > 0,
  open(state, year, now, ctx) {
    const port = oneOf(sites(state, ctx), draw(state, year, 'chantier'));
    const pieces = bands(state, ctx, port).flatMap((b, i) => b.map((x) => ({ ...x, r: draw(state, year, 'piece', x.p) })).sort((a, z) => a.r - z.r).slice(0, L.each).map((x) => ({ port: x.p, pts: L.points[i], nm: Math.round(x.nm), ship: null, by: null, home: null })));
    return { port, pieces, built: false }; // pieces : ship, by : à bord de ce navire, pour cette compagnie ; home : le jour où elle est arrivée
  },
  // Une pièce arrive au chantier.
  arrived(state, now, ship) {
    const p = now.data.pieces.find((x) => x.ship === ship.id);
    if (!p || p.home != null || ship.port !== now.data.port) return null;
    p.home = state.t; p.by = ship.owner; p.ship = null;
    const n = now.data.pieces.filter((x) => x.home != null).length, all = n === now.data.pieces.length;
    return { k: 'piece', text: `Le ${ship.name} apporte sa pièce à ${portName(ship.port)} : +${p.pts} ${p.pts > 1 ? 'points' : 'point'}. ${n} pièces sur ${now.data.pieces.length} sont au chantier.`, good: true, news: all ? `Le grand ouvrage : les ${n} pièces sont arrivées à ${portName(ship.port)}. Le vainqueur choisira ce que le port devient.` : null };
  },
  // Un navire perdu, vendu ou rendu avec sa pièce : elle revient à son port.
  daily(state, now) {
    for (const p of now.data.pieces) if (p.ship != null && shipById(state, p.ship)?.owner !== p.by) { p.ship = null; p.by = null; }
    return null;
  },
  rows: (state, now) => byCount(alive(state).map((c) => {
    const mine = now.data.pieces.filter((p) => p.home != null && p.by === c.id);
    return { cid: c.id, v: mine.reduce((a, p) => a + p.pts, 0), n: mine.length, sea: atSea(now, c.id), t: mine.length ? Math.max(...mine.map((p) => p.home)) : null, ok: mine.length > 0 };
  })),
  close(state, now) { now.data.built = now.data.pieces.every((p) => p.home != null); },
  ports: (now) => [now.data.port],
  build: (now) => (now.data.built ? now.data.port : null), // le port où le vainqueur choisit un ouvrage
};
export const atSea = (now, cid) => now.data.pieces.filter((p) => p.ship != null && p.by === cid).length;
export const pieceOf = (now, ship) => now?.data.pieces?.find((p) => p.ship === ship.id) || null;
// Une pièce à charger dans ce port, par ce navire ? (null : oui)
export function pieceWhy(state, cid, port, ship = null) {
  const now = live(state, 'light'), p = now?.data.pieces.find((x) => x.port === port);
  if (!p) return NOT_HERE;
  if (p.home != null) return 'Cette pièce est déjà au chantier.';
  if (p.ship != null) return `Cette pièce est déjà en mer, à bord d'un navire de ${state.companies[p.by].name}.`;
  if (ship && pieceOf(now, ship)) return 'Ce navire porte déjà une pièce.';
  if (atSea(now, cid) >= L.sea) return `Vous avez déjà ${L.sea} pièces en mer : ramenez-en une d'abord.`;
  return null;
}
export function takePiece(state, ship) {
  const p = live(state, 'light').data.pieces.find((x) => x.port === ship.port);
  p.ship = ship.id; p.by = ship.owner;
}
