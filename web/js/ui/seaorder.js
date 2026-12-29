// Le cap moral à l'écran (dans le code et la simulation : l'ordre des mers, sim/order.js) : une carte en bas, juste à droite
// du classement et de sa hauteur (choix du propriétaire, 2026-12-08/09). Depuis le 2026-12-24, un compas de marine (« being able to
// be named "moral compass" on top of it, makes more sense ») : la bande qui tourne derrière sa vitre est dessinée par
// ui/moralcompass.js ; ici, la ligne du titre, les survols et le clic.
// La ligne du titre : le nom, puis la valeur exacte sur des plaques qui basculent, comme l'argent (ui/flap.js ; choix du
// propriétaire, 2026-12-29) ; à chaque mouvement elles basculent sur sa cause (▼ ou ▲, sans chiffre, sans son, jamais sur la carte du
// monde), puis sur la nouvelle valeur. À droite, ce que le palier change pour tout le monde, sur les mêmes petits tambours que les
// nouvelles : verts, bon pour vous, rouges, mauvais. Survol : les six règles du jour ; sur les deux étoiles, ce qui la fait tomber ou monter. Clic : ce qui
// l'a fait bouger ce mois-ci. L'étoile de la Mafia (argent, contour violet) remplace le couteau, qui reste le symbole de la flotte fantôme.
import { NAVY } from '../sim/navy.js';
import { SUPPLY } from '../sim/supplies.js';
import { orderOf, orderRules, orderMonth, orderBand, pullOf, liftOf, shadyWeight, ORDER, COUNCIL } from '../sim/order.js';
import { attackIn } from '../sim/seajobs.js';
import { VICTORY, victoryOn, shadowReady } from '../sim/victory.js';
import { EMBARGO_LIFT } from '../sim/events.js';
import { SANCTION } from '../sim/dark.js';
import { BIG } from '../sim/bigjob.js';
import { h, dialog, numMax1, pctOf } from './dom.js';
import { dec } from '../sim/format.js';
import { gradeSVG } from './grade.js';
import { getLang, tr } from '../i18n.js';
import { drum, drumEdition } from './drum.js';
import { moralCompass, headingOf, WIDE } from './moralcompass.js';
import { darkMode } from './darkmode.js';
import { pixelRatio } from './scale.js';

// Les cinq paliers, du sans-loi au contrôle (orderBand + 2).
const STAGES = ['Sans loi', 'Eaux troubles', 'Équilibre', 'Surveillées', 'Sous contrôle'];
const stageOf = (v) => STAGES[orderBand(v) + 2];

// Ce que chaque règle dit, à l'écran : tip au survol. Celles qui ont leur tambour (STRIP) : up, 'bad' quand une hausse vous coûte,
// 'good' quand elle vous rapporte ; side, de quel côté elle paraît (bas = côté sans loi, haut = côté ordre).
const RULES = {
  pirates: { word: 'Pirates', tip: (k) => `☠ Pirates ×${numMax1(k)}`, up: 'bad', side: 'low' }, // plus de baisse au-dessus de 60 (2026-12-09)
  insurance: { word: 'Assurance', tip: (k) => `Assurance ×${numMax1(k)}`, up: 'bad', side: 'lowhigh' },
  customs: { tip: (k) => `Douane qui trouve un colis ×${numMax1(k)}` },
  sanction: { tip: (k, rest) => `Amendes d'embargo : ${pctOf(k)} des escales (${pctOf(rest)} d'habitude)` },
  premium: { word: 'Contrats premium', tip: (k) => `Contrats premium ×${numMax1(k)}`, up: 'good', side: 'high' },
  inspect: { tip: (k) => `Inspections des navires usés ×${numMax1(k)}` },
};
// Leur ordre sur la carte : ce qui touche tout le monde d'abord. La mission ouverte à tous (JOBS) passe en tête ; la douane et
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

