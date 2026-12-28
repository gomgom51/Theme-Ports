// QG stratégique (« War room » en anglais ; sim/warroom.js) : l'onglet du Bureau où l'on dérange le plan des autres, dans
// sa propre pièce : une grande table-écran tactique vue en biais (ui/wartable.js), où sont posés vos trois défenses d'un an (le coup
// qui vous vise s'y annonce en rouge), le dossier de chaque concurrent, puis pour le dossier choisi les cinq coups (quatre visent
// chacun un chemin de victoire, le cinquième son argent), la voie (officiel ou sous la table), les ressources payées (une, deux ou
// trois sortes : 1x, 1,5x, 2x), une associée, et ce que le coup fera, annoncé avant de payer (règle n° 1). Sous eux, « Pour votre
// propre victoire » : un outil par chemin (ui/owntools.js ; forcer une vente : ui/forcedsale.js).
// Les rachats et les créances sont au Classement de la médaille 🚩 (ui/rivals.js) ; les deux se renvoient l'un à l'autre.
// Dans les notifications importantes : ce qui vous vise (avec la preuve à refaire), vos coups en cours.
import * as W from '../sim/warroom.js';
import { rivalsOf, companyName, doubtLeft } from '../sim/core.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { VICTORY_INFO, legendFrozen, roadPct } from '../sim/victory.js';
import { RECORDS, duelOf } from '../sim/honours.js';
import { EMBARGOED } from '../data/sanctions.js';
import { h, money, date, pct, pctOf, dec, confirmBox, toast } from './dom.js';
import { justWarn } from './risk.js';
import { pixelRatio } from './scale.js';
import { ROOM, paintTable, tableUnits } from './wartable.js';
import { officeFile } from './officepx.js';
import { paintTridents, tridentSpots } from './wartridents.js';
import { sized } from './officeroom.js';
import { leaderPortrait } from './leaders.js';
import { companyFigure } from './figures.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { reducedMotion, MOTION } from './motion.js';
import { saleOrder, saleState, saleDialog, keepSaleList } from './forcedsale.js';
import { saleToAnswer } from '../sim/forcedsale.js';
import { regainLeft } from '../sim/mafia.js';
import { NAVY, navyOp, navyDone, navyName, navyCall } from '../sim/navy.js';
import { reopenAsk } from '../sim/reopen.js';
import { proofProgress } from '../sim/proofs.js';
import { ownRow, ownTips, navyOrder, reopenOrder, familyOrder, duelState } from './owntools.js';

const RIVALS = { panel: 'office', id: null, tab: 'concurrents' }; // l'onglet du QG stratégique (Bureau)
const mult = (level) => `${dec(W.WAR.mult[level] || 0, level === 2 ? 1 : 0)}x`; // 1x, 1,5x, 2x, comme le propriétaire l'écrit
const routeName = (route) => (route === 'official' ? 'officiel' : 'sous la table');
// Qui joue ce coup, quand on le sait : un nom, ou deux (une associée).
function whoOf(state, m) {
  const [a, b] = W.payersOf(m).map((id) => companyName(state, id));
  return b ? `${a} et ${b}` : a;
}
const flagName = (f) => EMBARGOED[f]?.name || f;

// ---------- Où en est un coup (pour l'attaquant comme pour la cible) ----------
function moveState(state, m) {
  const tg = state.companies[m.target], M = W.MOVES[m.move];
  if (m.move === 'vente') return saleState(state, m);
  if (m.move === 'rouvrir') return duelState(state, m);
  if (!m.level) return 'Arrêté net par sa défense.';
  if (m.move === 'contester') {
    const p = proofProgress(state, tg, m.record);
    return p ? `Enquête sur « ${RECORDS[m.record]?.name || m.record} » · preuve : ${p.text}.` : `Enquête sur « ${RECORDS[m.record]?.name || m.record} » levée.`;
  }
  if (m.move === 'doute' && m.route === 'official' && tg.rumor) return `Confiance −${m.points} ; encore ${doubtLeft(tg)} livraisons à l'heure pour la retrouver.`;
  if (m.move === 'doute') return tg.doubt?.t === m.t ? `${m.route === 'official' ? 'Confiance' : 'Vertu'} −${m.points} ; sa tenue à 100 attend son retour.` : `${m.route === 'official' ? 'Confiance' : 'Vertu'} −${m.points}.`;
  if (m.move === 'barrer') return `−${tg.voteMalus?.pts ?? 0} points au vote de sa prochaine offre, jusqu'au ${date(m.until, true)}.`;
  if (m.move === 'contact') {
    const left = (tg.contactDebt || []).filter((d) => d.id === m.id);
    if (!left.length) return 'Étoiles regagnées.';
    const n = Math.max(...left.map((d) => regainLeft(tg, d.flag, d.back))); // Infinity : l'étoile est tombée plus bas depuis
    const stars = left.map((d) => `✮${d.back} ${flagName(d.flag)}`).join(', ');
    return n === Infinity ? `Étoile à regagner : ${stars}.` : `Étoile à regagner : ${stars}. Missions qui restent : ${n}.`;
  }
  return `${money(m.dealt || 0)} perdus sur ≈ ${money(m.loss || 0)} · ${M.name.toLowerCase()} jusqu'au ${date(m.until, true)}.`;
}

