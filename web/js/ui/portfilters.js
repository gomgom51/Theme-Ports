// Les filtres de la recherche de ports (ui/portsearch.js) : tout ce qu'un port a de connu, et ce que chacun laisse passer. En images
// (choix du propriétaire, 2027-01-02) : chaque filtre est une petite scène peinte et son mot (web/img/ports/, peintes par
// tools/yard-pictures/filterscenes.js), les marchandises sont sur quatre quais, chacun devant le navire qui les porte.
// Choisi = marine ; les autres de la rangée pâlissent ; « sauf » = barré de rouge, et le mot « sans ».
import { fold, h } from './dom.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { GOODS, HOLDS } from '../data/goods.js';
import { embargoOn } from '../data/sanctions.js';
import { gangHere } from '../sim/gangstars.js';
import * as eco from '../sim/economy.js';
import { portName } from '../sim/core.js';
import { YARDS } from '../sim/actions.js';
import { artForShip, shipMarkup } from './shipart.js';
import { isStrict } from './risk.js';
import { tr } from '../i18n.js';

// Les quais : les rayons de la page Marchés, le navire amarré devant et la couleur de sa coque (celle du rayon, css [data-fam]).
const QUAYS = [
  ['vrac', 'vraquier_handy', '#9a6a1c', ['cereales', 'minerai', 'charbon', 'engrais']],
  ['citernes', 'petrolier_mr', '#43525c', ['brut', 'raffines', 'chimie', 'gpl', 'gnl']],
  ['divers', 'polyvalent', '#2c5784', ['manufactures', 'machines', 'cafe_cacao', 'acier', 'bois']],
  ['speciaux', 'porte_voitures', '#1a6365', ['fruits', 'vehicules', 'camions', 'colis']],
];
const YARD_WORD = ['', 'Petit', 'Naval', 'Grand']; // au moins ce chantier (repair 1 à 3 de data/ports.js)
const SIZE_WORD = ['', 'Petit', 'Moyen', 'Grand', 'Très grand', 'Géant'];
// Terminaux : le navire qui y travaille, et le nom court quand celui de la cale est trop long pour sa case.
const TERMINALS = {
  vrac: ['vraquier_handy'], liquide: ['petrolier_mr'], divers: ['polyvalent', 'Divers'], conteneurs: ['pc_panamax'], chimique: ['chimiquier', 'Chimie'],
  gpl: ['gazier', 'GPL'], gnl: ['methanier', 'GNL'], vehicules: ['porte_voitures'], frigo: ['frigorifique', 'Réfrigéré'], lourd: ['colis_lourds'],
};
const TERMINAL_HULL = '#1f5068';
// Statut : un clic « seulement ces ports », un deuxième « sauf ces ports », un troisième rien.
const STATES = [
  ['embargo', 'embargo', 'Embargo', (p) => embargoOn(PORTS[p].flag)],
  ['louche', 'shady', 'Louche', (p, state) => gangHere(state, p)],
  ['glaces', 'ice', 'Glaces', (p) => !!PORTS[p].ice],
  ['exigeant', 'strict', 'Exigeant', (p) => isStrict(p)],
  ['fragile', 'fragile', 'Côte fragile', (p) => !!PORTS[p].fragile],
];

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Texte de recherche d'un port : son nom (français et traduit) et son pays.
export function searchText(p) {
  const name = portName(p), country = FLAGS[PORTS[p].flag]?.name || '';
  return `${name} ${tr(name)} ${country} ${tr(country)}`;
}
export const noFilter = () => ({ dir: 'exp', q: '' });

// Le port convient-il à tous les filtres posés ?
function fits(state, f, p) {
  const P = PORTS[p], q = norm((f.q || '').trim());
  if (q && !norm(searchText(p)).includes(q)) return false;
  if (f.good && !(f.dir === 'imp' ? P.imp[f.good] > 0 : eco.exportsGood(p, f.good))) return false;
  if (f.yard && P.repair < f.yard) return false;
  if (f.newbuild && !YARDS[p]) return false;
  if (f.size && P.size < f.size) return false;
  if (f.holds?.some((hd) => !P.terminals.includes(hd))) return false;
  if (f.model && !eco.servesType(p, f.model)) return false;
  return STATES.every(([k, , , test]) => { const v = f.states?.[k] || 0; return !v || (v > 0) === test(p, state); });
}
// Un filtre autre que le nom tapé : celui-là déplace la carte vers ses ports (ui/portsearch.js).
export const picked = (f) => !!(f.good || f.yard || f.newbuild || f.size || f.holds?.length || f.model || Object.values(f.states || {}).some(Boolean));
// Les ports qui conviennent (la carte les allume) ; aucun filtre posé : null, rien d'allumé.
export const matches = (state, f) => (picked(f) || f.q?.trim() ? PORT_IDS.filter((p) => fits(state, f, p)) : null);

