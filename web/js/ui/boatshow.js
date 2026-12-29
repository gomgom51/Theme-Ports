// Le défilé du salon naval à l'écran (sim/boatshow.js) : la fenêtre des inscriptions, la carte de la colonne des
// opportunités, la ligne des notifications importantes, et les résultats dans la fenêtre du salon naval (ui/tech.js).
// Les ancres notent l'allure d'un navire (pas l'étoile d'or, qui est la réputation) : dessins web/img/salon/
// (tools/icons/salon.mjs), pleine, vide, et celle du coup de cœur du jury.
import { SHIP_TYPES } from '../data/ships.js';
import { SHOW, showOf, showOpen, entriesOf, showAnchors, afterRepair, reachT, canEnter, enterShow, leaveShow, fireshipOdds, fireshipStar, fireshipWhy, sendFireship } from '../sim/boatshow.js';
import { ORDER } from '../sim/order.js';
import { HONOURS, DEEDS, hon } from '../sim/honours.js';
import { shipsOf, portName } from '../sim/core.js';
import { defectName } from '../sim/defects.js';
import { h, dialog, confirmBox, money, numMax1, payText } from './dom.js';
import { but, factIcon, sign } from './tile.js';
import { artForShip } from './shipart.js';
import { logoBadge } from './logos.js';
import { deedIcon } from './trophyart.js';
import { tr } from '../i18n.js';

const D = 24;
// Ce qu'une compagnie peut gagner en un salon (coup de cœur du jury compris).
const best = () => numMax1(SHOW.max * SHOW.virtueMax + SHOW.prize + SHOW.fav.virtue);
// Ce qui a pesé pour le coup de cœur (sim/boatshow.js favReasons), dit après coup.
const FAV_WHY = { crew: 'un équipage aguerri', care: 'un équipage soigneux', home: 'un enfant du pays' };
const favWhy = (ids) => (ids?.length ? ids.map((id) => FAV_WHY[id]).join(', ') : 'le jury a simplement craqué');

// Cinq ancres, les manquantes éteintes ; celle du coup de cœur à part, après les cinq (lue sinon « 4 sur 6 ») ;
// refusé en toutes lettres.
export function anchorRow(n, refused = false, fav = false) {
  if (refused) return h('span.bs-anc.no', 'refusé');
  const own = fav ? n - 1 : n;
  const pic = (k, cls = '') => h('img', { src: `img/salon/${k}.svg`, alt: '', class: cls, draggable: 'false' });
  return h('span.bs-anc', { title: fav ? `${n} ⚓, dont le coup de cœur du jury` : `${n} ⚓ sur 5` }, [
    ...Array.from({ length: own }, () => pic('ancre')), ...Array.from({ length: Math.max(0, 5 - own) }, () => pic('ancre-vide')), fav ? pic('ancre-favori', 'fav') : null,
  ]);
}
// Le détail d'une note, au survol : allure, âge, électrique.
const vtext = (v) => `💚 +${numMax1(v)}`;
// L'ancre dessinée des notes (web/img/salon/), dans le texte aussi : le ⚓ de la police d'icônes est l'ancre « à quai ».
// pips(texte) : traduit d'un tenant (i18n.tr), puis chaque ⚓ remplacé par l'ancre argent ; favPip : celle du coup de cœur.
const pip = (k = 'ancre') => h('img.bs-pip', { src: `img/salon/${k}.svg`, alt: '', draggable: 'false' });
const favPip = () => pip('ancre-favori');
const pips = (s) => h('span', { 'data-no-tr': '' }, tr(s).split('⚓').flatMap((part, i) => (i ? [pip(), part] : [part])));