// ---------- La pièce : la grande table vue en biais, son plateau un écran tactique vivant (ui/wartable.js) ----------
// La pièce (web/img/office/qg-*.webp, peinte d'avance comme celles du Bureau) est le fond du corps du panneau, et les copies du
// panneau (tiroir qui rentre, sas qui s'ouvre) la gardent. Sur l'écran de la table, un canevas repeint la carte du monde, les navires
// et le radar quinze fois par seconde ; animations coupées, une image fixe. Les papiers de l'onglet se posent sur le plateau,
// légèrement couchés (CSS), et le bord proche de la table les suit : `stage` coupe la pièce en deux tranches (le mur, les fauteuils et
// le bord d'en face ; notre bord, le sol et nos fauteuils) et allonge l'écran entre elles. La place qui reste dans un panneau haut
// montre plus de mur en haut et plus de sol en bas ; quand il en manque, la pièce défile avec ses papiers.
const FRAME = 66; // ms entre deux images de la table
const STAGE = { side: 17, gap: 9, rim: 14, up: 0.4, tilt: 20, eye: 1.4 }; // marge des papiers, écart avec le bord, ce qu'on voit toujours de notre côté (pixels du dessin) ; part de la place en trop donnée au mur ; tilt : l'inclinaison des papiers, comme dans style.css ; eye : la distance de l'œil, en part de leur hauteur (plus près : ils fuient plus fort, comme la table)
const sheet = (w, hgt) => Object.assign(document.createElement('canvas'), { width: w, height: hgt });
const table = { art: null, data: null, buf: null, live: null, o: null, edge: ROOM.edge, units: [], at: 0, last: 0, raf: 0 };
function paintLive(t) {
  table.art ||= sheet(ROOM.w, ROOM.h);
  const g = table.art.getContext('2d');
  if (!table.data) { table.data = g.createImageData(ROOM.w, ROOM.h); table.buf = new Uint32Array(table.data.data.buffer); }
  paintTable(table.buf, table.o.state.companies[table.o.me].homePort, table.units, t, table.edge);
  g.putImageData(table.data, 0, 0);
}
function showLive() {
  const g = table.live.getContext('2d'), { width, height } = table.live;
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, width, height); g.drawImage(table.art, 0, 0, ROOM.w, height / ROOM.k, 0, 0, width, height);
}
function step(now) {
  if (!table.live?.isConnected || reducedMotion()) { table.raf = 0; return; }
  table.raf = requestAnimationFrame(step);
  if (document.hidden || now - table.last < FRAME) return;
  table.last = now;
  if (now - table.at > 250) { table.at = now; table.units = tableUnits(table.o); }
  paintLive(now / 1000); showLive();
}
/** Les images de la pièce pour ce niveau de bureau (web/img/office/) ; T : vos tridents (ui/wartridents.js), qui dressent la console et son globe. */
const warFiles = (tier, shadow, T) => { const f = `qg-${tier + 1}${shadow ? 'b' : ''}`; return !T ? [f] : T.great ? [`${f}c`] : [`${f}c`, `${f}cg`]; };
/** La pièce, chargée d'avance : [la pièce, le globe], ou null tant qu'il en manque une. */
export function warArt(tier, shadow, T) { const all = warFiles(tier, shadow, T).map((f) => officeFile(f)); return all.every(Boolean) ? all : null; }
// Où tombe chaque chose, en pixels du dessin, pour un panneau de bw × bh et des papiers hauts de `papers` : k, la taille d'un pixel du
// dessin ; up, les lignes de mur en plus ; edge, la ligne où finit l'écran ; rows, la hauteur de la pièce.
function stage(bw, bh, papers) {
  const a = (STAGE.tilt * Math.PI) / 180, seen = (papers * Math.cos(a) * STAGE.eye) / (STAGE.eye + Math.sin(a)); // la hauteur des papiers couchés
  const k = Math.max(bw / ROOM.w, (seen + STAGE.gap) / (ROOM.h - ROOM.far)); // une table trop longue pour l'image : la pièce s'agrandit, ses côtés sortent
  const need = ROOM.far + Math.ceil(seen / k) + STAGE.gap, rows = Math.max(Math.ceil(bh / k), need + STAGE.rim), spare = rows - need - STAGE.rim;
  const floor = ROOM.end - ROOM.edge, up = Math.min(ROOM.up, Math.round(spare * STAGE.up)), edge = Math.max(need, rows - up - floor);
  return { k, up, edge, rows, eye: papers * STAGE.eye };
}
const rooms = new Map(); // pièces à la taille de l'écran, avec la table telle qu'on l'a vue la première fois
function roomArt(o, [img, globe], at, w, hgt) {
  const key = [o.tier, !!o.shadow, w, hgt, at.up, at.edge, o.tridents?.key].join(':');
  let a = rooms.get(key);
  if (a) return a;
  const p = sheet(ROOM.w, at.rows), g = p.getContext('2d'), cut = Math.min(at.edge, ROOM.edge - 6);
  g.drawImage(table.art, 0, at.up);
  g.drawImage(img, 0, ROOM.up - at.up, ROOM.w, at.up + cut, 0, 0, ROOM.w, at.up + cut);
  g.drawImage(img, 0, ROOM.up + ROOM.edge, ROOM.w, ROOM.end - ROOM.edge, 0, at.up + at.edge, ROOM.w, ROOM.end - ROOM.edge);
  if (o.tridents) paintTridents(g, at.up, o.tridents, globe);
  a = { still: sized(p, w, hgt), url: null };
  a.ready = new Promise((ok) => a.still.toBlob((b) => { a.url = b && URL.createObjectURL(b); ok(a); }, 'image/png'));
  rooms.set(key, a);
  if (rooms.size > 4) { const old = rooms.keys().next().value, dead = rooms.get(old); rooms.delete(old); if (dead.url) setTimeout(() => URL.revokeObjectURL(dead.url), 5000); }
  return a;
}
/** o : tier, shadow, tridents (ui/wartridents.js), state, ctx, me (votre compagnie), target (celle du dossier choisi). Renvoie { top, mount } comme officeRoom. */
export function warRoomBackdrop(o) {
  const top = h('div.war-room', { 'aria-hidden': 'true' });
  const mount = (body) => {
    const bw = body.clientWidth, tab = body.querySelector('.war-table'), art = warArt(o.tier, o.shadow, o.tridents);
    if (!bw || !tab?.lastElementChild) return;
    keepSaleList(body);
    tab.classList.toggle('narrow', bw < 860);
    const last = tab.lastElementChild, at = stage(bw, body.clientHeight, last.offsetTop + last.offsetHeight - tab.firstElementChild.offsetTop);
    const pr = pixelRatio(), wide = Math.round(at.k * ROOM.w * pr), W = ROOM.w * ROOM.k, w = Math.abs(wide - W) <= 6 ? W : wide, k = w / ROOM.w / pr, hgt = Math.round(at.rows * k * pr), left = Math.round((bw * pr - w) / 2) / pr;
    for (const [n, v] of [['x', bw / ROOM.w * STAGE.side], ['foot', (at.rows - at.up - at.edge + STAGE.gap) * k], ['rows', Math.abs(at.rows * k - body.clientHeight) < 3 * k ? body.clientHeight : at.rows * k], ['eye', at.eye]]) body.style.setProperty(`--war-${n}`, `${Math.round(v)}px`);
    if (!art) return; // la pièce charge : le panneau se redessine à son arrivée
    table.o = o; table.edge = at.edge; table.units = tableUnits(o); table.at = performance.now();
    paintLive(performance.now() / 1000);
    const a = roomArt(o, art, at, w, hgt), box = (y, rows) => ({ left: `${left}px`, top: `${y * k}px`, width: `${w / pr}px`, height: `${rows * k}px` });
    const hang = () => Object.assign(body.style, { backgroundImage: `url(${a.url})`, backgroundSize: `${w / pr}px ${hgt / pr}px`, backgroundPosition: `${left}px 0px`, backgroundRepeat: 'no-repeat', backgroundAttachment: 'local' });
    const view = h('div.war-view');
    top.replaceChildren(view);
    if (a.url) hang();
    else { // la première fois, le fond demande un instant : la pièce se peint tout de suite
      const first = sheet(w, hgt); first.getContext('2d').drawImage(a.still, 0, 0); Object.assign(first.style, box(0, at.rows)); view.append(first);
      a.ready.then(() => { if (!a.url || !body.isConnected) return; hang(); requestAnimationFrame(() => requestAnimationFrame(() => first.remove())); });
    }
    if (table.live?.height !== at.edge * ROOM.k) table.live = sheet(W, at.edge * ROOM.k);
    Object.assign(table.live.style, box(at.up, at.edge)); view.append(table.live); showLive();
    if (o.tridents) view.append(...tridentSpots(o.tridents, at.up, k, left));
    if (!table.raf) table.raf = requestAnimationFrame(step);
  };
  return { top, mount };
}

