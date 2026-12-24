// L'ordre des mers à l'écran (choix du propriétaire, 2026-12-08/09) : une carte en bas, juste à droite du classement,
// de la même hauteur que lui. Fond de mer grise d'orage (#46606b → #34484f) avec des rayons de carte marine qui partent
// de derrière les deux étoiles, en miroir. Une barre : violet aux ombres (le fond de la victoire de la flotte fantôme) côté
// étoile de la Mafia (argent, contour violet, sans chiffre : la confiance des gangs, choix du propriétaire 2026-12-10 ; elle
// remplace le couteau, qui reste le symbole de la flotte fantôme), qui se fond dans le marbre blanc (celui de la réputation)
// côté étoile d'or (contour blanc : chaque étoile cerclée de la couleur de son côté, choix du propriétaire 2026-12-12), liseré argent → or. Cinq zones de même largeur, une par palier (orderBand) ; le curseur prend la couleur de
// sa zone. En bas, sur le papier crème du journal, ce que le palier change (flèches, comme « En ce moment ») ; au
// survol, les six règles du jour ; au clic, ce qui a fait bouger l'ordre ce mois-ci. La règle est dans sim/order.js.
// L'ordre qui bouge (choix du propriétaire 2026-12-12, « comme la confiance et la vertu ») : chaque mouvement fait
// paraître sa flèche et sa cause dans la ligne du titre (jamais de chiffre, jamais sur la carte du monde, sans son),
// et la barre garde la trace du mois : où il était le 1er (en pointillés), la bande parcourue, ▼ ou ▲ dans la pastille.
import { orderOf, orderRules, orderMonth, orderBand, pullOf, shadyWeight, ORDER, COUNCIL } from '../sim/order.js';
import { attackIn } from '../sim/seajobs.js';
import { VICTORY, victoryOn, shadowReady } from '../sim/victory.js';
import { EMBARGO_LIFT } from '../sim/events.js';
import { SANCTION } from '../sim/dark.js';
import { BIG } from '../sim/bigjob.js';
import { h, dialog, numMax1, pctOf } from './dom.js';
import { gradeSVG } from './grade.js';
import { getLang, tr } from '../i18n.js';
import { starSVG, STAR_COL } from './mafiastar.js';
import { localRect } from './scale.js';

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

// Ce que chaque règle dit, à l'écran : tip au survol. Celles de la bande du bas (STRIP) : up, 'bad' quand une hausse vous coûte,
// 'good' quand elle vous rapporte ; side, sur quelle bande elle paraît (bas = côté sans loi, haut = côté ordre).
const RULES = {
  pirates: { word: 'Pirates', tip: (k) => `☠ Pirates ×${numMax1(k)}`, up: 'bad', side: 'low' }, // plus de baisse au-dessus de 60 (2026-12-09)
  insurance: { word: 'Assurance', tip: (k) => `Assurance ×${numMax1(k)}`, up: 'bad', side: 'lowhigh' },
  customs: { tip: (k) => `Douane qui trouve un colis ×${numMax1(k)}` },
  sanction: { tip: (k, rest) => `Amendes d'embargo : ${pctOf(k)} des escales (${pctOf(rest)} d'habitude)` },
  premium: { word: 'Contrats premium', tip: (k) => `Contrats premium ×${numMax1(k)}`, up: 'good', side: 'high' },
  inspect: { tip: (k) => `Inspections des navires usés ×${numMax1(k)}` },
};
// Ordre sur la bande du bas : ce qui touche tout le monde d'abord. La mission ouverte à tous (JOBS) passe en tête ; la douane et
// les amendes d'embargo, qui ne touchent que le commerce de l'ombre, sont au survol seulement.
const STRIP = ['pirates', 'insurance', 'premium'], HOVER = [...STRIP, 'customs', 'sanction', 'inspect'];
// Ce que la jauge ouvre à toutes les compagnies hors de l'Équilibre (sim/seajobs.js, choix du propriétaire 2026-12-22). say :
// l'annonce au survol ; les réglages viennent de ORDER.jobs.
const J = ORDER.jobs;
const JOBS = {
  low: { ic: '☠', word: 'Convois de danger', say: (n, co) => (n > 1
    ? `☠ Convois de danger : un tous les ${n} mois environ, payé ${pctOf(J.convoy.pay - 1)} de plus, 1 risque sur ${attackIn(co)} d'être attaqué`
    : `☠ Convois de danger : un par mois environ, payé ${pctOf(J.convoy.pay - 1)} de plus, 1 risque sur ${attackIn(co)} d'être attaqué`) },
  high: { ic: '🏛', word: 'Cargaisons d\'État', say: (n) => (n > 1
    ? `🏛 Cargaisons d'État : une tous les ${n} mois environ, payée ${pctOf(J.state.pay - 1)} de plus, navire inspecté à l'arrivée`
    : `🏛 Cargaisons d'État : une par mois environ, payée ${pctOf(J.state.pay - 1)} de plus, navire inspecté à l'arrivée`) },
};
const jobsOf = (band) => (band ? JOBS[band < 0 ? 'low' : 'high'] : null);
const jobMonths = (band) => { const [a, b] = J.every[Math.abs(band)]; return Math.max(1, Math.round((a + b) / 60)); };
const TONE = { bad: (d) => (d > 0 ? 'bad' : 'good'), good: (d) => (d > 0 ? 'good' : 'bad') };

