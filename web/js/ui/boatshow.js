// Le défilé du salon naval à l'écran (sim/boatshow.js) : la fenêtre des inscriptions, la carte de la colonne des
// opportunités, la ligne des notifications importantes, et les résultats dans la fenêtre du salon naval (ui/tech.js).
// Les ancres notent l'allure d'un navire (pas l'étoile d'or, qui est la réputation) : dessins web/img/salon/
// (tools/icons/salon.mjs), pleine, vide, et celle du coup de cœur du jury.
import { SHIP_TYPES } from '../data/ships.js';
import { TECH_TRUST } from '../data/tech.js';
import { SHOW, showOf, showOpen, entriesOf, showAnchors, afterRepair, reachT, canEnter, enterShow, leaveShow } from '../sim/boatshow.js';
import { HONOURS, DEEDS, hon } from '../sim/honours.js';
import { shipsOf, portName } from '../sim/core.js';
import { defectName } from '../sim/defects.js';
import * as eco from '../sim/economy.js';
import { h, dialog, money, numMax1 } from './dom.js';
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
function anchorsWhy(r) {
  const out = [`allure ${r.looks} ⚓ (coque et pont)`];
  if (r.recent) out.push(`récent +1`);
  if (r.old) out.push(`plus de ${SHOW.oldYears} ans −1`);
  if (r.electric) out.push('électrique +1');
  return out.join(' · ');
}
const vtext = (v) => `💚 +${numMax1(v)}`;
// L'ancre dessinée des notes (web/img/salon/), dans le texte aussi : le ⚓ de la police d'icônes est l'ancre « à quai ».
// pips(texte) : traduit d'un tenant (i18n.tr), puis chaque ⚓ remplacé par l'ancre argent ; favPip : celle du coup de cœur.
const pip = (k = 'ancre') => h('img.bs-pip', { src: `img/salon/${k}.svg`, alt: '', draggable: 'false' });
const favPip = () => pip('ancre-favori');
const pips = (s) => h('span', { 'data-no-tr': '' }, tr(s).split('⚓').flatMap((part, i) => (i ? [pip(), part] : [part])));

