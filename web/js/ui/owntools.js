// « Pour votre propre victoire » : la seconde rangée du QG stratégique (ui/warroom.js), un outil par chemin de victoire (choix du
// propriétaire 2026-12-25 : « Should we design one for each victory? »). Forcer une vente a sa feuille d'ordre à elle
// (ui/forcedsale.js) ; ici, la rangée, et les feuilles des trois autres : libérer un port (sim/freeport.js), rouvrir un record
// (sim/reopen.js), les coups de la famille (sim/family.js, déplacés de la page de la flotte fantôme). Tout est dit avant de
// payer (règle n° 1) : ce que ça coûte, ce que ça rapporte, ce qui se perd si on échoue.
// L'outil choisi tient quand on passe d'un dossier à l'autre (app.ui.warTool), comme le port et le coup choisis dans sa liste.
import { FREE, freeOp, freeDone, freeRows, freeWhy, startFree } from '../sim/freeport.js';
import { REOPEN, reopenOn, reopenRows, reopenWhy, reopenAsk, stakesOf, startReopen } from '../sim/reopen.js';
import { FAMILY, FAMILY_MOVES, FAMILY_IDS, familyCheck, buyFamily, councilAhead } from '../sim/family.js';
import { ownPrice } from '../sim/owntools.js';
import { proofProgress } from '../sim/proofs.js';
import { RECORDS, DEEDS } from '../sim/honours.js';
import { VICTORY_INFO, shadowReady } from '../sim/victory.js';
import { MOVES, contestStops } from '../sim/warroom.js';
import { DARK_FLAGS, starIn } from '../sim/mafia.js';
import { councilNextAt, seatOf } from '../sim/council.js';
import { ORDER } from '../sim/order.js';
import { portName, contractById, shipById } from '../sim/core.js';
import { GOODS } from '../data/goods.js';
import { tr } from '../i18n.js';
import { h, money, date, num, tonnes, confirmBox, toast } from './dom.js';

const MONTHS = (days) => Math.round(days / 30);
// La rangée, dans l'ordre des chemins : le nom d'un bouton, son icône, sa couleur (data-vic, comme les coups d'au-dessus).
export const OWN_TOOLS = {
  vente: { name: MOVES.vente.name, icon: MOVES.vente.icon, vic: 'domination' },
  libere: { name: 'Libérer un port', icon: '🚷', vic: 'reputation' },
  rouvrir: { name: MOVES.rouvrir.name, icon: MOVES.rouvrir.icon, vic: 'legend' },
  famille: { name: 'Coups de la famille', icon: '💍', vic: 'shadow' },
};
// Un de ses boutons-poussoirs.
const key = (id, on) => h('button.war-card', { type: 'button', 'data-vic': OWN_TOOLS[id].vic, ...on }, h('span.war-card-head', [h('span.war-card-ic', OWN_TOOLS[id].icon), h('b', OWN_TOOLS[id].name)]));
/** La rangée. tool : l'outil choisi, ou null ; tips : ce qui empêche un outil aujourd'hui, ou ce qu'il fait (au survol) ; pick(id). */
export const ownRow = (tool, tips, pick) => h('div.war-cards.war-own', [h('span.war-own-lbl', 'Pour votre propre victoire'),
  ...Object.keys(OWN_TOOLS).map((id) => key(id, { class: tool === id ? 'on' : null, 'aria-pressed': tool === id ? 'true' : 'false', title: tips[id] || null, onclick: () => pick(id) }))]);
export const ownTips = (state, me) => ({ libere: freeWhy(state, me.id), famille: shadowReady(me) ? null : familyLock(me) });
/** Sur la page de chaque victoire (ui/victory.js) : le même bouton-poussoir, dans un bout de la console du QG, qui s'ouvre sur cet outil. */
export const toolLink = (app, vic) => {
  const id = Object.keys(OWN_TOOLS).find((k) => OWN_TOOLS[k].vic === vic);
  return h('div.war-cards.war-own.war-one', [h('span.war-own-lbl', 'QG stratégique'), key(id, { onclick: () => { app.audio?.play('press'); app.ui.warTool = id; app.open('office', null, 'concurrents'); } })]);
};

// ---------- La feuille d'ordre, la même pour les trois ----------
const pays = (label, body) => h('div.war-row', [h('span.war-lbl', label), h('div.war-pays', body)]);
const sheet = (rows, go, foot) => h('div.war-order', [h('div.war-plan', rows), h('div.war-go', go), h('div.small.muted.war-foot', foot)]);
// Une ligne de liste : le nom, ce qu'il en est, puis pourquoi pas (why) ou ce que cela donne, et le prix.
const line = ({ name, sub, note, why, price, on, off, pick, wide }) => h('button.war-ship', { type: 'button', class: [on ? 'on' : '', wide && !why ? 'wide' : ''].join(' ').trim() || null, disabled: !!why || !!off, 'aria-pressed': on ? 'true' : 'false', onclick: pick }, [
  h('span.war-ship-name', [h('b.nm', name), h('small', sub)]), h('span'),
  why ? h('span.war-ship-why', why) : wide ? null : h('span.war-ship-pts', note || ''), h('b.war-ship-price', why || price == null ? '' : money(price)),
]);
const list = (of, rows) => h('div.war-ships', { 'data-of': of }, rows);