// ---------- L'onglet : les papiers sur la table ----------
const pathOf = (state, c) => W.bestPath(state, c);
function portraitOf(c, size) {
  return c.ai?.leader ? leaderPortrait(c.ai.leader.id, size) : companyFigure(c, size);
}
/** La cible : celle du dossier choisi, sinon le concurrent le plus près d'une victoire. */
export function warTarget(app) {
  const rivals = rivalsOf(app.state, app.ui.activeCompany);
  return rivals.find((c) => c.id === app.ui.warTarget) || [...rivals].sort((a, b) => pathOf(app.state, b).f - pathOf(app.state, a).f)[0] || null;
}
export function warRoomTab(app) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const rivals = rivalsOf(state, me.id);
  const tg = warTarget(app);
  const top = h('div.war-defs', W.DEFENCE_IDS.map((id) => defenceCard(app, me, id)));
  const files = h('div.war-files', [...rivals.map((c) => {
    const p = pathOf(state, c), on = c === tg, busy = W.movesBy(state, me.id).some((m) => m.target === c.id);
    return h('button.war-file', { type: 'button', class: on ? 'on' : null, 'aria-pressed': on ? 'true' : 'false', onclick: () => { app.ui.warTarget = c.id; app.refresh(); } }, [
      h('span.war-clip', { 'aria-hidden': 'true' }),
      portraitOf(c, 64),
      h('span.war-file-txt', [
        h('b', { 'data-no-tr': '' }, c.name),
        c.ai?.leader ? h('small', LEADER_ROSTER[c.ai.leader.id].name) : h('small', c.human ? 'joueur' : 'ordinateur'),
        p.kind ? h('small', [`${VICTORY_INFO[p.kind].icon} `, h('span', VICTORY_INFO[p.kind].name), h('span.war-pct', ` · ${pct(roadPct(p.f))}`)]) : null,
      ]),
      busy ? h('span.war-stamp', 'coup en cours') : null,
    ]);
  }),
    h('button.war-link', { type: 'button', title: 'Classement des compagnies, rachats et créances (médaille 🚩)', onclick: () => app.open('victory', 'domination', 'classement') }, [h('span', '🚩'), h('span', 'Classement · rachats')]),
  ]);
  return h('div.war-table', [top, rivals.length ? files : h('p.war-paper', 'Plus aucun concurrent en lice.'), tg ? warDesk(app, tg) : null]);
}
// Une défense : son papier sur la table, ce qu'elle fait, son prix ou sa date. Un coup qui vous vise s'annonce en rouge sur celle qui
// peut l'affaiblir : les avocats pour l'officiel, la sûreté pour ce qui vient sous la table.
const YOURS = { avocats: 'Vos avocats', presse: 'Votre service de presse', surete: 'Votre sûreté' };
const GUARD = { official: 'avocats', under: 'surete' };
function defenceCard(app, me, id) {
  const { state } = app, D = W.DEFENCES[id], on = W.defenceOn(state, me, id), why = W.defenceCheck(state, me.id, id), price = W.defencePrice(state, me.id);
  const hits = W.movesAgainst(state, me.id).filter((m) => GUARD[m.route] === id);
  // L'objet sur la table : là quand la défense est en place, dessiné par l'écran en traits de lumière tant qu'elle ne l'est pas.
  return h('div.war-guard', { class: on ? 'on' : null }, [h('img.war-guard-art', { src: `img/office/qg-${id}${on ? '' : '-0'}.webp`, alt: '', draggable: 'false' }), h('div.war-guard-paper', [
    ...hits.map((m) => h('div.war-against', { title: moveState(state, m) }, m.move === 'vente' ? [ // un navire qu'on vous prend : le bouton répond, tant que le préavis court
      h('b', [W.MOVES.vente.icon, ' ', h('span', { 'data-no-tr': '' }, whoOf(state, m)), ' ', h('span', `veut le ${m.shipName}`)]),
      saleToAnswer(state, m.id) ? h('button.btn.small', { type: 'button', onclick: () => saleDialog(app, m.id) }, `Répondre avant le ${date(m.until, true)}`) : h('span', 'il part, cales vides'),
    ] : m.move === 'rouvrir' ? [
      h('b', [W.MOVES.rouvrir.icon, ' ', h('span', { 'data-no-tr': '' }, whoOf(state, m)), ' ', h('span', `rouvre « ${RECORDS[m.record].name} »`)]),
      h('span', `la preuve à refaire avant le ${date(m.until, true)}`),
    ] : [
      h('b', [W.MOVES[m.move].icon, ' ', W.MOVES[m.move].name, ' contre vous']),
      h('span', m.known.includes(me.id) ? ['par ', h('span', { 'data-no-tr': '' }, whoOf(state, m)), ` · ${mult(m.level)}`] : `qui ? un informateur le dit · ${mult(m.level)}`),
    ])),
    h('div.war-guard-in', [
      h('div.war-guard-top', [h('b', YOURS[id]), on ? h('span.war-guard-ok', [h('i'), h('span', `jusqu'au ${date(me.defences[id], true)}`)])
        : h('button.btn.small', { type: 'button', disabled: !!why, title: why || null, onclick: async () => {
          if (!(await confirmBox(`${D.name} pour un an ?`, `${D.line} Jusqu'au ${date(state.t + W.WAR.defenceDays * HOURS_PER_DAY, true)}.`, `Payer · ${money(price)}`, { pay: true }))) return;
          const r = app.act(() => W.buyDefence(state, me.id, id), { sound: 'pay' });
          if (r?.ok) toast(`${D.name} : en place jusqu'au ${date(r.until, true)}.`, { timeout: 4000 });
        } }, `Un an · ${money(price)}`)]),
      h('span.war-guard-line', D.line),
    ]),
  ])]);
}

