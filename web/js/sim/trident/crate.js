// La caisse disparue (Viktor) : une caisse est cachée dans un port. Un navire à quai peut fouiller le port, un jour ; le
// premier à fouiller le bon la trouve. Trois fouilles par compagnie pour l'été : tôt et au hasard, ou plus tard et mieux
// renseigné, au risque qu'un autre passe avant (sans cette limite, les flottes la trouvaient en juin, par chance). Un indice le 1er juin, puis tous les quinze jours, écarte environ la moitié des ports ;
// le sixième, début août, n'en laisse qu'un. Tout le monde voit les ports déjà fouillés. Celui qui la trouve choisit : la rendre, ou la vendre.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { GOODS } from '../../data/goods.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { HOURS_PER_DAY } from '../util.js';
import { book, changeVirtue, news, portName } from '../core.js';
import { isSeasonal } from '../ice.js';
import { alive, draw, live, oneOf } from './kit.js';

const D = HOURS_PER_DAY, C = TRIDENT.crate;
export const SEARCH = 'fouille'; // ship.busyWhat pendant la fouille
// Ce qu'un indice peut dire d'un port : [oui, le texte si c'est vrai, le texte si c'est faux]. Que des choses que la page du
// port ou la carte montrent, pour que chacun puisse vérifier.
const SIGNS = {
  nord: [(P) => P.lat >= 30, 'Le port est au nord du 30e parallèle nord.', 'Le port est au sud du 30e parallèle nord.'],
  equateur: [(P) => P.lat >= 0, 'Le port est au nord de l\'équateur.', 'Le port est au sud de l\'équateur.'],
  suez: [(P) => P.lon >= 32, 'Le port est à l\'est du canal de Suez.', 'Le port est à l\'ouest du canal de Suez.'],
  atlantique: [(P) => P.lon <= -30, 'Le port est sur le continent américain.', 'Le port n\'est pas sur le continent américain.'],
  malacca: [(P) => P.lon >= 90, 'Le port est à l\'est de l\'Inde.', 'Le port n\'est pas à l\'est de l\'Inde.'],
  chantier: [(P) => P.repair > 0, 'Le port a un chantier de réparation.', 'Le port n\'a pas de chantier de réparation.'],
  profond: [(P) => P.draft >= 15, 'Le port a 15 mètres d\'eau ou plus.', 'Le port a moins de 15 mètres d\'eau.'],
  gaz: [(P) => P.terminals.includes('gpl') || P.terminals.includes('gnl'), 'Le port a un terminal gazier.', 'Le port n\'a pas de terminal gazier.'],
  autos: [(P) => P.terminals.includes('vehicules'), 'Le port a un quai pour les véhicules.', 'Le port n\'a pas de quai pour les véhicules.'],
};
const TRADED = ['cereales', 'charbon', 'minerai', 'brut', 'raffines', 'engrais', 'bois', 'acier', 'cafe_cacao', 'fruits', 'manufactures', 'machines', 'chimie'];
for (const g of TRADED) {
  const name = GOODS[g].name.toLowerCase();
  SIGNS[`exp_${g}`] = [(P) => P.exp?.[g] > 0, `Le port exporte : ${name}.`, `Le port n'exporte pas : ${name}.`];
  SIGNS[`imp_${g}`] = [(P) => P.imp?.[g] > 0, `Le port importe : ${name}.`, `Le port n'importe pas : ${name}.`];
}

