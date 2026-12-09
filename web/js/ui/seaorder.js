// L'ordre des mers à l'écran (choix du propriétaire, 2026-12-08/09) : une carte en bas, juste à droite du classement,
// de la même hauteur que lui. Fond de mer grise d'orage (#46606b → #34484f) avec des rayons de carte marine qui partent
// de derrière le couteau et de derrière l'étoile, en miroir. Une barre : violet aux ombres (le fond de la victoire de
// la flotte fantôme) côté couteau planté dans la table, qui se fond dans le marbre blanc (celui de la réputation) côté
// étoile, liseré argent → or. Cinq zones de même largeur, une par palier (orderBand) ; le curseur prend la couleur de
// sa zone. En bas, sur le papier crème du journal, ce que le palier change (flèches, comme « En ce moment ») ; au
// survol, les six règles du jour ; au clic, ce qui a fait bouger l'ordre ce mois-ci. La règle est dans sim/order.js.
import { orderOf, orderRules, orderMonth, orderBand, pullOf, shadyWeight, ORDER, COUNCIL } from '../sim/order.js';
import { VICTORY, victoryOn, shadowReady } from '../sim/victory.js';
import { EMBARGO_LIFT } from '../sim/events.js';
import { SANCTION } from '../sim/dark.js';
import { BIG } from '../sim/bigjob.js';
import { h, dialog, numMax1, pctOf } from './dom.js';
import { gradeSVG } from './grade.js';
import { getLang, tr } from '../i18n.js';

// Les cinq paliers, du sans-loi au contrôle (orderBand + 2) : nom et couleur du curseur.
const STAGES = [
  { name: 'Sans loi', col: '#2a1745' },
  { name: 'Eaux troubles', col: '#8a5cc4' },
  { name: 'Équilibre', col: '#7d8a92' },
  { name: 'Surveillées', col: '#f7f3ea' },
  { name: 'Sous contrôle', col: '#e6b23d' },
];
// Bornes des zones (0, 25, 40, 75, 90, 100) : la barre en fait cinq parts égales.
const EDGES = [0, ORDER.low[1], ORDER.low[0], ORDER.high[0], ORDER.high[1], 100];
// Position du curseur (0–100 % de la barre) : en ligne droite dans la zone de son palier.
function posOf(v) {
  const i = orderBand(v) + 2, a = EDGES[i], b = EDGES[i + 1];
  return (i + Math.max(0, Math.min(1, (v - a) / (b - a)))) * 20;
}

// Ce que chaque règle dit, à l'écran. tone : 'bad' quand une hausse vous coûte, 'good' quand elle vous rapporte,
// 'ink' quand ça dépend de votre jeu. side : sur quelle bande du bas elle paraît (bas = côté sans loi, haut = côté ordre).
const RULES = {
  pirates: { ic: '☠', word: 'Pirates', tip: (k) => `☠ Pirates ×${numMax1(k)}`, up: 'bad', side: 'low' }, // plus de baisse au-dessus de 60 (2026-12-09)
  insurance: { word: 'Assurance', tip: (k) => `Assurance ×${numMax1(k)}`, up: 'bad', side: 'lowhigh' },
  customs: { word: 'Douane', tip: (k) => `Douane qui trouve un colis ×${numMax1(k)}`, up: 'ink', side: 'low' },
  sanction: { word: 'Amendes', tip: (k, rest) => `Amendes d'embargo : ${pctOf(k)} des escales (${pctOf(rest)} d'habitude)`, up: 'ink', side: 'low' },
  premium: { word: 'Contrats premium', tip: (k) => `Contrats premium ×${numMax1(k)}`, up: 'good', side: 'high' },
  inspect: { word: 'Inspections', tip: (k) => `Inspections des navires usés ×${numMax1(k)}`, up: 'ink', side: '' },
};
// Ordre sur la bande du bas : ce qui touche tout le monde d'abord.
const STRIP = ['pirates', 'insurance', 'premium', 'customs', 'sanction'];
const TONE = { bad: (d) => (d > 0 ? 'bad' : 'good'), good: (d) => (d > 0 ? 'good' : 'bad'), ink: () => 'ink' };