// Une ligne par navire : son portrait, sa note, ce que voit le jury, s'il peut y être, la vertu, le bouton.
// Une ligne par navire : son portrait, ce que la foule verra de sa coque et de son pont, une remise en état possible au
// port du salon, s'il peut y être, le bouton. Pas de note avant le jour dit (choix du propriétaire, 2026-12-19 : « no
// anchors preview … you don't know what to expect, because it's a contest ») ; seul le refus certain est dit (règle 4).
function shipRow(app, S, ship, mine, redraw) {
  const { state } = app, cid = app.ui.activeCompany;
  const r = showAnchors(state, ship), at = reachT(state, app.ctx, ship, S.port), why = canEnter(state, ship);
  const inTime = at != null && at <= S.t, on = mine.includes(ship.id);
  const tags = r.seen.length ? r.seen.map((e) => h('span.bs-tag', { class: e.s || e.id === 'rouille_vue' ? 'bad' : '' }, defectName(e))) : [h('span.bs-tag.ok', 'Coque et pont impeccables')];
  if (r.refused) tags.unshift(h('span.bs-tag.no', 'Le jury le refusera'));
  // Une remise en état au port du salon (coque et pont seulement), au prix du chantier, si elle l'embellit.
  const after = afterRepair(state, ship, S.port);
  const fix = after && after.r.anchors > r.anchors ? h('div.bs-fix', `🔧 Remis en état à ${portName(S.port)} avant le défilé : ${after.q.warranty ? 'gratuit (garantie)' : money(after.q.cost)} · ${Math.max(1, Math.ceil(after.q.hours / D))} j`) : null;
  const eta = at == null ? h('span.bad', 'ne peut pas y aller') : !inTime ? h('span.bad', `trop loin : ${Math.ceil((at - state.t) / D)} j`)
    : h('span', [ship.status === 'port' && ship.port === S.port ? 'à quai ici ' : `à quai dans ${Math.max(1, Math.ceil((at - state.t) / D))} j `, h('span.good', '✓')]);
  const full = !on && mine.length >= SHOW.max;
  const btn = why ? h('span.muted.small', why)
    : on ? h('button.btn.primary.small', { title: 'Retirer ce navire du défilé', onclick: () => { app.act(() => leaveShow(state, cid, ship.id)); redraw(); } }, 'Inscrit ✓')
      : h('button.btn.ghost.small', { disabled: full, onclick: () => { app.act(() => enterShow(state, cid, ship.id)); redraw(); } }, full ? 'Complet' : 'Inscrire');
  const age = Math.floor(r.age);
  return h('div.bs-row', { class: on ? 'on' : !inTime || r.refused ? 'off' : '' }, [
    h('span.bs-art', { html: artForShip(state, ship, { sky: false, slot: 'thumb' }) }),
    h('div', [h('div.bs-name', { 'data-no-tr': '' }, ship.name), h('div.bs-type', `${SHIP_TYPES[ship.type].name} · ${age} an${age > 1 ? 's' : ''}${r.electric ? ' · ⚡' : ''}`)]),
    h('div', [h('div.bs-tags', tags), fix]),
    h('div.bs-eta', eta),
    btn,
  ]);
}

