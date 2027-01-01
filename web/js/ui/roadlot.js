// La course sur « La plus respectée », « Compagnie légendaire » et « La flotte fantôme » (ui/victory.js roadList), dans le dessin de la page
// des rachats (ui/companylot.js) : votre quai en grand, ce que la route demande pendu dans l'image ; dessous, chaque concurrente dans son cadre,
// sur les mêmes colonnes. Ce qui manque est gris et se colore de bas en haut à mesure qu'on avance, avec son %.
// La légende : les dix trophées debout sur votre quai, chez vos concurrentes sur une planche. Un clic sur une médaille ou un trophée ouvre sa carte sur place.
import { DEEDS, DEED_IDS, RECORDS, RECORD_IDS, EVIL, EVIL_IDS, hon, deedCount, recordHolder, recordsHeld, recordWeight, legendCount, duelOf, openProof } from '../sim/honours.js';
import { VICTORY, roadPct, shadowLead, navyWon, navyLeft } from '../sim/victory.js';
import { nextStar, recordReach } from '../sim/closeness.js';
import { DARK_FLAGS } from '../sim/mafia.js';
import { vendettaOf } from '../sim/dark.js';
import { BLACKLIST } from '../sim/shadow.js';
import { STUNTS, stuntsDone } from '../sim/stunts.js';
import { ORDER, orderOf, orderMonth, restOf } from '../sim/order.js';
import { infamyTotal, levelOf } from '../sim/core.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { FLAGS } from '../data/ports.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { h, date, pctOf, tips } from './dom.js';
import { tr } from '../i18n.js';
import { logoBadge } from './logos.js';
import { leaderPortrait } from './leaders.js';
import { companyFigure } from './figures.js';
import { deedIcon, honourSVG } from './trophyart.js';
import { starSVG } from './mafiastar.js';
import { flagEl } from './flags.js';
import { listLine } from './dark.js';
import { quayView } from './quays.js';
import { quayStone } from './stuntart.js';
import { gangRoom, stillCompass } from './gangrooms.js';
import { animationsOn } from './motion.js';
import { lamp, boss, capsule } from './companylot.js';
import { toggle } from './choice.js';
import { stuntsBoard } from './stunts.js';

const pc = (f) => pctOf(roadPct(Math.min(f, 0.999)) / 100); // jamais 100 % tant que ce n'est pas gagné
const badge = (c, n) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, n) });
const plate = (c, rank, size, more) => h('div.lot-plate', [h('b.road-rank', `${rank}`), badge(c, size), h('b.nm', { 'data-no-tr': '' }, c.name), ...[more].flat()]);
const face = (c, n) => (c.ai?.leader ? leaderPortrait(c.ai.leader.id, n) : companyFigure(c, n));
const road = (x) => h('div.lot-road', [x.bar, h('b', pctOf(roadPct(x.p.frac) / 100))]);
// Une médaille, un trophée : au survol, son nom, ce qu'il faut faire, où l'on en est et son avantage ; un clic ouvre sa carte.
const perk = (D) => h('span.road-perk', tr(D.perk).replace(/ (?=[:%])/g, '\u00a0')); // « +30 % » ne se coupe pas
const about = (D, ...now) => tips([D.name, D.text, ...now, D.perk ? `Avantage : ${tr(D.perk)}` : null]);
const cell = (open, id, cls, title, kids, style = null) => h('button.road-cell', { type: 'button', style, class: [cls, open.id === id ? 'picked' : null].filter(Boolean).join(' ') || null, title, 'aria-expanded': `${open.id === id}`, onclick: () => open.set(id) }, kids);
const card = (open, ids) => (ids.includes(open.id) ? h('div.road-card', open.card(open.id)) : null);
// Votre cadre : l'image et ce qui y pend, votre nom, votre capitaine, votre barre, et ce qui manque (lamps) ou la phrase d'un compte à rebours.
const quay = (app, x, kind) => quayView(app, x.c, { key: `road-${kind}` }).cv;
const mineBox = (x, view, lamps, side, ...more) => h('div.lot.road', { style: { '--co': x.c.color } }, [
  h('div.lot-view', view), plate(x.c, x.rank, 26),
  h('div.lot-foot', [x.who || face(x.c, 46), h('div.road-main', [road(x), x.line ? h('div.small', x.line) : null, Array.isArray(lamps) ? (x.line ? null : h('div.lot-lamps', lamps.filter(Boolean))) : lamps]), side]), ...more]);