// Ce qui a fait bouger l'ordre (clés de ORDER.moves et des mouvements du monde).
const WHY = {
  dark: 'Affaires de l\'ombre livrées', parcel: 'Colis discrets livrés', evil: 'Méfaits', blacklist: 'Mois sur la liste noire',
  stamp: 'Navires marqués par l\'embargo', papers: 'Papiers réécrits',
  aid: 'Aides d\'urgence livrées', denounce: 'Chargeurs malhonnêtes dénoncés', deed: 'Hauts faits', renown: 'Mois à réputation 90 ou plus',
  drift: 'Retour vers l\'équilibre', council: 'Mesure du conseil maritime', bigjob: 'Grosse affaire de l\'ombre',
  caught: 'Affaires de l\'ombre saisies par la douane', fireship: 'Écluse sabotée au salon naval', foiled: 'Sabotage déjoué au salon naval',
  contact: 'Contacts de l\'ombre tombés (QG stratégique)',
};
// Les nouvelles du monde qui la bousculent (ORDER.world, sim/order.js ; clé : l'identifiant de l'événement de sim/events.js) :
// [titre au clic, mot court sur la flèche]. Un nouvel événement dans ORDER.world.events reçoit ici ses deux libellés.
const WORLD = {
  pirates: ['Vague de piraterie', 'vague de piraterie'],
  secheresse: ['Sécheresse', 'sécheresse'],
  recession: ['Récession mondiale', 'récession'],
  crise_raffinage: ['Crise mondiale du raffinage', 'crise du raffinage'],
  raffinerie: ['Panne de raffineries', 'panne de raffineries'],
  petrole_hausse: ['Le pétrole s\'envole', 'tensions au Moyen-Orient'],
  suez_ferme: ['Canal de Suez fermé', 'tensions en mer Rouge'],
  recolte_record: ['Récolte record', 'récolte record'],
  reprise: ['Reprise du commerce mondial', 'reprise du commerce'],
  chine_relance: ['Plan de relance en Asie', 'plan de relance'],
  boom_conteneurs: ['Ruée sur les conteneurs', 'ruée sur les conteneurs'],
  petrole_baisse: ['Surproduction pétrolière', 'pétrole abondant'],
  maree_noire: ['Marée noire d\'un pétrolier étranger', 'contrôles renforcés'],
};
const whyOf = (why) => WHY[why] ?? WORLD[why]?.[0];