// Ce qui l'a fait bouger (clés de ORDER.moves et des mouvements du monde).
const WHY = {
  dark: 'Affaires de l\'ombre livrées', parcel: 'Colis discrets livrés', evil: 'Méfaits', blacklist: 'Mois sur la liste noire',
  stamp: 'Navires marqués par l\'embargo', papers: 'Papiers réécrits',
  aid: 'Aides d\'urgence livrées', denounce: 'Chargeurs malhonnêtes dénoncés', deed: 'Hauts faits', renown: 'Compagnies respectées',
  drift: 'Retour vers l\'équilibre', council: 'Mesure du conseil maritime', bigjob: 'Grosse affaire de l\'ombre',
  caught: 'Affaires de l\'ombre saisies par la douane', fireship: 'Écluse sabotée au salon naval', foiled: 'Sabotage déjoué au salon naval',
  contact: 'Contacts de l\'ombre tombés (QG stratégique)', trident: 'Nuit du Trident des Sept Mers',
  supply: 'Pirates ravitaillés', navy: 'Opérations de la marine',
};
// Les nouvelles du monde qui la bousculent (ORDER.world, sim/order.js ; clé : l'identifiant de l'événement de sim/events.js) :
// [titre au clic, mot court sur le tambour]. Un nouvel événement dans ORDER.world.events reçoit ici ses deux libellés.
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
  ['Pirates ravitaillés', SUPPLY.order, `✮${SUPPLY.star} auprès d'un gang, tous les ${SUPPLY.every} jours au plus`],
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
  ['Opération de la marine réussie', NAVY.order, `${NAVY.cargoes} cargaisons à lui porter`],
  ['Mesure du conseil maritime', COUNCIL.order],
  ['Haut fait gagné', ORDER.moves.deed],
  ['Prise de la douane', ORDER.moves.caught, 'tuyau de l\'indic compris'],
  ['Sabotage déjoué', ORDER.moves.foiled],
  ['Embellie dans le monde', ORDER.world.step, 'récoltes, reprises, relances'],
  ['Aide d\'urgence livrée', ORDER.moves.aid],
  ['Chargeur malhonnête dénoncé', ORDER.moves.denounce, 'moitié moins à chaque nouvelle fois dans l\'année'], // sim/clients.js DENOUNCE_WEAR
  ['Mois d\'une compagnie respectée', ORDER.lift.max, `sous ${ORDER.rest}, selon sa réputation, dès ${ORDER.lift.from}`],
  [`Mois à réputation ${ORDER.renown} ou plus`, ORDER.moves.renown, `à ${ORDER.rest} et au-dessus`],
];
function popOf(state, side, me) {
  const down = side === 'knife';
  // Les seuils par le nom de leur palier, imprimé sur la bande.
  const notes = down
    ? [`En ${stageOf(ORDER.low[0] - 0.1)} : les pirates se réveillent, les sanctions levées reviennent, le conseil siège d'urgence.`,
      `Dès ${stageOf(ORDER.low[0] - 0.1)} : les convois de danger s'ouvrent à tous, payés ${pctOf(J.convoy.pay - 1)} de plus.`,
      victoryOn(state, 'shadow') ? `À ${VICTORY.shadowOrder}, sous l'étoile d'argent : « La flotte fantôme » gagne.` : null]
    : [`Dès ${stageOf(ORDER.high[0] + 0.1)} : les cargaisons d'État s'ouvrent à tous, payées ${pctOf(J.state.pay - 1)} de plus.`,
      `Tenu en ${stageOf(EMBARGO_LIFT.at + 0.1)} pendant ${EMBARGO_LIFT.months} mois : les sanctions sur l'Iran et le Venezuela sont levées.`];
  return h(`span.so-pop.${side}`, [
    h('span.so-pop-head', [h('span', down ? 'Ce qui fait baisser le cap moral' : 'Ce qui fait monter le cap moral'), h('small', 'poids')]),
    ...(down ? DOWN() : UP()).map(([label, d, more]) => h('span.so-pop-row', [
      h('span.so-pop-l', [h('span', label), more ? h('em', more) : null]),
      h('span.so-pop-w', { html: gradeSVG(weight(d)) }),
    ])),
    // Le poids de vos propres coups de l'ombre (sim/order.js shadyWeight) : pourquoi quelques colis ne la font pas bouger.
    down && me ? h('span.so-pop-note.mine', `Vos coups pèsent ${pctOf(shadyWeight(state, me.id).k)} : ${numMax1(shadyWeight(state, me.id).n)} affaire(s) sur les ${ORDER.ramp} qu'il faut en ${ORDER.pullMonths} mois pour peser plein.`) : null,
    // Ce que votre réputation y fait chaque mois (sim/order.js liftOf).
    !down && me ? h('span.so-pop-note.mine', me.blacklisted ? 'Sur la liste noire, votre réputation ne la remonte pas.'
      : liftOf(me) ? `Votre réputation la remonte de ${dec(liftOf(me), 1)} par mois tant qu'elle est sous ${ORDER.rest}.`
        : `Dès ${ORDER.lift.from} de réputation, vous la remonterez un peu chaque mois tant qu'elle est sous ${ORDER.rest}.`) : null,
    ...notes.filter(Boolean).map((n) => h('span.so-pop-note', n)),
    h('span.so-pop-note.calm', `Toute seule, elle revient peu à peu vers ${ORDER.rest}, en Équilibre ; les nouvelles du monde l'y bousculent sans l'en faire sortir.`),
  ]);
}