// ---------- Contre la cible choisie : les cinq cartes, les quatre outils de votre propre victoire (ui/owntools.js), puis la feuille d'ordre ----------
const picks = new Map(); // choix en cours par concurrent (coup, voie, ressources, associée, record) : gardés au redessin
function pickOf(state, me, c) {
  let k = picks.get(c.id);
  if (!k) picks.set(c.id, k = { move: W.MOVE_OF[W.bestPath(state, c).kind] || 'frapper', route: 'official', kinds: [], picks: {}, partner: null, record: null });
  const list = W.MOVES[k.move][k.route];
  k.kinds = k.kinds.filter((id) => list.includes(id) && !(k.partner != null && id === 'argent'));
  if (k.partner != null && !list.includes('argent')) k.partner = null;
  if (k.move === 'contester') { const ids = W.contestable(state, c); if (!ids.includes(k.record)) k.record = ids.find((id) => W.contestStops(state, c, id)) ?? ids[0] ?? null; } // d'abord un record dont l'enquête arrêterait le compte à rebours
  return k;
}
function warDesk(app, c) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const k = pickOf(state, me, c);
  const redraw = () => app.refresh();
  const mine = W.movesBy(state, me.id).filter((m) => m.target === c.id);
  const best = W.bestPath(state, c);
  const tool = app.ui.warTool ?? null; // l'outil choisi dans la seconde rangée : il tient d'un dossier à l'autre
  // Les cinq coups, en cartes : le chemin visé, où il en est, et pourquoi pas aujourd'hui.
  const cards = Object.keys(W.MOVES).filter((id) => !W.MOVES[id].serves).map((id) => {
    const M = W.MOVES[id], on = !tool && k.move === id, run = mine.find((m) => m.move === id), why = W.moveWhy(state, me.id, c.id, id);
    const aim = M.path ? [`${VICTORY_INFO[M.path].icon} `, h('span', VICTORY_INFO[M.path].name), h('span.war-pct', ` · ${pct(roadPct(W.pathFrac(state, c, M.path)))}`)] : 'Tous les chemins : son argent';
    // Un bouton-poussoir ivoire ; enfoncé, il s'allume de l'intérieur à la couleur du chemin visé (data-vic ; l'argent :
    // le vert du « plus riche »), choix du propriétaire 2026-12-21, avec le déclic d'une touche de magnétophone (play('press')).
    return h('button.war-card', { type: 'button', class: [on ? 'on' : '', M.path && M.path === best.kind ? 'aim' : ''].join(' ').trim() || null,
      'data-vic': M.path || 'riche', 'aria-pressed': on ? 'true' : 'false', title: why || M.line, onclick: () => { app.audio?.play('press'); app.ui.warTool = null; k.move = id; redraw(); } },
    [h('span.war-card-head', [h('span.war-card-ic', M.icon), h('b', M.name)]), h('small', aim), run ? h('small.war-why', `En cours · ${routeName(run.route)} · ${mult(run.level)}`) : why ? h('small.war-why', why) : null]);
  });
  // « Lancer », le même bouton-poussoir que les coups, seul dans son boîtier : sa lampe rouge s'allume quand le coup est prêt.
  // go() dit vrai quand la feuille repart de zéro ; les cartes déjà dessinées gardaient l'ancien choix, d'où le redessin.
  const fire = (text, ready, go) => h('div.war-cards.war-fire', [h('button.war-card.war-launch', { type: 'button', disabled: !ready, onclick: async (e) => {
    const b = e.currentTarget; app.audio?.play('press'); b.classList.add('on');
    try { if (await go()) { picks.delete(c.id); redraw(); } } finally { b.classList.remove('on'); }
  } }, [h('span.war-card-head', [h('span.war-card-ic'), h('b', text)])])]);
  const tips = { ...ownTips(state, me), vente: W.moveWhy(state, me.id, c.id, 'vente') || W.MOVES.vente.line, rouvrir: W.moveWhy(state, me.id, c.id, 'rouvrir') || W.MOVES.rouvrir.line };
  const rows = [h('div.war-cards', cards), ownRow(tool, tips, (id) => { app.audio?.play('press'); app.ui.warTool = id; redraw(); })];
  if (tool) return h('div.war-desk', [...rows, tool === 'vente' ? saleOrder(app, c, k, W.MOVES.vente.line, fire) : tool === 'rouvrir' ? reopenOrder(app, c, k, W.MOVES.rouvrir.line, fire) : tool === 'libere' ? navyOrder(app, fire) : familyOrder(app, fire)]);
  const M = W.MOVES[k.move], list = M[k.route];
  const routes = Object.keys(W.ROUTES).map((r) => h('button.war-chip', { type: 'button', class: k.route === r ? 'on' : null, 'aria-pressed': k.route === r ? 'true' : 'false',
    title: r === 'official' ? 'Public : votre nom dessus, payé en standing. Pas de fuite, pas un coup bas.'
      : `Une rumeur, sans votre nom ; ${pctOf(W.WAR.leak)} de fuite (vertu −${W.WAR.leakVirtue}, amende de la moitié de l'argent payé), sauf contre la liste noire.`,
    onclick: () => { k.route = r; redraw(); } }, W.ROUTES[r]));
  const price = W.warPrice(state, c.id);
  // Les ressources de ce coup par cette voie : cochées, avec leur choix (navire, honneur, ville) et leur coût.
  // Une associée (une compagnie de l'ordinateur) peut payer l'argent à votre place : la sorte « argent », sans votre argent.
  const others = list.includes('argent') ? rivalsOf(state, me.id).filter((o) => o.id !== c.id && !o.human) : [];
  const payer = others.length ? h('label.war-payer', [h('span', 'payé par'), h('select', { title: 'Une associée peut payer l\'argent à votre place.', onchange: (e) => {
    k.kinds = k.kinds.filter((x) => x !== 'argent').slice(0, 2);
    k.partner = e.target.value === '' ? null : Number(e.target.value);
    if (k.partner == null && !W.resWhy(state, me, 'argent', price)) k.kinds.push('argent');
    redraw();
  } }, [h('option', { value: '', selected: k.partner == null ? true : null }, 'vous'), ...others.map((o) => h('option', { value: String(o.id), selected: k.partner === o.id ? true : null }, o.name))])]) : null;
  const res = list.map((id) => {
    const R = W.RES[id], on = k.kinds.includes(id), byPartner = k.partner != null && id === 'argent';
    const why = byPartner ? null : W.resWhy(state, me, id, price);
    const ch = W.resChoices(state, me, id);
    const pick = ch?.length ? (ch.some((o) => o.v === k.picks[id]) ? k.picks[id] : ch[0].v) : null;
    const sel = ch?.length > 1 && on ? h('select.war-pick', { onchange: (e) => { const o = ch[e.target.selectedIndex]; k.picks[id] = o.v; redraw(); } },
      ch.map((o) => h('option', { selected: o.v === pick ? true : null }, o.label))) : null;
    return h('div.war-res', [
      h('button.war-chip', { type: 'button', class: on || byPartner ? 'on' : null, disabled: !!why, 'aria-pressed': on || byPartner ? 'true' : 'false', title: why || null,
        onclick: () => { if (byPartner) k.partner = null; else if (on) k.kinds = k.kinds.filter((x) => x !== id); else if (k.kinds.length + (k.partner != null ? 1 : 0) < 3) k.kinds.push(id); redraw(); } },
      [h('span', R.icon), h('span', R.name)]),
      sel, h('span.small', { class: why ? 'muted' : null }, why || W.resCost(state, me, id, price, pick, !!sel)), id === 'argent' ? payer : null,
    ]);
  });
  const plan = { target: c.id, move: k.move, route: k.route, kinds: [...k.kinds], picks: { ...k.picks }, partner: k.partner, record: k.record };
  for (const id of plan.kinds) { const ch = W.resChoices(state, me, id); if (ch?.length && !ch.some((o) => o.v === plan.picks[id])) plan.picks[id] = ch[0].v; }
  const f = W.warForecast(state, me.id, plan);
  const why = W.warCheck(state, me.id, plan), run = mine.find((m) => m.move === k.move);
  const ladder = [1, 2, 3].map((n) => h('span.war-chip.war-lvl', { class: f.level === n ? 'on' : null }, [h('b', mult(n)), h('small', ['1 sorte', '2 sortes', '3 sortes'][n - 1])]));
  const records = k.move === 'contester' && W.contestable(state, c).length > 1 ? h('select.war-record', { onchange: (e) => { k.record = W.contestable(state, c)[e.target.selectedIndex]; redraw(); } },
    W.contestable(state, c).map((id) => h('option', { selected: id === k.record ? true : null }, RECORDS[id].name))) : null;
  const risk = k.route === 'official' ? `Public : ${c.name} saura que c'est vous.`
    : f.clean ? 'Liste noire : pas de fuite, pas un coup bas.'
    : `${pctOf(f.leak)} de fuite : vertu −${W.WAR.leakVirtue}${f.fine ? `, amende de ${money(f.fine)}` : ''}, et ${c.name} saura.`;
  return h('div.war-desk', [
    ...rows,
    h('div.war-order', [
      h('div.war-plan', [
        h('div.war-row', [h('span.war-lbl', 'Par quelle voie'), h('div.war-chips', [...routes, h('span.war-risk', risk)])]),
        h('div.war-row', [h('span.war-lbl', 'Ce que vous payez'), h('div.war-res-list', res)]),
        h('div.war-row', [h('span.war-lbl', 'Force du coup'), h('div.war-chips', [...ladder, f.shield ? h('span.war-risk.warn-text', `Sa défense « ${W.DEFENCES[f.shield].name} » : un cran de moins.`) : null])]),
      ]),
      // Ce que le coup fera (ou fait déjà), et le bouton : toujours à droite, sans avoir à défiler.
      h('div.war-go', [
        run ? h('div', [h('b', 'En cours'), ' · ', h('span', moveState(state, run))])
          : h('div', [f.n ? null : h('div.war-line', M.line), records, h('b', W.effectText(state, f, k.move, c))]),
        ...(run?.hits || []).filter((x) => x.v).map((x) => h('div.small', [h('span.muted', date(x.t, true)), ' · ', h('span', x.text)])),
        why && (f.n || run) ? h('div.small', { class: run ? 'muted' : 'warn-text' }, why) : null,
        fire(f.cash ? `Lancer · ${money(f.cash)}` : 'Lancer', !why && !!f.level, () => launch(app, c, plan, f)),
      ]),
      h('div.small.muted.war-foot', 'Un coup par levier, un même coup tous les six mois.'),
    ]),
  ]);
}
async function launch(app, c, plan, f) {
  const { state } = app, me = state.companies[app.ui.activeCompany], M = W.MOVES[plan.move];
  const costs = plan.kinds.map((id) => W.resCost(state, me, id, f.price, plan.picks[id]));
  if (plan.partner != null) costs.push(`${companyName(state, plan.partner)} paie ${money(f.price)}`);
  const ok = await confirmBox(`« ${M.name} » contre ${c.name} ?`, h('div', [
    h('p', W.effectText(state, f, plan.move, c)),
    h('p', `Vous payez : ${costs.join(' ; ')}.`),
    h('p.small.muted', plan.route === 'official' ? `Public : ${c.name} saura que c'est vous, et la presse en parlera.` : `${c.name} entendra une rumeur, sans votre nom, avec ce qui la frappe.`),
    f.clean ? null : justWarn(me), // un coup sous la table hors liste noire est un coup bas
  ]), f.cash ? `Lancer · ${money(f.cash)}` : 'Lancer', { dark: plan.route === 'under', pay: f.cash > 0 });
  if (!ok) return false;
  const r = app.act(() => app.withRng((rng) => W.launchWar(state, rng, me.id, plan)), { sound: 'pay' });
  if (r?.ok) toast(`« ${M.name} » est lancé contre ${c.name}.`, { timeout: 4000 });
  return !!r?.ok;
}