// Ce qui a fait bouger l'ordre (clés de ORDER.moves et des mouvements du monde).
const WHY = {
  dark: 'Affaires de l\'ombre livrées', parcel: 'Colis discrets livrés', evil: 'Méfaits', blacklist: 'Mois sur la liste noire',
  aid: 'Aides d\'urgence livrées', denounce: 'Chargeurs malhonnêtes dénoncés', deed: 'Hauts faits', renown: 'Mois à réputation 90 ou plus',
  drift: 'Retour vers l\'équilibre', council: 'Mesure du conseil maritime', bigjob: 'Grosse affaire de l\'ombre',
  caught: 'Affaires de l\'ombre saisies par la douane',
};

// ---------- Survol du couteau et de l'étoile : ce qui fait bouger la jauge (demande du propriétaire, 2026-12-09) ----------
// Poids d'une cause en barres (gradeSVG) : une barre pour un demi-point, une de plus chaque fois que le mouvement double.
const weight = (d) => Math.max(0.5, Math.min(5, Math.round((1 + Math.log2(Math.abs(d) / 0.5)) * 2) / 2));
// [texte, points, précision] ; les points viennent des constantes (sim/order.js, dark.js, bigjob.js), l'écran suit les règles.
const DOWN = () => [
  ['Grosse affaire de l\'année', BIG.order],
  ['Méfait signé ou ravi', ORDER.moves.evil],
  ['Affaire de l\'ombre livrée', ORDER.moves.dark, 'plus lourde à chaque fois'],
  ['Cargaison sous sanctions', ORDER.moves.dark * SANCTION.order],
  ['Mois sur la liste noire', ORDER.moves.blacklist],
  ['Colis discret livré', ORDER.moves.parcel, 'compte pour un quart d\'affaire'], // ORDER.rampParcel
];
const UP = () => [
  ['Mesure du conseil maritime', COUNCIL.order],
  ['Haut fait gagné', ORDER.moves.deed],
  ['Prise de la douane', ORDER.moves.caught, 'tuyau de l\'indic compris'],
  ['Aide d\'urgence livrée', ORDER.moves.aid],
  ['Chargeur malhonnête dénoncé', ORDER.moves.denounce],
  [`Mois à réputation ${ORDER.renown} ou plus`, ORDER.moves.renown],
];
function popOf(state, side, me) {
  const down = side === 'knife';
  // Les seuils par le nom de leur palier ou par le trait argent, jamais en chiffres : la barre n'en montre aucun.
  const stageAt = (v) => STAGES[orderBand(v) + 2].name;
  const notes = down
    ? [`En ${stageAt(ORDER.low[0] - 0.1)} : les pirates se réveillent, les sanctions levées reviennent, le conseil siège d'urgence.`,
      victoryOn(state, 'shadow') ? 'Au trait argent : « La flotte fantôme » gagne.' : null]
    : [`Tenu en ${stageAt(EMBARGO_LIFT.at + 0.1)} pendant ${EMBARGO_LIFT.months} mois : les sanctions sur l'Iran et le Venezuela sont levées.`];
  return h(`span.so-pop.${side}`, [
    h('span.so-pop-head', [h('span', down ? 'Ce qui fait tomber l\'ordre' : 'Ce qui relève l\'ordre'), h('small', 'poids')]),
    ...(down ? DOWN() : UP()).map(([label, d, more]) => h('span.so-pop-row', [
      h('span.so-pop-l', [h('span', label), more ? h('em', more) : null]),
      h('span.so-pop-w', { html: gradeSVG(weight(d)) }),
    ])),
    // Le poids de vos propres coups de l'ombre (sim/order.js shadyWeight) : pourquoi quelques colis ne la font pas bouger.
    down && me ? h('span.so-pop-note.mine', `Vos coups pèsent ${pctOf(shadyWeight(state, me.id).k)} : ${numMax1(shadyWeight(state, me.id).n)} affaire(s) sur les ${ORDER.ramp} qu'il faut en ${ORDER.pullMonths} mois pour peser plein.`) : null,
    ...notes.filter(Boolean).map((n) => h('span.so-pop-note', n)),
    h('span.so-pop-note.calm', 'Tout seul, il revient peu à peu vers son point de repos, en Équilibre.'),
  ]);
}