// ---------- Les images ----------
const scene = (name) => h('img.pt-pic', { src: `img/ports/${name}.webp`, alt: '', draggable: 'false' });
const moored = (html, more = 0) => h('span.pt-sea', [h('span.pt-ship', { html }), more ? h('span.pt-more', `+${more}`) : null]);
const model = (type, color) => shipMarkup(type, { slot: 'thumb', sky: false, color, seed: type });
const row = (label, cols, tiles) => h('div.pt-row', [h('div.pt-label', label), h('div.pt-tiles', { style: { '--cols': cols } }, tiles)]);
// Une image et son mot. state : 'on' choisie, 'off' pâlie (une autre de la rangée est choisie), 'not' barrée, '' rien.
const tile = (pic, word, state, pick, title = null, low = false) => h('button.pt-tile', {
  type: 'button', title, 'aria-pressed': state === 'on' || state === 'not' ? 'true' : 'false', class: [state, low ? 'low' : ''].join(' '), onclick: pick,
}, [h('span.pt-frame', pic), h('span.pt-word', state === 'not' ? [h('span', 'sans'), ' ', h('span', word)] : word)]);
// « Au moins n » : la case choisie et les plus grandes sont allumées, les plus petites pâlissent.
const atLeast = (chosen, n) => (!chosen ? '' : n >= chosen ? 'on' : 'off');

export function filtersEl(app, f, ships) {
  const put = (change) => { Object.assign(f, change); app.refresh(); };
  const flip = (k, v) => put({ [k]: f[k] === v ? null : v });
  const quays = QUAYS.map(([fam, type, hull, ids]) => h('div.pt-quay', { 'data-fam': fam, class: f.good && !ids.includes(f.good) ? 'off' : '' }, [
    scene('quay'), h('span.pt-ship', { html: model(type, hull) }),
    h('span.pt-goods', ids.map((g) => h('button.pt-good', { type: 'button', class: f.good === g ? 'active' : '', title: GOODS[g].name, 'aria-label': GOODS[g].name, onclick: () => flip('good', g) }, GOODS[g].icon)))]));
  const turn = (k) => { const v = f.states?.[k] || 0; put({ states: { ...f.states, [k]: v === 0 ? 1 : v > 0 ? -1 : 0 } }); };
  const status = STATES.map(([k, pic, word]) => {
    const v = f.states?.[k] || 0;
    return tile(scene(`status-${pic}`), word, v > 0 ? 'on' : v < 0 ? 'not' : '', () => turn(k), v > 0 ? 'Seulement ces ports' : v < 0 ? 'Tous sauf ces ports' : 'Un clic : seulement · deux : sauf');
  });
  return h('div.pt-filters', [
    h('div.pt-row', [h('div.pt-label', f.good ? [h('span', 'Marchandise'), ' · ', h('b', GOODS[f.good].name)] : 'Marchandise'), h('div.pt-quays', quays)]),
    ships.length ? shipRow(app, f, ships, flip) : null,
    row('Chantier', 4, [...[1, 2, 3].map((n) => tile(scene(`yard-${n}`), YARD_WORD[n], atLeast(f.yard, n), () => flip('yard', n))),
      tile(scene('yard-new'), 'Navires neufs', f.newbuild ? 'on' : '', () => put({ newbuild: !f.newbuild }), 'Chantiers où commander un navire neuf')]),
    row('Statut', 5, status),
    sizeAndTerminals(f, put, flip),
  ]);
}

// Vos navires, un par modèle (« +2 » : deux autres du même) : deux navires du même modèle entrent dans les mêmes ports.
function shipRow(app, f, ships, flip) {
  const models = new Map();
  for (const s of ships) models.set(s.type, [...(models.get(s.type) || []), s]);
  return row('Accueille', models.size > 4 ? 5 : 4, [...models].map(([type, same]) => tile(moored(artForShip(app.state, same[0], { sky: false, slot: 'thumb' }), same.length - 1),
    h('span.nm', same[0].name), !f.model ? '' : f.model === type ? 'on' : 'off', () => flip('model', type),
    same.length > 1 ? `Ports où ces navires peuvent entrer et travailler : ${same.map((s) => s.name).join(', ')}.` : 'Ports où ce navire peut entrer et travailler', true)));
}

// Les deux rangées les moins demandées, repliées ; fermé, le repli dit encore ce qui y est choisi.
function sizeAndTerminals(f, put, flip) {
  const word = (k) => TERMINALS[k][1] || HOLDS[k], chosen = [f.size ? SIZE_WORD[f.size] : null, ...(f.holds || []).map(word)].filter(Boolean);
  const swap = (k) => put({ holds: f.holds?.includes(k) ? f.holds.filter((x) => x !== k) : [...(f.holds || []), k] });
  return fold('ports-plus', [h('span', 'Taille et terminaux'), ...chosen.flatMap((w) => [' · ', h('b', w)])], () => h('div.pt-filters', [
    row('Taille', 5, [1, 2, 3, 4, 5].map((n) => tile(scene(`size-${n}`), SIZE_WORD[n], atLeast(f.size, n), () => flip('size', n), `Au moins ${n}/5`))),
    row('Terminaux', 5, Object.keys(TERMINALS).map((k) => tile(moored(model(TERMINALS[k][0], TERMINAL_HULL)), word(k), f.holds?.includes(k) ? 'on' : '', () => swap(k), HOLDS[k], true))),
  ]));
}