// ---------- Survol des deux étoiles (Mafia, or) : ce qui fait bouger la jauge (demande du propriétaire, 2026-12-09) ----------
// Poids d'une cause en barres (gradeSVG) : une barre pour un demi-point, une de plus chaque fois que le mouvement double.
const weight = (d) => Math.max(0.5, Math.min(5, Math.round((1 + Math.log2(Math.abs(d) / 0.5)) * 2) / 2));
// [texte, points, précision] ; les points viennent des constantes (sim/order.js, dark.js, bigjob.js), l'écran suit les règles.
const DOWN = () => [
  ['Grosse affaire de l\'année', BIG.order],
  ['Méfait signé ou ravi', ORDER.moves.evil],
  ['Coup dur dans le monde', -ORDER.world.step, 'pirates, pénuries, crises'],
  ['Affaire de l\'ombre livrée', ORDER.moves.dark, 'plus lourde à chaque fois'],
  ['Cargaison sous sanctions', ORDER.moves.dark * SANCTION.order],
  ['Papiers réécrits', ORDER.moves.papers, 'pas sur la liste noire'],
  ['Mois sur la liste noire', ORDER.moves.blacklist],
  ['Navire marqué par l\'embargo', ORDER.moves.stamp, 'pas sur la liste noire'],
  ['Colis discret livré', ORDER.moves.parcel, 'compte pour un quart d\'affaire'], // ORDER.rampParcel
  ['Écluse sabotée au salon naval', ORDER.moves.fireship, 'pas de parade des vainqueurs'],
];
const UP = () => [
  ['Mesure du conseil maritime', COUNCIL.order],
  ['Haut fait gagné', ORDER.moves.deed],
  ['Prise de la douane', ORDER.moves.caught, 'tuyau de l\'indic compris'],
  ['Sabotage déjoué', ORDER.moves.foiled],
  ['Embellie dans le monde', ORDER.world.step, 'récoltes, reprises, relances'],
  ['Aide d\'urgence livrée', ORDER.moves.aid],
  ['Chargeur malhonnête dénoncé', ORDER.moves.denounce, 'moitié moins à chaque nouvelle fois dans l\'année'], // sim/clients.js DENOUNCE_WEAR
  [`Mois à réputation ${ORDER.renown} ou plus`, ORDER.moves.renown],
];
function popOf(state, side, me) {
  const down = side === 'knife';
  // Les seuils par le nom de leur palier ou par le trait argent, jamais en chiffres : la barre n'en montre aucun.
  const stageAt = (v) => STAGES[orderBand(v) + 2].name;
  const notes = down
    ? [`En ${stageAt(ORDER.low[0] - 0.1)} : les pirates se réveillent, les sanctions levées reviennent, le conseil siège d'urgence.`,
      `Dès ${stageAt(ORDER.low[0] - 0.1)} : les convois de danger s'ouvrent à tous, payés ${pctOf(J.convoy.pay - 1)} de plus.`,
      victoryOn(state, 'shadow') ? 'Au trait argent : « La flotte fantôme » gagne.' : null]
    : [`Dès ${stageAt(ORDER.high[0] + 0.1)} : les cargaisons d'État s'ouvrent à tous, payées ${pctOf(J.state.pay - 1)} de plus.`,
      `Tenu en ${stageAt(EMBARGO_LIFT.at + 0.1)} pendant ${EMBARGO_LIFT.months} mois : les sanctions sur l'Iran et le Venezuela sont levées.`];
  return h(`span.so-pop.${side}`, [
    h('span.so-pop-head', [h('span', down ? 'Ce qui fait tomber l\'ordre' : 'Ce qui relève l\'ordre'), h('small', 'poids')]),
    ...(down ? DOWN() : UP()).map(([label, d, more]) => h('span.so-pop-row', [
      h('span.so-pop-l', [h('span', label), more ? h('em', more) : null]),
      h('span.so-pop-w', { html: gradeSVG(weight(d)) }),
    ])),
    // Le poids de vos propres coups de l'ombre (sim/order.js shadyWeight) : pourquoi quelques colis ne la font pas bouger.
    down && me ? h('span.so-pop-note.mine', `Vos coups pèsent ${pctOf(shadyWeight(state, me.id).k)} : ${numMax1(shadyWeight(state, me.id).n)} affaire(s) sur les ${ORDER.ramp} qu'il faut en ${ORDER.pullMonths} mois pour peser plein.`) : null,
    ...notes.filter(Boolean).map((n) => h('span.so-pop-note', n)),
    h('span.so-pop-note.calm', 'Tout seul, il revient peu à peu vers son point de repos, en Équilibre ; les nouvelles du monde l\'y bousculent sans l\'en faire sortir.'),
  ]);
}