// ---------- Elle bouge : chaque mouvement se dit sur le tambour de la valeur, avec sa cause ----------
// Mot court par cause (clés de WHY ; ceux du monde sont dans WORLD), sans chiffre.
const SHORT = {
  dark: 'affaire de l\'ombre', parcel: 'colis discret', evil: 'méfait', blacklist: 'liste noire', aid: 'aide d\'urgence',
  stamp: 'tampon d\'embargo', papers: 'papiers réécrits',
  denounce: 'chargeur dénoncé', deed: 'haut fait', renown: 'réputation', drift: 'retour à l\'équilibre',
  council: 'conseil maritime', bigjob: 'grosse affaire', caught: 'prise de la douane', fireship: 'écluse sabotée', foiled: 'sabotage déjoué',
  contact: 'contact tombé', trident: 'nuit du Trident', supply: 'pirates ravitaillés', navy: 'opération de la marine',
};
const SAY = { gap: 1100, hold: 1700, max: 4 }; // ms par cause quand une autre attend, puis pour la dernière ; au plus quatre en attente (le jeu en accéléré)
let seen = null; // { state, ref, v, moves: { clé: { n, d } } } : le bilan du mois tel que vu à l'image précédente
const queue = [];
let said = null, until = 0; // la cause sur le tambour, et jusqu'à quand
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
// Une même cause dans le même sens se fond dans celle qui attend ; au-delà de SAY.max, la plus petite cède sa place.
function enqueue(x) {
  const same = queue.find((q) => q.why === x.why && Math.sign(q.d) === Math.sign(x.d));
  if (same) { same.d += x.d; return; }
  if (queue.length >= SAY.max) {
    const i = queue.reduce((b, q, j) => (Math.abs(q.d) < Math.abs(queue[b].d) ? j : b), 0);
    if (Math.abs(queue[i].d) >= Math.abs(x.d)) return;
    queue.splice(i, 1);
  }
  queue.push(x);
}
// Une cause à la fois ; la dernière reste un peu plus, puis le tambour revient à la valeur.
function speak(now) {
  if (now < until || (!queue.length && !said)) return;
  const x = queue.shift();
  said = x ? { dir: x.d < 0 ? -1 : 1, word: SHORT[x.why] ?? WORLD[x.why]?.[1] ?? (x.d < 0 ? 'coup de l\'ombre' : 'autre') } : null;
  until = x ? now + (queue.length ? SAY.gap : SAY.hold) : 0;
}

// ---------- Les tambours et la plaque de la ligne du titre (ui/drum.js) ----------
const LOW = 22, GAP = 8; // px : leur hauteur ; entre deux
// Il change quand son texte change et se referme quand il n'a plus rien à dire (x : null) ; flip : il bascule (la valeur). Rend la largeur qu'il prend.
// La flèche de la valeur et des causes dit le côté où ça pousse (violet, or) et passe devant ; celle d'un effet suit son mot.
function plate(row, flip = false) {
  const el = h('span'), d = drum(el, LOW, { flip });
  el.hidden = true;
  row.append(el);
  return (x) => {
    if (!x) { d.close(); return 0; }
    const arrow = x.dir ? [{ dir: x.dir, c: x.tone }] : [], word = { t: `${x.ic ? `${x.ic} ` : ''}${x.word}`, tiles: x.tiles, s: x.tiles };
    const key = [x.ic, x.word, x.dir, x.tone].join('|');
    d.show({ key, turn: key, pad: 7, paper: x.paper, lines: [x.lead ? [...arrow, word] : [word, ...arrow]] });
    return d.width;
  };
}

