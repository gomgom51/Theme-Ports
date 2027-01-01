// Une page par victoire (médailles de l'écran principal) : son en-tête (victoryHead), la course, puis ce qui s'y rattache (hauts faits, records,
// route de l'ombre et méfaits ; les compagnies et leurs rachats, ui/rivals.js). Assemblées par victoryPanel (ui/panel-victory.js).
import { h, date, money, num, numMax1, pctOf, dec, tips } from './dom.js';
import { victoryArt } from './victoryart.js';
import { leaderPortrait } from './leaders.js';
import { companyFigure } from './figures.js';
import { tr } from '../i18n.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress, roadPct, shadowLead, shadowReady, shadowFrozen, legendFrozen, repGraceLeft, navyWon, navyLeft, levelOf } from '../sim/victory.js';
import { closeness } from '../sim/closeness.js';
import { DEEDS, DEED_IDS, RECORDS, RECORD_IDS, EVIL, EVIL_IDS, HONOURS, deedCount, recordHolder, hon, armadaTrack, moralCredit, MORAL, honoursHeld, IMAGE, doublesNote, firstsNote, badgesNote, legendCount } from '../sim/honours.js';
import { repCap, TRUST, imageValue, infamyTotal, doubtLeft, shipsOf } from '../sim/core.js';
import { ranking } from '../sim/game.js';
import { betweenYou } from '../sim/leadersay.js';
import { buysLeft } from '../sim/pact.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { LEADER_ROSTER, planA } from '../data/leaders.js';
import { AI_STYLES } from '../data/aistyles.js';
import { honourSVG, deedIcon } from './trophyart.js';
import { BLACKLIST } from '../sim/shadow.js';
import { ORDER, COUNCIL, shadyWeight, orderOf, restOf } from '../sim/order.js';
import { darkPorts } from '../sim/dark.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { DARK_FLAGS, starIn, familyIn } from '../sim/mafia.js';
import { flagEl } from './flags.js';
import { boardLines, listLine } from './dark.js';
import { perkChips } from './mafia.js';
import { coverNote } from './cover.js';
import { starsLine } from './lowrespect.js';
import { honourWarLine } from './warroom.js';
import { TAKEOVER, chestOf } from '../sim/takeover.js';
import { familyNote, toolKey } from './owntools.js';
import { stuntLine } from './stunts.js';
import { STUNTS, STUNT_IDS, stuntsDone, stuntsLeft } from '../sim/stunts.js';
import { NAVY } from '../sim/navy.js';
import { monthsOf30 } from '../sim/format.js';

