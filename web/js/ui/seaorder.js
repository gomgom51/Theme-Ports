// Le cap moral à l'écran (dans le code et la simulation : l'ordre des mers, sim/order.js) : une carte en bas, juste à droite
// du classement et de sa hauteur (choix du propriétaire, 2026-12-08/09). Depuis le 2026-12-24, un compas de marine (« being able to
// be named "moral compass" on top of it, makes more sense ») : la bande qui tourne derrière sa vitre est dessinée par
// ui/moralcompass.js ; ici, la ligne du titre, les survols et le clic.
// La ligne du titre : le nom, puis la valeur exacte sur des plaques qui basculent, comme l'argent (ui/flap.js ; choix du
// propriétaire, 2026-12-29) ; à chaque mouvement elles basculent sur sa cause (▼ ou ▲, sans chiffre, sans son, jamais sur la carte du
// monde), puis sur la nouvelle valeur. À droite, ce que le palier change pour tout le monde, sur les mêmes petits tambours que les
// nouvelles : verts, bon pour vous, rouges, mauvais. Survol : les six règles du jour ; sur les deux étoiles, ce qui la fait tomber ou monter. Clic : ce qui
// l'a fait bouger ce mois-ci.
// Repliée (choix du propriétaire, 2026-12-29 : « it has only a situational importance, and maybe it should take less space on the
// screen »), il n'en reste que la bande autour de l'aiguille, le palier et la plaque du chiffre, sur une ligne ; la carte entière
// s'ouvre par-dessus quand on la pointe (au doigt : un toucher), et toute seule quelques secondes quand le monde change de palier.
// L'étoile de la Mafia (argent, contour violet) remplace le couteau, qui reste le symbole de la flotte fantôme.
import { NAVY } from '../sim/navy.js';
import { SUPPLY } from '../sim/supplies.js';
import { orderOf, restOf, restMove, orderRules, orderMonth, orderBand, pullOf, liftOf, shadyWeight, familyOn, familyEnd, ORDER, COUNCIL } from '../sim/order.js';
import { attackIn } from '../sim/seajobs.js';
import { VICTORY, victoryOn, shadowReady } from '../sim/victory.js';
import { EMBARGO_LIFT } from '../sim/events.js';
import { SANCTION } from '../sim/dark.js';
import { BIG } from '../sim/bigjob.js';
import { h, date, dialog, numMax1, pctOf } from './dom.js';
import { dec } from '../sim/format.js';
import { gradeSVG } from './grade.js';
import { getLang, tr, tips } from '../i18n.js';
import { drum, drumEdition } from './drum.js';
import { moralCompass, smallCompass, headingOf, WIDE } from './moralcompass.js';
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
  stamp: 'Navires marqués par l\'embargo', papers: 'Papiers réécrits', viktor: 'Marins cédés à Viktor Grom',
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
// [texte, points, précision, cause que la loi du silence étouffe (ORDER.hush)] ; les points viennent des constantes (sim/order.js, dark.js, bigjob.js), l'écran suit les règles.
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
  ['Haut fait gagné', ORDER.moves.deed, null, 'deed'],
  ['Prise de la douane', ORDER.moves.caught, 'tuyau de l\'indic compris'],
  ['Sabotage déjoué', ORDER.moves.foiled],
  ['Embellie dans le monde', ORDER.world.step, 'récoltes, reprises, relances'],
  ['Aide d\'urgence livrée', ORDER.moves.aid, null, 'aid'],
  ['Chargeur malhonnête dénoncé', ORDER.moves.denounce, 'moitié moins à chaque nouvelle fois dans l\'année', 'denounce'], // sim/clients.js DENOUNCE_WEAR
  ['Mois d\'une compagnie respectée', ORDER.lift.max, `sous ${ORDER.rest}, selon sa réputation, dès ${ORDER.lift.from}`, 'renown'],
  [`Mois à réputation ${ORDER.renown} ou plus`, ORDER.moves.renown, `à ${ORDER.rest} et au-dessus`, 'renown'],
];
// La loi du silence (sim/family.js), tant qu'elle court : la même phrase au survol de la carte et dans la fenêtre du mois.
const hushNote = (state) => (familyOn(state, 'silence') ? `Loi du silence jusqu'au ${date(familyEnd(state, 'silence'), true)} : plus aucune bonne action ne le fait monter.` : null);
// Le point neutre (ORDER.neutral, choix du propriétaire 2026-12-29), dit partout avec les mêmes mots.
const restNote = (state, down) => {
  const N = ORDER.neutral;
  return down ? `Tout seul, il revient d'un point par mois vers son point neutre, ${restOf(state)} (le coin sarcelle). La grosse affaire et le ravitaillement des pirates le baissent de ${N.step}, pour de bon, jamais sous ${N.min}.`
    : `Tout seul, il revient d'un point par mois vers son point neutre, ${restOf(state)} (le coin sarcelle). La marine et le conseil le montent de ${N.step}, pour de bon, jamais au-dessus de ${N.max}.`;
};
// La règle entière : la fenêtre du mois et l'aide du jeu.
export const neutralRule = () => `Le cap moral revient tout seul vers son point neutre, d'un point par mois. Cinq actes majeurs déplacent ce point de ${ORDER.neutral.step}, pour de bon, entre ${ORDER.neutral.min} et ${ORDER.neutral.max} : une mesure du conseil maritime, une opération de la marine, les pirates ravitaillés, la grosse affaire de l'année, le Trident de Grace.`;
// Ce qu'un acte majeur ferait au point neutre, à dire là où on le décide : vers l'ordre (dir 1) ou vers l'ombre (-1). null : il est à sa limite.
export function restText(state, dir) {
  const d = restMove(state, dir), at = restOf(state);
  return d ? `Le monde s'en souviendra : son point neutre passe de ${at} à ${at + d}.` : null;
}
function popOf(state, side, me) {
  const down = side === 'knife', hush = down ? null : hushNote(state), off = (why) => hush && ORDER.hush.includes(why);
  // Les seuils par le nom de leur palier, imprimé sur la bande.
  const notes = down
    ? [`En ${stageOf(ORDER.low[0] - 0.1)} : les pirates se réveillent, les sanctions levées reviennent, le conseil siège d'urgence.`,
      `Dès ${stageOf(ORDER.low[0] - 0.1)} : les convois de danger s'ouvrent à tous, payés ${pctOf(J.convoy.pay - 1)} de plus.`,
      victoryOn(state, 'shadow') ? `À ${VICTORY.shadowOrder}, sous l'étoile d'argent : « La flotte fantôme » gagne.` : null]
    : [`Dès ${stageOf(ORDER.high[0] + 0.1)} : les cargaisons d'État s'ouvrent à tous, payées ${pctOf(J.state.pay - 1)} de plus.`,
      `Tenu en ${stageOf(EMBARGO_LIFT.at + 0.1)} pendant ${EMBARGO_LIFT.months} mois : les sanctions sur l'Iran et le Venezuela sont levées.`];
  return h(`span.so-pop.${side}`, [
    h('span.so-pop-head', [h('span', down ? 'Ce qui fait baisser le cap moral' : 'Ce qui fait monter le cap moral'), h('small', 'poids')]),
    ...(down ? DOWN() : UP()).map(([label, d, more, why]) => h('span.so-pop-row', { class: off(why) ? 'hushed' : null }, [
      h('span.so-pop-l', [h('span', label), off(why) ? h('em', 'loi du silence') : more ? h('em', more) : null]),
      h('span.so-pop-w', { html: gradeSVG(weight(d)) }),
    ])),
    hush ? h('span.so-pop-note.mine', hush) : null,
    // Le poids de vos propres coups de l'ombre (sim/order.js shadyWeight) : pourquoi quelques colis ne la font pas bouger.
    h('span.so-pop-note', restNote(state, down)),
    down && me ? h('span.so-pop-note.mine', `Vos coups pèsent ${pctOf(shadyWeight(state, me.id).k)} : ${numMax1(shadyWeight(state, me.id).n)} affaire(s) sur les ${ORDER.ramp} qu'il faut en ${ORDER.pullMonths} mois pour peser plein.`) : null,
    // Ce que votre réputation y fait chaque mois (sim/order.js liftOf).
    !down && !hush && me ? h('span.so-pop-note.mine', me.blacklisted ? 'Sur la liste noire, votre réputation ne le remonte pas.'
      : liftOf(me) ? `Votre réputation le remonte de ${dec(liftOf(me), 1)} par mois tant qu'il est sous ${ORDER.rest}.`
        : `Dès ${ORDER.lift.from} de réputation, vous le remonterez un peu chaque mois tant qu'il est sous ${ORDER.rest}.`) : null,
    ...notes.filter(Boolean).map((n) => h('span.so-pop-note', n)),
    h('span.so-pop-note.calm', 'En Équilibre, les nouvelles du monde le bousculent sans l\'en faire sortir.'),
  ]);
}