// ---------- La carte ----------
const GLASS = 589.5, HEAD = 37, LEAST = 149; // px : la vitre, ce qu'il y a autour d'elle en hauteur, et la carte la plus basse
let el = null, card = null; // card : les morceaux de la carte, posés une fois
export function initSeaOrder(app) {
  el = document.getElementById('sea-order');
  if (!el) return;
  const title = h('span.so-title', 'Cap moral'), now = h('span.so-now', { 'data-no-tr': '' }), fx = h('span.so-fx', { 'data-no-tr': '' });
  const head = h('span.so-head', [title, now, fx]), glass = h('canvas', { 'aria-hidden': 'true' });
  // Les deux étoiles sont dessinées sur la vitre : deux calques vides les suivent, pour leur survol (styles .so-ico, .so-pop).
  const knife = h('i.so-ico.knife'), star = h('i.so-ico.star');
  card = { title, head, glass, knife, star, compass: moralCompass(glass), value: plate(now, true), fx: [plate(fx), plate(fx), plate(fx)], pops: [] };
  el.dataset.tipBox = ''; // la bulle paraît au-dessus de la carte, jamais sur ses tambours
  el.append(head, h('span.so-glass', [glass, knife, star]));
  el.addEventListener('click', () => { if (app.mode === 'game') orderMonthDialog(app); });
}

const sign = (d) => (d > 0 ? `+${numMax1(d)}` : `−${numMax1(-d)}`);
// Ce que le palier change pour tout le monde : la mission qu'il ouvre, puis ses règles. Rien en Équilibre.
function effectsOf(state, band) {
  if (!band) return [];
  const side = band < 0 ? 'low' : 'high', job = jobsOf(band), rules = orderRules(state);
  return [{ ic: job.ic, word: tr(job.word) }, ...STRIP.map((id) => rules.find((x) => x.id === id))
    .filter((r) => RULES[r.id].side.includes(side) && r.k !== r.rest)
    .map((r) => { const R = RULES[r.id], d = Math.sign(r.k - r.rest); return { word: tr(R.word), dir: d, tone: TONE[R.up](d), paper: TONE[R.up](d) }; })];
}
// La ligne du titre.
function paintHead(state, v, band, dir) {
  const say = said || { dir, word: String(Math.round(v)), tiles: true }, list = effectsOf(state, band);
  const used = card.value({ dir: say.dir, word: tr(say.word), tiles: say.tiles, tone: say.dir < 0 ? 'knife' : 'star', lead: true });
  const right = card.fx.reduce((a, set, i) => a + (list[i] ? set(list[i]) + GAP : set(null)), 0);
  // La ligne est pleine : le nom laisse un instant sa place à la cause.
  card.title.classList.toggle('away', !!said && used + right + card.title.scrollWidth + 2 * GAP > GLASS);
}
function tipOf(state, v, from, band, company) {
  const lines = [`Le cap moral du monde entier : ${numMax1(v)} sur 100, ${STAGES[band + 2]}`]; // du monde, pas la vertu du joueur
  if (v !== from) lines.push(v < from ? `En baisse ce mois-ci : ${numMax1(from)} le 1er, en pointillés` : `En hausse ce mois-ci : ${numMax1(from)} le 1er, en pointillés`);
  if (band) lines.push(jobsOf(band).say(jobMonths(band), company));
  const rules = orderRules(state);
  for (const id of HOVER) { const r = rules.find((x) => x.id === id); lines.push(RULES[id].tip(r.k, r.rest)); }
  if (victoryOn(state, 'shadow')) lines.push(`Étoile d'argent, à ${VICTORY.shadowOrder} : « La flotte fantôme » gagne`);
  lines.push('Clic : ce qui l\'a fait bouger ce mois-ci');
  return lines.map((l) => tr(l)).join('\n'); // ligne par ligne : la traduction ne découpe pas une bulle sur plusieurs lignes
}

