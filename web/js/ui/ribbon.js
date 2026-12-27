// La barre du haut (choix du propriétaire, 2026-12-24) : un ruban blanc sur le temps qui passe. Ici, l'argent, la date et le
// navire sélectionné, sur leurs plaques noires (ui/flap.js). Autour : la réputation (main.js), la touche 📰 et les nouvelles
// (ui/worldnow.js), la plume et son papier (ui/hudpen.js), la promesse (ui/pact.js), les touches du temps (ui/timekeys.js).
import { h, money, num, num1 } from './dom.js';
import { isSail } from '../sim/tech.js';
import { cells, spin, flap, unroll, widthOf } from './flap.js';
import { flagSVG } from './flags.js';
import { etaOf } from './panel-ship.js';
import { cargoLoans, shipById, portName } from '../sim/core.js';
import { fuelToFinish } from '../sim/actions.js';
import { formatDate, HOURS_PER_DAY } from '../sim/util.js';
import { PORTS } from '../data/ports.js';
import { tr, getLang } from '../i18n.js';

// Une grosse somme fait défiler les chiffres : au moins `min`, et cette part de la caisse. La note du jour (équipages,
// entretien, intérêts) tombe d'un bloc à minuit : elle ne compte que si elle dépasse `bill` fois celle de la veille.
const SWING = { min: 50000, share: 0.02, bill: 3 };
// Le bruit (choix du propriétaire, 2026-12-25) : un battement par plaque quand peu basculent, le grand brassage du tableau dès
// que `many` basculent ensemble (une grosse somme, un mois qui change). Il reste rare : pas deux grosses sommes à moins de
// `rest` ms, et la date ne s'entend qu'à la vitesse 1 (un jour toutes les 8 s). turn : ms d'une date qui bascule.
// Chacun son tour (« cash in should play first, then you can make your tick and change the money », même jour) : la caisse, la
// pompe ou la corne d'abord ; la somme change après `after` ms de silence. Au bout de `hold` ms, elle change quand même, sans bruit.
const CLACK = { sum: 0.5, day: 0.3, many: 3, rest: 4000, turn: 480, after: 120, hold: 3000 };
// Un film sans question passe d'abord, et la paie d'un colis ou d'une cargaison noire : l'argent bouge quand on l'empoche.
const FIRST = '.scene-wrap:not(.asks), .no-receipt, .cash-env';
let seen = { game: null, who: null, cash: 0, day: 0, bill: Infinity }; // la première nuit, pas de veille à comparer : sans bruit
let lastSum = -Infinity, held = null; // la dernière grosse somme entendue ; celle qui attend son tour

export function paintRibbon(app, c) {
  const s = app.state, day = Math.floor(s.t / HOURS_PER_DAY), fresh = seen.game !== s, same = !fresh && seen.who === c.id;
  // L'argent : de petits frais font basculer un chiffre sans bruit, une grosse somme attend le silence, puis fait défiler la rangée.
  const row = document.getElementById('hud-cash'), text = tr(money(c.cash)), cls = c.cash < 0 ? 'bad' : '', gap = Math.abs(c.cash - seen.cash), midnight = day !== seen.day;
  if (!same) held = null;
  const big = held || (same && gap >= Math.max(SWING.min, SWING.share * Math.abs(c.cash)) && !(midnight && gap < seen.bill * SWING.bill));
  if (fresh) row.flapText = null;
  const when = document.getElementById('hud-date'), key = `${getLang()}|${day}`;
  let turned = 0;
  if (when.dataset.key !== key) { when.dataset.key = key; turned = paintDate(when, s.t); }
  if (big) {
    const now = performance.now();
    held ??= { since: now, stir: now };
    if (document.querySelector(FIRST)) held.since = held.stir = now;
    else if (!app.audio.quiet()) held.stir = now;
    const still = now - held.stir >= CLACK.after;
    if (still || now - held.since >= CLACK.hold) {
      held = null;
      const heard = still && now - lastSum >= CLACK.rest;
      if (heard) lastSum = now;
      let many = false;
      const { n, ms } = spin(row, text, () => { if (heard && !many) app.audio.play('flap', CLACK.sum); }, cls);
      many = n >= CLACK.many;
      if (heard && many) app.audio.play('shuffle', ms);
    }
  } else cells(row, text, cls);
  if (same && midnight) {
    seen.bill = gap;
    if (app.speed === 1 && !big && app.audio.quiet()) { if (turned >= CLACK.many) app.audio.play('shuffle', CLACK.turn); else app.audio.play('flap', CLACK.day); }
  }
  seen = { game: s, who: c.id, cash: c.cash, day, bill: same ? seen.bill : Infinity };
  paintDebt(s, c, !same);
  paintContext(app, fresh);
}