// Le brûlot (sim/boatshow.js SHOW.fireship), sous la fenêtre des inscriptions, pour une compagnie à ✮2 ou plus dans un
// gang seulement : ce qu'il fait, les chances d'être pris et ce que cela coûte, avant de payer (règle n° 1).
function fireBlock(app, S, redraw) {
  const { state } = app, cid = app.ui.activeCompany, F = SHOW.fireship;
  const mine = S.fireship?.cid === cid;
  if (!mine && fireshipStar(state.companies[cid]) < F.star) return null;
  const pct = Math.round((mine ? S.fireship.odds : fireshipOdds(state)) * 100), fine = Math.round((F.price * F.fine) / 1e4) * 1e4;
  const caught = `Pris (${pct} %, selon le cap moral) : la parade a lieu, votre nom au journal, vertu −${F.virtue}, amende de ${money(fine)}.`;
  if (mine) return h('div.bs-fire', [h('div.bs-fire-text', [h('b', '🧨 Votre sabotage est prêt'), h('div', 'Le 1er janvier, les vainqueurs resteront à quai.'), h('div.small', caught)])]);
  const why = fireshipWhy(state, cid);
  const send = async () => {
    if (!(await confirmBox('Saboter l\'écluse ?', `${money(F.price)} tout de suite. ${caught}`, `Saboter · ${money(F.price)}`, { dark: true }))) return;
    app.act(() => sendFireship(state, cid), { sound: 'pay' });
    redraw();
  };
  return h('div.bs-fire', [
    h('div.bs-fire-text', [
      h('b', '🧨 Saboter l\'écluse'),
      h('div', `Le jour dit, l'écluse ne s'ouvre plus : le jury note, mais les vainqueurs restent à quai, sans parade ni vertu du salon (la confiance du Pavillon leur reste). Le cap moral recule de ${-ORDER.moves.fireship}.`),
      h('div.small', caught),
    ]),
    why ? h('span.small', why) : h('button.btn.pay.small', { onclick: send }, payText(`Saboter l'écluse · ${money(F.price)}`)),
  ]);
}