// Chaque image (main.js, après le classement) : la carte suit le classement (place, hauteur) et la valeur du jour.
export function stepSeaOrder(app) {
  if (!el) return;
  const state = app.mode === 'game' ? app.state : null, now = performance.now();
  const rank = document.getElementById('standings');
  el.hidden = !state || !rank || rank.hidden;
  if (el.hidden) { seen = null; queue.length = 0; return; }
  if (seen?.state !== state) { card.compass.jump(); card.key = card.line = ''; said = null; until = 0; } // partie chargée ou nouvelle
  watchMoves(state);
  speak(now);
  const month = orderMonth(state), round = (x) => Math.round(x * 10) / 10; // la trace du mois paraît dès un dixième de point
  const v = round(orderOf(state)), from = round(month.from), band = orderBand(v), dir = headingOf({ v, from });
  const left = rank.offsetLeft + rank.offsetWidth + 12, height = Math.max(LEAST, rank.offsetHeight);
  if (card.place !== `${left}|${height}`) { card.place = `${left}|${height}`; el.style.left = `${left}px`; el.style.height = `${height}px`; }
  if (!card.glass.offsetWidth) return; // cachée au début d'une première partie (ui/firstgame.js)
  const me = app.company?.(), mine = me ? shadyWeight(state, me.id).n : 0;
  const lang = getLang(), key = `${v}|${from}|${lang}|${mine}|${me?.id}`, line = `${v}|${dir}|${lang}|${said?.word}|${drumEdition()}`;
  if (card.key !== key) {
    card.key = key;
    card.names = STAGES.map((s) => tr(s));
    const tip = tipOf(state, v, from, band, me), pops = [popOf(state, 'knife', me), popOf(state, 'star', me)];
    for (const n of [card.head, card.glass]) n.title = tip;
    el.setAttribute('aria-label', tr(`Cap moral : ${Math.round(v)} sur 100, ${STAGES[band + 2]}`));
    for (const p of card.pops) p.remove();
    el.append(...pops);
    card.pops = pops;
  }
  if (card.line !== line) { card.line = line; paintHead(state, v, band, dir); }
  const k = pixelRatio(), w = Math.round(GLASS * k), high = Math.round((height - HEAD) * k);
  if (card.glass.width !== w || card.glass.height !== high) { card.glass.width = w; card.glass.height = high; card.glass.style.height = `${height - HEAD}px`; }
  const at = card.compass.frame(now, { v, from, names: card.names, win: victoryOn(state, 'shadow') ? VICTORY.shadowOrder : null, dark: darkMode() });
  if (at) for (const [n, [x, y]] of [[card.knife, at.silver], [card.star, at.gold]]) n.style.transform = `translate(${(x * GLASS / WIDE).toFixed(1)}px, ${(y * GLASS / WIDE).toFixed(1)}px)`;
}

// Clic : ce qui l'a fait bouger ce mois-ci (par cause et par compagnie), et le bilan du mois dernier.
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
  // « La flotte fantôme » : qui l'a fait descendre sur ORDER.pullMonths mois (pullOf), en lice ou non (shadowReady).
  const pulls = victoryOn(state, 'shadow') ? state.companies.filter((c) => !c.bankrupt)
    .map((c) => ({ c, p: pullOf(state, c.id) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p) : [];
  const pullLine = ({ c, p }) => h('li.so-move', [
    h('span', [h('span', { 'data-no-tr': '' }, c.name), shadowReady(c) ? h('span.so-race', 'en lice') : null]),
    h('b.to-knife', sign(-p)),
  ]);
  dialog({
    title: 'Le cap moral ce mois-ci',
    body: h('div.so-month', [
      h('p', `Depuis le 1er du mois : ${stageOf(m.from)} (${numMax1(m.from)}) → ${stageOf(m.to)} (${numMax1(m.to)}), sur 100. Au repos : ${ORDER.rest}, les règles d'aujourd'hui.`),
      m.moves.length ? h('ul.so-moves', m.moves.map(line)) : h('p.muted', 'Rien ne l\'a fait bouger ce mois-ci.'),
      m.last ? h('p.muted', `Le mois dernier : de ${numMax1(m.last.from)} à ${numMax1(m.last.to)}.`) : null,
      victoryOn(state, 'shadow') ? h('h4.so-h', `Qui l'a fait descendre (${ORDER.pullMonths} derniers mois)`) : null,
      victoryOn(state, 'shadow') ? h('p.muted', `À ${VICTORY.shadowOrder}, « La flotte fantôme » gagne : la compagnie en lice (liste noire et ✮4 dans chaque pays sous embargo) qui l'a fait le plus descendre, après ${Math.round(VICTORY.shadowHoldDays / 30)} mois tenus à ${VICTORY.shadowOrder} ou moins.`) : null,
      pulls.length ? h('ul.so-moves', pulls.map(pullLine)) : victoryOn(state, 'shadow') ? h('p.muted', 'Personne ne l\'a fait descendre.') : null,
    ]),
    buttons: [{ label: 'Fermer', value: null, kind: 'shut' }],
  });
}