// ---------- Libérer un port ----------
/** fire(texte, prêt, action) : le bouton « Lancer » du QG stratégique. */
export function freeOrder(app, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany], op = freeOp(state, me.id);
  if (op) return freeRunning(app, op, fire);
  const price = ownPrice(state, me), why = freeWhy(state, me.id), rows = freeRows(state, me.id);
  const x = why ? null : rows.find((r) => r.port === app.ui.freePort && !r.why) || null;
  const goods = x ? [...new Set(x.goods)].map((g) => GOODS[g]) : [];
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Quel port'), list('ports', rows.map((r) => line({ name: portName(r.port), sub: `tenu par ${r.gang}`, note: `${FREE.cargoes} cargaisons · vertu +${num(r.virtue)}`, why: r.why, price, on: r === x, off: !!why,
      pick: () => { app.ui.freePort = r.port; app.refresh(); } })))]),
    pays('Ce que vous payez', [h('b', money(price)), ' ', h('span', 'pour la police · vos navires portent l\'aide à perte')]),
    pays('Ce que vous gagnez', x ? `Environ ${num(x.virtue)} points de vertu, ${num(ORDER.moves.aid * FREE.cargoes)} points de boussole morale, et une aide pour « ${DEEDS.aide.name} ».`
      : `De la vertu, ${num(ORDER.moves.aid * FREE.cargoes)} points de boussole morale, et une aide pour « ${DEEDS.aide.name} ».`),
  ], [
    x ? h('div', [h('b', `Les ${FREE.cargoes} cargaisons arrivées, le gang quitte ${portName(x.port)} pour un an.`)])
      : h('div', [h('div.war-line', 'Payez la police d\'un port et apportez-lui de l\'aide : son gang s\'en va pour un an.'), why ? null : h('b', 'Choisissez un port.')]),
    x ? h('div.small', 'Là-bas, plus de colis, de marchandise volée ni de papiers réécrits, pour personne.') : null,
    x ? h('div.small', ['À apporter : ', ...goods.flatMap((g, i) => [i ? ', ' : null, g.icon, ' ', h('span', g.name.toLowerCase())]), '.']) : null,
    x ? h('div.small.warn-text', `S'il en manque une dans ${MONTHS(FREE.days)} mois, le gang reste et votre argent est perdu.`) : null,
    why ? h('div.small.warn-text', why) : null,
    fire(x ? `Lancer · ${money(price)}` : 'Lancer', !!x, () => askFree(app, x, price)),
  ], 'Une fois par an. Les cargaisons sont à vous seul. Les quatre pays de la flotte fantôme restent hors d\'atteinte.');
}
// En cours : chaque cargaison, où elle se charge, et ce qui est déjà arrivé ; un clic mène à son port, ou au navire qui la porte.
function freeRunning(app, op, fire) {
  const { state } = app, n = freeDone(op);
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Vos cargaisons'), list('cargaisons', op.cargoes.map((x) => {
      const c = x.done ? null : contractById(state, x.id), s = c?.takenBy != null ? shipById(state, c.takenBy) : null;
      return line({ name: GOODS[x.good].name, sub: c ? `${tonnes(c.qty)}, à charger à ${portName(c.from)}` : '', on: x.done, off: !c,
        note: x.done ? 'arrivée' : !c ? 'bientôt proposée' : s ? `à bord du ${s.name}` : 'personne ne l\'a prise', pick: () => (s ? app.open('ship', s.id) : app.open('port', c.from)) });
    }))]),
    pays('Vous avez payé', money(op.price)),
  ], [
    h('div', [h('b', `${portName(op.port)} : ${n} sur ${op.cargoes.length} arrivées, jusqu'au ${date(op.until, true)}.`)]),
    h('div.small', 'Elles vous attendent dans les contrats de leur port, et parmi les opportunités.'),
    h('div.small.warn-text', 'S\'il en manque une ce jour-là, le gang reste et votre argent est perdu.'),
    fire('Lancer', false, () => false),
  ], 'Une fois par an. Les cargaisons sont à vous seul.');
}
async function askFree(app, x, price) {
  const { state } = app, me = state.companies[app.ui.activeCompany], until = date(state.t + FREE.days * 24, true), port = portName(x.port);
  const ok = await confirmBox(`Libérer ${port} ?`, h('div', [
    h('p', `Vous payez ${money(price)} à la police de ${port}, et vous promettez ${FREE.cargoes} cargaisons d'aide d'ici le ${until}, payées moins que leur coût.`),
    h('p', 'Toutes arrivées à temps, le gang part pour un an. Sinon il reste, et votre argent est perdu.'),
    h('p.small.muted', 'Public : la presse en parlera, et tout le monde perd ce port pour ses colis.'),
  ]), `Payer · ${money(price)}`);
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => startFree(state, app.ctx, rng, me.id, x.port)), { sound: 'pay' });
  if (r?.ok) toast(`${port} : ${FREE.cargoes} cargaisons d'aide à apporter avant le ${until}.`, { timeout: 5000 });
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
    x ? h('div', [h('b', `La première à refaire la preuve en ${MONTHS(REOPEN.days)} mois garde « ${R.name} ».`)])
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
  ]), `Payer · ${money(price)}`);
  if (!ok) return;
  const r = app.act(() => app.withRng((rng) => startReopen(state, rng, me.id, c.id, x.id, k.stake)), { sound: 'pay' });
  if (!r?.ok) return;
  k.duel = null;
  toast(`« ${R.name} » est rouvert jusqu'au ${until}.`, { timeout: 5000 });
}