// ---------- Notifications importantes ----------
export function warAlerts(state, cid, add) {
  for (const m of W.movesAgainst(state, cid)) {
    // Un navire qu'on vous prend de force : le dernier jour pour le garder, et le bouton pour répondre (ui/forcedsale.js).
    if (m.move === 'vente') {
      const by = companyName(state, m.by);
      if (m.leaving) add('watch', '🚢', `${by} vous prend le ${m.shipName} : il ne prend plus rien, et part avec son équipage dès qu'il est au port, cales vides. Vous toucherez ${money(m.half)}.`, { ship: m.ship }, [m.shipName, `part chez ${by}, cales vides`]);
      else add('urgent', '🚢', `${by} force la vente du ${m.shipName} : jusqu'au ${date(m.until, true)}, vous pouvez le garder en payant ${money(m.value)} à son équipage. Sinon il part, et vous touchez ${money(m.half)}.`, { sale: m.id }, [m.shipName, `vente forcée · réponse avant le ${date(m.until, true)}`]);
      continue;
    }
    // Un record rouvert : ce qu'il faut faire, où en sont les deux compagnies, et la date.
    if (m.move === 'rouvrir') {
      const R = RECORDS[m.record].name, by = companyName(state, m.by);
      add(legendFrozen(state, state.companies[cid]) ? 'urgent' : 'watch', W.MOVES.rouvrir.icon, `${by} a rouvert votre record « ${R} ». Refaites la preuve avant elle : ${reopenAsk(state, m.record, 'holder', true).text}. ${duelState(state, m)}`, RIVALS, [`${R} · ${by}`, `record rouvert · preuve avant le ${date(m.until, true)}`]);
      continue;
    }
    const M = W.MOVES[m.move], who = m.known.includes(cid) ? whoOf(state, m) : null;
    const freeze = m.move === 'contact' || (m.move === 'contester' && legendFrozen(state, state.companies[cid])) || (m.move === 'doute' && state.companies[cid].doubt?.t === m.t);
    add(freeze ? 'urgent' : 'watch', M.icon, `${who ? `${who} : « ${M.name} » contre vous.` : `Rumeur : « ${M.name} » contre vous (un informateur peut dire qui).`} ${moveState(state, m)}`, RIVALS,
      [who || 'Rumeur', `${M.name.toLowerCase()} · ${moveState(state, m)}`]);
  }
  for (const m of W.movesBy(state, cid)) {
    const M = W.MOVES[m.move], tg = companyName(state, m.target);
    add('info', M.icon, `Votre coup « ${M.name} » contre ${tg} : ${moveState(state, m)}`, RIVALS, [`${M.name} · ${tg}`, moveState(state, m)]);
  }
  // La marine (sim/navy.js) : son appel, avec sa date ; puis ce qui manque encore à l'opération, en orange le dernier mois.
  const call = navyCall(state, cid), op = navyOp(state, cid);
  if (call) add('watch', '🚷', `La marine demande votre aide jusqu'au ${date(call.until, true)} : ${NAVY.cargoes} cargaisons à porter au fret d'habitude, contre des pirates ou un gang au choix, et ${NAVY.order} points de cap moral. Refuser ne coûte rien.`, { warTool: 'libere' }, ['La marine', `demande votre aide · réponse avant le ${date(call.until, true)}`]);
  if (op) {
    const n = navyDone(op), day = date(op.until, true), soon = op.until - state.t < (NAVY.days / 2) * HOURS_PER_DAY;
    add(soon ? 'watch' : 'info', '🚷', op.price ? `Opération de la marine (${navyName(op)}), cargaisons arrivées : ${n} sur ${op.cargoes.length}. S'il en manque une le ${day}, rien ne change là-bas et vos ${money(op.price)} sont perdus.`
      : `Opération de la marine (${navyName(op)}), cargaisons arrivées : ${n} sur ${op.cargoes.length}. S'il en manque une le ${day}, rien ne change là-bas.`, { warTool: 'libere' }, [`${navyName(op)} · ${n} sur ${op.cargoes.length}`, `à livrer avant le ${day}`]);
  }
}
// Ce que l'informateur dit des coups contre vous (ui/plots.js showIntel).
export const intelRow = (state, m) => h('div.row', [h('span.grow', [W.MOVES[m.move].icon, ' ', h('span', `« ${W.MOVES[m.move].name} » contre vous, ${routeName(m.route)}. Derrière : ${whoOf(state, m)}.`)])]);
// Sur la carte d'un honneur (ui/victory.js) : mis en gage (son avantage coupé jusqu'à une date), ou un record de la
// compagnie sous enquête (la preuve, où elle en est).
export function honourWarLine(state, c, kind, id) {
  const until = W.pawnedUntil(c, kind, id);
  const pawn = until != null && until > state.t ? h('div.small.warn-text', `En gage (QG stratégique) jusqu'au ${date(until, true)} : avantage coupé, il compte toujours.`) : null;
  const m = kind === 'record' ? duelOf(state, id) : null; // un record rouvert, ou laissé en gage contre lui (sim/reopen.js)
  if (m) return [pawn, h('div.small.warn-text', m.stake === id ? `En gage pour « ${RECORDS[m.record].name} » jusqu'au ${date(m.until, true)} : il ne compte pas d'ici là, et vous le perdez si ${companyName(state, m.target)} refait la preuve la première.` : `Rouvert par ${companyName(state, m.by)}, il ne compte pas d'ici là. ${duelState(state, m)}`)];
  const k = kind === 'record' ? c.contests?.[id] : null;
  const p = k && !k.done ? proofProgress(state, c, id, k) : null;
  const inquiry = p ? h('div.small.warn-text', legendFrozen(state, c) ? `Enquête de ${companyName(state, k.by)} : votre compte à rebours attend la preuve · ${p.text}.` : `Enquête de ${companyName(state, k.by)}, sans effet sur votre compte à rebours · preuve : ${p.text}.`)
    : k?.done ? h('div.small.good', 'Preuve faite : ce record ne peut plus être contesté tant que vous le tenez.') : null;
  return [pawn, inquiry];
}

