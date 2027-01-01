// « Pour votre propre victoire » : la seconde rangée du QG stratégique (ui/warroom.js), un outil par chemin de victoire (choix du
// propriétaire 2026-12-25 : « Should we design one for each victory? »). Appeler des investisseurs a sa feuille d'ordre à lui
// (ui/investors.js) ; ici, la rangée, et les feuilles des trois autres : appeler la marine (sim/navy.js), rouvrir un record
// (sim/reopen.js), les coups de la famille (sim/family.js, déplacés de la page de la flotte fantôme). Tout est dit avant de
// payer (règle n° 1) : ce que ça coûte, ce que ça rapporte, ce qui se perd si on échoue.
// L'outil choisi tient quand on passe d'un dossier à l'autre (app.ui.warTool), comme le port et le coup choisis dans sa liste.
import { NAVY, navyOp, navyDone, navyRows, navyWhy, navyPlan, navyName, navyCall, callNavy, answerNavy, refuseNavy } from '../sim/navy.js';
import { REOPEN, reopenOn, reopenRows, reopenWhy, reopenAsk, stakesOf, startReopen } from '../sim/reopen.js';
import { FAMILY, FAMILY_MOVES, FAMILY_IDS, familyCheck, buyFamily, councilAhead } from '../sim/family.js';
import { INVEST } from '../sim/investors.js';
import { ownPrice } from '../sim/owntools.js';
import { proofProgress } from '../sim/proofs.js';
import { RECORDS } from '../sim/honours.js';
import { VICTORY, VICTORY_INFO, victoryOn, navyWon, navyLeft, shadowReady } from '../sim/victory.js';
import { MOVES, contestStops } from '../sim/warroom.js';
import { DARK_FLAGS, starIn } from '../sim/mafia.js';
import { councilNextAt, seatOf } from '../sim/council.js';
import { ORDER } from '../sim/order.js';
import { portName, contractById, shipById, shipsOf } from '../sim/core.js';
import { monthsOf30 } from '../sim/format.js';
import { formatDay } from '../sim/util.js';
import { GOODS } from '../data/goods.js';
import { tr } from '../i18n.js';
import { h, money, date, num, tonnes, confirmBox, toast } from './dom.js';
import { restText } from './seaorder.js';

// La rangée, dans l'ordre des chemins : le nom d'un bouton, son icône, sa couleur (data-vic, comme les coups d'au-dessus).
export const OWN_TOOLS = {
  investisseurs: { name: INVEST.name, icon: '💼', vic: 'domination' },
  libere: { name: 'Appeler la marine', icon: '🚷', vic: 'reputation' },
  rouvrir: { name: MOVES.rouvrir.name, icon: MOVES.rouvrir.icon, vic: 'legend' },
  famille: { name: 'Appeler la famille', icon: '💍', vic: 'shadow' },
};
// Un de ses boutons-poussoirs.
const key = (id, on) => h('button.war-card', { type: 'button', 'data-vic': OWN_TOOLS[id].vic, ...on }, h('span.war-card-head', [h('span.war-card-ic', OWN_TOOLS[id].icon), h('b', OWN_TOOLS[id].name)]));
/** La rangée. tool : l'outil choisi, ou null ; tips : ce qui empêche un outil aujourd'hui, ou ce qu'il fait (au survol) ; pick(id). */
export const ownRow = (tool, tips, pick) => h('div.war-cards.war-own', [h('span.war-own-lbl', 'Pour votre propre victoire'),
  ...Object.keys(OWN_TOOLS).map((id) => key(id, { class: tool === id ? 'on' : null, 'aria-pressed': tool === id ? 'true' : 'false', title: tips[id] || null, onclick: () => pick(id) }))]);
