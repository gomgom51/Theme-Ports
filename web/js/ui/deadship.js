// Le numéro d'un navire mort, à l'écran (sim/deadship.js, choix du propriétaire 2026-12-31) : la carte de la soudure, sous les papiers
// réécrits (ui/shady.js papersCard) ; la fenêtre d'une épave, ouverte par sa croix sur la carte (ui/mapwrecks.js) ou par cette carte :
// qui elle était, et ce que coûte la plongée à chacun de vos navires, dit avant de l'y envoyer (règle n° 1) ; la case de « Appareiller »
// pour un navire à quai. Démolir un navire : ui/sellship.js scrapButton.
import { DEADSHIP, gangName } from '../data/sanctions.js';
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { portName, shipsOf } from '../sim/core.js';
import { buyDeadNumber, deadQuote, diveQuote, diveWhy, freeWrecks, kindWord, sendDive, wreckAhead, wreckById } from '../sim/deadship.js';
import { orderK, voyageOrder } from '../sim/order.js';
import { piracyRisk } from '../sim/piracy.js';
import { haversineNm } from '../sim/routing.js';
import { date, days, dialog, h, money, pctOf } from './dom.js';
import { companyName } from './panel-kit.js';
import { row, whereIs } from './summerkit.js';
import { lockEl } from './tile.js';
import { cutStamp } from './torchcut.js';

// ---------- La soudure ----------
/** La carte de ce navire marqué, chez un gang ; null : rien à effacer ici. */
export function deadCard(app, ship) {
  const { state } = app, q = deadQuote(state, ship);
  if (!q) return null;
  const why = q.why === 'port' ? 'À Karachi ou à Chittagong seulement' : q.why === 'year' ? `Une fois par an : de nouveau le ${date(q.next, true)}` : q.why === 'number' ? 'Il vous manque ce numéro' : null;
  const open = async () => {
    const ok = await dialog({
      title: 'Effacer l\'embargo ?',
      body: h('div', [
        h('p', `À ${portName(ship.port)}, ${gangName(ship.port)} soude sur le ${ship.name} le numéro du ${q.number.name} : ${money(q.cost)}, 2 jours à quai.`),
        h('p', 'Le tampon Embargo disparaît, sans aucune piste, et son nom ne change pas.'),
        h('p.mafia-say', '« Celui-là est mort, mon ami. Il ne dira rien. »'),
        h('p.papers-note', '* Un nouveau commerce sous embargo le marquera de nouveau, à partir de zéro.'),
      ]),
      buttons: [{ label: 'Annuler', value: null, kind: 'ghost' }, { label: `Payer · ${money(q.cost)}`, value: 'ok', kind: 'pay' }],
    });
    if (ok) cutStamp(app, ship, () => app.act(() => buyDeadNumber(state, ship.id), { sound: 'pay' }));
  };
  return h('div.card', { class: why ? 'disabled' : null }, [
    h('div.card-main', [
      h('div.card-title', 'Le numéro d\'un navire mort'),
      h('div.card-sub', 'Le tampon Embargo est effacé, sans aucune piste, et le navire garde son nom.'),
      why ? lockEl(why) : h('div.card-sub', q.number.wreck ? `Numéro du ${q.number.name}, pris sur son épave. Une fois par an.` : `Numéro du ${q.number.name}, démoli à ${portName(q.number.port)}. Une fois par an.`),
      ...(q.why === 'number' ? ways(app, ship) : []),
    ]),
    q.why === 'port' ? null : h('div.card-side', [h('div.price', money(q.cost)), h('button.btn.small', { disabled: !!why || !!ship.busyWhat, onclick: open }, 'Effacer le tampon')]),
  ]);
}
// Les deux façons d'avoir ce numéro.
function ways(app, ship) {
  const other = DEADSHIP.ports.find((p) => p !== ship.port), list = freeWrecks(app.state, ship.type).slice(0, 3);
  return [
    h('div.card-sub', `Faites démolir un autre de vos ${kindWord(ship.type)}, ici ou à ${portName(other)}.`),
    list.length ? h('div.card-sub.dead-wrecks', [h('span', 'Ou plongez sur une épave :'), ...list.map((w) => h('button.btn.small.ghost', { 'data-no-tr': '', onclick: () => openWreck(app, w.id) }, `✕ ${w.name}`))])
      : h('div.card-sub', 'Ou plongez sur une épave de ce genre : aucune sur la carte.'),
  ];
}