const D = 24;
const bar = (f) => h('span.vic-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%` } })]);

// ---------- Victoires ----------
// Victoire active (ou déjà gagnée par quelqu'un : on garde l'affichage, sans nouvelle victoire possible).
export const shownOn = (state, kind) => victoryOn(state, kind) || (state.victoryClaimed && (state.settings.victories?.[kind] ?? true));

// La barre d'un chemin : un repère là où commence la dernière ligne droite (sim/closeness.js, l'alerte à 75 %).
const roadBar = (f) => h('span.vic-bar.vic-road', { class: f >= VICTORY.alerts[1] ? 'hot' : f >= VICTORY.alerts[0] ? 'warm' : '', title: `À ${pctOf(VICTORY.alerts[0])}, tout est prêt : la dernière ligne droite commence.` }, [
  h('span', { style: { width: `${roadPct(f)}%` } }), h('i.vic-mark', { style: { left: `${VICTORY.alerts[0] * 100}%` } })]);
// Ce qui manque à une compagnie sur ce chemin, en morceaux courts (chacun se traduit seul).
const count = (n, one, many) => (n <= 0 ? null : n === 1 ? one : many(n));
function missing(state, c, kind) {
  const V = VICTORY;
  if (kind === 'reputation') return [levelOf(c) < V.repLevel ? `le niveau ${V.repLevel + 1}` : null,
    count(V.repDeeds - deedCount(c), 'un haut fait', (n) => `${n} hauts faits`),
    c.repHold ? null : count(Math.ceil(100 - c.reputation), 'un point de réputation', (n) => `${n} points de réputation`),
    c.repHold ? count(navyLeft(c), 'une opération de la marine', (n) => `${n} opérations de la marine`) : null];
  if (kind === 'legend') {
    const n = V.legendRecords - legendCount(state, c); // cinq records : roadLine dit que le compte à rebours attend la preuve
    return [count(n, 'un record', (k) => `${k} records`), n > 0 && legendFrozen(state, c) ? 'la preuve d\'un record contesté' : null,
      c.stunts ? count(stuntsLeft(c), 'un exploit', (k) => `${k} exploits`) : null];
  }
  if (kind === 'shadow') return [c.blacklisted ? null : 'la liste noire',
    count(DARK_FLAGS.length - familyIn(c).length, '✮4 dans un pays', (n) => `✮4 dans ${n} pays`),
    orderOf(state) > V.shadowOrder ? `le cap moral à ${V.shadowOrder} (aujourd'hui ${Math.round(orderOf(state))})` : null];
  return closeness(state, c, kind)?.stuck?.why === 'level' ? [`le niveau ${TAKEOVER.minLevel + 1}`] : [];
}
// « Seul maître à bord » : le prochain concurrent à sortir, et ce qui retient la compagnie (sim/closeness.js stuckOn).
const NEXT_RIVAL = {
  list: () => 'Sur la liste noire, une compagnie ne rachète ni ne brise personne.',
  pacifist: () => 'Cette compagnie ne rachète pas ses concurrents.',
  size: (n, x) => `Doit encore distancer ${n} : ${dec(x.ratio, 1)} fois sa taille, il en faut ${numMax1(TAKEOVER.size)}.`,
  never: (n) => `${n} : ses actionnaires refuseraient même la plus forte offre.`,
  board: (n) => `Doit obtenir de son conseil une tentative de rachat pour viser ${n}.`,
  wait: (n, x) => `Nouvelle offre possible sur ${n} le ${date(x.until, true)}.`,
  cash: (n) => `Doit mettre de côté de quoi racheter ${n}.`,
  ready: (n) => `Peut faire une offre sur ${n}.`,
  offer: (n, x) => `Offre sur ${n} : ses actionnaires votent le ${date(x.until, true)}.`,
  claim: (n, x) => `Créance sur ${n} : échéance le ${date(x.until, true)}.`,
};
// La phrase sous la barre : ce qui attend (un compte à rebours arrêté), sinon ce qui manque, sinon la date de la victoire
// (le compte à rebours court : elle est sûre si rien ne l'arrête).
function roadLine(state, c, kind, p) {
  if (kind === 'reputation' && c.repHold && c.doubt && c.rumor) return `Compte à rebours en attente : encore ${doubtLeft(c)} livraisons à l'heure pour effacer le doute.`;
  if (kind === 'reputation' && c.repHold && c.doubt) return 'Compte à rebours en attente : réputation à ramener à 100.';
  if (kind === 'reputation' && repGraceLeft(state, c) != null) return `Réputation à ramener à 100 d'ici ${repGraceLeft(state, c)} j, sinon le compte à rebours repart de zéro.`;
  if (kind === 'shadow' && state.shadowHold && c.blacklisted && shadowFrozen(c)) return 'Compte à rebours en attente : une étoile de gang à regagner.';
  const miss = missing(state, c, kind).filter(Boolean);
  if (miss.length) return ['Il manque : ', ...miss.flatMap((m, i) => [i ? ', ' : null, h('span', m)])];
  if (kind === 'legend' && legendFrozen(state, c)) return 'Compte à rebours en attente : la preuve d\'un record contesté.';
  const x = kind === 'domination' ? closeness(state, c, kind)?.stuck : null;
  if (x) return NEXT_RIVAL[x.why](state.companies[x.id]?.name, x);
  if (p.eta == null) return kind === 'shadow' && shadowReady(c) && state.shadowHold ? 'Une autre compagnie tire plus fort sur le cap moral : la victoire serait la sienne.' : null;
  const end = state.settings.duration ? state.settings.duration * 365 * D : Infinity, on = state.t + p.eta * D;
  return on > end ? 'Son compte à rebours finirait après la fin de la partie.' : `Victoire le ${date(on, true)} si rien ne l'arrête.`;
}
// Le détail de chaque étape, au survol (choix du propriétaire 2026-12-22 : moins de chiffres sur la page).
const partsTip = (p) => p.parts.map((x) => `${x.frac >= 1 ? '✓ ' : ''}${tr(x.label)} : ${[x.text].flat().filter(Boolean).map((t) => tr(t)).join('')}`).join('\n');
// Une compagnie sur un chemin : son nom, sa barre, et une phrase dessous.
function raceProgress(state, c, kind, p) {
  return [
    h('div.vic-line', [h('b.nm', { 'data-no-tr': '' }, c.name), h('span.vic-pct', pctOf(roadPct(p.frac) / 100))]),
    roadBar(p.frac),
    p.won || state.victoryClaimed ? null : h('div.vic-miss', { title: partsTip(p) }, roadLine(state, c, kind, p)),
  ];
}
// ---------- Le haut de la page (choix du propriétaire, 2026-12-27 : le même sur les quatre) ----------
// La victoire en une ligne ; la règle entière, et ce qui l'accompagne, au survol.
const SHORT = {
  domination: () => 'Racheter, briser ou voir tomber tous vos concurrents.',
  reputation: () => `${VICTORY.repDeeds} hauts faits et une réputation de 100, puis ${monthsOf30(VICTORY.repHoldDays)} mois à tenir et ${VICTORY.repNavy} opérations de la marine à réussir.`,
  legend: () => `Tenir ${VICTORY.legendRecords} des ${RECORD_IDS.length} records pendant ${monthsOf30(VICTORY.legendHoldDays)} mois, et réussir ${STUNTS.drawn} exploits.`,
  shadow: () => `${DARK_FLAGS.length} gangs derrière vous, et le cap moral à ${VICTORY.shadowOrder}.`,
};
const RULES = {
  reputation: () => [`Réputation ordinaire plafonnée à 95 ; chacun des cinq premiers hauts faits (plus bas) relève le plafond d'un point, jusqu'à 100, et la cible de votre confiance de ${TRUST.deed} points. Niveau ${VICTORY.repLevel + 1} : ${OFFICE_TIERS[VICTORY.repLevel].name.toLowerCase()} (${money(OFFICE_TIERS[VICTORY.repLevel].min)} de valeur nette, un niveau atteint est acquis). Une fois 100 atteint, le compte à rebours de ${monthsOf30(VICTORY.repHoldDays)} mois démarre ; retombée sous 100 (retards, scandale, dénigrement), votre réputation a ${VICTORY.repHoldGrace} jours pour y revenir, sinon il repart de zéro. Pendant ce temps ou après, ${VICTORY.repNavy} opérations de la marine sont à réussir (${NAVY.cargoes} cargaisons chacune) : elles ne comptent qu'une fois 100 atteint, et une opération réussie le reste. La marine appelle la compagnie la mieux réputée tous les ${monthsOf30(NAVY.every)} mois ; le QG stratégique peut aussi l'appeler. Au conseil maritime, le siège qui tient peut se faire soutenir à son tour de l'année : ${COUNCIL.backBoost} points de plus pour la tenue pendant ${COUNCIL.backDays} jours.`],
  legend: () => [`${countTip()} ${doublesNote()} ${firstsNote()} ${badgesNote()} Cinq records, puis les garder ${monthsOf30(VICTORY.legendHoldDays)} mois : tout le monde est prévenu au départ du compte à rebours, qui repart de zéro si un record est perdu. ${STUNTS.drawn} exploits, tirés parmi ${STUNT_IDS.length} au premier départ, sont à réussir pendant ce temps ou après ; un exploit réussi le reste.`],
  shadow: (state) => [`La liste noire tombe quand l'infamie atteint son maximum (affaires noires) : on vous prévient juste avant la ligne. Une compagnie de la liste noire ne rachète plus personne ; rachetée, elle est démantelée. Chaque gang vous donne une étoile de confiance (✮1 à ✮4) : colis, services puis affaires noires de sa ville ; une affaire trouvée par la douane en fait perdre une (à ✮3, seulement vos missions vers ✮4). Le cap moral baisse avec chaque affaire noire, colis, mois sur la liste, méfait et grosse affaire ; il remonte avec les aides d'urgence, les dénonciations, les hauts faits, les compagnies très respectées, le conseil maritime, et chaque mois tout seul vers son point neutre (${restOf(state)}). Tout le monde est prévenu à ${ORDER.low[0]} et à ${ORDER.low[1]}. Sur la liste noire et ✮4 dans les quatre pays, les coups de la famille (plus bas) étouffent pour six mois les bonnes actions, les mesures du conseil ou les tuyaux à la douane.`],
};
// Ce qui se compte sur ce chemin : [nom, nombre, survol], sur la console.
const COUNT = {
  domination: (state, c) => (Number.isFinite(buysLeft(c)) ? ['Tentatives de rachat', num(buysLeft(c)), 'Chaque offre ou créance use une tentative, qu\'elle aboutisse ou non. Vos actionnaires en accordent à leur réunion si vous avez tenu une promesse « rachats » ; elles restent à vous tant qu\'elles ne servent pas.'] : null),
  reputation: (state, c) => ['Hauts faits', `${deedCount(c)} / ${VICTORY.repDeeds}`],
  legend: (state, c) => ['Records', `${legendCount(state, c)} / ${VICTORY.legendRecords}`],
  shadow: (state, c) => ['Pays acquis', `${familyIn(c).length} / ${DARK_FLAGS.length}`, 'Les pays sous embargo où un gang vous compte de la famille (✮4) : il les faut tous.'],
};
const PLACE = [(n) => `Vous, 1er sur ${n}`, (n) => `Vous, 2e sur ${n}`, (n) => `Vous, 3e sur ${n}`];
const place = (i, n) => (PLACE[i] ? PLACE[i](n) : `Vous, ${i + 1}e sur ${n}`);
export const counter = ([label, value, title]) => h('span.vt-count', { title: title || null }, [h('span', label), h('b', value)]);
// Le trésor de guerre de « Seul maître à bord » (sim/chest.js), à côté des tentatives, dès qu'il y en a un.
const chestCount = (c) => (chestOf(c) > 0 ? ['Trésor de guerre', money(chestOf(c)), 'Il ne paie que le prix et les frais d\'un rachat, et compte dans votre taille quand vous visez un concurrent.'] : null);
/** L'en-tête d'une page de victoire (victoryPanel) : sa matière qui bouge, sa médaille, son but en une ligne ; dessous, un bout de
 * la console du QG stratégique, avec le bouton-poussoir de son outil et où en est votre compagnie. */
export function victoryHead(app, kind) {
  const { state } = app, info = VICTORY_INFO[kind], on = shownOn(state, kind), me = state.companies[app.ui.activeCompany];
  const race = raceOrder(state, kind).filter((x) => x.alive), i = race.findIndex((x) => x.c === me), counts = [COUNT[kind](state, me), kind === 'domination' ? chestCount(me) : kind === 'legend' && me.stunts ? ['Exploits', `${stuntsDone(me)} / ${STUNTS.drawn}`]
    : kind === 'reputation' && (me.repHold || me.repNavy) ? ['Opérations de la marine', `${navyWon(me)} / ${VICTORY.repNavy}`] : null].filter(Boolean);
  return h('div.vt', { 'data-vic': kind, class: on ? null : 'off' }, [
    h('div.vt-in', [victoryArt(kind), h('span.vt-medal', info.icon), h('div.vt-txt', { title: tips([info.text, ...(RULES[kind]?.(state) || [])]) }, [h('h2', info.name), h('p', SHORT[kind]())])]),
    h('div.war-cards.war-own.vt-lip', [h('span.war-own-lbl', 'QG stratégique'), toolKey(app, kind), h('span.vt-counts', [
      ...counts.map(counter), on && i >= 0 ? counter([roadPct(race[i].p.frac) ? place(i, race.length) : 'Vous', pctOf(roadPct(race[i].p.frac) / 100)]) : null])]),
  ]);
}

// ---------- La course ----------
// Les compagnies dans l'ordre de la course, puis de leur valeur ; celles qui sont sorties, à la fin.
function raceOrder(state, kind) {
  const on = shownOn(state, kind);
  return ranking(state).map(({ company: c, worth }) => ({ c, worth, alive: !c.bankrupt && !c.absorbed, p: on ? victoryProgress(state, c, kind) : null }))
    .sort((a, b) => (b.alive - a.alive) || (on ? b.p.frac - a.p.frac : 0) || b.worth - a.worth);
}
const fleetCount = (n) => (n === 1 ? '1 navire' : `${n} navires`);
// Qui mène cette compagnie ; sa devise, ce qu'elle vise, sa taille et ses notes au survol.
function whoLine(state, c, me, worth) {
  const L = c.ai?.leader ? LEADER_ROSTER[c.ai.leader.id] : null, S = AI_STYLES[c.ai?.style];
  const title = tips([L ? `« ${tr(L.motto)} »` : null, L ? `Vise d'ordinaire : ${VICTORY_INFO[planA(c.ai.leader.id)].name}` : null, L || !S ? null : S.line,
    `Niveau ${levelOf(c) + 1} · ${fleetCount(shipsOf(state, c.id).length)} · réputation ${Math.floor(c.reputation)} (🤝 ${Math.floor(c.confidence ?? c.reputation)} · 💚 ${Math.floor(c.virtue ?? c.reputation)}) · valeur nette ${money(worth)}`]);
  return h('span.rank-who', { title }, c.id === me ? 'Vous' : c.human ? 'Joueur' : L ? [h('span', L.name), h('span', ` « ${L.nick} »`)] : S ? S.name : 'Ordinateur');
}
/** Une carte par compagnie, la même sur les quatre pages : son rang, qui la mène, sa barre, ce qui lui manque. more(c, alive) : ce
 * que « Seul maître à bord » y ajoute (la porte du rachat, ou comment la compagnie est sortie) ; ses cartes disent aussi la valeur nette. */
function raceList(app, kind, more) {
  const { state } = app, me = app.ui.activeCompany;
  return h('div.rank-list', raceOrder(state, kind).filter((x) => x.alive || more).map(({ c, worth, alive, p }, i) => h('div.rank-card', { class: c.id === me ? 'mine' : !alive ? 'out' : null }, [
    h('span.rank', alive ? `${i + 1}` : ''),
    c.ai?.leader ? leaderPortrait(c.ai.leader.id, 58) : companyFigure(c, 58),
    h('div.grow', [
      h('div.rank-top', [whoLine(state, c, me, worth), more ? h('b.rank-worth', { title: 'Valeur nette' }, money(worth)) : null]),
      ...(alive && p ? raceProgress(state, c, kind, p) : [h('div.vic-line', [h('b.nm', { 'data-no-tr': '' }, c.name)])]),
      ...[more?.(c, alive), kind === 'legend' && alive && p ? stuntLine(app, c) : null, more && alive ? betweenLine(state, c, me) : null].flat(),
    ]),
  ])));
}
// Un dirigeant : ce qui s'est passé entre vous (sim/leadersay.js), au classement seulement (choix du propriétaire, 2026-12-29).
const betweenLine = (state, c, me) => { const text = betweenYou(state, c, state.companies[me]); return text && h('div.rank-between', text); };
/** La course d'une victoire, en haut de sa page : où en est chaque compagnie sur ce chemin. notes : ce qui passe avant elle ;
 * more : voir raceList (« Seul maître à bord », ui/rivals.js). */
export function raceTab(app, kind, { notes = [], more = null } = {}) {
  const { state } = app, years = state.settings.duration, on = shownOn(state, kind);
  const box = h('div.victories');
  if (state.victoryClaimed) box.append(h('p.vic-claimed', 'Une victoire a déjà été remportée dans cette partie : elle continue librement, sans nouvelle victoire.'));
  if (!on) box.append(h('p.vic-claimed', 'Cette victoire est désactivée pour cette partie, mais le reste de la page reste utile.'));
  box.append(...notes);
  if (on || more) box.append(
    h('div.race-top', [
      h('h3', { title: tips([`Chacun voit où en sont les autres ; tout le monde est prévenu quand une compagnie atteint ${pctOf(VICTORY.alerts[0])} puis ${pctOf(VICTORY.alerts[1])} d'une victoire.`, years ? null : 'Partie sans limite de temps : seule une victoire la termine.']) }, 'La course'),
      years && !state.victoryClaimed ? h('span.small.muted', `Fin de partie le ${date(years * 365 * D, true)} : sans victoire, la plus grande valeur nette gagne.`) : null]),
    raceList(app, kind, more));
  if (kind === 'shadow') box.append(shadowStatus(app, state, state.companies[app.ui.activeCompany]));
  return box;
}
// Où en est votre compagnie côté ombre : infamie (plafond des notes), liste noire, et la route entière (choix du
// propriétaire, 2026-12-09 : une page pour tout le chemin) : les quatre pays, l'étoile de chaque gang et ses avantages ; les
// ports noirs s'allument sur la carte tant que la page est ouverte (victoryPanel, mapPorts).
function shadowStatus(app, state, c) {
  const inf = Math.floor(c.infamy || 0);
  const lead = shadowLead(state, c), w = shadyWeight(state, c.id);
  return h('div.vic-shadow-status', [
    h('h3', 'La route de l\'ombre'),
    // Le poids de la répétition au survol (sim/order.js, choix du propriétaire 2026-12-09) : la prochaine affaire pèsera un cran de plus.
    h('p.small', { title: tips([`Votre poids sur le cap moral : ×${dec(w.k, 2)} (${dec(w.n, 1)} affaires sur ${ORDER.pullMonths} mois, plein poids à ${ORDER.ramp}).`,
      `Une affaire de l'ombre fait descendre le cap moral d'autant plus que vous les enchaînez : plein effet à partir de ${ORDER.ramp} affaires livrées sur ${ORDER.pullMonths} mois. Un colis compte pour un quart d'affaire.`]) },
    [`Votre traction sur le cap moral (${ORDER.pullMonths} mois) : ${lead.text}.`, ' ', listLine(c)]),
    // Les quatre pays, et leurs gangs : la victoire demande ✮4 dans chacun (n'importe quelle ville de Russie).
    h('div.mafia-four', DARK_FLAGS.map((f) => h('div.mafia-country', [
      h('div.mafia-country-title', [flagEl(f), ` ${FLAGS[f].name}`, starIn(c, f) >= 4 ? h('span.tag.mafia-tag', { title: 'De la famille (✮4) dans ce pays : il compte pour la victoire.' }, '✓ De la famille') : null]),
      h('div.mafia-grid', darkPorts().filter((p) => PORTS[p].flag === f).flatMap((p) => boardLines(state, c, p, { compact: true }))),
    ]))),
    // Les avantages des étoiles, une fois (les mêmes dans chaque ville).
    h('div.mafia-legend', [h('span.small', 'Dans la ville du gang :'), perkChips(4)]),
    coverNote(c), // la première prise étouffée (sim/cover.js)
    starsLine(c), // la réputation de l'ombre, aux yeux des acheteurs honnêtes (ui/lowrespect.js)
    familyNote(state, c), // ses trois coups, au QG stratégique (ui/owntools.js)
    h('h3', 'Votre compagnie'),
    h('p', c.blacklisted ? `☠ Sur la liste noire depuis le ${date(c.blacklisted.t, true)}. Infamie : ${inf}.`
      : inf ? `Infamie : ${inf} (la liste noire tombe à ${BLACKLIST.infamy}). Votre confiance et votre vertu ne pourront plus dépasser ${100 - Math.min(80, inf)}/100.`
      : c.secretInfamy ? 'Aucune infamie publique.' : 'Aucune infamie : votre compagnie n\'a jamais trempé dans une affaire noire.'),
    c.secretInfamy ? h('p', `Dossier secret : infamie ${Math.floor(c.secretInfamy)}. Personne ne sait encore : il sort si la douane trouve une cargaison noire, ou de lui-même à ${BLACKLIST.infamy}.`) : null,
  ]);
}

// ---------- Trophées ----------
// Ce qui compte pour un record, au survol : les vrais voyages et les navires gardés (sim/honours.js onTripPaid,
// keptShips ; choix du propriétaire 2026-12-20, X1).
export const countTip = () => `Ce qui compte : un voyage dont la cale est remplie à ${pctOf(HONOURS.solidFill)} au moins et qui rapporte plus qu'il ne coûte ; un navire gardé ${Math.round(HONOURS.solidDays / 30)} mois dans la flotte.`;
// Où en est la compagnie pour un record ou un méfait : barre vers le seuil (non attribué) ou vers le détenteur à
// battre (une seule règle, X2). Le détenteur est dit sur la même ligne (carte : nom, description, jauge, avantage ;
// choix du propriétaire 2026-12-20).
export function recordProgress(state, me, kind, id) {
  const R = (kind === 'evil' ? EVIL : RECORDS)[id], rec = recordHolder(state, id, kind), v = R.value(state, me);
  const bar = (k) => h('span.rec-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` } })]);
  if (rec?.holder === me.id) return h('div.rec-progress', [bar(1), h('div.small.good', rec.duel ? `À vous · à battre : plus de ${R.fmt(rec.value)}` : `À vous : ${R.fmt(rec.value)}`)]); // duel : gagné en refaisant la preuve la première (sim/reopen.js), sa valeur est la barre à passer
  // Le détenteur, au bout de la ligne (son nom n'est pas traduit) ; depuis quand, au survol.
  const holder = state.companies[rec?.holder];
  const who = rec ? [' · ', h('b', { 'data-no-tr': '', title: rec.t != null ? tr(`Depuis le ${date(rec.t, true)}`) : null }, holder?.name || '?'), holder?.bankrupt ? ' (compagnie disparue)' : null] : [' · libre'];
  // Ennemi public numéro un : hors de la liste noire, la jauge suit votre infamie jusqu'à la ligne (shadow.BLACKLIST.infamy).
  if (kind === 'evil' && id === 'ennemi' && !me.blacklisted) return h('div.rec-progress', [bar(infamyTotal(me) / BLACKLIST.infamy), h('div.small.muted', [`Vous : infamie ${Math.round(infamyTotal(me))} / ${BLACKLIST.infamy}`, ...who])]);
  // Une collection (binary : « Toutes les escales », « La flotte complète »…) reste au premier qui la complète ; si sa
  // compagnie disparaît (faillite, rachat), elle est libre de nouveau, à son seuil (sim/honours.js checkRecords).
  const under = R.progress && v < R.min() ? R.progress(state, me) : null; // sa jauge sous le seuil (« Tout l'avenir à bord »)
  if (rec && R.binary && holder && !holder.bankrupt) return h('div.rec-progress', [bar(under ? under.frac : v / Math.max(1e-9, R.min())), h('div.small.muted', [`Vous : ${under ? under.text : R.fmt(v)} · pris pour de bon`, ...who])]);
  const beat = rec && !R.binary ? rec : null; // le détenteur à dépasser (un record de taille)
  if (kind !== 'evil' && id === 'armada') return armadaProgress(state, me, rec, bar, who);
  const target = beat ? beat.value : R.min();
  const miss = R.missing ? R.missing(state, me) : null;
  const missing = miss && miss.length ? h('details.fold.rec-missing', [h('summary', `Il vous manque : ${miss.length}`), h('div.small', miss.flatMap((m, i) => [i ? ', ' : null, h('span', m)]))]) : null;
  // Sous le seuil d'un record qui se compte d'abord autrement que sa valeur (« Tout l'avenir à bord » : les marchandises
  // d'avenir transportées, avant le tonnage) : sa propre jauge ; tenu par un autre, c'est la moitié du chemin.
  if (under) return h('div.rec-progress', [bar(beat ? under.frac / 2 : under.frac), h('div.small.muted', [beat ? `Vous : ${under.text} · puis plus de ${R.fmt(beat.value)}` : `Vous : ${under.text}`, ...who]), missing]);
  // « 2 / 20 appels d'offres » : l'unité une seule fois (`unit` sur la définition), sinon les deux sommes (« 4 M$ / 20 M$ »).
  const pair = (a, b) => (R.unit ? `${num(a)} / ${num(b)} ${R.unit}` : `${R.fmt(a)} / ${R.fmt(b)}`);
  return h('div.rec-progress', [bar(v / Math.max(1e-9, target)), h('div.small.muted', [beat ? `Vous : ${R.fmt(v)} · à battre : plus de ${R.fmt(beat.value)}` : `Vous : ${pair(v, target)}`, ...who]), missing]);
}
// L'Armada : la flotte à réunir (le seuil, ou un navire de plus que le détenteur), les mois gardés et les fois où tous ses
// navires ont travaillé en même temps (sim/honours.js armadaTrack).
function armadaProgress(state, me, rec, bar, who = []) {
  const n = rec ? rec.value + 1 : HONOURS.armada, a = armadaTrack(state, me, n), months = Math.round(HONOURS.armadaDays / 30);
  const fleet = Math.min(a.fleet, n), held = Math.min(months, Math.floor(a.days / 30)), busy = Math.min(a.busy, HONOURS.armadaBusy);
  const k = (fleet / n + held / months + busy / HONOURS.armadaBusy) / 3;
  return h('div.rec-progress', [bar(k), h('div.small.muted', [`Pour ${n} navires : flotte ${fleet} / ${n} · gardée ${held} / ${months} mois · tous au travail ensemble ${busy} / ${HONOURS.armadaBusy} jours`, ...who])]);
}
// L'avantage d'une distinction (texte `perk`, sim/honours.js et sim/perks.js), dit sur sa carte avant même qu'elle soit
// gagnée (onglets des victoires, guide, fiche du bureau) : quelques mots, le détail au survol (`perkMore` ; choix du
// propriétaire 2026-12-20, « make it shorter, hover extra details »).
export const perkLine = (D) => (D?.perk ? h('div.small.honour-perk', { title: D.perkMore || null }, [h('b', 'Avantage :'), ' ', h('span', D.perk)]) : null);
// Le but d'une distinction, en une ligne (texte `text`) ; le détail au survol (`more`), et un mot à survoler (`term` : la
// liste des ports qui comptent pour « Le brise-glace », par exemple).
// Phrase et mot traduits avant la coupe : en anglais, les morceaux d'avant et d'après le mot n'ont pas de clé à eux.
export function goalLine(D) {
  const t = tr(D.text), T = D.term, w = T && tr(T.word), at = T ? t.indexOf(w) : -1;
  const parts = at < 0 ? [t] : [t.slice(0, at), h('span.honour-term', { title: T.tip }, w), t.slice(at + w.length)];
  return h('div.small.honour-goal', { title: D.more || null }, parts);
}
// L'image des distinctions tenues (sim/honours.js IMAGE), en argent : ce qu'elles ajoutent à votre valeur nette (choix du
// propriétaire 2026-12-20 : « just display how much it is »).
export function imageLine(state, c) {
  const n = honoursHeld(state, c), v = money(imageValue(state, c));
  return h('p.small', { title: `Chaque distinction tenue ajoute ${pctOf(IMAGE.k)} × n² de vos actifs à votre valeur nette (1 : ${pctOf(IMAGE.k)}, 3 : ${pctOf(IMAGE.k * 9)}, au plus ${pctOf(IMAGE.cap)}). Elle compte pour le classement et les rachats. ${doublesNote()}` },
    n > 1 ? `Vos ${n} distinctions : +${v} (proportionnel à votre valeur)` : n === 1 ? `Votre distinction : +${v} (proportionnel à votre valeur)` : 'Aucune distinction : rien de plus à votre valeur pour l\'instant.');
}
const PERK_RULE = {
  deed: 'Chaque haut fait donne un avantage, gardé pour toujours, sauf « Le Juste », perdu au premier écart.',
  record: 'Chaque record donne un avantage à son détenteur : il part avec le record. Ce qui est déjà signé reste comme signé.',
  evil: 'Chaque méfait donne un avantage à son détenteur : il part avec le méfait. Ce qui est déjà signé reste comme signé.',
};
function recordCards(app, kind) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const defs = kind === 'evil' ? EVIL : RECORDS, ids = kind === 'evil' ? EVIL_IDS : RECORD_IDS;
  return h('div.trophy-grid', ids.map((id) => {
    const R = defs[id], rec = recordHolder(state, id, kind), mine = rec?.holder === me.id;
    return h('div.trophy-card', { class: `${kind}${mine ? ' mine' : ''}${rec ? '' : ' free'}` }, [
      h('div.trophy-art', { html: honourSVG(kind, id, { size: 64, dim: !rec }) }),
      h('div.grow', [
        h('b', R.name),
        goalLine(R),
        recordProgress(state, me, kind, id),
        perkLine(R),
        ...(mine ? honourWarLine(state, me, kind === 'evil' ? 'evil' : 'record', id) : []), // en gage, ou sous enquête (ui/warroom.js)
      ]),
    ]);
  }));
}
// Hauts faits (victoire « La plus respectée »).
export function deedsTab(app) {
  const { state } = app;
  const me = state.companies[app.ui.activeCompany];
  const H = hon(me), n = deedCount(me);
  const box = h('div.trophies');
  // Cinq suffisent, à choisir parmi neuf (« 0 / 9 » se lisait « il en faut neuf » ; choix du propriétaire 2026-12-24).
  box.append(h('h3.deeds-head', n < VICTORY.repDeeds ? `Hauts faits · ${n} sur ${VICTORY.repDeeds} nécessaires, ${DEED_IDS.length} au choix` : `Hauts faits · ${n} sur ${DEED_IDS.length}, les ${VICTORY.repDeeds} nécessaires sont là`));
  // En une ligne (choix du propriétaire 2026-12-20) ; la règle entière au survol.
  box.append(h('p.small.muted', { title: `La réputation ordinaire plafonne à 95 ; chacun des cinq premiers hauts faits relève le plafond d'un point et la cible de votre confiance de ${TRUST.deed} points. Votre plafond : ${Math.floor(repCap(me))}. ${PERK_RULE.deed}` }, 'Plusieurs joueurs peuvent les avoir. Les obtenir augmente votre réputation maximum.'));
  // Crédit moral (sim/honours.js) : les retards et avaries pardonnés par les hauts faits tenus.
  const mc = moralCredit(state, me);
  box.append(h('p.small', { class: mc.total ? 'good' : 'muted', title: `Chaque haut fait tenu pardonne une livraison en retard ou avariée par an : la pénalité du chargeur reste, votre confiance ne baisse pas (sur les ${MORAL.days} derniers jours).` },
    mc.total ? `Crédit moral : ${mc.left} / ${mc.total} retard pardonné cette année.` : 'Crédit moral : 1 retard pardonné par haut fait et par an.'));
  box.append(imageLine(state, me));
  box.append(h('div.deed-grid', DEED_IDS.map((id) => {
    const Dd = DEEDS[id], got = H.deeds[id];
    const p = got ? null : Dd.progress(state, me);
    return h('div.deed-card', { class: got ? 'got' : p?.impossible ? 'impossible' : '' }, [
      h('span.deed-medal', [h('span.deed-ribbon'), h('span.deed-disc', { html: deedIcon(id, Dd.icon) })]),
      h('div.grow', [
        h('b', Dd.name),
        goalLine(Dd),
        got ? h('div.small.good', id === 'mainspropres' ? `Gagné le ${date(got, true)} · se perd au premier écart` : `Gagné le ${date(got, true)}`) : h('div', [bar(p.frac), h('div.small.muted', p.text)]),
        perkLine(Dd),
        ...(got ? honourWarLine(state, me, 'deed', id) : []), // en gage (ui/warroom.js)
      ]),
    ]);
  })));
  return box;
}
// Records (victoire « Compagnie légendaire ») ou méfaits (côté ombre).
export function recordsTab(app, kind) {
  const box = h('div.trophies');
  const me = app.state.companies[app.ui.activeCompany];
  // En une ligne (choix du propriétaire 2026-12-20) ; la règle entière au survol.
  const rule = kind === 'evil'
    ? `Les records de l'ombre, mêmes règles : le premier qui atteint le seuil le prend, faire plus le reprend. Leurs preuves sinistres s'étalent sur le bureau. ${PERK_RULE.evil}`
    : `Le premier qui atteint le seuil prend le record ; faire plus que le détenteur le lui prend. ${firstsNote()} ${countTip()} Les trophées trônent sur l'étagère du bureau de leur détenteur. ${PERK_RULE.record}`;
  box.append(h('h3', { class: kind === 'evil' ? 'misdeeds-head' : 'records-head' }, kind === 'evil' ? 'Méfaits' : 'Records'));
  box.append(h('p.small.muted', { title: rule }, kind === 'evil' ? 'Un seul détenteur : faites plus que lui pour le lui prendre.' : 'Un seul détenteur : faites plus que lui pour le lui prendre. Une collection reste au premier qui la complète.'));
  box.append(imageLine(app.state, me));
  box.append(recordCards(app, kind));
  return box;
}