// Entrer au QG depuis un autre onglet du Bureau (choix du propriétaire, 2026-12-21 : pas quand on l'ouvre directement) :
// la porte du sas se déverrouille avec un souffle (sons/qg-sas.mp3), ses deux battants s'écartent sur la pièce du Bureau
// coupée en deux, la pièce du QG approche du fond de la pénombre, puis les papiers se posent sur l'écran. Rien quand les
// animations sont coupées. Renvoie false pour laisser main.js faire le balayage ordinaire.
export function warEnter(app, panel, oldBody, body, oldScroll = 0) {
  if (reducedMotion() || !oldBody || !body.isConnected) return false;
  const top = body.offsetTop, hgt = body.offsetHeight, w = panel.clientWidth;
  oldBody.getAnimations().forEach((a) => a.cancel());
  const at = { position: 'absolute', left: '0', right: '0', top: `${top}px`, height: `${hgt}px`, pointerEvents: 'none' };
  // Les deux battants : le Bureau d'hier, coupé au milieu (le battant droit est une copie, ses dessins recopiés).
  const right = oldBody.cloneNode(true);
  oldBody.querySelectorAll('canvas').forEach((cv, i) => { const to = right.querySelectorAll('canvas')[i]; try { to?.getContext('2d')?.drawImage(cv, 0, 0); } catch { /* rien */ } });
  for (const [el, clip] of [[oldBody, 'inset(0 50% 0 0)'], [right, 'inset(0 0 0 50%)']]) {
    Object.assign(el.style, at, { zIndex: '3', clipPath: clip });
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
  }
  const wall = h('div.war-wall', { 'aria-hidden': 'true' });
  Object.assign(wall.style, at, { zIndex: '0' });
  panel.append(wall, oldBody, right);
  oldBody.scrollTop = oldScroll; right.scrollTop = oldScroll;
  body.style.position = 'relative'; body.style.zIndex = '1';
  app.audio?.play('airlock');
  const T = MOTION.warRoom, slide = 'cubic-bezier(.6,0,.25,1)';
  // Le déverrouillage (un petit à-coup), puis les battants s'écartent.
  const door = (dir) => [
    { transform: 'translateX(0)', offset: 0 }, { transform: `translateX(${dir * 3}px)`, offset: 0.06 }, { transform: 'translateX(0)', offset: 0.12, easing: slide },
    { transform: `translateX(${dir * (w / 2 + 12)}px)`, offset: 0.55 }, { transform: `translateX(${dir * (w / 2 + 12)}px)`, offset: 1 },
  ];
  oldBody.animate(door(-1), { duration: T, fill: 'forwards' });
  right.animate(door(1), { duration: T, fill: 'forwards' });
  // La pièce approche : du fond de la pénombre à sa place.
  const run = body.animate([
    { transform: 'scale(0.9)', filter: 'brightness(0.45)', transformOrigin: '50% 40%', offset: 0 },
    { transform: 'scale(0.9)', filter: 'brightness(0.45)', transformOrigin: '50% 40%', offset: 0.12, easing: 'cubic-bezier(.4,0,.2,1)' },
    { transform: 'scale(1)', filter: 'brightness(1)', transformOrigin: '50% 40%', offset: 0.85 },
    { transform: 'scale(1)', filter: 'brightness(1)', transformOrigin: '50% 40%', offset: 1 },
  ], { duration: T });
  // Les papiers se posent sur la table, l'un après l'autre.
  [...(body.querySelector('.war-table')?.children || [])].forEach((el, i) => el.animate([
    { opacity: 0, transform: 'translateY(-16px) scale(1.03)' }, { opacity: 1, transform: 'none' },
  ], { duration: 240, delay: T * 0.72 + i * 70, easing: 'ease-out', fill: 'backwards' }));
  const end = () => { oldBody.remove(); right.remove(); wall.remove(); body.style.position = ''; body.style.zIndex = ''; };
  run.finished.catch(() => {}).then(end);
  return true;
}