// Sous un trait imprimé : ce qui est emprunté (banque et prêts sur cargaison) ; le cadre s'enroule sans dette.
function paintDebt(s, c, quiet) {
  const el = document.getElementById('hud-debt'), loans = cargoLoans(s, c.id), owed = c.debt + loans, key = `${money(owed)}|${money(c.debt)}`;
  if (owed >= 1000 && el.dataset.key !== key) {
    el.dataset.key = key;
    cells(document.getElementById('hud-owed'), tr(money(owed)));
    el.title = `Banque : ${money(c.debt)} · prêts sur cargaison : ${money(loans)}`;
  }
  unroll(el, owed >= 1000, quiet);
}

// Jour, mois, année : une plaque par signe. Les mois français ont quatre lettres au plus, les anglais trois : le reste est vide.
// Rend combien de plaques basculent.
function paintDate(el, t) {
  const [d, m, y] = tr(formatDate(t, true)).split(/[\s\u202f\u00a0]+/);
  if (!el.firstChild) el.append(...['jour', 'mois', 'an'].map((k) => h('span.flap-row', { 'data-part': k })));
  const parts = [d.padStart(2, '0'), m.replace('.', '').toUpperCase().padEnd(getLang() === 'fr' ? 4 : 3), y];
  let turned = 0;
  parts.forEach((text, i) => { const was = el.children[i].flapText ?? ''; turned += [...text].filter((c, k) => c !== was[k]).length; cells(el.children[i], text); });
  el.setAttribute('aria-label', tr(formatDate(t)));
  return turned;
}

// Le navire sélectionné : son nom, en mer son carburant (à bord / à prévoir, dit au survol), et où il va ou se trouve. Une seule plaque, qui se déroule à la
// sélection et bascule quand le navire ou sa route change ; le carburant, qui baisse à chaque heure, change sur place.
function paintContext(app, fresh) {
  const el = document.getElementById('hud-context'), s = app.state, ship = app.ui.selectedShip != null ? shipById(s, app.ui.selectedShip) : null;
  if (!ship) { if (el.dataset.key) { el.dataset.key = ''; unroll(el, false, fresh); } return; }
  const sea = ship.status === 'sea', v = ship.voyage, mine = ship.owner === app.ui.activeCompany, at = sea ? v.to : ship.port;
  const key = [ship.id, ship.name, sea, at, mine, getLang(), Math.floor(s.t / 6), Math.round(ship.fuel), sea ? v.speed : ''].join('|');
  if (el.dataset.key === key) return;
  const was = el.dataset.trip, trip = `${ship.id}|${sea}|${at}`;
  el.dataset.key = key;
  el.dataset.trip = trip;
  const flag = () => h('span.flag', { html: flagSVG(PORTS[at].flag) }), port = tr(portName(at));
  const line = sea ? tr(`arrivée le ${formatDate(etaOf(s, app.ctx, ship), true)}`) : mine ? '' : s.companies[ship.owner].name;
  const need = sea ? fuelToFinish(s, app.ctx, ship, v.speed) : 0;
  const build = () => [h('span.ctx-ship', [
    h('span', [h('b', ship.name), sea && isSail(ship) ? h('span.ctx-fuel', [h('span.flap-ic', '⛵'), ' ', tr(`${num1(v.speed)} nœuds`)]) : sea ? h('span.ctx-fuel', { class: need > ship.fuel ? 'bad' : null }, [h('span.flap-ic', '⛽'), ' ', tr(`${num(Math.round(ship.fuel))} t / ${num(Math.round(need))} t`)]) : null]),
    h('span', [sea ? '→ ' : '⚓ ', port, ' ', flag(), line ? ` · ${line}` : null]),
  ])];
  if (!el.firstChild) el.append(h('span.flap'));
  el.title = sea && !isSail(ship) ? tr('Carburant à bord / nécessaire pour finir le voyage') : ''; // la plaque est data-no-tr : l'infobulle se traduit ici
  el.style.width = `${widthOf('hud-context', key, build)}px`;
  flap(el.firstChild, key, { build, quiet: was === trip || !el.dataset.open });
  unroll(el, true, fresh);
}