const rivalBox = (x, n, who, cells, shelf = null, ...more) => h('div.lot.road-row', { style: { '--co': x.c.color } }, [
  plate(x.c, x.rank, 20, [h('span.road-boss', { title: x.title }, x.c.human ? 'Joueur' : LEADER_ROSTER[x.c.ai?.leader?.id]?.name || boss(x.c)), road(x), who]),
  h('div.road-cols', { class: shelf, style: { '--n': n } }, [h('div.road-who', { title: x.title }, x.who || face(x.c, 46)), ...cells]),
  x.line ? h('div.lot-note', x.line) : null, x.extra ? h('div.road-extra', x.extra) : null, ...more]);
const scoreOf = (n, of, what) => h('span.road-score', [h('b', `${n} / ${of}`), ' ', h('span', what)]);

// ---------- La plus respectée : les neuf hauts faits ----------
const medal = (id, f) => { const html = deedIcon(id, DEEDS[id].icon); return h('span.deed-medal', { class: f >= 1 ? 'on' : null, style: { '--f': `${Math.round(f * 100)}%` } }, [h('span.deed-ribbon'), h('span.deed-disc', { html }), f > 0 && f < 1 ? h('span.deed-disc.lit', { html }) : null]); };
const deedAt = (state, c, id) => { const won = hon(c).deeds[id], p = won ? null : DEEDS[id].progress(state, c); return { won, f: won ? 1 : p.impossible ? 0 : Math.max(0, Math.min(1, p.frac)), text: p?.text }; };
export const nearestDeed = (state, c) => DEED_IDS.map((id) => ({ id, ...deedAt(state, c, id) })).filter((x) => !x.won).sort((a, b) => b.f - a.f)[0]?.id ?? DEED_IDS[0];
// « Gagnés seulement » (propriétaire, 2027-01-01 : « a slide button (like a menu button, not a physical one) », « a ui toggle button situated under the
// image ») : toutes les médailles glissent vers la droite, celles qui manquent sortent de l'image, les gagnées restent ; un second clic les ramène. La page
// se redessine pendant ce temps : le mouvement reprend d'après l'heure du clic (--since).
const racks = { reputation: { won: false, at: -1e9 }, legend: { won: false, at: -1e9 } }, SLIDE = 1500;
const wonOnly = (app, kind) => { const r = racks[kind]; return toggle('Gagnés seulement', r.won, (on) => { r.at = performance.now(); r.won = on; app.refresh(); }); };
function sliding(kind, won, n) { // la classe et les repères de la rangée : won gagnés sur n
  const r = racks[kind], t = animationsOn() ? performance.now() - r.at : 1e9, some = won > 0 && won < n;
  return { class: !some ? null : t < SLIDE ? (r.won ? 'leave' : 'back') : r.won ? 'gone' : null, style: { '--n': n, '--go': n - won, '--since': `${Math.round(Math.min(t, 1e5))}ms` } };
}
// Son compte à rebours parti : les mois tenus et les opérations de la marine (sim/victory.js navyLeft), toujours visibles, même sous une alerte.
function held(state, c) {
  const of = VICTORY.repHoldDays / 30, m = Math.min(of, (state.t - c.repHold.since) / HOURS_PER_DAY / 30);
  return h('div.lot-lamps', [lamp(m >= of, `${Math.floor(m)} / ${of} mois tenus`), lamp(!navyLeft(c), `${navyWon(c)} / ${VICTORY.repNavy} opérations de la marine`, 'Une opération réussie le reste, même si le compte à rebours repart de zéro.')]);
}
export function respectRoad(app, mine, rivals, open, notes) {
  const { state } = app, c = mine?.c, at = (co, id) => deedAt(state, co, id), ids = c ? [...DEED_IDS].sort((a, b) => at(c, b).f - at(c, a).f) : DEED_IDS, n = ids.length, V = VICTORY;
  const won = c ? deedCount(c) : 0;
  const row = (co, big) => ids.map((id, i) => { const D = DEEDS[id], a = at(co, id); return cell(open, id, [a.won ? 'on' : null, big && !a.won ? 'far' : null].filter(Boolean).join(' ') || null, about(D, a.text), [medal(id, a.f), h('span.road-name', [big ? h('span', D.name) : null, h('b', a.won ? '✓' : pc(a.f))])], big ? { '--i': i } : null); });
  return [mine ? mineBox(mine, [quay(app, mine, 'reputation'), h('div.road-cols.road-hang', sliding('reputation', won, n), [h('i'), ...row(c, true)])], c.repHold ? held(state, c) : [
    levelOf(c) < V.repLevel ? lamp(false, `bureau de niveau ${V.repLevel + 1}`) : null, lamp(deedCount(c) >= V.repDeeds, `${deedCount(c)} / ${V.repDeeds} hauts faits`),
    lamp(c.reputation >= 100, `réputation ${Math.floor(c.reputation)} / 100`)], won > 0 && won < n ? wonOnly(app, 'reputation') : null, card(open, ids), notes) : null,
  ...rivals.map((x) => rivalBox(!x.c.repHold ? x : { ...x, extra: held(state, x.c) }, n, scoreOf(deedCount(x.c), V.repDeeds, 'hauts faits'), row(x.c, false)))];
}

