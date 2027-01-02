// La barre du haut (choix du propriétaire, 2026-12-24) : le temps qui passe, sur la même matière que la barre de droite (ui/bars.js). Ici, l'argent, la date et le
// navire sélectionné : les deux premiers sur des plaques qui basculent (ui/flap.js, son choix du 2026-12-29), le navire sur un tambour (ui/drum.js). Autour : la réputation (main.js), la touche 📰 et
// les nouvelles (ui/worldnow.js), la plume et son papier (ui/hudpen.js), la promesse (ui/pact.js), les touches du temps (ui/timekeys.js).
import { h, money, num, num1, pctOf, tips } from './dom.js';
import { isSail } from '../sim/tech.js';
import { counter, drum, signs, unroll } from './drum.js';
import { FLAP } from './flap.js';
import { wearAt } from './wear.js';
import { etaOf } from './panel-ship-kit.js';
import { shownTier } from '../data/offices.js';
import { BANK, assetWorth, cargoLoans, creditLimit, creditRoom, heavyDebt, loanRate, shipById, portName } from '../sim/core.js';
import { fuelToFinish } from '../sim/actions.js';
import { formatDate, formatDay, dateOf, HOURS_PER_DAY } from '../sim/util.js';
import { PORTS } from '../data/ports.js';
import { tr, getLang } from '../i18n.js';

// Une grosse somme fait défiler les chiffres : au moins `min`, et cette part de la caisse. La note du jour (équipages,
// entretien, intérêts) tombe d'un bloc à minuit : elle ne compte que si elle dépasse `bill` fois celle de la veille.
const SWING = { min: 50000, share: 0.02, bill: 3 };
// Le bruit (choix du propriétaire, 2026-12-25) : un battement par plaque quand peu basculent, au moment où elle tombe (`lead` : ms que met le son à partir), le grand brassage du tableau dès
// que `many` tournent ensemble (une grosse somme, un mois qui change). Il reste rare : pas deux grosses sommes à moins de
// `rest` ms. La date s'entend à toutes les vitesses (son choix du 2026-12-30 ; muette aux vitesses 2 et 3 jusque-là, une règle qu'il n'avait
// pas demandée) : day, la force de son battement à chaque vitesse, plus douce à la 3, où un jour passe par seconde. turn : ms d'une date qui tourne.
// Chacun son tour (« cash in should play first, then you can make your tick and change the money », même jour) : la caisse, la
// pompe ou la corne d'abord ; la somme change après `after` ms de silence. Au bout de `hold` ms, elle change quand même, sans bruit.
const CLACK = { sum: 0.5, day: [0, 0.5, 0.5, 0.3], many: 3, rest: 4000, turn: 480, after: 120, hold: 3000, lead: 40 };
// Un film sans question passe d'abord, et la paie d'un colis ou d'une cargaison noire : l'argent bouge quand on l'empoche.
const FIRST = '.scene-wrap:not(.asks), .no-receipt, .cash-env';
let seen = { game: null, who: null, cash: 0, day: 0, bill: Infinity }; // la première nuit, pas de veille à comparer : sans bruit
let lastSum = -Infinity, held = null; // la dernière grosse somme entendue ; celle qui attend son tour

let sum = null, days = null, plate = null; // les plaques de l'argent et de la date, le tambour du navire, posés à la première image
let written = { text: '', cash: 0, worn: 0 }; // ce que montrent les plaques de l'argent
let office = { key: '', worn: 0 }, worn = 0;  // l'usure que veut le bureau affiché, et celle des plaques