// ---------- Dessins : l'étoile de la Mafia (ui/mafiastar.js, contour violet) et l'étoile d'or (contour blanc) ----------
const K = '#1c2a33';
const BRASS = ['#c48f25', '#e6b23d', '#f6d679'];
let art = null;
function drawings() {
  if (art) return art;
  // Côté ombre : la classe 'knife' reste (bulle « Ce qui fait tomber l'ordre », styles .so-ico.knife).
  const knife = starSVG(4, { digit: false, cls: 'so-mstar' });
  const S = 'M32 4L39.6 21.6L58.6 23.3L44.2 35.9L48.5 54.6L32 44.8L15.5 54.6L19.8 35.9L5.4 23.3L24.4 21.6Z';
  const star = '<svg viewBox="0 0 64 64" class="so-star" aria-hidden="true"><clipPath id="so-gold"><path d="' + S + '"/></clipPath>'
    + `<path d="${S}" fill="${BRASS[1]}"/><path d="M32 30L58.6 23.3L48.5 54.6L32 44.8Z" fill="${BRASS[0]}" clip-path="url(#so-gold)"/>`
    + `<path d="M32 9L27 22.5L12 24L22 25L32 12Z" fill="${BRASS[2]}" clip-path="url(#so-gold)"/>`
    + `<path d="${S}" fill="none" stroke="${STAR_COL.white}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  art = { knife, star };
  return art;
}
// Le curseur (choix du propriétaire 2026-12-12, à la place de la gélule) : une aiguille de compas, losange à deux tons (le
// nord à la couleur du palier, le sud en acier), son pivot sur la valeur ; elle penche vers où l'ordre va ce mois-ci (dir :
// −1 vers l'étoile de la Mafia, 1 vers l'étoile d'or, 0 droite). Liseré d'encre, halo crème pour les deux moitiés.
// ghost : la même, droite et en pointillés, là où l'ordre était le 1er du mois.
const CREAM = '#f3eee2', STEEL = '#3d4f59';
function markSvg(c, ghost, dir = 0) {
  const all = 'M15 3L21.5 30L15 57L8.5 30Z';
  if (ghost) return `<svg viewBox="0 0 30 60" aria-hidden="true"><path d="${all}" fill="none" stroke="${K}" stroke-width="1.5" stroke-dasharray="3 2.4" stroke-linejoin="round"/></svg>`;
  return `<svg viewBox="0 0 30 60" aria-hidden="true"><g transform="rotate(${dir * 28} 15 30)">`
    + `<path d="${all}" fill="none" stroke="${CREAM}" stroke-width="5.5" stroke-linejoin="round"/>`
    + `<path d="M8.5 30L21.5 30L15 57Z" fill="${STEEL}"/><path d="M15 3L21.5 30L8.5 30Z" fill="${c}"/>`
    + `<path d="M15 3V57" stroke="rgba(0,0,0,0.25)" stroke-width="1"/>`
    + `<path d="${all}" fill="none" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/></g>`
    + `<circle cx="15" cy="30" r="4.6" fill="#dfe5e8" stroke="${K}" stroke-width="1.6"/><circle cx="14" cy="29" r="1.4" fill="#fff"/></svg>`;
}
// Rayons de carte marine : une gerbe derrière l'étoile de la Mafia, la même en miroir derrière l'étoile d'or, chacune sur sa moitié.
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

// ---------- L'ordre qui bouge : une flèche et sa cause pour chaque mouvement ----------
// Mot court par cause (clés de WHY ; ceux du monde sont dans WORLD), sans chiffre : la barre n'en montre aucun.
const FLOAT = {
  dark: 'affaire de l\'ombre', parcel: 'colis discret', evil: 'méfait', blacklist: 'liste noire', aid: 'aide d\'urgence',
  stamp: 'tampon d\'embargo', papers: 'papiers réécrits',
  denounce: 'chargeur dénoncé', deed: 'haut fait', renown: 'réputation', drift: 'retour à l\'équilibre',
  council: 'conseil maritime', bigjob: 'grosse affaire', caught: 'prise de la douane', fireship: 'écluse sabotée', foiled: 'sabotage déjoué',
  contact: 'contact tombé',
};
const FLOAT_GAP = 800, FLOAT_MAX = 4; // ms entre deux flèches ; au plus quatre en attente (le jeu en accéléré)
let seen = null; // { state, ref, v, moves: { clé: { n, d } } } : le bilan du mois tel que vu à l'image précédente
const queue = [];
let nextAt = 0;
// Chaque image : ce qui a bougé depuis l'image précédente, cause par cause (le bilan du mois, sim/order.js moveOrder).
const keyOf = (m) => `${m.why}|${m.cid ?? ''}`;
const snap = (state, o) => ({ state, ref: o.moves, v: o.v, moves: Object.fromEntries(Object.values(o.moves).map((m) => [keyOf(m), { n: m.n, d: m.d }])) });
function watchMoves(state) {
  const o = state.seaOrder;
  if (seen?.state !== state) { seen = o ? snap(state, o) : { state, ref: null, v: null, moves: {} }; return; } // partie chargée ou nouvelle
  if (!o) return; // le bilan naît au premier mouvement de la partie (sim/order.js book) : compté depuis zéro
  if (seen.ref === o.moves && seen.v === o.v) return;
  const add = {};
  const count = (m, was) => {
    const d = m.d - (was?.d || 0);
    if (m.n > (was?.n || 0) && Math.abs(d) > 1e-9) (add[m.why] ??= { why: m.why, d: 0 }).d += d;
  };
  if (seen.ref === o.moves) for (const m of Object.values(o.moves)) count(m, seen.moves[keyOf(m)]);
  else {
    // Le 1er du mois : la fin du bilan qui vient de se fermer (o.last), puis le nouveau, parti de zéro.
    for (const m of o.last?.moves || []) count(m, seen.moves[keyOf(m)]);
    for (const m of Object.values(o.moves)) count(m, null);
  }
  for (const x of Object.values(add)) enqueue(x);
  seen = snap(state, o);
}
// Une même cause dans le même sens se fond dans la flèche qui attend ; au-delà de FLOAT_MAX, la plus petite cède sa place.
function enqueue(x) {
  const same = queue.find((q) => q.why === x.why && Math.sign(q.d) === Math.sign(x.d));
  if (same) { same.d += x.d; return; }
  if (queue.length >= FLOAT_MAX) {
    const i = queue.reduce((b, q, j) => (Math.abs(q.d) < Math.abs(queue[b].d) ? j : b), 0);
    if (Math.abs(queue[i].d) >= Math.abs(x.d)) return;
    queue.splice(i, 1);
  }
  queue.push(x);
}
// Une flèche à la fois, dans la ligne du titre : au-dessus du curseur, sinon juste à droite de la pastille du palier.
function pump(now) {
  if (!queue.length || now < nextAt) return;
  const x = queue.shift(), down = x.d < 0;
  nextAt = now + FLOAT_GAP;
  const head = el.querySelector('.so-head'), pill = el.querySelector('.so-stage'), mark = el.querySelector('.so-mark');
  if (!head || !pill || !mark) return;
  const f = h('span.so-float', { class: down ? 'down' : 'up' }, [h('b', down ? '▼' : '▲'), h('span', FLOAT[x.why] ?? WORLD[x.why]?.[1] ?? (down ? 'coup de l\'ombre' : 'autre'))]);
  for (const g of document.querySelectorAll('.so-float')) g.classList.add('gone'); // la précédente s'efface vite : une seule à la fois
  document.body.append(f);
  const card = localRect(el), hd = localRect(head), p = localRect(pill), m = localRect(mark), fr = localRect(f);
  const x0 = Math.max(p.right + 10 + fr.width / 2, Math.min(card.right - 12 - fr.width / 2, m.left + m.width / 2));
  f.style.left = `${Math.round(x0)}px`;
  f.style.top = `${Math.round(hd.top + (hd.height - fr.height) / 2)}px`;
  setTimeout(() => f.remove(), 1600);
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
  const side = band < 0 ? 'low' : 'high', job = jobsOf(band), parts = [h('span.so-ic', job.ic), h('span', job.word)];
  const rules = orderRules(state);
  for (const r of STRIP.map((id) => rules.find((x) => x.id === id))) {
    const R = RULES[r.id];
    if (!R.side.includes(side) || r.k === r.rest) continue;
    const d = Math.sign(r.k - r.rest);
    parts.push(h('span.so-sep', '·'), h('span', R.word), h('span.now-ar', { class: TONE[R.up](d) }, d > 0 ? '▲' : '▼'));
  }
  return h('span.so-fx', parts);
}
function tipOf(state, band, dir, company) {
  const lines = [`Ordre des mers : ${STAGES[band + 2].name}`];
  if (dir) lines.push(dir < 0 ? 'En baisse ce mois-ci ; en pointillés, où il était le 1er' : 'En hausse ce mois-ci ; en pointillés, où il était le 1er');
  if (band) lines.push(jobsOf(band).say(jobMonths(band), company));
  const rules = orderRules(state);
  for (const id of HOVER) { const r = rules.find((x) => x.id === id); lines.push(RULES[id].tip(r.k, r.rest)); }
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
  if (el.hidden) { seen = null; queue.length = 0; return; }
  watchMoves(state);
  const left = rank.offsetLeft + rank.offsetWidth + 12, height = rank.offsetHeight;
  const v = Math.round(orderOf(state) * 10) / 10, band = orderBand(v);
  // Le 1er du mois (orderMonth().from) : la trace du mois sur la barre, et ▼ / ▲ dans la pastille dès un dixième de point.
  const gap = orderOf(state) - orderMonth(state).from, from = Math.round(orderMonth(state).from * 10) / 10;
  const dir = Math.abs(gap) >= 0.05 ? Math.sign(gap) : 0;
  const me = app.company?.(), mine = me ? shadyWeight(state, me.id).n : 0;
  const key = `${v}|${from}|${dir}|${band}|${left}|${height}|${getLang()}|${mine}`;
  if (el.dataset.key === key) { pump(performance.now()); return; }
  el.dataset.key = key;
  el.style.left = `${left}px`;
  el.style.height = `${height}px`;
  const S = STAGES[band + 2], { knife, star } = drawings();
  const cuts = [20, 40, 60, 80].map((x) => h('i.so-cut', { style: { '--x': x } }));
  // Trait argent (liseré de la victoire de l'ombre) là où « La flotte fantôme » se gagne (VICTORY.shadowOrder).
  if (victoryOn(state, 'shadow')) cuts.push(h('i.so-win', { style: { '--x': posOf(VICTORY.shadowOrder) } }));
  // La trace du mois : bande hachurée entre le 1er et aujourd'hui, et le curseur du 1er en pointillés.
  const pa = posOf(from), pv = posOf(v), trail = [];
  if (dir && Math.abs(pv - pa) > 0.15) {
    trail.push(h('i.so-trail', { style: { '--a': Math.min(pa, pv), '--b': Math.max(pa, pv) } }));
    trail.push(h('i.so-mark.ghost', { style: { '--pos': pa }, html: markSvg(null, true) }));
  }
  // Le curseur glisse depuis sa place précédente (la carte est redessinée à chaque mouvement).
  const was = el.dataset.pos == null ? pv : +el.dataset.pos;
  el.dataset.pos = pv;
  const mark = h('i.so-mark', { style: { '--pos': was, '--c': S.col }, html: markSvg(S.col, false, dir) });
  el.replaceChildren(
    h('span.so-head', [h('span.so-title', 'Ordre des mers'), h('span.so-stage', { style: { '--c': S.col } }, [
      h('i'), S.name, dir ? h('b.so-dir', { class: dir < 0 ? 'down' : 'up' }, dir < 0 ? '▼' : '▲') : null,
    ])]),
    h('span.so-main', [
      h('span.so-ico.knife', { html: knife }),
      h('span.so-rim', [h('span.so-bar'), ...cuts, ...trail, mark]),
      h('span.so-ico.star', { html: star }),
    ]),
    h('span.so-strip', stripOf(state, band)),
    popOf(state, 'knife', me), popOf(state, 'star', me),
  );
  // La bulle des six règles sur le titre, la barre et la bande (les deux étoiles ont la leur).
  if (was !== pv) requestAnimationFrame(() => mark.style.setProperty('--pos', pv));
  const tip = tipOf(state, band, dir, me);
  for (const n of el.querySelectorAll('.so-head, .so-rim, .so-strip')) n.title = tip;
  // Rayons : depuis le centre des deux étoiles, mesurés une fois la carte posée.
  const [ki, si] = el.querySelectorAll('.so-ico');
  const at = (n) => [n.offsetLeft + n.offsetWidth / 2, n.offsetTop + n.offsetHeight / 2];
  el.style.setProperty('--rays', raysSvg(el.offsetWidth, el.offsetHeight, at(ki), at(si)));
  pump(performance.now()); // après le dessin : la flèche se cale sur la pastille telle qu'elle est (▼ / ▲ du premier mouvement du mois)
}

// Clic : ce qui a fait bouger l'ordre ce mois-ci (par cause et par compagnie), et le bilan du mois dernier.
function orderMonthDialog(app) {
  const { state } = app, m = orderMonth(state);
  // Cause, compagnie (nom tel quel, sans traduction) et nombre de fois, en morceaux séparés pour la traduction.
  const line = (x) => h('li.so-move', [
    h('span', [
      h('span', whyOf(x.why) ?? (x.d < 0 ? 'Coup de l\'ombre' : 'Autre')),
      x.cid == null ? null : h('span', { 'data-no-tr': '' }, ` (${state.companies[x.cid]?.name ?? '?'})`),
      x.n > 1 ? ` ×${x.n}` : null,
    ]),
    // Couleur du côté vers lequel la cause pousse (violet = côté Mafia, or = côté étoile d'or), jamais rouge/vert : bon ou mauvais dépend de votre jeu.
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
      victoryOn(state, 'shadow') ? h('p.muted', `À ${VICTORY.shadowOrder}, « La flotte fantôme » gagne : la compagnie en lice (liste noire et ✮4 dans chaque pays sous embargo) qui l'a fait le plus descendre, après ${Math.round(VICTORY.shadowHoldDays / 30)} mois tenus à ${VICTORY.shadowOrder} ou moins.`) : null,
      pulls.length ? h('ul.so-moves', pulls.map(pullLine)) : victoryOn(state, 'shadow') ? h('p.muted', 'Personne ne l\'a fait descendre.') : null,
    ]),
    buttons: [{ label: 'Fermer', value: null, kind: 'primary' }],
  });
}