// ---------- Compagnie légendaire : les dix records ----------
// Comme « La plus respectée » (propriétaire, 2027-01-01 : « is the view similar to reputation is possible? (of course we wouldn't hang up trophees) ») :
// les dix trophées debout sur votre quai, dorés si vous les tenez, gris sinon, colorés de bas en haut à mesure que vous approchez ; le logo de qui tient
// un record que vous n'avez pas. Chaque concurrente dessous, sur les mêmes colonnes.
const cup = (html, f) => h('span.road-cup', { class: f >= 1 ? 'on' : null, style: { '--f': `${Math.round(f * 100)}%` } }, [h('i', { html }), f > 0 && f < 1 ? h('i.lit', { html }) : null]);
const kept = (id) => RECORDS[id].binary; // une collection : au premier qui la complète, pour de bon
export const nearestRecord = (state, c) => RECORD_IDS.filter((id) => recordHolder(state, id)?.holder !== c.id).map((id) => ({ id, f: recordReach(state, id, c) })).sort((a, b) => b.f - a.f)[0]?.id ?? RECORD_IDS[0];
// Un trophée : sous son nom, son avantage (« I would rather put under records their bonuses »), puis où en est la compagnie.
function trophy(state, c, id, open, big, i) {
  const D = RECORDS[id], by = state.companies[recordHolder(state, id)?.holder], mine = by === c, lost = by && !mine && kept(id), f = mine ? 1 : recordReach(state, id, c), two = recordWeight(id) > 1;
  const now = mine ? (duelOf(state, id) || openProof(c, id) ? h('b.neg', 'contesté') : h('b', '✓')) : lost ? h('b', 'pris') : big ? capsule(f, pc(f)) : h('b', pc(f));
  return cell(open, id, [mine ? 'on' : null, big && !mine ? 'far' : null].filter(Boolean).join(' ') || null, about(D, by && !mine ? `Tenu par ${by.name}.` : null, kept(id) ? 'Au premier qui la complète, pour de bon.' : null), [
    h('span.road-top', [cup(honourSVG('record', id, { size: 64 }), f), two ? h('em', { title: 'Ce record compte pour deux.' }, '×2') : null, big && by && !mine ? h('em.who', badge(by, 18)) : null]),
    h('span.road-name', [...(big ? [h('span.road-of', D.name), perk(D)] : []), now])], big ? { '--i': i } : null);
}
export function legendRoad(app, mine, rivals, open, foot) {
  const { state } = app, me = mine?.c, V = VICTORY, n = RECORD_IDS.length, reach = Object.fromEntries(RECORD_IDS.map((id) => [id, me ? recordReach(state, id, me) : 0])), ids = [...RECORD_IDS].sort((a, b) => reach[b] - reach[a]);
  const won = me ? recordsHeld(state, me.id).length : 0, row = (c, big) => ids.map((id, i) => trophy(state, c, id, open, big, i)), score = `${me ? legendCount(state, me) : 0} / ${V.legendRecords} records`;
  return [mine ? mineBox(mine, [h('div.road-sea', quayView(app, me, { key: 'road-legend', sea: 0.13 }).cv), h('div.road-quay.records-head', [quayStone(state), h('div.road-cols.road-hang.road-stand', sliding('legend', won, n), row(me, true))])], [
    lamp(legendCount(state, me) >= V.legendRecords, score, foot.rule), lamp(me.stunts && stuntsDone(me) >= STUNTS.drawn, `${me.stunts ? stuntsDone(me) : 0} / ${STUNTS.drawn} exploits`)], won > 0 && won < n ? wonOnly(app, 'legend') : null, card(open, ids), stuntsBoard(app, me), foot.notes) : null,
  ...rivals.map((x) => rivalBox(x, n, scoreOf(legendCount(state, x.c), V.legendRecords, 'records'), row(x.c, false), 'road-shelf'))];
}