// ---------- Elle bouge : chaque mouvement se dit sur le tambour de la valeur, avec sa cause ----------
// Mot court par cause (clés de WHY ; ceux du monde sont dans WORLD), sans chiffre.
const SHORT = {
  dark: 'affaire de l\'ombre', parcel: 'colis discret', evil: 'méfait', blacklist: 'liste noire', aid: 'aide d\'urgence',
  stamp: 'tampon d\'embargo', papers: 'papiers réécrits', viktor: 'marin cédé',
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
const TALL = 22, GAP = 8; // px : leur hauteur ; entre deux
// Il change quand son texte change et se referme quand il n'a plus rien à dire (x : null) ; flip : il bascule (la valeur) ; quiet : sans
// mouvement (la carte s'ouvre). Rend la largeur qu'il prend.
// La flèche de la valeur et des causes dit le côté où ça pousse (violet, or) et passe devant ; celle d'un effet suit son mot.
function plate(row, flip = false) {
  const el = h('span'), d = drum(el, TALL, { flip });
  el.hidden = true;
  row.append(el);
  return (x, quiet) => {
    if (!x) { d.close(quiet); return 0; }
    const arrow = x.dir ? [{ dir: x.dir, c: x.tone }] : [], word = { t: `${x.ic ? `${x.ic} ` : ''}${x.word}`, tiles: x.tiles, s: x.tiles };
    const key = [x.ic, x.word, x.dir, x.tone].join('|');
    d.show({ key, turn: key, pad: 7, paper: x.paper, lines: [x.lead ? [...arrow, word] : [word, ...arrow]] }, quiet);
    return d.width;
  };
}

// ---------- La carte ----------
const GLASS = 589.5, HEAD = 37, LEAST = 149; // px : la vitre, ce qu'il y a autour d'elle en hauteur, et la carte la plus basse
const TINY = [132, 34];                      // px : la vitre de la carte repliée
const OPEN = { wait: 140, leave: 250, news: 6000 }; // ms : pointée depuis ce temps, elle s'ouvre ; quittée depuis ce temps, elle se replie ; ouverte seule, à un nouveau palier
let el = null, card = null; // card : les morceaux de la carte, posés une fois
let over = false, held = false, news = 0; // la souris dessus ; ouverte au doigt ; ouverte seule jusqu'à cette heure (0 : non)
export function initSeaOrder(app) {
  el = document.getElementById('sea-order');
  if (!el) return;
  const title = h('span.so-title', 'Cap moral'), now = h('span.so-now', { 'data-no-tr': '' }), fx = h('span.so-fx', { 'data-no-tr': '' });
  const head = h('span.so-head', [title, now, fx]), glass = h('canvas', { 'aria-hidden': 'true' });
  // Les deux étoiles sont dessinées sur la vitre : deux calques vides les suivent, pour leur survol (styles .so-ico, .so-pop).
  const knife = h('i.so-ico.knife'), star = h('i.so-ico.star');
  // Repliée : la même bande en petit, le palier, la même plaque.
  const tiny = h('canvas', { 'aria-hidden': 'true' }), stage = h('b'), name = h('span.so-stage', [h('small', 'Cap moral'), stage]), num = h('span.so-now', { 'data-no-tr': '' });
  card = { title, head, glass, knife, star, compass: moralCompass(glass), value: plate(now, true), fx: [plate(fx), plate(fx), plate(fx)], pops: [],
    small: { glass: tiny, stage, name, compass: smallCompass(tiny), value: plate(num, true) }, open: false, band: 0 };
  el.dataset.tipBox = ''; // la bulle paraît au-dessus de la carte, jamais sur ses tambours
  el.append(h('span.so-small', [tiny, name, num]), head, h('span.so-glass', [glass, knife, star]));
  let timer = 0, finger = false;
  const point = (on, ms) => (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer); timer = setTimeout(() => { over = on; }, ms); };
  el.addEventListener('pointerenter', point(true, OPEN.wait));
  el.addEventListener('pointerleave', point(false, OPEN.leave));
  document.addEventListener('pointerdown', (e) => { finger = e.pointerType !== 'mouse'; if (!el.contains(e.target)) held = false; }, true);
  el.addEventListener('click', () => {
    if (app.mode !== 'game') return;
    if (finger && !card.open) held = true; else orderMonthDialog(app);
  });
}
// Dépliée ? Sur la souris, au doigt, ou seule au changement de palier : ses secondes ne comptent qu'une fois la carte du monde en vue.
function opened(now) {
  if (news && document.querySelector('.dialog-wrap, .trif')) news = now + OPEN.news;
  if (now > news) news = 0;
  return over || held || news > 0;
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
// La valeur, ou la cause qui vient de la faire bouger, sur sa plaque.
const valueOf = (v, dir) => { const say = said || { dir, word: String(Math.round(v)), tiles: true }; return { dir: say.dir, word: tr(say.word), tiles: say.tiles, tone: say.dir < 0 ? 'knife' : 'star', lead: true }; };
// La ligne du titre.
function paintHead(state, v, band, dir, quiet) {
  const list = effectsOf(state, band), used = card.value(valueOf(v, dir), quiet);
  const right = card.fx.reduce((a, set, i) => a + (list[i] ? set(list[i], quiet) + GAP : set(null, quiet)), 0);
  // La ligne est pleine : le nom laisse un instant sa place à la cause.
  card.title.classList.toggle('away', !!said && used + right + card.title.scrollWidth + 2 * GAP > GLASS);
}
function tipOf(state, v, from, band, company) {
  const lines = [`Le cap moral du monde entier : ${numMax1(v)} sur 100, ${STAGES[band + 2]}`]; // du monde, pas la vertu du joueur
  if (v !== from) lines.push(v < from ? `En baisse ce mois-ci : ${numMax1(from)} le 1er, en pointillés` : `En hausse ce mois-ci : ${numMax1(from)} le 1er, en pointillés`);
  lines.push(`Point neutre : ${restOf(state)}, où il revient seul, d'un point par mois`);
  const hush = hushNote(state);
  if (hush) lines.push(hush);
  if (band) lines.push(jobsOf(band).say(jobMonths(band), company));
  const rules = orderRules(state);
  for (const id of HOVER) { const r = rules.find((x) => x.id === id); lines.push(RULES[id].tip(r.k, r.rest)); }
  if (victoryOn(state, 'shadow')) lines.push(`Étoile d'argent, à ${VICTORY.shadowOrder} : « La flotte fantôme » gagne`);
  lines.push('Clic : ce qui l\'a fait bouger ce mois-ci');
  return tips(lines);
}

// Chaque image (main.js, après le classement) : la carte suit le classement (place, hauteur) et la valeur du jour.
export function stepSeaOrder(app) {
  if (!el) return;
  const state = app.mode === 'game' ? app.state : null, now = performance.now();
  const rank = document.getElementById('standings');
  el.hidden = !state || !rank || rank.hidden;
  if (el.hidden) { seen = null; queue.length = 0; return; }
  const month = orderMonth(state), round = (x) => Math.round(x * 10) / 10; // la trace du mois paraît dès un dixième de point
  const v = round(orderOf(state)), from = round(month.from), band = orderBand(v), dir = headingOf({ v, from });
  if (seen?.state !== state) { // partie chargée ou nouvelle
    card.compass.jump(); card.small.compass.jump();
    card.key = card.line = ''; card.band = band; said = null; until = news = 0;
  }
  watchMoves(state);
  speak(now);
  if (!el.offsetWidth) return; // cachée au début d'une première partie (ui/firstgame.js) : elle paraîtra ouverte, le jour où le monde sort de l'Équilibre
  if (band !== card.band) { card.band = band; news = now + OPEN.news; }
  const open = opened(now), quiet = open !== card.open;
  if (quiet) {
    card.open = open; card.line = card.place = '';
    el.classList.toggle('open', open);
    if (open) card.compass.jump(news ? from : null); else card.small.compass.jump(); // ouverte seule : le mois se rejoue sur la bande
  }
  const left = rank.offsetLeft + rank.offsetWidth + 12, height = open ? Math.max(LEAST, rank.offsetHeight) : 0;
  if (card.place !== `${left}|${height}`) { card.place = `${left}|${height}`; el.style.left = `${left}px`; el.style.height = open ? `${height}px` : ''; }
  const S = { v, from, rest: restOf(state), names: card.names, win: victoryOn(state, 'shadow') ? VICTORY.shadowOrder : null, dark: darkMode() };
  const lang = getLang(), line = `${v}|${dir}|${lang}|${said?.word}|${drumEdition()}`, k = pixelRatio(), fresh = card.line !== line;
  card.line = line;
  if (fresh) el.setAttribute('aria-label', tr(`Cap moral : ${Math.round(v)} sur 100, ${STAGES[band + 2]}`));
  if (open) stepOpen(app, state, now, S, { band, dir, height, lang, k, fresh, quiet }); else stepSmall(now, S, { band, dir, k, fresh, quiet });
}
const fit = (cv, w, tall) => { if (cv.width !== w || cv.height !== tall) { cv.width = w; cv.height = tall; } };
// Repliée. Le palier s'efface un instant devant la cause d'un mouvement.
function stepSmall(now, S, { band, dir, k, fresh, quiet }) {
  const m = card.small;
  if (fresh) {
    if (m.stage.dataset.band !== String(band)) { m.stage.dataset.band = band; m.stage.textContent = STAGES[band + 2]; }
    m.name.classList.toggle('away', !!said);
    m.value(valueOf(S.v, dir), quiet);
  }
  fit(m.glass, Math.round(TINY[0] * k), Math.round(TINY[1] * k));
  m.compass.frame(now, S, k);
}
// Dépliée.
function stepOpen(app, state, now, S, { band, dir, height, lang, k, fresh, quiet }) {
  const me = app.company?.(), mine = me ? shadyWeight(state, me.id).n : 0, key = `${S.v}|${S.from}|${S.rest}|${lang}|${mine}|${me?.id}|${familyOn(state, 'silence')}`;
  if (card.key !== key) {
    card.key = key;
    card.names = S.names = STAGES.map((s) => tr(s));
    const tip = tipOf(state, S.v, S.from, band, me), pops = [popOf(state, 'knife', me), popOf(state, 'star', me)];
    for (const n of [card.head, card.glass]) n.title = tip;
    for (const p of card.pops) p.remove();
    el.append(...pops);
    card.pops = pops;
  }
  if (fresh) paintHead(state, S.v, band, dir, quiet);
  fit(card.glass, Math.round(GLASS * k), Math.round((height - HEAD) * k));
  card.glass.style.height = `${height - HEAD}px`;
  const at = card.compass.frame(now, S);
  if (at) for (const [n, [x, y]] of [[card.knife, at.silver], [card.star, at.gold]]) n.style.transform = `translate(${(x * GLASS / WIDE).toFixed(1)}px, ${(y * GLASS / WIDE).toFixed(1)}px)`;
}

// Clic : ce qui l'a fait bouger ce mois-ci (par cause et par compagnie), et le bilan du mois dernier.
function orderMonthDialog(app) {
  const { state } = app, m = orderMonth(state), kept = [...(state.seaOrder?.kept || [])].reverse();
  const who = (x) => (x.cid == null ? null : h('span', { 'data-no-tr': '' }, ` (${state.companies[x.cid]?.name ?? '?'})`));
  // Ce que le monde a retenu, le plus récent d'abord : l'acte, qui, quand, et où il a mis le point neutre.
  const keptLine = (x) => h('li.so-move', [h('span', [h('span', whyOf(x.why)), who(x), ' · ', h('span', date(x.t, true))]), h('b', { class: x.d < 0 ? 'to-knife' : 'to-star' }, `${x.to - x.d} → ${x.to}`)]);
  // Cause, compagnie (nom tel quel, sans traduction) et nombre de fois, en morceaux séparés pour la traduction.
  const line = (x) => h('li.so-move', [
    h('span', [
      h('span', whyOf(x.why) ?? (x.d < 0 ? 'Coup de l\'ombre' : 'Autre')),
      who(x),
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
      h('p', `Depuis le 1er du mois : ${stageOf(m.from)} (${numMax1(m.from)}) → ${stageOf(m.to)} (${numMax1(m.to)}), sur 100. À ${ORDER.rest}, les règles ordinaires.`),
      m.moves.length ? h('ul.so-moves', m.moves.map(line)) : h('p.muted', 'Rien ne l\'a fait bouger ce mois-ci.'),
      hushNote(state) ? h('p', hushNote(state)) : null,
      m.last ? h('p.muted', `Le mois dernier : de ${numMax1(m.last.from)} à ${numMax1(m.last.to)}.`) : null,
      h('h4.so-h', `Point neutre : ${restOf(state)}`),
      h('p.muted', neutralRule()),
      kept.length ? h('ul.so-moves', kept.map(keptLine)) : null,
      victoryOn(state, 'shadow') ? h('h4.so-h', `Qui l'a fait descendre (${ORDER.pullMonths} derniers mois)`) : null,
      victoryOn(state, 'shadow') ? h('p.muted', `À ${VICTORY.shadowOrder}, « La flotte fantôme » gagne : la compagnie en lice (liste noire et ✮4 dans chaque pays sous embargo) qui l'a fait le plus descendre, après ${Math.round(VICTORY.shadowHoldDays / 30)} mois tenus à ${VICTORY.shadowOrder} ou moins.`) : null,
      pulls.length ? h('ul.so-moves', pulls.map(pullLine)) : victoryOn(state, 'shadow') ? h('p.muted', 'Personne ne l\'a fait descendre.') : null,
    ]),
    buttons: [{ label: 'Fermer', value: null, kind: 'shut' }],
  });
}