export const ownTips = (state, me) => ({ libere: navyCall(state, me.id) ? 'La marine vous demande de l\'aide.' : navyWhy(state, me.id), famille: shadowReady(me) ? null : familyLock(me) });
/** Sur la page de chaque victoire (ui/victory.js victoryHead) : le même bouton-poussoir, qui ouvre le QG stratégique sur cet outil. */
export const toolKey = (app, vic) => {
  const id = Object.keys(OWN_TOOLS).find((k) => OWN_TOOLS[k].vic === vic);
  return key(id, { onclick: () => { app.audio?.play('press'); openTool(app, id); } });
};
/** Le QG stratégique, ouvert sur cet outil. */
export function openTool(app, id) { app.ui.warTool = id; app.open('office', null, 'concurrents'); }

// ---------- La feuille d'ordre, la même pour les quatre ----------
export const pays = (label, body) => h('div.war-row', [h('span.war-lbl', label), h('div.war-pays', body)]);
export const sheet = (rows, go, foot) => h('div.war-order', [h('div.war-plan', rows), h('div.war-go', go), h('div.small.muted.war-foot', foot)]);
// Une ligne de liste : le nom, ce qu'il en est, puis pourquoi pas (why) ou ce que cela donne, et le prix.
export const line = ({ name, sub, note, why, price, on, off, pick, wide }) => h('button.war-ship', { type: 'button', class: [on ? 'on' : '', wide && !why ? 'wide' : ''].join(' ').trim() || null, disabled: !!why || !!off, 'aria-pressed': on ? 'true' : 'false', onclick: pick }, [
  h('span.war-ship-name', [h('b.nm', name), h('small', sub)]), h('span'),
  why ? h('span.war-ship-why', why) : wide ? null : h('span.war-ship-pts', note || ''), h('b.war-ship-price', why || price == null ? '' : money(price)),
]);
export const list = (of, rows) => h('div.war-ships', { 'data-of': of }, rows);

// ---------- Appeler la marine (sim/navy.js) ----------
// Quand c'est la marine qui appelle, la même feuille répond : rien à payer, et on peut refuser. Les trois cargaisons de la cible
// choisie sont dites avant d'accepter : leur calcul passe en revue la flotte et les ports, il n'est refait qu'une fois par jour de jeu, ou quand la flotte change.
let planned = { key: null, state: null, list: [] };
function planOf(app, x) {
  const { state } = app, cid = app.ui.activeCompany;
  const fleet = shipsOf(state, cid).map((s) => `${s.id}:${s.status}:${s.port ?? s.voyage?.to}:${s.cargo?.good ?? ''}:${s.busyWhat ?? ''}`).join(); // un navire vendu ou parti : d'autres cargaisons
  const k = `${cid}|${x.kind}|${x.at}|${Math.floor(state.t / 24)}|${fleet}`;
  if (planned.key !== k || planned.state !== state) planned = { key: k, state, list: navyPlan(state, app.ctx, cid, x.kind, x.at) };
  return planned.list;
}
const GONE = () => monthsOf30(NAVY.gone);
const won = (x) => (x.kind === 'sea' ? `Les ${NAVY.cargoes} cargaisons arrivées, plus de pirates pendant ${GONE()} mois (${navyName(x)}).` : `Les ${NAVY.cargoes} cargaisons arrivées, le gang quitte ${navyName(x)} pour ${GONE()} mois.`);
const TO_YOU = 'Les cargaisons ne sont qu\'à vous. Les quatre pays de la flotte fantôme restent hors d\'atteinte.';
// Ce qu'une opération fait pour « La plus respectée » (sim/victory.js navyLeft) : dit avant de payer, elle ne compte qu'une fois 100 atteint.
const forRespect = (state, me) => (!victoryOn(state, 'reputation') || !navyLeft(me) ? null
  : h('span', me.repHold ? `Elle compte pour « ${VICTORY_INFO.reputation.name} » : ${navyWon(me)} sur ${VICTORY.repNavy} réussies.` : `Pour « ${VICTORY_INFO.reputation.name} », elle ne compte qu'une fois son compte à rebours parti : réputation 100, niveau ${VICTORY.repLevel + 1}.`));
