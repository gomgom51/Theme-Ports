// La course sur « La plus respectée », « Compagnie légendaire » et « La flotte fantôme » (ui/victory.js roadList), dans le dessin de la page
// des rachats (ui/companylot.js) : votre quai en grand, ce que la route demande pendu dans l'image ; dessous, chaque concurrente dans son cadre,
// sur les mêmes colonnes. Ce qui manque est gris et se colore de bas en haut à mesure qu'on avance, avec son %.
// La légende se montre autrement (propriétaire, 2027-01-01) : un record n'existe qu'une fois. Chaque trophée est donc chez qui le tient, sur votre
// planche ou sur la sienne, et les libres dans la vitrine, avec où vous en êtes. Un clic sur une médaille ou un trophée ouvre sa carte sur place.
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
const about = (D, now = null) => tips([D.name, D.text, now, D.perk ? `Avantage : ${tr(D.perk)}` : null]);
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
const score = (n, of, what) => h('span.road-score', [h('b', `${n} / ${of}`), ' ', h('span', what)]);

// ---------- La plus respectée : les neuf hauts faits ----------
const medal = (id, f) => { const html = deedIcon(id, DEEDS[id].icon); return h('span.deed-medal', { class: f >= 1 ? 'on' : null, style: { '--f': `${Math.round(f * 100)}%` } }, [h('span.deed-ribbon'), h('span.deed-disc', { html }), f > 0 && f < 1 ? h('span.deed-disc.lit', { html }) : null]); };
const deedAt = (state, c, id) => { const won = hon(c).deeds[id], p = won ? null : DEEDS[id].progress(state, c); return { won, f: won ? 1 : p.impossible ? 0 : Math.max(0, Math.min(1, p.frac)), text: p?.text }; };
export const nearestDeed = (state, c) => DEED_IDS.map((id) => ({ id, ...deedAt(state, c, id) })).filter((x) => !x.won).sort((a, b) => b.f - a.f)[0]?.id ?? DEED_IDS[0];
// « Gagnés seulement » (propriétaire, 2027-01-01 : « a slide button (like a menu button, not a physical one) », « a ui toggle button situated under the
// image ») : toutes les médailles glissent vers la droite, celles qui manquent sortent de l'image, les gagnées restent ; un second clic les ramène. La page
// se redessine pendant ce temps : le mouvement reprend d'après l'heure du clic (--since).
const rack = { won: false, at: -1e9 }, SLIDE = 1500;
const since = () => (animationsOn() ? performance.now() - rack.at : 1e9);
const wonOnly = (app) => toggle('Gagnés seulement', rack.won, (on) => { rack.at = performance.now(); rack.won = on; app.refresh(); }, rack.won ? 'Montrer tous les hauts faits' : 'Montrer seulement les hauts faits gagnés');
// Son compte à rebours parti : les mois tenus et les opérations de la marine (sim/victory.js navyLeft), toujours visibles, même sous une alerte.
function held(state, c) {
  const of = VICTORY.repHoldDays / 30, m = Math.min(of, (state.t - c.repHold.since) / HOURS_PER_DAY / 30);
  return h('div.lot-lamps', [lamp(m >= of, `${Math.floor(m)} / ${of} mois tenus`), lamp(!navyLeft(c), `${navyWon(c)} / ${VICTORY.repNavy} opérations de la marine`, 'Une opération réussie le reste, même si le compte à rebours repart de zéro.')]);
}
export function respectRoad(app, mine, rivals, open, notes) {
  const { state } = app, c = mine?.c, at = (co, id) => deedAt(state, co, id), ids = c ? [...DEED_IDS].sort((a, b) => at(c, b).f - at(c, a).f) : DEED_IDS, n = ids.length, V = VICTORY;
  const won = c ? deedCount(c) : 0, some = won > 0 && won < n, t = since(), move = !some ? null : t < SLIDE ? (rack.won ? 'leave' : 'back') : rack.won ? 'gone' : null;
  const row = (co, big) => ids.map((id, i) => { const D = DEEDS[id], a = at(co, id); return cell(open, id, [a.won ? 'on' : null, big && !a.won ? 'far' : null].filter(Boolean).join(' ') || null, about(D, a.text), [medal(id, a.f), h('span.road-name', [big ? h('span', D.name) : null, h('b', a.won ? '✓' : pc(a.f))])], big ? { '--i': i } : null); });
  return [mine ? mineBox(mine, [quay(app, mine, 'reputation'), h('div.road-cols.road-hang', { class: move, style: { '--n': n, '--go': n - won, '--since': `${Math.round(Math.min(t, 1e5))}ms` } }, [h('i'), ...row(c, true)])], c.repHold ? held(state, c) : [
    levelOf(c) < V.repLevel ? lamp(false, `bureau de niveau ${V.repLevel + 1}`) : null, lamp(deedCount(c) >= V.repDeeds, `${deedCount(c)} / ${V.repDeeds} hauts faits`),
    lamp(c.reputation >= 100, `réputation ${Math.floor(c.reputation)} / 100`)], some ? wonOnly(app) : null, card(open, ids), notes) : null,
  ...rivals.map((x) => rivalBox(!x.c.repHold ? x : { ...x, extra: held(state, x.c) }, n, score(deedCount(x.c), V.repDeeds, 'hauts faits'), row(x.c, false)))];
}