// ---------- L'épave ----------
/** La carte va sur l'épave, et sa fenêtre s'ouvre. */
function openWreck(app, id) {
  const w = wreckById(app.state, id);
  app.map.centerOn(w.lon, w.lat, Math.max(app.map.view.scale, 4));
  return wreckWindow(app, id);
}
// « +1,5 j · 14 000 $ · plaque à bord le 12 juillet »
const quoteLine = (q) => [q.days < 0.05 ? null : `+${days(q.days)}`, q.fuelT < 0.5 ? null : money(q.cost), `plaque à bord le ${date(q.up, true)}`].filter(Boolean).join(' · ');
// Les pirates de ce qu'il reste de route, plongée comprise (règle n° 1) ; à quai, « Appareiller » les compte dès la case cochée.
function pirates(state, ship, points) {
  const r = piracyRisk(ship, { points }, ship.voyage.speed, state.companies[ship.owner], orderK(state, 'pirates', voyageOrder(state, ship)), ship.voyage.pirates, !!ship.voyage.guards);
  return r && r.attack >= 0.005 ? h('span.small.neg', `☠ Pirates sur la route : ${pctOf(r.attack)} de risque d'attaque`) : null;
}
const SHOWN = 5; // navires proposés dans la fenêtre : ceux à qui la plongée coûte le moins
export function wreckWindow(app, id) {
  const { state, ctx } = app, w = wreckById(state, id), cid = app.ui.activeCompany, T = SHIP_TYPES[w.type];
  const who = h('p', [h('b', T.name), ...(w.cid != null ? [' · ', companyName(state, w.cid)] : []), ' · ', h('span', `coulé le ${date(w.t)}`)]);
  const body = (close) => {
    if (w.by != null) return h('div', [who, h('p', [companyName(state, w.by), ' ', h('span', w.byT != null ? `a pris son numéro le ${date(w.byT)}.` : 'a pris son numéro.')])]);
    const fleet = shipsOf(state, cid), going = fleet.filter((s) => wreckAhead(state, s)?.id === id), can = fleet.filter((s) => !going.includes(s) && !diveWhy(state, s, w));
    const sea = can.filter((s) => s.status === 'sea').map((s) => ({ s, q: diveQuote(state, ctx, s, w) })).filter((x) => !x.q.error).sort((a, b) => a.q.days - b.q.days);
    const quay = can.filter((s) => s.status === 'port' && !s.plan && !s.busyWhat).map((s) => ({ s, nm: haversineNm(PORTS[s.port].lon, PORTS[s.port].lat, w.lon, w.lat) })).sort((a, b) => a.nm - b.nm);
    const send = (s) => { if (app.act(() => sendDive(state, ctx, s.id, id), { sound: 'sail' })?.ok) close(true); };
    // À quai, la plongée se choisit avec la destination : l'onglet « Appareiller » garde l'épave (wreckTick).
    const pick = (s) => { app.ui.wreckFor = { ship: s.id, id }; close(true); app.open('ship', s.id, 'depart'); };
    return h('div.wreck-body', [who,
      h('p', `Son numéro est encore sur la plaque. Soudé sur un de vos ${kindWord(w.type)}, à Karachi ou à Chittagong, il efface l'embargo pour de bon.`),
      h('p.hint', 'Deux jours au-dessus de l\'épave. Le premier arrivé prend le numéro.'),
      ...going.map((s) => row(state, s, whereIs(state, s), h('b.pos', 'Il y va'), 'on')),
      ...sea.slice(0, SHOWN).map(({ s, q }) => row(state, s, whereIs(state, s), h('div.tri-go', [
        h('span.small', [h('span', quoteLine(q)), q.late ? h('b.neg', ' · contrat en retard') : null]),
        pirates(state, s, q.points),
        h('button.btn.small', { class: q.late ? '' : 'primary', onclick: () => send(s) }, 'Y plonger')]))),
      ...quay.slice(0, Math.max(2, SHOWN - sea.length)).map(({ s }) => row(state, s, whereIs(state, s), h('button.btn.small', { onclick: () => pick(s) }, 'Choisir sa destination'))),
      going.length || sea.length || quay.length ? null : h('p.warn-text', 'Aucun de vos navires ne peut y aller aujourd\'hui.'),
    ]);
  };
  return dialog({ title: `L'épave du ${w.name}`, body, cls: 'wide wreck-dialog', shake: false, buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}
/** Dans « Appareiller » : passer par l'épave choisie dans sa fenêtre, avec ce que cela coûte ; rien pour les autres navires. */
export function wreckTick(app, ship, dest, speed) {
  const { state, ctx } = app, on = ship.via?.k === 'wreck' && ship.via.to === dest, want = app.ui.wreckFor?.ship === ship.id ? app.ui.wreckFor.id : null;
  const w = wreckById(state, on ? ship.via.id : want);
  if (!w || (ship.via && ship.via.k !== 'wreck')) return null;
  const why = diveWhy(state, { ...ship, via: null }, w), q = why ? { error: why } : diveQuote(state, ctx, ship, w, dest, speed);
  if (q.error) return h('div.tri-tick.off', [h('span', `Plonger sur l'épave du ${w.name} :`), ' ', h('span', q.error)]);
  return h('label.check.tri-tick', [h('input', { type: 'checkbox', checked: on, onchange: (e) => app.act(() => sendDive(state, ctx, ship.id, e.target.checked ? w.id : null, dest)) }), ' ',
    h('span', `Plonger sur l'épave du ${w.name}`), ' ', h('span', { class: q.late ? 'neg' : 'muted' }, quoteLine(q)), q.late ? h('b.neg', ' · contrat en retard') : null]);
}