/** fire(texte, prêt, action) : le bouton « Lancer » du QG stratégique. */
export function navyOrder(app, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany], op = navyOp(state, me.id);
  if (op) return navyRunning(app, op, fire);
  const call = navyCall(state, me.id), price = call ? 0 : ownPrice(state, me), why = call ? null : navyWhy(state, me.id), R = navyRows(state, me.id);
  const x = why ? null : [...R.seas, ...R.gangs].find((r) => `${r.kind}:${r.at}` === app.ui.navyAt && !r.why) || null, plan = x ? planOf(app, x) : [], ready = plan.length === NAVY.cargoes;
  const row = (r) => line({ name: r.name, sub: r.kind === 'gang' ? `tenu par ${r.gang}` : r.supplied ? 'pirates ravitaillés' : r.wave > 1 ? 'vague de pirates' : '', wide: true, why: r.why, price: call ? null : price, on: r === x, off: !!why,
    pick: () => { app.ui.navyAt = `${r.kind}:${r.at}`; app.refresh(); } });
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Quelle mer'), list('mers', R.seas.map(row))]),
    h('div.war-row', [h('span.war-lbl', 'Ou quel port'), list('ports', R.gangs.map(row))]),
    pays('Ce que vous payez', call ? `Rien : c'est la marine qui vous appelle, jusqu'au ${date(call.until, true)}.` : [h('b', money(price)), ' ', h('span', 'pour lancer l\'opération')]),
    pays('Ce que vous gagnez', [h('span', ready ? `${NAVY.order} points de cap moral, et ${money(plan.reduce((a, k) => a + k.pay, 0))} de fret pour les ${NAVY.cargoes} cargaisons.` : `${NAVY.order} points de cap moral, et le fret d'habitude pour chaque cargaison.`), ' ', h('span', restText(state, 1)), ' ', forRespect(state, me)]),
  ], [
    x ? h('div', [h('b', won(x))]) : h('div', [h('div.war-line', call ? 'La marine demande votre aide pour chasser des pirates ou un gang : portez-lui de quoi tenir.' : 'Aidez la marine à chasser les pirates d\'une mer, ou le gang d\'un port : portez-lui de quoi tenir.'), why ? null : h('b', 'Choisissez une mer ou un port.')]),
    x && ready ? h('div.small', [h('span', `À porter avant le ${date(state.t + NAVY.days * 24, true)} :`), ...plan.map((k) => h('div', [GOODS[k.good].icon, ' ', h('span', `${GOODS[k.good].name} : ${tonnes(k.qty)}, de ${portName(k.from)} à ${portName(k.to)}`), ' · ', h('b', money(k.pay))]))]) : null,
    x && !ready ? h('div.small.warn-text', `Vos navires ne pourraient pas livrer les ${NAVY.cargoes} cargaisons à temps.`) : null,
    x && x.kind === 'sea' ? h('div.small', 'Un navire déjà en mer garde le risque de son départ. De nouvelles armes livrées aux pirates finiraient le calme.') : x ? h('div.small', 'Là-bas, plus de colis, de marchandise volée ni de papiers réécrits, pour personne.') : null,
    x ? h('div.small.warn-text', call ? `S'il en manque une dans ${monthsOf30(NAVY.days)} mois, rien ne change là-bas.` : `S'il en manque une dans ${monthsOf30(NAVY.days)} mois, rien ne change là-bas et votre argent est perdu.`) : null,
    why ? h('div.small.warn-text', why) : null,
    fire(call ? 'Aider la marine' : x ? `Lancer · ${money(price)}` : 'Lancer', ready, () => (call ? go(app, x, () => answerNavy(state, app.ctx, me.id, x.kind, x.at)) : askNavy(app, x, price))),
    call ? h('button.war-chip', { type: 'button', title: 'Elle demandera à la compagnie suivante. Cela ne vous coûte rien.', onclick: () => app.act(() => refuseNavy(state, me.id)) }, 'Refuser') : null,
  ], [h('span', call ? 'Une réponse et une opération à la fois.' : `Une fois par an ; la marine appelle aussi d'elle-même, tous les ${monthsOf30(NAVY.every)} mois, la compagnie la mieux réputée (${NAVY.rep} ou plus).`), ' ', h('span', TO_YOU)]);
}
// En cours : chaque cargaison, où elle se charge, et ce qui est déjà arrivé ; un clic mène à son port, ou au navire qui la porte.
function navyRunning(app, op, fire) {
  const { state } = app, n = navyDone(op), left = op.cargoes.some((x) => !x.done);
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Vos cargaisons'), list('cargaisons', op.cargoes.map((x) => {
      const c = x.done ? null : contractById(state, x.id), s = c?.takenBy != null ? shipById(state, c.takenBy) : null;
      return line({ name: GOODS[x.good].name, sub: c ? `${tonnes(c.qty)}, de ${portName(c.from)} à ${portName(c.to)}` : '', on: x.done, off: !c,
        note: x.done ? 'arrivée' : !c ? 'bientôt proposée' : s ? `à bord du ${s.name}` : 'personne ne l\'a prise', pick: () => (s ? app.open('ship', s.id) : app.open('port', c.from)) });
    }))]),
    pays('Vous avez payé', op.price ? money(op.price) : 'Rien : c\'est la marine qui a appelé.'),
    pays('Ce que vous gagnez', [h('span', `${NAVY.order} points de cap moral à la dernière, et le fret de chacune.`), ' ', h('span', restText(state, 1)), ' ', forRespect(state, state.companies[op.by])]),
  ], [
    h('div', [h('b', `${navyName(op)} : ${n} sur ${op.cargoes.length} arrivées, jusqu'au ${date(op.until, true)}.`)]),
    left ? h('div.small', 'Elles vous attendent dans les contrats de leur port, et parmi les opportunités.') : null,
    h('div.small', won(op)),
    h('div.small.warn-text', op.price ? 'S\'il en manque une ce jour-là, rien ne change là-bas et votre argent est perdu.' : 'S\'il en manque une ce jour-là, rien ne change là-bas.'),
    fire('Lancer', false, () => false),
  ], TO_YOU);
}
function go(app, x, run) {
  const { state } = app, r = app.act(run, { sound: 'pay' });
  if (!r?.ok) return false;
  app.ui.navyAt = null;
  toast(`Opération de la marine (${navyName(x)}) : ${NAVY.cargoes} cargaisons à livrer avant le ${date(state.t + NAVY.days * 24, true)}.`, { timeout: 5000 });
  return true;
}
async function askNavy(app, x, price) {
  const { state } = app, cid = app.ui.activeCompany, until = date(state.t + NAVY.days * 24, true);
  const ok = await confirmBox('Appeler la marine ?', h('div', [
    h('p', x.kind === 'sea' ? `Vous payez ${money(price)} pour une opération contre les pirates (${navyName(x)}), et vous promettez ${NAVY.cargoes} cargaisons d'ici le ${until}.`
      : `Vous payez ${money(price)} pour une opération contre le gang de ${navyName(x)}, et vous promettez ${NAVY.cargoes} cargaisons d'ici le ${until}.`),
    h('p', won(x)),
    h('p', 'S\'il en manque une, rien ne change là-bas et votre argent est perdu.'),
    h('p.small.muted', 'Public : la presse en parlera.'),
  ]), `Payer · ${money(price)}`, { pay: true });
  return ok ? go(app, x, () => callNavy(state, app.ctx, cid, x.kind, x.at)) : false;
}