// Une ligne par navire : son portrait, sa note, ce que voit le jury, s'il peut y être, la vertu, le bouton.
function shipRow(app, S, ship, mine, redraw) {
  const { state } = app, cid = app.ui.activeCompany;
  const r = showAnchors(state, ship), at = reachT(state, app.ctx, ship, S.port), why = canEnter(state, ship);
  const inTime = at != null && at <= S.t, on = mine.includes(ship.id);
  const tags = r.seen.length ? r.seen.map((e) => h('span.bs-tag', { class: e.s || e.id === 'rouille_vue' ? 'bad' : '' }, defectName(e))) : [h('span.bs-tag.ok', 'Coque et pont nets')];
  if (r.engines) tags.push(h('span.bs-tag.eng', { title: 'Les machines ne se voient pas du quai.' }, `machines : ${r.engines} avarie${r.engines > 1 ? 's' : ''}, sans effet`));
  // Ce qu'une réparation au port du salon changerait (coque et pont seulement), au prix du chantier.
  const after = afterRepair(state, ship, S.port);
  const fix = after && after.r.anchors > r.anchors ? h('div.bs-fix', [`🔧 Réparé à ${portName(S.port)} avant le défilé : ${after.q.warranty ? 'gratuit (garantie)' : money(after.q.cost)} · ${Math.max(1, Math.ceil(after.q.hours / D))} j → `, anchorRow(after.r.anchors)]) : null;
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
    h('div', { title: r.refused ? 'Refusé : une avarie grave de coque ou de pont, ou « Coque rouillée à vue ».' : anchorsWhy(r) }, anchorRow(r.anchors, r.refused)),
    h('div', [h('div.bs-tags', tags), fix]),
    h('div.bs-eta', eta),
    h('div.bs-gain', inTime && !r.refused && r.virtue ? vtext(r.virtue) : '—'),
    btn,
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
      .sort((a, b) => (mine.includes(b.s.id) - mine.includes(a.s.id)) || ((a.at != null && a.at <= S.t ? 0 : 1) - (b.at != null && b.at <= S.t ? 0 : 1)) || b.r.anchors - a.r.anchors);
    const rivals = state.companies.filter((c) => c.id !== cid && !c.bankrupt && entriesOf(state, c.id).length);
    const wins = hon(me).showWins || 0, deed = !!hon(me).deeds?.pavois;
    wrap.replaceChildren(...[
      h('div.bs-when', [
        h('span.bs-chip', `⏳ 1er janvier ${S.year} · dans ${Math.max(0, Math.ceil((S.t - state.t) / D))} j`),
        h('span.bs-chip', '⏰ À quai avant le 1er janvier'),
        h('span.bs-chip', `${SHOW.max} navires au plus · ${mine.length} inscrit${mine.length > 1 ? 's' : ''}`),
        h('span.bs-chip.v', `💚 jusqu'à +${best()} pour vous`),
      ]),
      h('p.bs-intro', pips(`${portName(S.port)} accueille le salon naval : les navires défilent au grand pavois devant la foule et la presse. Le jury les note de 0 à 5 ⚓.`)),
      h('div.bs-scale', [
        h('div.bs-step', [h('b', 'Allure : coque et pont'), h('span', [anchorRow(3), ' aucune avarie']), h('span', [anchorRow(2), ' une ou deux légères']), h('span', [anchorRow(1), ' trois ou plus']), h('span.bad', 'Refusé : une grave, ou « Coque rouillée à vue »')]),
        h('div.bs-step', [h('b', 'Âge et propulsion'), pips(`Moins de ${TECH_TRUST.recentYears} ans : +1 ⚓`), pips(`${SHOW.oldYears} ans et plus : −1 ⚓`), pips('Électrique ⚡ : +1 ⚓'), h('span.muted', 'Les machines ne se voient pas du quai.')]),
        h('div.bs-step', [h('b', 'Vertu'), pips(`💚 +${numMax1(SHOW.perAnchor)} par ⚓, ${SHOW.virtueMax} au plus par navire`), h('span', `Pavillon d'honneur : le plus d'ancres en tout, 💚 +${SHOW.prize} et la une du journal`), h('span', [favPip(), ' ', pips(`Coup de cœur du jury : un navire, ⚓ +1 et 💚 +${numMax1(SHOW.fav.virtue)}, pour des raisons qu'il garde pour lui`)]), h('span.muted', 'Absent le jour dit : rien de perdu.')]),
      ]),
      h('div.bs-rows', ships.length ? ships.map(({ s }) => shipRow(app, S, s, mine, redraw)) : [h('p.muted', 'Aucun navire.')]),
      h('div.bs-deed', [h('span.deed-medal', [h('span.deed-ribbon'), h('span.deed-disc', { html: deedIcon('pavois', DEEDS.pavois.icon) })]), h('div.bs-deed-text', [h('div', [h('b', `Haut fait « ${DEEDS.pavois.name} » : `), `remporter ${HONOURS.pavois} Pavillons d'honneur.`]), h('div.small', [h('b', 'Avantage :'), ' ', h('span', DEEDS.pavois.perk)])]),
        deed ? h('b.good', 'Gagné') : h('span.bs-bar', [h('i', { style: `width: ${Math.round(Math.min(1, wins / HONOURS.pavois) * 100)}%` })]), deed ? null : h('b', `${wins} / ${HONOURS.pavois}`)]),
      rivals.length ? h('div.bs-rivals', [h('span', 'Déjà inscrits :'), ...rivals.flatMap((c) => [h('span.opp-logo', { html: logoBadge(c.logo, c.color, 18) }), h('span', { 'data-no-tr': '' }, c.name), h('span.muted', `(${entriesOf(state, c.id).length})`)])]) : null,
    ].filter(Boolean));
  };
  redraw();
  return dialog({ title: `Salon naval ${S.year} · défilé à ${portName(S.port)}`, body: wrap, cls: 'bs-dialog', shake: false, buttons: [{ label: 'Fermer', value: null, kind: 'primary' }] });
}