export function paintRibbon(app, c) {
  const s = app.state, day = Math.floor(s.t / HOURS_PER_DAY), fresh = seen.game !== s, same = !fresh && seen.who === c.id;
  // L'argent : de petits frais font basculer une plaque sans bruit, une grosse somme attend le silence, puis fait défiler toute la rangée.
  const gap = Math.abs(c.cash - seen.cash), midnight = day !== seen.day;
  if (!same) held = null;
  // L'usure des plaques suit le bureau, relu une fois par jour. Un nouveau bureau : après son film et dans le silence, toutes les
  // plaques basculent sur des neuves, avec le grand brassage.
  const level = `${c.id}|${c.level}|${day}`;
  if (fresh || office.key !== level) office = { key: level, worn: wearAt(shownTier(c, assetWorth(s, c.id))) };
  const renewed = office.worn !== worn && (!same || (!document.querySelector(FIRST) && app.audio.quiet()));
  if (renewed) worn = office.worn;
  const big = held || (same && gap >= Math.max(SWING.min, SWING.share * Math.abs(c.cash)) && !(midnight && gap < seen.bill * SWING.bill));
  const turned = paintDate(s.t, day, fresh);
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
      const { n, ms, stops } = paintSum(c.cash, true);
      if (heard && n >= CLACK.many) app.audio.play('shuffle', ms - CLACK.lead);
      else if (heard) for (const at of stops) clack(app, CLACK.sum, at);
    }
  } else {
    const { n, ms } = paintSum(c.cash, false, fresh);
    if (renewed && same && n >= CLACK.many) app.audio.play('shuffle', ms - CLACK.lead);
  }
  if (same && midnight) {
    seen.bill = gap;
    if (app.speed && !big && !renewed && app.audio.quiet()) { if (turned.n >= CLACK.many) app.audio.play('shuffle', CLACK.turn); else clack(app, CLACK.day[app.speed], turned.at); }
  }
  seen = { game: s, who: c.id, cash: c.cash, day, bill: same ? seen.bill : Infinity };
  paintDebt(s, c, !same);
  paintContext(app, fresh);
}

// Un battement, quand la plaque tombe (at : dans combien de ms).
const clack = (app, force, at) => setTimeout(() => app.audio.play('flap', force), Math.max(0, at - CLACK.lead));

// Les chiffres défilent vers le haut quand l'argent rentre, vers le bas quand il sort. Rend ce qui bascule (ui/drum.js counter).
function paintSum(cash, big, quiet = false) {
  const el = document.getElementById('hud-cash'), text = tr(money(cash)), up = cash >= written.cash;
  if (written.text === text && written.worn === worn && !quiet) return { n: 0, ms: 0, stops: [] };
  sum ??= counter(el);
  written = { text, cash, worn };
  el.setAttribute('aria-label', text);
  return sum.set(signs(text), { up, big, quiet, bad: cash < 0, worn });
}

// Sous le nom, imprimé : ce qui est emprunté (banque et prêts sur cargaison), puis une barre qui se remplit jusqu'au plafond de
// crédit et ce qu'on peut encore emprunter (choix du propriétaire, 2026-12-29). Orange dès BANK.near du plafond, comme dans les
// Alertes ; rouge quand la banque ne prête plus. Le détail au survol, un clic ouvre Bureau → Argent (main.js). Sans dette, rien.
function paintDebt(s, c, quiet) {
  const el = document.getElementById('hud-debt'), loans = cargoLoans(s, c.id), owed = c.debt + loans, on = owed >= 1000;
  if (on) {
    const limit = creditLimit(s, c), room = creditRoom(s, c), used = Math.min(1, owed / Math.max(1, limit)), none = room < 10000; // la banque prête par 10 000 $
    const left = tr(money(room)), key = [money(owed), money(c.debt), money(limit), left, getLang()].join('|');
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.classList.toggle('near', !none && heavyDebt(s, c));
      el.classList.toggle('none', none);
      const [before, after = ''] = none ? [tr('plus rien')] : tr(`reste ${money(room)}`).split(left);
      el.replaceChildren(
        h('span', [`${tr('emprunté')} `, h('b', tr(money(owed)))]),
        h('span.hud-credit', [h('i', { style: `--used:${(used * 100).toFixed(1)}%` }), h('span', none ? before : [before, h('b', left), after])]));
      el.title = tips([
        c.debt >= 1000 ? `Banque : ${money(c.debt)}, intérêts ${money((c.debt * loanRate(s, c)) / 12)} par mois` : null,
        loans ? `Prêts sur cargaison : ${money(loans)}, rendus à la vente` : null,
        `Plafond : ${money(limit)}, selon flotte et confiance`,
        `Au-delà de ${pctOf(BANK.near)} du plafond, le prêt coûte ${num(100 * BANK.dear)} points de plus par an.`,
        'Cliquer pour emprunter ou rembourser',
      ]);
    }
  }
  unroll(el, on, quiet);
}