// ---------- Rouvrir un record ----------
const short = (id, v) => (id === 'coup' ? money(v) : num(v)); // la valeur d'un record sans son unité : la place manque
/** Où en est un record rouvert, pour les deux compagnies. */
export function duelState(state, m) {
  const [a, b] = [m.by, m.target].map((id) => state.companies[id]), at = (c) => { const p = proofProgress(state, c, m.record, c.duels?.[m.record]); return p ? `${p.have} / ${p.need}` : '…'; };
  return `« ${RECORDS[m.record].name} » : ${a.name} ${at(a)}, ${b.name} ${at(b)}, jusqu'au ${date(m.until, true)}.`;
}
/** k : le choix en cours de ce dossier (k.duel, le record visé ; k.stake, le gage) ; what : ce que fait l'outil (sim/warroom.js MOVES.rouvrir). */
export function reopenOrder(app, c, k, what, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany], price = ownPrice(state, me);
  const run = reopenOn(state, me.id);
  if (run) return reopenRunning(state, run, fire);
  const why = reopenWhy(state, me.id, c.id), rows = reopenRows(state, me.id, c.id), stakes = stakesOf(state, me);
  const x = why ? null : rows.find((r) => r.id === k.duel && !r.why) || null, R = x && RECORDS[x.id];
  if (!stakes.includes(k.stake)) k.stake = stakes[0] ?? null;
  const ask = (id, side) => reopenAsk(state, id, side, false).n;
  const S = k.stake && RECORDS[k.stake].name;
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Quel record'), list('records', rows.length ? rows.map((r) => line({ name: RECORDS[r.id].name, sub: `${short(r.id, r.bar)} · vous : ${short(r.id, r.yours)}`,
      note: `Preuve : ${ask(r.id, 'by')} pour vous, ${ask(r.id, 'holder')} pour elle`, why: r.why, price, on: r === x, off: !!why, pick: () => { k.duel = r.id; app.refresh(); } }))
      : h('div.war-pays', `${c.name} ne détient aucun record de taille.`))]),
    pays('Ce que vous payez', [h('b', money(price)), ' ', h('span', 'pour les juges du livre des records')]),
    pays('Ce que vous laissez', !stakes.length ? 'Un de vos records de taille, en gage.' : stakes.length === 1 ? ['🏆 ', h('b', S), ' ', h('span', 'en gage')]
      : [h('select', { onchange: (e) => { k.stake = stakes[e.target.selectedIndex]; app.refresh(); } }, stakes.map((id) => h('option', { selected: id === k.stake ? true : null }, RECORDS[id].name))), ' ', h('span', 'en gage')]),
  ], [
    x ? h('div', [h('b', `La première à refaire la preuve en ${monthsOf30(REOPEN.days)} mois garde « ${R.name} ».`)])
      : h('div', [h('div.war-line', what), why ? null : h('b', 'Choisissez un record.')]),
    x ? h('div.small', `Vous : ${reopenAsk(state, x.id, 'by', true).text}. ${c.name} : ${reopenAsk(state, x.id, 'holder', false).text}. D'ici là, aucun des deux records ne compte pour une victoire.`) : null,
    x ? h('div.small.warn-text', `Si ${c.name} est la première, elle prend aussi votre « ${S} ». Si personne n'y arrive, votre argent est perdu.`) : null,
    x && c.legendHold && contestStops(state, c, x.id) ? h('div.small', `Son compte à rebours de « ${VICTORY_INFO.legend.name} » attendrait la fin.`) : null,
    x && me.legendHold && contestStops(state, me, k.stake) ? h('div.small.warn-text', `Votre compte à rebours de « ${VICTORY_INFO.legend.name} » attendrait la fin, lui aussi.`) : null,
    why ? h('div.small.warn-text', why) : null,
    fire(x ? `Lancer · ${money(price)}` : 'Lancer', !!x, () => askReopen(app, c, k, x, price)),
  ], 'Une fois par an. Les quatre collections restent à la première compagnie qui les complète.');
}
// En cours, quel que soit le dossier ouvert : où en sont les deux compagnies.
function reopenRunning(state, m, fire) {
  const tg = state.companies[m.target], row = (id, side, yours) => {
    const c = state.companies[id], p = proofProgress(state, c, m.record, c.duels?.[m.record]);
    return line({ name: c.name, sub: reopenAsk(state, m.record, side, yours, c.duels?.[m.record]).text, note: p ? `${num(p.have)} / ${num(p.need)}` : '…', on: yours, off: true });
  };
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'La preuve'), list('duel', [row(m.by, 'by', true), row(m.target, 'holder', false)])]),
    pays('Vous avez payé', money(m.price)),
    pays('En gage', ['🏆 ', h('b', RECORDS[m.stake].name)]),
  ], [
    h('div', [h('b', `« ${RECORDS[m.record].name} » : la première à refaire la preuve avant le ${date(m.until, true)} le garde.`)]),
    h('div.small', 'D\'ici là, aucun des deux records ne compte pour une victoire.'),
    h('div.small.warn-text', `Si ${tg.name} est la première, elle prend aussi votre « ${RECORDS[m.stake].name} ». Si personne n'y arrive, votre argent est perdu.`),
    fire('Lancer', false, () => false),
  ], 'Une fois par an. Les quatre collections restent à la première compagnie qui les complète.');
}
async function askReopen(app, c, k, x, price) {
  const { state } = app, me = state.companies[app.ui.activeCompany], R = RECORDS[x.id], S = RECORDS[k.stake].name, until = date(state.t + REOPEN.days * 24, true);
  const ok = await confirmBox(`Rouvrir « ${R.name} » ?`, h('div', [
    h('p', `Vous payez ${money(price)}, et vous laissez « ${S} » en gage. D'ici le ${until}, refaites la preuve avant ${c.name} : ${reopenAsk(state, x.id, 'by', true).text}. Il lui suffit de moins : ${reopenAsk(state, x.id, 'holder', false).text}.`),
    h('p', `La première garde « ${R.name} ». Si c'est ${c.name}, elle prend aussi « ${S} ». Si personne n'y arrive, rien ne bouge et votre argent est perdu.`),
    h('p.small.muted', `Public : ${c.name} le saura aujourd'hui, avec ce que chacun doit faire.`),
  ]), `Payer · ${money(price)}`, { pay: true });
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => startReopen(state, rng, me.id, c.id, x.id, k.stake)), { sound: 'pay' });
  if (!r?.ok) return;
  k.duel = null;
  toast(`« ${R.name} » est rouvert jusqu'au ${until}.`, { timeout: 5000 });
}