// La carte de la colonne des opportunités (ui/opps.js), tant que le salon est annoncé.
export function boatShowCard(app, o) {
  const { state } = app, cid = app.ui.activeCompany, S = o.s;
  const mine = entriesOf(state, cid);
  const ready = shipsOf(state, cid).filter((s) => !canEnter(state, s) && (reachT(state, app.ctx, s, S.port) ?? Infinity) <= S.t);
  return {
    reach: ready.length > 0 || mine.length > 0,
    head: [h('span.opp-icon', '🚢'), h('b', `Salon naval · ${portName(S.port)}`)],
    lines: [
      h('div.opp-ships', mine.length ? `${mine.length} / ${SHOW.max} navires inscrits` : ready.length ? `${ready.length} navire${ready.length > 1 ? 's' : ''} à temps` : 'Aucun navire à temps'),
      h('div.opp-until', [h('span', `Le 1er janv.`), ' ', h('span.muted', `(${Math.max(0, Math.ceil((S.t - state.t) / D))} j)`), ' · ', h('span.pos', `💚 jusqu'à +${best()}`)]),
    ],
    actions: [h('button.btn.small.primary', { type: 'button', onclick: () => boatShowDialog(app) }, mine.length ? 'Voir' : 'Inscrire')],
    more: [
      h('b', 'Défilé du salon naval'),
      h('div', pips(`Jusqu'à ${SHOW.max} navires, à quai avant le 1er janvier. Le jury note leur allure de 0 à 5 ⚓ : coque et pont, âge, électrique.`)),
      h('div', pips(`💚 +${numMax1(SHOW.perAnchor)} par ⚓ (${SHOW.virtueMax} au plus par navire) ; le plus d'ancres gagne le Pavillon d'honneur, et le jury a son coup de cœur.`)),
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
  const won = L.winners.includes(cid), fav = L.fav;
  const favRow = fav ? L.results[fav.cid]?.rows.find((r) => r.id === fav.id) : null;
  return h('div.bs-results', [
    h('div.tech-head', [h('span.tech-big', '🚢'), h('div', [h('h3', `Le défilé à ${portName(L.port)}`), h('p.muted', pips(won ? `Pavillon d'honneur pour vous : ${L.best} ⚓ en tout, 💚 +${SHOW.prize} de plus.` : L.winners.length ? `Pavillon d'honneur : ${L.winners.map((w) => state.companies[w]?.name).join(', ')}, ${L.best} ⚓.` : 'Personne n\'a défilé cette année.'))])]),
    mine ? h('div.bs-rows.small', mine.rows.map((r) => h('div.bs-res', [
      h('b', { 'data-no-tr': '' }, r.name),
      r.here ? anchorRow(r.anchors, r.refused, !!r.fav) : h('span.muted', 'absent'),
      h('span.bs-gain', r.virtue ? vtext(r.virtue) : '—'),
    ]))) : h('p.muted.small', 'Vous n\'y aviez inscrit aucun navire.'),
    favRow ? h('div.bs-fav.small', [favPip(), ' ', h('b', 'Coup de cœur du jury : '), h('span', fav.cid === cid ? `votre ${favRow.name}` : `le ${favRow.name} (${state.companies[fav.cid]?.name})`), ` · ${favWhy(favRow.fav)}.`]) : null,
    ranking.length > 1 ? h('div.bs-rank', ranking.map(({ c, r }) => h('span', [h('span.opp-logo', { html: logoBadge(c.logo, c.color, 16) }), h('span', { 'data-no-tr': '' }, c.name), ` ${r.total}`, pip()]))) : null,
  ]);
}
