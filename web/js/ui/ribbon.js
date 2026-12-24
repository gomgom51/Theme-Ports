// La barre du haut (choix du propriétaire, 2026-12-24) : un ruban blanc sur le temps qui passe. Ici, l'argent, la date et le
// navire sélectionné, sur leurs plaques noires (ui/flap.js). Autour : la réputation (main.js), la touche 📰 et les nouvelles
// (ui/worldnow.js), la plume et son papier (ui/hudpen.js), la promesse (ui/pact.js), les touches du temps (ui/timekeys.js).
import { h, money, num } from './dom.js';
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
// Le bruit reste rare (choix du propriétaire, 2026-12-25) : un battement par chiffre qui s'arrête, pas deux grosses sommes à
// moins de `rest` ms ; le jour ne s'entend qu'à la vitesse 1 (un toutes les 8 s), les autres le feraient claquer sans cesse.
const CLACK = { sum: 0.5, day: 0.3, rest: 4000 };
let seen = { game: null, who: null, cash: 0, day: 0, bill: Infinity }; // la première nuit, pas de veille à comparer : sans bruit
let lastSum = -Infinity; // la dernière grosse somme entendue

export function paintRibbon(app, c) {
  const s = app.state, day = Math.floor(s.t / HOURS_PER_DAY), fresh = seen.game !== s, same = !fresh && seen.who === c.id;
  // L'argent : de petits frais font basculer un chiffre sans bruit, une grosse somme fait défiler la rangée, et chaque chiffre claque en s'arrêtant.
  const row = document.getElementById('hud-cash'), text = tr(money(c.cash)), cls = c.cash < 0 ? 'bad' : '', gap = Math.abs(c.cash - seen.cash), midnight = day !== seen.day;
  const big = same && gap >= Math.max(SWING.min, SWING.share * Math.abs(c.cash)) && !(midnight && gap < seen.bill * SWING.bill);
  if (fresh) row.flapText = null;
  if (big) {
    const now = performance.now(), heard = now - lastSum >= CLACK.rest;
    if (heard) lastSum = now;
    spin(row, text, () => { if (heard) app.audio.play('flap', CLACK.sum); }, cls);
  } else cells(row, text, cls);
  if (same && midnight) { seen.bill = gap; if (app.speed === 1) app.audio.play('flap', CLACK.day); }
  seen = { game: s, who: c.id, cash: c.cash, day, bill: same ? seen.bill : Infinity };
  paintDebt(s, c, !same);
  const when = document.getElementById('hud-date'), key = `${getLang()}|${day}`;
  if (when.dataset.key !== key) { when.dataset.key = key; paintDate(when, s.t); }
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
function paintDate(el, t) {
  const [d, m, y] = tr(formatDate(t, true)).split(/[\s\u202f\u00a0]+/);
  if (!el.firstChild) el.append(...['jour', 'mois', 'an'].map((k) => h('span.flap-row', { 'data-part': k })));
  cells(el.children[0], d.padStart(2, '0'));
  cells(el.children[1], m.replace('.', '').toUpperCase().padEnd(getLang() === 'fr' ? 4 : 3));
  cells(el.children[2], y);
  el.setAttribute('aria-label', tr(formatDate(t)));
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
    h('span', [h('b', ship.name), sea ? h('span.ctx-fuel', { class: need > ship.fuel ? 'bad' : null }, [h('span.flap-ic', '⛽'), ` ${num(Math.round(ship.fuel))} t / ${num(Math.round(need))} t`]) : null]),
    h('span', [sea ? '→ ' : '⚓ ', port, ' ', flag(), line ? ` · ${line}` : null]),
  ])];
  if (!el.firstChild) el.append(h('span.flap'));
  el.title = sea ? tr('Carburant à bord / nécessaire pour finir le voyage') : ''; // la plaque est data-no-tr : l'infobulle se traduit ici
  el.style.width = `${widthOf('hud-context', key, build)}px`;
  flap(el.firstChild, key, { build, quiet: was === trip || !el.dataset.open });
  unroll(el, true, fresh);
}