// ---------- Dessins : le couteau planté dans la table (médaille de la flotte fantôme, sans le médaillon) et l'étoile ----------
const K = '#1c2a33';
const COL = {
  brass: ['#c48f25', '#e6b23d', '#f6d679'], red: ['#872c28', '#c4362c', '#e0705f'],
  steel: ['#647078', '#8f9aa0', '#c0c7ca'], wood: ['#843f1a', '#a6582a', '#c57944'],
};
let uid = 0;
function shape(d, col, { shade, light } = {}) {
  const id = `so${++uid}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${col[1]}"/>`
    + (shade ? `<path d="${shade}" fill="${col[0]}" clip-path="url(#${id})"/>` : '')
    + (light ? `<path d="${light}" fill="${col[2]}" clip-path="url(#${id})"/>` : '')
    + `<path d="${d}" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
}
const rect = (x, y, w, hh, r = 0) => `M${x + r} ${y}H${x + w - r}${r ? `Q${x + w} ${y} ${x + w} ${y + r}` : ''}V${y + hh - r}${r ? `Q${x + w} ${y + hh} ${x + w - r} ${y + hh}` : ''}H${x + r}${r ? `Q${x} ${y + hh} ${x} ${y + hh - r}` : ''}V${y + r}${r ? `Q${x} ${y} ${x + r} ${y}` : ''}Z`;
const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
let art = null;
function drawings() {
  if (art) return art;
  const knife = `<svg viewBox="0 0 64 64" class="so-knife" aria-hidden="true"><g transform="translate(32 30.5) scale(1.38) translate(-32 -30.5)">`
    + `<g transform="rotate(9 32 46) translate(0 1.5)">`
    + shape('M29.6 25H34.4V44L32 48L29.6 44Z', COL.steel, { shade: 'M32 23H36V50H32Z', light: rect(30.4, 26, 1.2, 15) })
    + shape(rect(24, 21, 16, 4.6, 2.3), COL.brass, { shade: rect(32, 23.3, 10, 4) })
    + shape(rect(29.4, 12.5, 5.2, 9, 1.4), COL.red, { shade: rect(32, 12, 4, 11) })
    + `<path d="M29.4 15.5H34.6M29.4 18.5H34.6" stroke="${K}" stroke-width="1.3"/>`
    + shape(circ(32, 11.5, 2.8), COL.brass) + '</g>'
    + shape('M11 44H53L51 52H13Z', COL.wood, { shade: 'M0 49H64V60H0Z', light: rect(13, 45.2, 13, 1.8) })
    + `<path d="M29.6 44.4L36 44.4" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`
    + `<path d="M20 50L22 47.5M43 51L45 48.5" stroke="${COL.wood[0]}" stroke-width="1.6" stroke-linecap="round"/></g></svg>`;
  const star = '<svg viewBox="0 0 64 64" class="so-star" aria-hidden="true">'
    + shape('M32 4L39.6 21.6L58.6 23.3L44.2 35.9L48.5 54.6L32 44.8L15.5 54.6L19.8 35.9L5.4 23.3L24.4 21.6Z', COL.brass,
      { shade: 'M32 30L58.6 23.3L48.5 54.6L32 44.8Z', light: 'M32 9L27 22.5L12 24L22 25L32 12Z' }) + '</svg>';
  art = { knife, star };
  return art;
}
// Rayons de carte marine : une gerbe derrière le couteau, la même en miroir derrière l'étoile, chacune sur sa moitié.
function raysSvg(w, hh, [kx, ky], [sx, sy]) {
  const fan = (x, y, dir) => {
    let l = '';
    for (let a = -60; a <= 60; a += 12) {
      const r = (a * Math.PI) / 180;
      l += `<path d='M${x.toFixed(1)} ${y.toFixed(1)}L${(x + dir * Math.cos(r) * 900).toFixed(0)} ${(y + Math.sin(r) * 900).toFixed(0)}'/>`;
    }
    return `${l}<circle cx='${x.toFixed(1)}' cy='${y.toFixed(1)}' r='26' fill='none'/>`;
  };
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${hh}'><g stroke='rgba(255,255,255,0.07)' stroke-width='1.2'>`
    + `<clipPath id='l'><rect width='${w / 2}' height='${hh}'/></clipPath><clipPath id='r'><rect x='${w / 2}' width='${w / 2}' height='${hh}'/></clipPath>`
    + `<g clip-path='url(#l)'>${fan(kx, ky, 1)}</g><g clip-path='url(#r)'>${fan(sx, sy, -1)}</g></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// ---------- La carte ----------
let el = null;
export function initSeaOrder(app) {
  el = document.getElementById('sea-order');
  if (!el) return;
  el.addEventListener('click', () => { if (app.mode === 'game') orderMonthDialog(app); });
}

const sign = (d) => (d > 0 ? `+${numMax1(d)}` : `−${numMax1(-d)}`);
function stripOf(state, band) {
  if (!band) return h('span.so-calm', 'les règles d\'aujourd\'hui');
  const side = band < 0 ? 'low' : 'high', parts = [];
  const rules = orderRules(state);
  for (const r of STRIP.map((id) => rules.find((x) => x.id === id))) {
    const R = RULES[r.id];
    if (!R.side.includes(side) || r.k === r.rest) continue;
    const d = Math.sign(r.k - r.rest);
    if (parts.length) parts.push(h('span.so-sep', '·'));
    if (R.ic) parts.push(h('span.so-ic', R.ic));
    parts.push(h('span', R.word), h('span.now-ar', { class: TONE[R.up](d) }, d > 0 ? '▲' : '▼'));
  }
  return h('span.so-fx', parts);
}
function tipOf(state, band) {
  const lines = [`Ordre des mers : ${STAGES[band + 2].name}`];
  const rules = orderRules(state);
  for (const id of [...STRIP, 'inspect']) { const r = rules.find((x) => x.id === id); lines.push(RULES[id].tip(r.k, r.rest)); }
  if (victoryOn(state, 'shadow')) lines.push(`Trait argent à ${VICTORY.shadowOrder} : « La flotte fantôme » gagne`);
  lines.push('Clic : ce qui l\'a fait bouger ce mois-ci');
  return lines.map((l) => tr(l)).join('\n'); // ligne par ligne : la traduction ne découpe pas une bulle sur plusieurs lignes
}

// Chaque image (main.js, après le classement) : la carte suit le classement (place, hauteur) et l'ordre du jour.
export function stepSeaOrder(app) {
  if (!el) return;
  const state = app.mode === 'game' ? app.state : null;
  const rank = document.getElementById('standings');
  el.hidden = !state || !rank || rank.hidden;
  if (el.hidden) return;
  const left = rank.offsetLeft + rank.offsetWidth + 12, height = rank.offsetHeight;
  const v = Math.round(orderOf(state) * 10) / 10, band = orderBand(v);
  const me = app.company?.(), mine = me ? shadyWeight(state, me.id).n : 0;
  const key = `${v}|${band}|${left}|${height}|${getLang()}|${mine}`;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.style.left = `${left}px`;
  el.style.height = `${height}px`;
  const S = STAGES[band + 2], { knife, star } = drawings();
  const cuts = [20, 40, 60, 80].map((x) => h('i.so-cut', { style: { '--x': x } }));
  // Trait argent (liseré de la victoire de l'ombre) là où « La flotte fantôme » se gagne (VICTORY.shadowOrder).
  if (victoryOn(state, 'shadow')) cuts.push(h('i.so-win', { style: { '--x': posOf(VICTORY.shadowOrder) } }));
  el.replaceChildren(
    h('span.so-head', [h('span.so-title', 'Ordre des mers'), h('span.so-stage', { style: { '--c': S.col } }, [h('i'), S.name])]),
    h('span.so-main', [
      h('span.so-ico.knife', { html: knife }),
      h('span.so-rim', [h('span.so-bar'), ...cuts, h('i.so-mark', { style: { '--pos': posOf(v), '--c': S.col } })]),
      h('span.so-ico.star', { html: star }),
    ]),
    h('span.so-strip', stripOf(state, band)),
    popOf(state, 'knife', me), popOf(state, 'star', me),
  );
  // La bulle des six règles sur le titre, la barre et la bande (le couteau et l'étoile ont la leur).
  const tip = tipOf(state, band);
  for (const n of el.querySelectorAll('.so-head, .so-rim, .so-strip')) n.title = tip;
  // Rayons : depuis le centre du couteau et de l'étoile, mesurés une fois la carte posée.
  const [ki, si] = el.querySelectorAll('.so-ico');
  const at = (n) => [n.offsetLeft + n.offsetWidth / 2, n.offsetTop + n.offsetHeight / 2];
  el.style.setProperty('--rays', raysSvg(el.offsetWidth, el.offsetHeight, at(ki), at(si)));
}

// Clic : ce qui a fait bouger l'ordre ce mois-ci (par cause et par compagnie), et le bilan du mois dernier.
function orderMonthDialog(app) {
  const { state } = app, m = orderMonth(state);
  // Cause, compagnie (nom tel quel, sans traduction) et nombre de fois, en morceaux séparés pour la traduction.
  const line = (x) => h('li.so-move', [
    h('span', [
      h('span', WHY[x.why] ?? (x.d < 0 ? 'Coup de l\'ombre' : 'Autre')),
      x.cid == null ? null : h('span', { 'data-no-tr': '' }, ` (${state.companies[x.cid]?.name ?? '?'})`),
      x.n > 1 ? ` ×${x.n}` : null,
    ]),
    // Couleur du côté vers lequel la cause pousse (violet = couteau, or = étoile), jamais rouge/vert : bon ou mauvais dépend de votre jeu.
    h('b', { class: x.d < 0 ? 'to-knife' : 'to-star' }, sign(x.d)),
  ]);
  const stage = (v) => STAGES[orderBand(v) + 2].name;
  // « La flotte fantôme » : qui a fait descendre l'ordre sur ORDER.pullMonths mois (pullOf), en lice ou non (shadowReady).
  const pulls = victoryOn(state, 'shadow') ? state.companies.filter((c) => !c.bankrupt)
    .map((c) => ({ c, p: pullOf(state, c.id) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p) : [];
  const pullLine = ({ c, p }) => h('li.so-move', [
    h('span', [h('span', { 'data-no-tr': '' }, c.name), shadowReady(c) ? h('span.so-race', 'en lice') : null]),
    h('b.to-knife', sign(-p)),
  ]);
  dialog({
    title: 'Ordre des mers ce mois-ci',
    body: h('div.so-month', [
      h('p', `Depuis le 1er du mois : ${stage(m.from)} (${numMax1(m.from)}) → ${stage(m.to)} (${numMax1(m.to)}), sur 100. Au repos : ${ORDER.rest}, les règles d'aujourd'hui.`),
      m.moves.length ? h('ul.so-moves', m.moves.map(line)) : h('p.muted', 'Rien ne l\'a fait bouger ce mois-ci.'),
      m.last ? h('p.muted', `Le mois dernier : de ${numMax1(m.last.from)} à ${numMax1(m.last.to)}.`) : null,
      victoryOn(state, 'shadow') ? h('h4.so-h', `Qui l'a fait descendre (${ORDER.pullMonths} derniers mois)`) : null,
      victoryOn(state, 'shadow') ? h('p.muted', `À ${VICTORY.shadowOrder}, « La flotte fantôme » gagne : la compagnie en lice (liste noire et une affaire noire dans chaque pays sous embargo) qui l'a fait le plus descendre.`) : null,
      pulls.length ? h('ul.so-moves', pulls.map(pullLine)) : victoryOn(state, 'shadow') ? h('p.muted', 'Personne ne l\'a fait descendre.') : null,
    ]),
    buttons: [{ label: 'Fermer', value: null, kind: 'primary' }],
  });
}