export const CRATE = {
  id: 'crate',
  // Un port où tout navire peut aller l'été : ni glaces, ni embargo.
  open(state, year) {
    const ports = PORT_IDS.filter((p) => !isSeasonal(p) && !embargoOn(PORTS[p].flag));
    return { port: oneOf(ports, draw(state, year, 'caisse')), left: ports, clues: [], next: state.t, searched: {}, used: {}, found: null }; // used : fouilles commencées par chaque compagnie
  },
  daily(state, now) {
    const X = now.data;
    if (X.found || state.t < X.next || X.clues.length >= C.clues) return null;
    X.next += C.every * D;
    X.clues.push(X.clues.length === C.clues - 1 ? lastClue(X, state.t) : clue(state, now));
    const { text } = X.clues.at(-1);
    return [{ k: 'clue', text: `La caisse disparue, un indice : ${text}`, news: `La caisse disparue : ${text}`, left: X.left.length }];
  },
  // Le classement : la caisse trouvée, sinon les ports fouillés par chacun.
  rows: (state, now) => alive(state).map((c) => ({
    cid: c.id, v: Object.values(now.data.searched).filter((s) => s.cid === c.id).length, left: searchesLeft(now, c.id),
    t: now.data.found?.cid === c.id ? now.data.found.t : null, ok: now.data.found?.cid === c.id,
  })).sort((a, b) => (b.ok - a.ok) || b.v - a.v || a.cid - b.cid),
};
const lastClue = (X, t) => { X.left = [X.port]; return { t, port: X.port, text: `Quelqu'un a parlé : la caisse est à ${portName(X.port)}.` }; };
// L'indice qui coupe le mieux en deux les ports encore possibles (au plus près de la moitié, départagé par tirage).
function clue(state, now) {
  const X = now.data, used = new Set(X.clues.map((c) => c.sign)), half = X.left.length / 2;
  const best = Object.keys(SIGNS).filter((k) => !used.has(k)).map((k) => {
    const is = SIGNS[k][0], yes = !!is(PORTS[X.port]), left = X.left.filter((p) => !!is(PORTS[p]) === yes);
    return { k, yes, left, off: left.length === X.left.length ? Infinity : Math.abs(left.length - half) + draw(state, now.year, 'indice', k) * 1.5 };
  }).sort((a, b) => a.off - b.off)[0];
  if (!best || best.off === Infinity) return { t: state.t, sign: null, text: 'Rien de neuf cette fois : personne n\'a parlé.' };
  X.left = best.left;
  return { t: state.t, sign: best.k, text: SIGNS[best.k][best.yes ? 1 : 2] };
}
export const crateOf = (state) => live(state, 'crate')?.data || null;
export const searchesLeft = (now, cid) => C.tries - (now.data.used[cid] || 0);
// Cette compagnie peut-elle fouiller ici ? (null : oui)
export function searchWhy(state, cid, port) {
  const X = crateOf(state);
  if (!X) return 'Aucune caisse à chercher.';
  if (X.found) return 'La caisse est déjà trouvée.';
  if (X.searched[port]) return 'Ce port a déjà été fouillé.';
  if (searchesLeft(live(state, 'crate'), cid) <= 0) return `Vos ${C.tries} fouilles de l'été sont faites.`;
  if (state.ships.some((s) => s.busyWhat === SEARCH && s.port === port)) return 'Un navire fouille déjà ce port.';
  return null;
}
// La fouille d'un navire est finie (sim/trident/acts.js) : rend { found } ou null si un autre est passé avant.
export function searched(state, now, cid, port) {
  const X = now.data;
  if (X.found || X.searched[port]) return null;
  X.searched[port] = { cid, t: state.t };
  if (port !== X.port) return { found: false };
  X.found = { cid, t: state.t, port, how: null };
  return { found: true };
}
// La caisse trouvée dont le sort n'est pas décidé, jusqu'au défi suivant : dans le défi en cours, puis dans la dernière soirée.
export const crateFound = (state) => { const T = state.trident, F = T?.now?.game === 'crate' ? T.now.data.found : !T?.now ? T?.last?.crate : null; return F && !F.how ? F : null; };
// La rendre à Viktor : de la vertu et la récompense. Aussi ce qui arrive à une caisse oubliée quand l'été suivant commence.
export function crateBack(state, F) {
  const c = state.companies[F.cid];
  F.how = 'back';
  changeVirtue(c, C.back.virtue, 'Trident des Sept Mers');
  book(state, c, F.back, 'trident');
  news(state, `${c.name} rend sa caisse à Viktor, sans l'ouvrir.`, { company: c.id, kind: 'event' });
}