// ---------- La flotte fantôme : les quatre patrons, l'infamie, le cap moral ----------
const LEFT = { parcel: (n) => (n > 1 ? `${n} colis` : '1 colis'), favour: (n) => (n > 1 ? `${n} services` : '1 service'), dark: (n) => (n > 1 ? `${n} affaires noires` : '1 affaire noire'), any: (n) => (n > 1 ? `${n} missions au choix` : '1 mission au choix') };
const toStar = ({ n, lv }) => (n > 1 ? `${n} missions pour ✮${lv + 1}` : `1 mission pour ✮${lv + 1}`);
export const nearestGang = (state, c) => DARK_FLAGS.map((f) => ({ f, ...nextStar(c, f) })).filter((x) => x.lv < 4).sort((a, b) => b.lv - a.lv || a.n - b.n)[0]?.f ?? DARK_FLAGS[0];
// Une arrière-salle (ui/gangrooms.js) : le patron du pays, l'étoile qu'il vous donne, et sur sa table ce que demande la suivante. Un clic ouvre ses gangs.
function roomCell(state, c, f, open, big) {
  const L = nextStar(c, f), { lv } = L, v = vendettaOf(state, c, L.port), kinds = lv >= 4 ? [] : Object.keys(LEFT).filter((k) => L.left[k] > 0).map((k) => ({ k, n: L.left[k] }));
  const kids = [h('span.room-view', [gangRoom(state, c.id, f, lv, { kinds, angry: !!v, small: !big }), h('span.room-star', { html: starSVG(lv, { edge: '#cdb8ff' }) }), big && kinds.length ? h('span.room-table', kinds.map(({ k, n }) => h('em', `×${n}`))) : null, big ? null : lv >= 4 ? h('b.room-left.on', '✓') : h('b.room-left', `${L.n} pour ✮${lv + 1}`)]),
    big ? h('span.room-plate', [h('span', [flagEl(f), ' ', h('b', FLAGS[f].name)]), lv >= 4 ? h('span.on', 'De la famille') : h('span', toStar(L)), v ? h('b.neg', `vendetta jusqu'au ${date(v.until, true)}`) : null]) : null];
  return h(big ? 'button.room' : 'span.room', { ...(big ? { type: 'button', 'aria-expanded': `${open.id === f}`, onclick: () => open.set(f) } : {}), class: big && open.id === f ? 'picked' : null, title: tips([FLAGS[f].name, ...kinds.map(({ k, n }) => LEFT[k](n))]) }, kids);
}
// L'avis de recherche : le portrait de qui dirige, son infamie, et le tampon de la liste noire.
const poster = (c, n, title = null) => h('div.wanted', { class: c.blacklisted ? 'listed' : null, title }, [h('b', infamyTotal(c) >= 1 ? 'Recherché' : 'Inconnu'), face(c, n), h('span', 'infamie'), capsule(infamyTotal(c) / BLACKLIST.infamy, c.blacklisted ? `${Math.floor(infamyTotal(c))}` : `${Math.floor(infamyTotal(c))} / ${BLACKLIST.infamy}`), c.blacklisted ? h('em', 'Liste noire') : null]);
const evilReach = (state, id, c) => (id === 'ennemi' && !c.blacklisted ? Math.min(0.99, infamyTotal(c) / BLACKLIST.infamy) : recordReach(state, id, c, EVIL));
// Les méfaits, en vitrine comme les records de la légende : son avantage, et où vous en êtes ; qui en tient un a son logo sur la planche.
function misdeeds(state, me, open, rule, line) {
  return h('div.road-case.road-evil', [h('h3.misdeeds-head', { title: rule }, 'Méfaits'), h('div.road-shelf', { style: { '--n': EVIL_IDS.length } }, EVIL_IDS.map((id) => {
    const by = state.companies[recordHolder(state, id, 'evil')?.holder], mine = by === me, f = mine ? 1 : me ? evilReach(state, id, me) : 0, html = honourSVG('evil', id, { size: 64 });
    return cell(open, id, mine ? 'on' : null, about(EVIL[id], by && !mine ? `Tenu par ${by.name}.` : null), [h('span.road-top', [cup(html, f), by ? h('em.who', badge(by, 18)) : null]), h('span.road-name', [h('span.road-of', EVIL[id].name), perk(EVIL[id]), mine ? h('b', '✓') : capsule(f, pc(f))])]);
  })), card(open, EVIL_IDS), line]);
}
export function shadowRoad(app, mine, rivals, open, evil, foot) {
  const { state } = app, c = mine?.c, V = VICTORY, v = Math.round(orderOf(state)), n = DARK_FLAGS.length, inf = (x) => Math.floor(x), secret = Math.floor(c?.secretInfamy || 0), lead = c && shadowLead(state, c);
  const who = c && poster(c, 62, tips([listLine(c), (c.infamy || 0) > 0 ? `Votre confiance et votre vertu ne pourront plus dépasser ${100 - Math.min(80, inf(c.infamy))}/100.` : 'Personne ne vous sait mêlé à une affaire noire.']));
  const fall = h('div.room-fall', { title: tips([lead ? `Votre traction sur le cap moral (${ORDER.pullMonths} mois) : ${lead.text}.` : null, foot.pull]) }, [h('span.room-dial', stillCompass(state, orderOf(state), orderMonth(state).from, restOf(state), V.shadowOrder)), h('span', 'Cap moral'), h('b', `${v} → ${V.shadowOrder}`)]);
  return [mine ? mineBox({ ...mine, who }, h('div.rooms', DARK_FLAGS.map((f) => roomCell(state, c, f, open, true))), h('div.room-state', [fall, h('div.small', c.blacklisted ? `Sur la liste noire depuis le ${date(c.blacklisted.t, true)}.` : listLine(c)),
    secret ? h('div.small.warn-text', `Dossier secret : il sort si la douane trouve une cargaison noire, ou de lui-même à ${BLACKLIST.infamy}.`) : null]), null, card(open, DARK_FLAGS), foot.notes) : null,
  ...rivals.map((x) => rivalBox({ ...x, who: poster(x.c, 40) }, n, null, DARK_FLAGS.map((f) => roomCell(state, x.c, f, open, false)))), misdeeds(state, c, evil, foot.rule, foot.line)];
}