// La fenêtre des inscriptions (carte des opportunités, notification, salon naval).
export function boatShowDialog(app) {
  const { state } = app, cid = app.ui.activeCompany, S = showOf(state);
  if (!S || !showOpen(state)) return null;
  const me = state.companies[cid];
  const wrap = h('div.bs');
  const redraw = () => {
    const mine = entriesOf(state, cid);
    const ships = shipsOf(state, cid).map((s) => ({ s, r: showAnchors(state, s), at: reachT(state, app.ctx, s, S.port) }))
      .sort((a, b) => (mine.includes(b.s.id) - mine.includes(a.s.id)) || ((a.at != null && a.at <= S.t ? 0 : 1) - (b.at != null && b.at <= S.t ? 0 : 1)) || (a.r.refused - b.r.refused) || a.s.name.localeCompare(b.s.name));
    const rivals = state.companies.filter((c) => c.id !== cid && !c.bankrupt && entriesOf(state, c.id).length);
    const wins = hon(me).showWins || 0, deed = !!hon(me).deeds?.pavois;
    wrap.replaceChildren(...[
      h('div.bs-when', [
        h('span.bs-chip', `⏳ 1er janvier ${S.year} · dans ${Math.max(0, Math.ceil((S.t - state.t) / D))} j`),
        h('span.bs-chip', '⏰ À quai avant le 1er janvier'),
        h('span.bs-chip', `${SHOW.max} navires au plus · ${mine.length} inscrit${mine.length > 1 ? 's' : ''}`),
        h('span.bs-chip.v', `💚 jusqu'à +${best()} pour vous`),
      ]),
      h('p.bs-intro', `${portName(S.port)} accueille le salon naval : les navires défilent au grand pavois devant la foule et la presse, et le jury désigne les plus beaux.`),
      h('ul.bs-rules', [
        h('li', '🚢 Les plus beaux navires l\'emportent : un navire soigné brille, un navire fatigué déçoit.'),
        h('li', `💚 De la vertu pour chaque navire qui plaît au jury, le Pavillon d'honneur à la compagnie la plus admirée (et 🤝 +${SHOW.trust} sur sa cible de confiance pour un an), et le jury a son coup de cœur.`),
        h('li', 'Le jury refuse les coques rouillées à vue et les avaries graves de coque ou de pont.'),
        h('li.muted', 'Absent le jour dit : rien de perdu.'),
      ]),
      h('div.bs-rows', ships.length ? ships.map(({ s }) => shipRow(app, S, s, mine, redraw)) : [h('p.muted', 'Aucun navire.')]),
      h('div.bs-deed', [h('span.deed-medal', [h('span.deed-ribbon'), h('span.deed-disc', { html: deedIcon('pavois', DEEDS.pavois.icon) })]), h('div.bs-deed-text', [h('div', [h('b', `Haut fait « ${DEEDS.pavois.name} » : `), `remporter ${HONOURS.pavois} Pavillons d'honneur.`]), h('div.small', { title: DEEDS.pavois.perkMore }, [h('b', 'Avantage :'), ' ', h('span', DEEDS.pavois.perk)])]),
        deed ? h('b.good', 'Gagné') : h('span.bs-bar', [h('i', { style: `width: ${Math.round(Math.min(1, wins / HONOURS.pavois) * 100)}%` })]), deed ? null : h('b', `${wins} / ${HONOURS.pavois}`)]),
      rivals.length ? h('div.bs-rivals', [h('span', 'Déjà inscrits :'), ...rivals.flatMap((c) => [h('span.opp-logo', { html: logoBadge(c.logo, c.color, 18) }), h('span', { 'data-no-tr': '' }, c.name), h('span.muted', `(${entriesOf(state, c.id).length})`)])]) : null,
      fireBlock(app, S, redraw),
    ].filter(Boolean));
  };
  redraw();
  return dialog({ title: `Salon naval ${S.year} · défilé à ${portName(S.port)}`, body: wrap, cls: 'bs-dialog', shake: false, buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}

// La carte de la colonne des opportunités (ui/opps.js), tant que le salon est annoncé.
export function boatShowCard(app, o) {
  const { state } = app, cid = app.ui.activeCompany, S = o.s;
  const mine = entriesOf(state, cid);
  const ready = shipsOf(state, cid).filter((s) => !canEnter(state, s) && (reachT(state, app.ctx, s, S.port) ?? Infinity) <= S.t);
  const left = Math.ceil((S.t - state.t) / D);
  return {
    head: [h('span.opp-icon', '🚢'), h('b', `Salon naval · ${portName(S.port)}`)],
    sum: `💚 +${best()}`, sub: h('span', 'au mieux'),
    shut: ready.length || mine.length ? null : 'Trop loin pour le 1er janvier',
    reasons: [mine.length ? sign('🚢', `${mine.length} / ${SHOW.max} inscrits`, `${mine.length} / ${SHOW.max} navires inscrits`) : sign('🚢', ready.length > 1 ? `${ready.length} navires à temps` : '1 navire à temps', ready.length > 1 ? `${ready.length} de vos navires y seront à temps` : 'Un de vos navires y sera à temps'), but('Un navire usé déçoit le jury', 'Un navire soigné brille.')],
    facts: factIcon('⏳', `${left} j`, left > 1 ? `Défilé le 1er janvier, dans ${left} jours` : 'Défilé demain, le 1er janvier', left > 1 ? '' : 'neg'),
    actions: [h('button.btn.small.primary', { type: 'button', onclick: () => boatShowDialog(app) }, mine.length ? 'Voir' : 'Inscrire')],
    more: [
      h('b', 'Défilé du salon naval'),
      h('div', `Jusqu'à ${SHOW.max} navires, à quai avant le 1er janvier. Les plus beaux navires l'emportent : un navire soigné brille.`),
      h('div', `💚 De la vertu pour chaque navire qui plaît au jury ; le Pavillon d'honneur à la compagnie la plus admirée (et 🤝 +${SHOW.trust} sur sa cible de confiance pour un an), et le jury a son coup de cœur.`),
    ],
  };
}

// Notifications importantes : le salon annoncé, vos inscrits, ceux qui n'y seront pas à temps.
export function boatShowAlerts(state, ctx, cid, add) {
  const S = showOf(state);
  if (!S || !showOpen(state)) return;
  const mine = entriesOf(state, cid).map((id) => state.ships.find((s) => s.id === id)).filter(Boolean);
  if (!mine.length) return;
  add('info', '🚢', `Salon naval à ${portName(S.port)} le 1er janvier : ${mine.length} navire${mine.length > 1 ? 's' : ''} inscrit${mine.length > 1 ? 's' : ''}, à quai avant le jour dit.`, { boatShow: true }, ['Salon naval', `${mine.length} inscrit${mine.length > 1 ? 's' : ''}`]);
  for (const ship of mine) {
    const at = reachT(state, ctx, ship, S.port);
    if (at == null || at > S.t) add('watch', '🚢', `Le ${ship.name} ne sera pas à ${portName(S.port)} pour le salon naval du 1er janvier.`, { boatShow: true }, ['Salon naval', `${ship.name} en retard`]);
  }
}

// Les résultats du défilé, en tête de la fenêtre du salon naval de la même année (ui/tech.js).
export function boatShowResults(state, cid, year) {
  const L = state.boatShowLast;
  if (!L || L.year !== year) return null;
  const mine = L.results[cid];
  const ranking = Object.entries(L.results).map(([k, r]) => ({ c: state.companies[k], r })).filter((x) => x.c).sort((a, b) => b.r.total - a.r.total).slice(0, 4);
  const won = L.winners.includes(cid), fav = L.fav, fire = L.fireship, blocked = fire && !fire.caught;
  const fireCo = fire && state.companies[fire.cid];
  const favRow = fav ? L.results[fav.cid]?.rows.find((r) => r.id === fav.id) : null;
  return h('div.bs-results', [
    h('div.tech-head', [h('span.tech-big', '🚢'), h('div', [h('h3', `Le défilé à ${portName(L.port)}`), h('p.muted', pips(won && blocked ? `Pavillon d'honneur pour vous : ${L.best} ⚓ en tout et 🤝 +${SHOW.trust} sur votre cible de confiance, mais pas de parade.` : won ? `Pavillon d'honneur pour vous : ${L.best} ⚓ en tout, 💚 +${SHOW.prize} de plus et 🤝 +${SHOW.trust} sur votre cible de confiance jusqu'au prochain salon.` : L.winners.length ? `Pavillon d'honneur : ${L.winners.map((w) => state.companies[w]?.name).join(', ')}, ${L.best} ⚓.` : 'Personne n\'a défilé cette année.'))])]),
    fire?.caught && fireCo ? h('p.small', fire.cid === cid ? `🧨 Votre sabotage a été déjoué : vertu −${SHOW.fireship.virtue}, amende de ${money(fire.fine)}.` : `🧨 Un sabotage déjoué avant la parade : ${fireCo.name} est démasquée.`) : null,
    blocked && L.winners.length ? h('p.small', fire.cid === cid ? `🧨 Votre sabotage a bloqué l'écluse : pas de parade. Le cap moral recule de ${-ORDER.moves.fireship}.` : won ? '🧨 L\'écluse sabotée : pas de parade ni vertu du salon, mais la confiance du Pavillon vous reste.' : '🧨 L\'écluse sabotée : pas de parade pour le Pavillon d\'honneur.') : null,
    mine ? h('div.bs-rows.small', mine.rows.map((r) => h('div.bs-res', [
      h('b', { 'data-no-tr': '' }, r.name),
      r.here ? anchorRow(r.anchors, r.refused, !!r.fav) : h('span.muted', 'absent'),
      h('span.bs-gain', r.virtue * (mine.share ?? 1) ? vtext(r.virtue * (mine.share ?? 1)) : '—'),
    ]))) : h('p.muted.small', 'Vous n\'y aviez inscrit aucun navire.'),
    favRow ? h('div.bs-fav.small', [favPip(), ' ', h('b', 'Coup de cœur du jury : '), h('span', fav.cid === cid ? `votre ${favRow.name}` : `le ${favRow.name} (${state.companies[fav.cid]?.name})`), ` · ${favWhy(favRow.fav)}.`]) : null,
    ranking.length > 1 ? h('div.bs-rank', ranking.map(({ c, r }) => h('span', [h('span.opp-logo', { html: logoBadge(c.logo, c.color, 16) }), h('span', { 'data-no-tr': '' }, c.name), ` ${r.total}`, pip()]))) : null,
  ]);
}