// ---------- Compagnie légendaire : dix records, chacun chez qui le tient ----------
const cup = (html, f) => h('span.road-cup', { class: f >= 1 ? 'on' : null, style: { '--f': `${Math.round(f * 100)}%` } }, [h('i', { html }), f > 0 && f < 1 ? h('i.lit', { html }) : null]);
const record = (id) => honourSVG('record', id, { size: 64 });
const kept = (id) => RECORDS[id].binary; // une collection : au premier qui la complète, pour de bon
export const nearestRecord = (state, c) => RECORD_IDS.filter((id) => recordHolder(state, id)?.holder !== c.id).map((id) => ({ id, f: recordReach(state, id, c) })).sort((a, b) => b.f - a.f)[0]?.id ?? RECORD_IDS[0];
// Un trophée sur sa planche : f, ce qu'il en paraît en couleur ; sous son nom, son avantage (propriétaire, 2027-01-01 : « I would rather put under
// records their bonuses »), puis more : un record contesté, ou votre capsule.
const stand = (open, id, f, more, cls = null) => cell(open, id, [cls, recordWeight(id) > 1 ? 'two' : null].filter(Boolean).join(' '), about(RECORDS[id], kept(id) ? 'Au premier qui la complète, pour de bon.' : null),
  [h('span.road-top', [cup(record(id), f), recordWeight(id) > 1 ? h('em', { title: 'Ce record compte pour deux.' }, '×2') : null]), h('span.road-name', [h('span.road-of', RECORDS[id].name), perk(RECORDS[id]), ...more.filter(Boolean)])]);
const blank = () => h('span.road-cell.blank', [h('span.road-top', [h('i.road-empty')])]);
// Les cinq places d'une compagnie (davantage si elle en tient plus) ; ce qui reste vide : chez vous des places à remplir (la vitrine est juste
// dessous), chez une concurrente les records dont elle est le plus près, en gris, avec son %.
function shelfOf(state, c, open, note, chase = false) {
  const ids = recordsHeld(state, c.id), left = Math.max(0, VICTORY.legendRecords - legendCount(state, c));
  return [...ids.map((id) => stand(open, id, 1, note(id), 'on')),
    ...(chase ? RECORD_IDS.filter((id) => !ids.includes(id)).map((id) => ({ id, f: recordReach(state, id, c) })).sort((a, b) => b.f - a.f).slice(0, left).map(({ id, f }) => cell(open, id, null, about(RECORDS[id]), [h('span.road-top', [cup(record(id), f)]), h('span.road-name', [h('span.road-of', RECORDS[id].name), capsule(f, pc(f))])]))
      : Array.from({ length: left }, blank))];
}
export function legendRoad(app, mine, rivals, open, foot) {
  const { state } = app, me = mine?.c, V = VICTORY, free = RECORD_IDS.filter((id) => !recordHolder(state, id)).sort((a, b) => (me ? recordReach(state, b, me) - recordReach(state, a, me) : 0));
  const cols = (c) => Math.max(V.legendRecords, legendCount(state, c)), disputed = (c, id) => duelOf(state, id) || openProof(c, id);
  const yours = (id, text = (p) => p) => { if (!me) return null; const f = recordReach(state, id, me); return capsule(f, text(pc(f))); };
  const note = (c) => (id) => [disputed(c, id) ? h('b.neg', 'contesté') : null, c === me || kept(id) ? null : yours(id, (p) => `vous ${p}`)];
  const wide = free.length > 6 ? Math.ceil(free.length / 2) : free.length, rows = wide < free.length ? [free.slice(0, wide), free.slice(wide)] : [free]; // une planche jusqu'à six, sinon deux
  return [mine ? mineBox(mine, [quay(app, mine, 'legend'), h('div.road-cols.road-hang.road-shelf', { style: { '--n': cols(me) } }, [h('i'), ...shelfOf(state, me, open, note(me))])], [
    lamp(legendCount(state, me) >= V.legendRecords, `${legendCount(state, me)} / ${V.legendRecords} records`), lamp(me.stunts && stuntsDone(me) >= STUNTS.drawn, `${me.stunts ? stuntsDone(me) : 0} / ${STUNTS.drawn} exploits`)], null, card(open, recordsHeld(state, me.id)), stuntsBoard(app, me)) : null,
  h('div.road-case', [h('h3.records-head', foot.head(free.length)), ...rows.map((ids) => h('div.road-shelf', { style: { '--n': Math.max(4, wide) } }, ids.map((id) => stand(open, id, me ? recordReach(state, id, me) : 0, [yours(id)])))), card(open, free), foot.line]),
  ...rivals.map((x) => rivalBox(x, cols(x.c), score(legendCount(state, x.c), V.legendRecords, 'records'), shelfOf(state, x.c, open, note(x.c), true), 'road-shelf', card(open, recordsHeld(state, x.c.id))))];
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