// La date, sur les mêmes plaques que l'argent : le jour, le mois, l'année, un montant entre les trois. Rend combien de plaques
// basculent (n ; un mois qui change compte double : il se remarque) et quand la première tombe (at, en ms).
const POST = { post: true };
let months = { lang: '', faces: [] };
function paintDate(t, day, fresh) {
  const el = document.getElementById('hud-date'), lang = getLang(), key = `${lang}|${day}|${worn}`;
  if (el.dataset.key === key && !fresh) return { n: 0, at: 0 };
  el.dataset.key = key;
  const quiet = fresh || months.lang !== lang, d = dateOf(t);
  if (months.lang !== lang) months = { lang, faces: Array.from({ length: 12 }, (_, m) => tr(formatDate(((m + 0.5) * 365 * HOURS_PER_DAY) / 12, true)).split(/[\s\u202f\u00a0]+/)[1].replace('.', '').slice(0, lang === 'fr' ? 4 : 3).toUpperCase()) };
  days ??= counter(el, 26);
  const dd = d.getUTCDate(), month = d.getUTCMonth();
  const { n, stops } = days.set([...signs(String(dd).padStart(2, '0')), POST, { t: months.faces[month], among: months.faces }, POST, ...signs(String(d.getUTCFullYear()))], { quiet, worn });
  el.setAttribute('aria-label', tr(formatDate(t)));
  return { n: n + (dd === 1 ? 1 : 0), at: Math.min(...stops, FLAP.ms) };
}

// Le navire sélectionné : son nom, en mer son carburant (à bord / à prévoir, dit au survol), où il va et quand il arrive, ou bien où il se trouve. Un
// seul tambour, qui s'ouvre à la sélection et tourne quand le navire ou sa route change ; le carburant, qui baisse à chaque heure, change sur place.
function paintContext(app, fresh) {
  const el = document.getElementById('hud-context'), s = app.state, ship = app.ui.selectedShip != null ? shipById(s, app.ui.selectedShip) : null;
  plate ??= drum(el);
  if (!ship) { if (el.dataset.key) { el.dataset.key = ''; plate.close(fresh); } return; }
  const sea = ship.status === 'sea', v = ship.voyage, mine = ship.owner === app.ui.activeCompany, at = sea ? v.to : ship.port;
  const key = [ship.id, ship.name, sea, at, mine, getLang(), Math.floor(s.t / 6), Math.round(ship.fuel), sea ? v.speed : ''].join('|');
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  const sail = sea && isSail(ship), need = sea ? fuelToFinish(s, app.ctx, ship, v.speed) : 0, eta = sea ? etaOf(s, app.ctx, ship) : 0, port = tr(portName(at));
  const fuel = sail ? { t: `⛵ ${tr(`${num1(v.speed)} nœuds`)}`, w: 600 } : { t: `⛽ ${tr(`${num(Math.round(ship.fuel))} t / ${num(Math.round(need))} t`)}`, w: 600, c: need > ship.fuel ? 'bad' : null };
  const when = sea ? tr(formatDay(eta)) : mine ? '' : s.companies[ship.owner].name;
  // Le tambour est data-no-tr : l'infobulle se traduit ici.
  el.title = [sea ? tr(`Arrivée le ${formatDate(eta)}`) : '', sea && !sail ? tr('Carburant à bord / nécessaire pour finir le voyage') : ''].filter(Boolean).join('\n');
  el.setAttribute('aria-label', [ship.name, sea ? fuel.t : '', port, when].filter(Boolean).join(', '));
  plate.show({
    key, turn: `${ship.id}|${sea}|${at}`, paper: 'sea', icon: '🚢',
    lines: [[[{ t: ship.name, s: true }], sea ? [fuel] : []], [[{ t: `${sea ? '→' : '⚓'} ${port}`, w: 600 }, { flag: PORTS[at].flag }], when ? [{ t: when, w: 600 }] : []]],
  }, fresh);
}