// ---------- Les coups de la famille (sim/family.js, choix du propriétaire 2026-12-19) ----------
// Trois coups payés contre ce qui fait remonter le cap moral, débloqués par l'exigence de la victoire (liste noire, ✮4 dans
// les quatre pays). Le conseil dit quand il se réunit : un coup acheté à contretemps ne servirait à rien.
export function familyLock(c) {
  const stars = DARK_FLAGS.filter((f) => starIn(c, f) >= 4).length;
  return c.blacklisted ? `Vous : sur la liste noire, ✮4 dans ${stars} pays sur ${DARK_FLAGS.length}.` : `Vous : pas encore sur la liste noire, ✮4 dans ${stars} pays sur ${DARK_FLAGS.length}.`;
}
const PRICES = FAMILY_IDS.map((f) => FAMILY_MOVES[f].price);
const familyDoes = 'Trois coups qui freinent la remontée du cap moral.';
const familyOpens = () => `Il faut être sur la liste noire et avoir ✮4 dans les ${DARK_FLAGS.length} pays sous embargo.`;
const councilLine = (state) => (councilAhead(state)
  ? 'Le conseil maritime peut se réunir dans les six mois : ce coup servirait.'
  : !seatOf(state) && !seatOf(state, true) ? 'Personne ne peut siéger au conseil maritime pour l\'instant : ce coup ne servirait à rien.'
    : `Prochaine séance du conseil maritime : le ${date(Math.max(state.t, councilNextAt(state)), true)}, ou plus tôt en urgence si le cap moral passe sous ${ORDER.low[0]}.`);