// ---------- Les coups de la famille (sim/family.js, choix du propriétaire 2026-12-19) ----------
// Trois coups payés contre ce qui fait remonter la boussole morale, débloqués par l'exigence de la victoire (liste noire, ✮4 dans
// les quatre pays). Le conseil dit quand il se réunit : un coup acheté à contretemps ne servirait à rien.
export function familyLock(c) {
  const stars = DARK_FLAGS.filter((f) => starIn(c, f) >= 4).length;
  return c.blacklisted ? `Vous : sur la liste noire, ✮4 dans ${stars} pays.` : `Vous : pas encore sur la liste noire, ✮4 dans ${stars} pays.`;
}
const familyOpens = () => `Trois coups contre la boussole morale s'ouvrent sur la liste noire, avec ✮4 dans les ${DARK_FLAGS.length} pays.`;
const councilLine = (state) => (councilAhead(state)
  ? 'Le conseil maritime peut se réunir dans les six mois : ce coup servirait.'
  : !seatOf(state) && !seatOf(state, true) ? 'Personne ne peut siéger au conseil maritime pour l\'instant : ce coup ne servirait à rien.'
    : `Prochaine séance du conseil maritime : le ${date(Math.max(state.t, councilNextAt(state)), true)}, ou plus tôt en urgence si la boussole morale passe sous ${ORDER.low[0]}.`);
export function familyOrder(app, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany], ready = shadowReady(me), months = MONTHS(FAMILY.lasts);
  const until = (id) => { const u = me.family?.until?.[id] ?? 0; return u > state.t ? u : null; };
  const id = FAMILY_IDS.includes(app.ui.familyMove) && !familyCheck(state, me, app.ui.familyMove) ? app.ui.familyMove : null, M = id && FAMILY_MOVES[id];
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Quel coup'), list('famille', FAMILY_IDS.map((f) => line({ name: FAMILY_MOVES[f].name, sub: FAMILY_MOVES[f].text, on: f === id, price: FAMILY_MOVES[f].price, wide: true,
      why: until(f) ? `En cours jusqu'au ${date(until(f), true)}.` : ready ? familyCheck(state, me, f) : null, off: !ready, pick: () => { app.ui.familyMove = f; app.refresh(); } })))]),
    pays('Ce que vous payez', M ? [h('b', money(M.price)), ' ', h('span', 'annoncé à tous le jour même')] : 'Annoncé à tous le jour même.'),
    pays('Combien de temps', `${months} mois. Tous cessent si vous n'êtes plus de la famille dans un des quatre pays.`),
  ], [
    M ? h('div', [h('b', M.text)]) : h('div', [h('div.war-line', familyOpens()), ready ? h('b', 'Choisissez un coup.') : h('div.small.warn-text', familyLock(me))]),
    id === 'conseil' ? h('div.small', councilLine(state)) : null,
    fire(M ? `Lancer · ${money(M.price)}` : 'Lancer', !!M, async () => {
      if (!(await confirmBox(`${M.name} ?`, `${M.text} Pendant ${months} mois, annoncé à tous aujourd'hui ; il cesse si vous n'êtes plus de la famille dans un des quatre pays. Prix : ${money(M.price)}. Une fois par an.`, `${M.name} · ${money(M.price)}`))) return;
      app.act(() => buyFamily(state, me.id, id), { sound: 'pay' });
    }),
  ], 'Chaque coup une fois par an.');
}
/** Sur la page de la flotte fantôme (ui/victory.js) : ce qui les ouvre ou ce qui court. */
export function familyNote(state, c) {
  const on = FAMILY_IDS.filter((id) => (c.family?.until?.[id] ?? 0) > state.t);
  return h('div.family-moves', [
    h('h3', 'Les coups de la famille'),
    shadowReady(c) ? h('p.small.muted', 'Trois coups contre ce qui fait remonter la boussole morale, à acheter au QG stratégique.')
      : h('p.small.muted.lock-line', { title: FAMILY_IDS.map((id) => `${tr(FAMILY_MOVES[id].name)} · ${tr(money(FAMILY_MOVES[id].price))} : ${tr(FAMILY_MOVES[id].text)}`).join('\n') }, [h('span', '🔒'), ' ', h('span', familyOpens()), ' ', h('span', familyLock(c))]),
    ...on.map((id) => h('div.small.good', `${FAMILY_MOVES[id].name} : en cours jusqu'au ${date(c.family.until[id], true)}.`)),
  ]);
}