export function familyOrder(app, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany], ready = shadowReady(me), months = monthsOf30(FAMILY.lasts), less = monthsOf30(FAMILY.starLoss);
  const until = (id) => { const u = me.family?.until?.[id] ?? 0; return u > state.t ? u : null; };
  // Ce qui empêche ce coup, assez court pour tenir au bout de sa ligne ; rien tant qu'ils sont tous fermés : la feuille dit alors pourquoi, à droite.
  const next = (f) => me.family?.next?.[f] ?? 0;
  const whyNot = (f) => (until(f) ? `Jusqu'au ${formatDay(until(f))}` : !ready ? null : next(f) > state.t ? `Pas avant le ${formatDay(next(f))}`
    : me.cash < FAMILY_MOVES[f].price ? `Il faut ${money(FAMILY_MOVES[f].price)}.` : null);
  const id = FAMILY_IDS.includes(app.ui.familyMove) && !familyCheck(state, me, app.ui.familyMove) ? app.ui.familyMove : null, M = id && FAMILY_MOVES[id];
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Quel coup'), list('famille', FAMILY_IDS.map((f) => line({ name: FAMILY_MOVES[f].name, sub: FAMILY_MOVES[f].line, on: f === id, price: FAMILY_MOVES[f].price, wide: true,
      why: whyNot(f), off: !ready, pick: () => { app.ui.familyMove = f; app.refresh(); } })))]),
    pays('Ce que vous payez', [h('b', M ? money(M.price) : `De ${money(Math.min(...PRICES))} à ${money(Math.max(...PRICES))}`), h('span', ', et tout le monde l\'apprend le jour même.')]),
    pays('Combien de temps', `${months} mois, et ${less} de moins chaque fois que vous perdez ✮4 dans un pays.`),
  ], [
    M ? h('div', [h('b', M.text)]) : h('div', [h('div.war-line', familyDoes), ready ? h('b', 'Choisissez un coup.') : h('div', [h('div.war-line', familyOpens()), h('div.small.warn-text', familyLock(me))])]),
    id === 'conseil' ? h('div.small', councilLine(state)) : null,
    fire(M ? `Lancer · ${money(M.price)}` : 'Lancer', !!M, async () => {
      if (!(await confirmBox(`Lancer « ${M.name} » ?`, `${M.text} Pendant ${months} mois, et ${less} de moins chaque fois que vous perdez ✮4 dans un pays. Tout le monde l'apprend aujourd'hui.`, `Payer · ${money(M.price)}`, { pay: true }))) return;
      app.act(() => buyFamily(state, me.id, id), { sound: 'pay' });
    }),
  ], 'Chaque coup une fois par an.');
}
/** Sur la page de la flotte fantôme (ui/victory.js) : ce qui les ouvre ou ce qui court. */
export function familyNote(state, c) {
  const on = FAMILY_IDS.filter((id) => (c.family?.until?.[id] ?? 0) > state.t);
  return h('div.family-moves', [
    h('h3', 'Appeler la famille'),
    shadowReady(c) ? h('p.small.muted', 'Trois coups qui freinent la remontée du cap moral, à lancer au QG stratégique.')
      : h('p.small.muted.lock-line', { title: FAMILY_IDS.map((id) => `${tr(FAMILY_MOVES[id].name)} · ${tr(money(FAMILY_MOVES[id].price))} : ${tr(FAMILY_MOVES[id].text)}`).join('\n') }, [h('span', '🔒'), ' ', h('span', familyDoes), ' ', h('span', familyOpens()), ' ', h('span', familyLock(c))]),
    ...on.map((id) => h('div.small.good', `${FAMILY_MOVES[id].name} : en cours jusqu'au ${date(c.family.until[id], true)}.`)),
  ]);
}
