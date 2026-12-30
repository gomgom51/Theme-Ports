// Le Trident des Sept Mers à l'écran (sim/trident.js, sim/trident/, doc 19) : la fenêtre du défi de l'été (l'hôte, la règle, ce que
// vous pouvez faire tout de suite, le classement), sa carte dans la colonne des opportunités, sa ligne sur la page d'un navire, ses
// notifications importantes ; l'annonce du 1er juin et la nuit du 15 septembre (les films : ui/challengefilm.js).
import { FAR_IDS, PORTS, FLAGS } from '../data/ports.js';
import { say } from '../data/guest.js';
import { farOf } from '../sim/far.js';
import { guestCard, guestWindow } from './guestgames.js';
import { lightsOut, words } from './guestvisit.js';
import { SHIP_TYPES } from '../data/ships.js';
import { GOODS } from '../data/goods.js';
import { TRIDENT, TRIDENT_GAMES, TRIDENT_HOSTS } from '../data/trident.js';
import { TRIDENT_PRESS } from '../data/tridentpress.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { cratePending, buyWreck, crateChoice, carryGrain, grainRun, loadWhy, searchPort, setErrand, starTowns, wreckPort } from '../sim/trident/acts.js';
import { namesOf, prizePending, takePrize, tridentNow, tridentRows } from '../sim/trident.js';
import { enterCount, enteredIds, enterOpen } from '../sim/trident/enter.js';
import { oddLoad } from '../sim/trident/cargo.js';
import { flagsLeft, standing as flagsUp } from '../sim/trident/ten.js';
import { GRAIN_PORTS, grainAboard } from '../sim/trident/granary.js';
import { promiseNeed, sealPromise, sealWhy } from '../sim/trident/promise.js';
import { searchWhy, searchesLeft } from '../sim/trident/crate.js';
import { enterMakeover, makeoverOpen, makeoverResult } from '../sim/trident/makeover.js';
import { holdFor, newShipPrice } from '../sim/economy.js';
import { prizeChoices, tenth } from '../sim/trident/prizes.js';
import { alive, harbourOwner, live, summerProfit } from '../sim/trident/kit.js';
import { genNow } from '../sim/tech.js';
import { buyingPower } from '../sim/actions.js';
import { isIdle, portName, shipById, shipsOf, standing } from '../sim/core.js';
import { getLang, tr } from '../i18n.js';
import { FEW } from './maptrident.js';
import { advisorPortrait } from './advisors.js';
import { animationsOn } from './motion.js';
import { shipMarkup } from './shipart.js';
import { restText } from './seaorder.js';
import { homeTag, wonBonusBox } from './homebonus.js';
import { artKey } from './futureships.js';
import { flagSVG } from './flags.js';
import { scenesOn } from './scenes.js';
import { but, lockEl, pro, reasonsEl } from './tile.js';
import { h, bar, date, dialog, money, num, num1, tonnes, payText } from './dom.js';
import { openStage } from './challengefilm.js';
import { tridentFilm, tridentYear } from './tridentfilm.js';
import { tridentNext, tridentNight } from './tridentgala.js';
import { tridentPrize } from './tridentprize.js';
import { badge, closeWindow, errandTick, headed, leaveTo, portButton, reach, row, signed, signUp, sumLine, whereIs } from './summerkit.js';
import { SUMMER, workWords } from './summergames.js';

const D = 24;
const daysLeft = (state, t) => Math.max(0, Math.ceil((t - state.t) / D));

// ---------- Le classement ----------
// Le compte d'une compagnie, selon le jeu. mine : le joueur (une promesse scellée ne se dit qu'à lui avant le 31 août).
function score(now, r, mine) {
  if (SUMMER[now.game]) return SUMMER[now.game].score(r, now);
  if (now.game === 'ninety') return `${r.v} pays`;
  if (now.game === 'ten') return r.v > 1 ? `${r.v} drapeaux debout` : r.v ? '1 drapeau debout' : 'Aucun drapeau debout';
  if (now.game === 'granary') return tonnes(r.qty); // qty : une soirée d'une ancienne partie compte encore des voyages dans v
  if (now.game === 'crate') return r.ok ? 'Caisse trouvée' : r.v > 1 ? `${r.v} ports fouillés` : r.v ? '1 port fouillé' : 'Aucun port fouillé';
  if (now.game === 'promise') return now.closed || mine ? `+${r.v} %` : 'Enveloppe scellée';
  return r.gone ? 'Navire vendu ou perdu' : signed(r.v);
}
const detail = (now, r) => (SUMMER[now.game] ? SUMMER[now.game].detail(now, r) : !now.closed && (now.game === 'ten' || now.game === 'crate' && !now.data.found) ? `${r.left} en réserve` : now.game === 'promise' && now.closed ? (r.ok ? `tenue : ${money(r.got)}` : `rompue : ${money(r.got)} sur ${money(r.need)}`)
  : now.game === 'makeover' && !r.gone ? `état ${num(r.condition)} %` : null);
// Une place se mérite : rien fait encore, des ports fouillés sans la caisse ou une promesse rompue ne classent personne.
const ranked = (now, r) => SUMMER[now.game]?.ranked ? SUMMER[now.game].ranked(r) : r.ok || (now.game === 'makeover' ? !r.gone : now.game === 'pairs' || (now.game !== 'crate' && now.game !== 'promise' && r.v > 0));
// Une ligne, une compagnie ; ou une équipe (pairs.js) : r.all.
const has = (r, cid) => r.cid === cid || !!r.all?.includes(cid);
export function rankingEl(state, now, cid) {
  const rows = tridentRows(state, now), out = state.companies.filter((c) => !c.bankrupt && !rows.some((r) => has(r, c.id)));
  const line = (ids, place, text, more, cls = '') => h('div.tri-rank', { class: `${ids.includes(cid) ? 'me' : ''} ${cls}` }, [h('span.tri-place', place), h('span.tri-badges', ids.map((id) => badge(state.companies[id]))), h('span.tri-co', { 'data-no-tr': '', title: namesOf(state, ids) }, namesOf(state, ids)), h('span.tri-val', [h('b', text), more ? h('small', more) : null])]);
  const hidden = now.game === 'promise' && !now.closed; // les enveloppes : pas d'ordre avant qu'elles s'ouvrent
  return h('div.tri-ranks', { title: TRIDENT_GAMES[now.game].tie || null }, [
    ...rows.map((r, i) => line(r.all || [r.cid], hidden ? '✉' : ranked(now, r) ? String(i + 1) : '–', score(now, r, r.cid === cid), detail(now, r), now.closed && now.won?.cid === r.cid ? 'win' : '')),
    ...out.map((c) => line([c.id], '–', SUMMER[now.game]?.absent ? SUMMER[now.game].absent : now.game === 'promise' ? 'Rien de scellé' : now.game === 'ninety' ? 'Pas de navire choisi' : now.game === 'makeover' ? 'Pas de navire' : 'Rien encore', null, 'off')),
  ]);
}
// La place d'une compagnie : 1 et plus, ou null si elle n'est pas au classement ou si rien ne se dit encore.
const placeOf = (state, now, cid) => { if (now.game === 'promise' && !now.closed) return null; const i = tridentRows(state, now).findIndex((r) => has(r, cid) && ranked(now, r)); return i < 0 ? null : i + 1; };

// ---------- Porter du grain (le grenier vide) ----------
// Un seul bouton, le même dans la fenêtre de Grace et sur la page du navire : il va chercher le grain et le porte tout seul. Un navire
// occupé s'y mettra dès qu'il sera libre.
const free = (s) => isIdle(s) && !s.cargo && !s.dark;
const grainRoad = (from, to) => `Du grain de ${portName(from)} à ${portName(to)}`;
const lossText = (run) => (run.loss > 0 ? `Perte ≈ ${money(run.loss)}` : `Marge ≈ ${money(-run.loss)}`);
const runFacts = (run) => h('span.small', [`livré le ${date(run.eta, true)} · `, h('span', { class: run.loss > 0 ? 'neg' : 'pos' }, lossText(run))]);
const carryButton = (app, ship, run, after = null) => h('button.btn.small.primary', { 'data-grain': ship.id, title: `Payé ${money(run.pay)}. ${lossText(run)}, voyage à vide compris.`, onclick: () => {
  const r = app.act(() => carryGrain(app.state, app.ctx, ship.id), { sound: run.from === ship.port ? 'crates' : null });
  if (!r?.ok) return;
  app.toast(r.next ? `Dès qu'il sera libre, le ${ship.name} portera du grain de ${portName(r.run.from)} à ${portName(r.run.to)}.` : r.run.from === ship.port ? `Le ${ship.name} charge du grain et partira tout seul pour ${portName(r.run.to)}.` : `Le ${ship.name} va chercher du grain à ${portName(r.run.from)}, puis part tout seul pour ${portName(r.run.to)}.`);
  after?.();
} }, free(ship) ? 'Porter du grain' : 'Porter du grain ensuite');
// L'ordre donné : pour l'instant (le port où il charge), ou pour après son voyage (sim/trident/acts.js carryGrain).
const grainOrder = (state, ctx, ship) => { const E = ship.errand?.k === 'grain' && !(ship.errand.next && free(ship)) ? ship.errand : null, run = E?.next ? grainRun(state, ctx, ship) : E && { from: E.port, to: E.to }; return run && { road: grainRoad(run.from, run.to), next: !!E.next }; };
const dropButton = (app, ship, after = null) => h('button.btn.small.ghost', { title: 'Il finit son voyage, sans charger de grain.', onclick: () => { app.act(() => setErrand(app.state, ship.id, null, false)); after?.(); } }, 'Annuler');

// ---------- Ce qu'un navire peut faire ----------
// Le défi sur la page d'un navire (ui/panel-ship.js), ou null.
export function shipChallenge(app, ship) {
  const { state } = app, now = live(state);
  if (!now || (ship.owner !== app.ui.activeCompany && now.game !== 'paint')) return null; // le tableau : chacun peut nommer le navire d'un autre
  const cid = ship.owner, to = headed(state, ship), line = (...kids) => h('div.tri-line', kids);
  if (SUMMER[now.game]?.ship) { const own = SUMMER[now.game].ship(app, now, ship, to); if (own) return own; }
  if (now.game === 'ninety') {
    if (now.data.ship[cid] !== ship.id) return null;
    const flags = now.data.seen[cid]?.flags || [], dest = to && PORTS[to].flag;
    return line('🔱 ', h('b', `Tour du monde : ${flags.length} pays`), dest ? h('span.muted', ['· ', h('span', flags.includes(dest) ? `${FLAGS[dest].name} compte déjà` : loadWhy(state, ship, to) || `${FLAGS[dest].name} serait un pays de plus`)]) : null);
  }
  if (now.game === 'makeover') {
    const p = now.data.pick[cid];
    return p?.ship === ship.id ? line('🔱 ', h('b', `La seconde jeunesse : ${signed(makeoverResult(state, ship, p.price).k * 100)}`), h('span', { class: ship.condition < TRIDENT.makeover.need ? 'neg' : 'pos' }, ` · état ${num(ship.condition)} % sur ${TRIDENT.makeover.need} % exigés le 31 août`)) : null;
  }
  if (now.game === 'granary') {
    const load = grainAboard(state, now, ship);
    if (load) return line('🔱 ', h('span', ship.port === load.to && !ship.cargo.contractId ? `Vendu ici, ce grain compte pour le grenier : ${tonnes(load.qty)}` : `Ce grain compte pour le grenier : ${tonnes(load.qty)}`));
    if (ship.cargo?.good === 'cereales' && !ship.cargo.contractId) return line('🔱 ', h('span', `Ce grain comptera pour le grenier à ${now.data.ports.map(portName).join(', ')}.`));
    const order = grainOrder(state, app.ctx, ship);
    if (order) return line('🔱 ', order.next ? h('span', 'Ensuite :') : null, order.next ? ' ' : null, h('span', order.road), h('span.tri-carry', dropButton(app, ship)));
    const run = free(ship) ? grainRun(state, app.ctx, ship) : null;
    // Dans le port où il chargerait, la même cargaison est en tête de ses contrats (ui/panel-ship.js) : pas deux fois.
    return run && !run.late && run.from !== ship.port ? line('🔱 ', h('span', `${grainRoad(run.from, run.to)} · ${tonnes(run.qty)}`), h('span.tri-carry', [carryButton(app, ship, run), runFacts(run)])) : null;
  }
  const tick = to ? errandTick(app, ship, to) : null;
  if (now.game === 'crate' && isIdle(ship) && !to) {
    const why = searchWhy(state, cid, ship.port);
    return why ? line('🔱 ', h('span.muted', why)) : line('🔱 ', h('span', 'La caisse de Viktor est peut-être ici.'), ' ', h('button.btn.small', { onclick: () => app.act(() => searchPort(state, ship.id)) }, 'Fouiller le port (1 jour)'));
  }
  return tick ? line(tick) : null;
}

// ---------- La fenêtre : ce que l'on fait, jeu par jeu ----------
const flagChip = (code) => h('span.tri-flag', { title: FLAGS[code].name, html: flagSVG(code) });

const ACTIONS = {
  ninety(app, now, cid, redraw) {
    const seen = now.data.seen[cid]?.flags || [];
    // Vite, partout, avec des cales qui prennent de tout : ce qui compte pour ce tour du monde, dit pour chacun.
    return signUp(app, now, cid, redraw, {
      mine: (s) => [row(app.state, s, `${SHIP_TYPES[s.type].name} · ${whereIs(app.state, s)}`, h('b.tri-big', `${seen.length} pays`), 'on'), seen.length ? h('div.tri-flags', seen.map(flagChip)) : h('p.muted.small', 'Aucun pays encore : le prochain déchargement compte.')],
      sub: (s) => `${SHIP_TYPES[s.type].name} · ${num1(SHIP_TYPES[s.type].speed)} nœuds · ${reach(SHIP_TYPES[s.type])}`,
    });
  },
  ten(app, now, cid) {
    const { state } = app, left = flagsLeft(now, cid), up = Object.entries(now.data.at).filter(([, f]) => f.cid === cid).map(([p]) => p), n = flagsUp(now, cid);
    const going = shipsOf(state, cid).map((s) => ({ s, to: headed(state, s) })).filter((x) => x.to && !x.s.seized && !x.s.hijacked);
    const c = state.companies[cid], pin = (cls) => h('span.tri-pin', { class: cls, style: { '--c': c.color } });
    return [h('h3', 'Vos drapeaux'),
      h('div.tri-pins', { title: `${n} debout, ${left} en réserve, ${TRIDENT.flags - n - left} tombés` }, [...Array.from({ length: n }, () => pin('up')), ...Array.from({ length: left }, () => pin('left')), ...Array.from({ length: Math.max(0, TRIDENT.flags - n - left) }, () => pin('down'))]),
      h('p.muted.small', 'Les drapeaux de toutes les compagnies sont plantés sur la carte.'),
      up.length ? h('p.small', [h('b', 'Debout :'), ' ', h('span', up.map(portName).join(', '))]) : h('p.muted.small', 'Aucun drapeau debout. Cochez la case d\'un navire qui va livrer : le drapeau se plante au déchargement.'),
      going.length ? h('h3', 'Vos navires en route') : null, ...going.map(({ s, to }) => row(state, s, whereIs(state, s), errandTick(app, s, to)))];
  },
  granary(app, now, cid, redraw) {
    const { state, ctx } = app, X = now.data, fill = Math.min(1, X.got / X.goal), mine = shipsOf(state, cid).filter((s) => holdFor(s.type, 'cereales') && !s.seized && !s.hijacked);
    const busy = [], rows = [];
    // Chaque navire, dans l'ordre où l'on s'en sert : libre, en train de porter du grain, occupé (le même bouton, pour après), trop tard.
    // En une ligne : ceux qui ne peuvent pas y aller (désarmé, cargaison noire, trop loin).
    for (const s of mine) {
      const load = grainAboard(state, now, s), order = grainOrder(state, ctx, s), run = order ? null : grainRun(state, ctx, s), idle = free(s);
      // Où il est (et le grain qu'il porte déjà), puis ce qu'il porterait ou portera : tout de suite, ou ensuite.
      const at = load ? `${whereIs(state, s)} · ${tonnes(load.qty)}` : whereIs(state, s), here = load && isIdle(s) && !s.cargo.contractId && s.port === load.to;
      const sub = (road, next) => [h('div', at), h('div', next ? [h('span', 'Ensuite :'), ' ', h('span', road)] : road)];
      if (here) rows.push([1, row(state, s, at, h('button.btn.small.primary', { onclick: () => { closeWindow(); app.open('ship', s.id, 'negoce'); } }, 'Vendre ici'), 'on')]);
      else if (order) rows.push([1, row(state, s, sub(order.road, order.next), dropButton(app, s, redraw), 'on')]);
      else if (run && !run.late) rows.push([load ? 1 : idle ? 0 : 2, row(state, s, sub(`${grainRoad(run.from, run.to)} · ${tonnes(run.qty)}`, !idle), h('div.tri-carry', [carryButton(app, s, run, redraw), runFacts(run)]), load ? 'on' : '')]);
      else if (load) rows.push([1, row(state, s, at, null, 'on')]);
      else if (run) rows.push([3, row(state, s, at, h('span.small.muted', 'Trop tard : il arriverait après le 31 août'))]);
      else busy.push(s);
    }
    return [h('h3', 'Le grenier, pour tout le monde'), h('div.tri-fill', [bar(fill, { good: 0, warn: 0 }), h('b', `${tonnes(X.got)} sur ${tonnes(X.goal)}`)]),
      h('div.tri-ports', [GOODS.cereales.icon, h('b', 'Livrer à'), ...X.ports.map((p) => portButton(app, p))]),
      h('p.small', X.full != null ? `Plein : ${TRIDENT.granary.virtue} points de vertu fin août pour tous ceux qui ont aidé, et ${TRIDENT.granary.xp} jours d'expérience à l'équipage pour chaque voyage. Le prix se joue encore jusque-là.`
        : `S'il se remplit : ${TRIDENT.granary.virtue} points de vertu pour tous ceux qui ont aidé, et ${TRIDENT.granary.xp} jours d'expérience à l'équipage pour chaque voyage.`),
      X.full != null ? null : h('p.small.warn-text', `⚠ S'il n'est pas plein le 31 août : personne ne gagne, et des pirates s'installent un an autour de ces trois ports.`),
      h('h3', 'Vos navires'),
      ...rows.sort((a, b) => a[0] - b[0]).map(([, el]) => el),
      busy.length ? h('div.tri-ports', [h('span.small.muted', 'Pas disponibles :'), ...busy.map((s) => h('button.tri-port', { 'data-no-tr': '', title: tr(whereIs(state, s)), onclick: () => leaveTo(app, 'ship', s.id) }, s.name))]) : null,
      mine.length ? null : h('p.muted.small', 'Aucun de vos navires ne peut porter de grain.'),
      h('p.muted.small', 'Le grain se charge ici, par un navire qui peut en porter :'), h('div.tri-ports', GRAIN_PORTS.map((p) => portButton(app, p)))];
  },
  promise(app, now, cid, redraw) {
    const { state } = app, c = state.companies[cid], sealed = now.data.sealed[cid], why = sealWhy(state, cid), base = promiseNeed(now, cid, 0);
    if (sealed) {
      const need = promiseNeed(now, cid), got = summerProfit(state, c), k = Math.max(0, Math.min(1, got / need));
      return [h('h3', 'Votre enveloppe'), h('p.tri-big', `+${sealed.p} % : ${money(need)} cet été`), h('div.tri-fill', [bar(k, { good: 0, warn: 0 }), h('b', `${money(got)} gagnés depuis le 1er juin`)]), h('p.muted.small', 'Fret, négoce, carburant, salaires, réparations, impôts : tout ce qui passe dans vos comptes. Acheter ou vendre un navire n\'y change rien.')];
    }
    if (why) return [lockEl(why)];
    const slider = h('input.range', { type: 'range', min: 0, max: TRIDENT.promise.max, step: TRIDENT.promise.step, value: 20, 'aria-label': 'Votre promesse' }), out = h('p.tri-big');
    const upd = () => { out.textContent = `+${slider.value} % : ${money(promiseNeed(now, cid, +slider.value))} cet été`; };
    slider.addEventListener('input', upd); upd();
    const m = c.lastMonth, last = m ? Object.entries(m).reduce((a, [k, v]) => (typeof v === 'number' && k !== 'rachats' && k !== 'trident' ? a + v : a), 0) : 0;
    return [h('h3', 'Votre promesse'), h('p.small', state.trident.summer[cid] > 0 ? `La barre : ${money(base)}, ce que votre compagnie a gagné l'été dernier.` : `La barre : ${money(base)}, une part de ce que vaut votre compagnie.`), out, slider,
      h('p.muted.small', `Le mois dernier, vous avez gagné ${money(last)}. Une promesse rompue ne coûte rien, mais ne gagne rien.`),
      h('button.btn.primary', { onclick: () => { app.act(() => sealPromise(state, cid, +slider.value)); redraw(); } }, 'Sceller l\'enveloppe')];
  },
  crate(app, now, cid, redraw) {
    const { state } = app, X = now.data, left = X.left.filter((p) => !X.searched[p]), poss = new Set(left);
    if (X.found) return [h('p', X.found.cid === cid ? `Vous l'avez trouvée à ${portName(X.found.port)}.` : `${state.companies[X.found.cid].name} l'a trouvée à ${portName(X.found.port)}.`), cratePending(state, cid) ? h('button.btn.primary', { onclick: async () => { await crateDialog(app); redraw(); } }, 'Que faire de la caisse ?') : null];
    const tries = searchesLeft(now, cid), ships = tries > 0 ? shipsOf(state, cid).filter((s) => !s.seized && !s.hijacked) : [], here = ships.filter((s) => isIdle(s) && poss.has(s.port)), going = ships.map((s) => ({ s, to: headed(state, s) })).filter((x) => x.to && poss.has(x.to));
    return [h('h3', 'Ce que l\'on sait'), h('ol.tri-clues', X.clues.map((c) => h('li', c.text))),
      X.clues.length < TRIDENT.crate.clues ? h('p.muted.small', `Prochain indice le ${date(X.next, true)}.`) : null,
      h('h3', left.length > 1 ? `Encore ${left.length} ports possibles` : 'Un seul port possible'), h('div.tri-ports', left.map((p) => portButton(app, p))),
      left.length > FEW ? h('button.btn.small', { onclick: () => { app.ui.crateShown = !app.ui.crateShown; app.map.dirty = true; if (app.ui.crateShown) closeWindow(); else redraw(); } }, app.ui.crateShown ? 'Ne plus les montrer sur la carte' : 'Les montrer sur la carte') : h('p.muted.small', 'La carte les montre.'),
      h('h3', tries > 1 ? `Il vous reste ${tries} fouilles` : tries ? 'Il vous reste une fouille' : 'Vos fouilles sont faites'),
      ...here.map((s) => row(state, s, `à quai à ${portName(s.port)}`, h('button.btn.small.primary', { onclick: () => { app.act(() => searchPort(state, s.id)); redraw(); } }, 'Fouiller (1 jour)'))),
      ...going.map(({ s, to }) => row(state, s, whereIs(state, s), errandTick(app, s, to))),
      here.length || going.length || !tries ? null : h('p.muted.small', 'Aucun de vos navires n\'est dans l\'un de ces ports, ni en route vers l\'un d\'eux.')];
  },
  makeover(app, now, cid, redraw) {
    const { state, ctx } = app, c = state.companies[cid], p = now.data.pick[cid], s = p && shipById(state, p.ship), need = TRIDENT.makeover.need;
    if (p && (!s || s.owner !== cid)) return [h('p.muted', 'Votre navire n\'est plus à vous : rien à montrer fin août.')];
    if (s) {
      const r = makeoverResult(state, s, p.price);
      return [h('h3', 'Votre navire'), row(state, s, `${SHIP_TYPES[s.type].name} · ${whereIs(state, s)}`, h('button.btn.small', { onclick: () => leaveTo(app, 'ship', s.id) }, 'Le navire'), 'on'),
        sumLine('Ce qu\'il vaut aujourd\'hui', money(r.worth)), sumLine('Ce qu\'il a gagné, réparations déduites', money(r.earned)), sumLine('Son prix', `−${money(p.price)}`), sumLine('Résultat pour un dollar de prix', signed(r.k * 100), 'total'),
        s.condition < need ? h('p.small.warn-text', `⚠ État ${num(s.condition)} % : il en faut ${need} % le 31 août, sinon il ne compte pas.`) : h('p.small.pos', `État ${num(s.condition)} % : au-dessus des ${need} % exigés.`)];
    }
    if (!makeoverOpen(state)) return [lockEl('Il fallait choisir avant le 1er juillet.')];
    const finds = (now.data.finds[cid] || []).map((f) => ({ f, s: shipById(state, f.ship) })).filter((x) => x.s?.owner === cid);
    const lot = (l) => {
      const T = SHIP_TYPES[l.type], b = buyingPower(state, c, l.price), port = wreckPort(state, ctx, c, l);
      const buy = () => { const r = app.act(() => app.withRng((rng) => buyWreck(state, ctx, rng, cid, l.i, { loan: b.miss > 0 })), { sound: 'pay' }); if (r?.ok) redraw(); };
      return h('div.tri-lot', [h('span.tri-lot-art', { html: shipMarkup(l.type, { condition: l.condition, age: l.age, color: '#6e7a82', logo: 'ancre', name: l.name, seed: l.i + l.name, gen: l.gen, look: l.look, slot: 'card' }) }),
        h('div.tri-name', { 'data-no-tr': '' }, l.name), h('div.small', T.name), h('div.small.muted', `${num(l.age)} ans · état ${num(l.condition)} % · livré à ${portName(port)}`),
        b.short ? lockEl(`Il manque ${money(b.short)}`) : null,
        h('button.btn.pay.small', { disabled: !!b.short, onclick: buy }, payText(b.miss && !b.short ? `Emprunter ${money(b.miss)} et acheter · ${money(l.price)}` : `Acheter · ${money(l.price)}`))]);
    };
    return [h('h3', 'Les cinq d\'Augustin'), h('p.muted.small', `Les mêmes pour toutes les compagnies, chacune reçoit le sien. Avant le 1er juillet. Un navire acheté en juin au courtier sous ${TRIDENT.makeover.under} % d'état peut aussi concourir.`),
      h('div.tri-lots', now.data.lots.map(lot)),
      ...finds.map(({ f, s: x }) => row(state, x, `${SHIP_TYPES[x.type].name} · payé ${money(f.price)}`, h('button.btn.small', { onclick: () => { app.act(() => enterMakeover(state, cid, x.id)); redraw(); } }, 'L\'inscrire')))];
  },
};

// ---------- La fenêtre du défi ----------
const prizeEl = (state, now) => {
  const H = TRIDENT_HOSTS[now.host], T = now.ship && SHIP_TYPES[now.ship.type], cash = T ? tenth(state) - newShipPrice(state, now.ship.type) : 0; // le complément en argent, au cours du jour
  return h('div.tri-prize', [h('small', 'À gagner'), h('b', H.prize), h('span.small', !T ? H.what : cash >= 1e5 ? `Le ${now.ship.name}, ${T.name.toLowerCase()} neuf, et environ ${money(cash)}.` : `Le ${now.ship.name}, ${T.name.toLowerCase()} neuf.`)]);
};
const whenEl = (state, now) => h('span.tri-when', now.closed ? `La nuit du Trident : le 15 septembre, dans ${daysLeft(state, now.gala)} j` : `Jusqu'au 31 août : encore ${daysLeft(state, now.end)} j`);
// Ce que dit l'hôte dans la fenêtre. Au grenier, Grace suit ce qui se passe : l'annonce, puis le grenier plein, puis ses mots du journal.
const hostSays = (now, G) => (now.game !== 'granary' ? G.say : now.closed ? TRIDENT_PRESS.granary[now.won ? 'won' : 'none'].words : now.data.full != null ? G.full : G.say);
// first : le 1er juin d'un hôte de passage, avant que les lumières s'éteignent (juneShow).
export function challengeDialog(app, { first = false, shown = null } = {}) {
  const { state } = app, now = tridentNow(state);
  if (!now) return null;
  const H = TRIDENT_HOSTS[now.host], G = TRIDENT_GAMES[now.game], wrap = h('div.tri', { style: { '--host': H.color } });
  const redraw = () => {
    if (now.host === 'guest') { wrap.replaceChildren(...guestWindow(app, now, whenEl(state, now), first)); return; }
    const cid = app.ui.activeCompany, w = now.won && state.companies[now.won.cid], team = now.won?.all?.length > 1 ? now.won.all : null, act = SUMMER[now.game]?.act || ACTIONS[now.game];
    wrap.replaceChildren(
      h('div.tri-top', [advisorPortrait(now.host, 132), h('div.tri-say', [h('span.tri-who', { 'data-no-tr': '' }, H.name), h('div.tri-game', G.name), h('p', hostSays(now, G))]), h('div.tri-side', [prizeEl(state, now), whenEl(state, now)])]),
      h('ul.tri-rules', [h('li', G.win), h('li', G.limit), h('li.muted', 'Ne pas jouer ne coûte rien.')]),
      h('div.tri-cols', [
        h('div.tri-do', now.closed ? [h('h3', 'C\'est fini'), h('p', w ? (team?.includes(cid) ? 'Votre équipe l\'emporte. Un trident pour chacune et le prix, partagé, le 15 septembre.' : team ? `${namesOf(state, team)} l'emportent. Un trident pour chacune et le prix, partagé, le 15 septembre.` : w.id === cid ? 'Vous l\'emportez. Le trident et son prix vous attendent le 15 septembre.' : `${w.name} l'emporte. Le trident et son prix seront remis le 15 septembre.`) : `Personne ne l'emporte : ${H.name} garde son trident.`), now.game === 'crate' && cratePending(state, cid) ? h('button.btn.primary', { onclick: async () => { await crateDialog(app); redraw(); } }, 'Que faire de la caisse ?') : null] : act(app, now, cid, redraw).filter(Boolean)),
        h('div.tri-board', [h('h3', now.closed ? 'Classement final' : 'Classement du jour'), rankingEl(state, now, cid)]),
      ]),
    );
  };
  redraw();
  shown?.(() => { first = false; redraw(); });
  return dialog({ title: `Le Trident des Sept Mers ${now.year}`, body: wrap, cls: 'tri-dialog', shake: false, buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}

// ---------- La caisse de Viktor, trouvée ----------
export async function crateDialog(app) {
  const { state } = app, cid = app.ui.activeCompany, F = cratePending(state, cid), c = state.companies[cid];
  if (!F) return;
  const towns = starTowns(c), pick = h('select.input', towns.map((p) => h('option', { value: p }, portName(p)))), C = TRIDENT.crate;
  const v = await dialog({
    title: 'La caisse de Viktor', cls: 'tri-crate', shake: false,
    body: h('div', [
      h('p', `Vos hommes l'ont trouvée à ${portName(F.port)}. Elle est lourde, et clouée. Le trident est déjà à vous.`),
      h('div.tri-two', [
        h('div.card', [h('div.card-main', [h('div.card-title', 'La rendre à Viktor'), reasonsEl([pro(`${money(F.back)} de récompense`), pro(`💚 +${C.back.virtue} de vertu`)])])]),
        h('div.card.dark-deal', [h('div.card-main', [h('div.card-title', 'La vendre'), reasonsEl([pro(money(F.sell)), towns.length ? pro('Une étoile de plus auprès d\'un gang') : null, but('Aucune vertu')]), towns.length ? h('label.tri-town', ['À quelle ville ? ', pick]) : null])]),
      ]),
    ]),
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: 'La vendre', value: 'sell' }, { label: 'La rendre', value: 'back', kind: 'primary' }],
  });
  if (v) app.act(() => crateChoice(state, cid, v, v === 'sell' ? pick.value : null), { sound: 'cash' });
}

// ---------- La carte des opportunités, les notifications ----------
export const challengeOpen = (state) => { const now = live(state); return now ? { key: `trident:${now.year}`, kind: 'trident', n: now, open: true } : null; };
// Où livrer, quand le jeu a ses ports (choix du propriétaire, 2026-12-29) : un toucher ouvre le port, comme sur la carte d'une aide (ui/opps.js).
const GOAL = {
  granary: { icon: GOODS.cereales.icon, say: 'Livrer à', ports: (X) => X.ports },
  cities: { icon: '⚓', say: 'Livrer à', ports: (X) => X.ports },
  light: { icon: '⚙', say: 'Pièces à rapporter à', ports: (X) => [X.port] },
};
function goalRow(app, now) {
  const G = GOAL[now.game];
  return G ? h('div.opp-from', [G.icon, h('span.small', G.say), ...G.ports(now.data).map((p) => h('button.opp-port', { type: 'button', onclick: () => { app.open('port', p); app.map.centerOn(PORTS[p].lon, PORTS[p].lat, Math.max(app.map.view.scale, 4)); } }, portName(p)))]) : null;
}
export function challengeCard(app, o) {
  const { state } = app, now = o.n, cid = app.ui.activeCompany, H = TRIDENT_HOSTS[now.host], G = TRIDENT_GAMES[now.game], guest = now.host === 'guest', place = guest ? null : placeOf(state, now, cid), todo = unsigned(state, cid);
  if (guest) return guestCard(now, () => challengeDialog(app), daysLeft(state, now.end));
  // Sans place au classement : votre enveloppe est scellée, il est trop tard pour en être, ou c'est à vous de jouer.
  const [sum, sub] = place ? [`${place} / ${now.game === 'pairs' ? tridentRows(state, now).length : alive(state).length}`, 'au classement'] : now.data.sealed?.[cid] ? ['✔', 'Enveloppe scellée'] : missed(state, now, cid) ? ['–', 'trop tard'] : ['À vous', 'de jouer'];
  return {
    head: [h('span.opp-icon', '🔱'), h('b', G.name)],
    sum, sub: h('span', sub),
    shut: null,
    reasons: [pro(H.prize), todo ? but(todo) : null].filter(Boolean),
    row: goalRow(app, now),
    facts: `Le défi de ${H.name}, encore ${daysLeft(state, now.end)} j`,
    actions: [h('button.btn.small.primary', { type: 'button', onclick: () => challengeDialog(app) }, 'Voir')],
    more: [h('b', `Le Trident des Sept Mers ${now.year}`), h('div', G.win), h('div', G.limit), h('div', 'Ne pas jouer ne coûte rien.')],
  };
}
// La date pour s'engager est passée sans vous (un navire à inscrire ou une cargaison à charger avant le 1er juillet ; Max : une promesse avant le 10 juin).
const missed = (state, now, cid) => (enterCount(now.game) ? !enteredIds(now, cid).length && !enterOpen(state, now)
  : now.game === 'cargo' ? !oddLoad(now, cid) && !now.data.had?.[cid] && !enterOpen(state, now)
  : now.game === 'promise' ? !!sealWhy(state, cid) : now.game === 'makeover' && !now.data.pick[cid] && !makeoverOpen(state));
// Ce qu'il reste à faire pour en être, avec sa date ; null si vous en êtes, ou si c'est trop tard.
function unsigned(state, cid) {
  const now = live(state);
  if (now && enterCount(now.game) && !enteredIds(now, cid).length && enterOpen(state, now)) return enterCount(now.game) > 1 ? 'Choisir vos navires avant le 1er juillet' : 'Choisir votre navire avant le 1er juillet';
  if (now?.game === 'cargo' && !now.data.sold[cid] && !oddLoad(now, cid) && (enterOpen(state, now) || now.data.had?.[cid])) return now.data.had?.[cid] ? 'Remettre la cargaison de Max sur un navire' : 'Charger la cargaison de Max avant le 1er juillet';
  if (now?.game === 'promise' && !sealWhy(state, cid)) return 'Sceller votre promesse avant le 10 juin';
  if (now?.game === 'makeover' && !now.data.pick[cid] && makeoverOpen(state)) return 'Acheter votre navire avant le 1er juillet';
  return null;
}
export function challengeAlerts(state, cid, add) {
  const now = tridentNow(state), F = cratePending(state, cid), go = { trident: true };
  if (prizePending(state, cid)) add('watch', '🔱', 'Votre prix de la nuit du Trident vous attend : à vous de choisir.', { tridentPrize: true }, ['Trident des Sept Mers', 'un prix à choisir']);
  if (F) add('watch', '🔱', 'Vous avez trouvé la caisse de Viktor : la rendre, ou la vendre ?', { tridentCrate: true }, ['La caisse de Viktor', 'à rendre ou à vendre']);
  const todo = unsigned(state, cid);
  if (todo) add('info', '🔱', `Le défi de l'été, « ${TRIDENT_GAMES[now.game].name} ». ${todo}.`, go, ['Trident des Sept Mers', todo]);
  if (now && !now.closed) SUMMER[now.game]?.alerts?.(state, now, cid, add);
  const p = now && !now.closed && now.game === 'makeover' ? now.data.pick[cid] : null, s = p && shipById(state, p.ship);
  if (s?.owner === cid && s.condition < TRIDENT.makeover.need && now.end - state.t < 31 * D) add('watch', '🔱', `Le ${s.name} n'est qu'à ${num(s.condition)} % d'état : il en faut ${TRIDENT.makeover.need} % le 31 août pour le défi d'Augustin.`, { ship: s.id, tab: 'chantier' }, [s.name, `état ${num(s.condition)} % sur ${TRIDENT.makeover.need} %`]);
}
// Le port gagné chez Petruța, sur la page de ce port (ui/panels.js).
export function harbourLine(state, port, cid) {
  const c = harbourOwner(state, port);
  if (!c) return null;
  return h('div.tri-line', [badge(c, 18), ' ', h('span', c.id === cid ? 'Ce port est à votre nom : vous n\'y payez pas de droits, les concurrents vous versent les leurs, et son avantage de port d\'attache est à vous.' : `Ce port est au nom de ${c.name} : vos droits de port lui reviennent.`)]);
}

// ---------- 1er juin ----------
const filmsOn = () => scenesOn() && animationsOn();
const gameName = (g) => tr(TRIDENT_GAMES[g].name);
// n : la note du 1er juin (sim/trident.js open). La première année, l'annonce en entier ; ensuite, la roue s'arrête sur le jeu.
export async function juneShow(app, n) {
  if (n.host === 'guest' && scenesOn()) { // l'hôte annoncé commence sa phrase ; les lumières s'éteignent
    let on = null;
    const win = challengeDialog(app, { first: true, shown: (f) => { on = f; } });
    await new Promise((ok) => setTimeout(ok, 2600));
    await lightsOut(app, n.game, { dark: on });
    await win;
    return;
  }
  if (filmsOn()) {
    const S = openStage(app), lang = getLang(), games = [n.game, ...TRIDENT_HOSTS[n.host].games.filter((g) => g !== n.game)].map(gameName);
    await S.film(n.first ? tridentFilm({ lang, year: n.host }) : tridentYear({ lang, year: n.host, games }), { song: n.first ? 'trident' : 'tridentYear' });
    S.close();
  }
  await challengeDialog(app);
}

// ---------- La nuit du 15 septembre ----------
// Qui les films montrent : le joueur (sans id), un dirigeant et sa silhouette, ou une compagnie et son emblème.
function who(state, cid, me) {
  const c = state.companies[cid], leader = c.ai?.leader?.id;
  if (cid === me || c.human) return { name: c.captain || c.name, company: c.name, color: c.color, logo: c.logo, mood: c.mood };
  return { id: leader || `c${cid}`, name: leader ? LEADER_ROSTER[leader].name : c.name, company: c.name, color: c.color, logo: c.logo };
}
// La bande-son de la soirée, une seule chanson (TRACKS.tridentNight, ui/audio.js) : où chaque film y commence, la foule et les feux
// d'artifice qu'il lance : [son, seconde de la chanson, volume]. Mesurés sur les films (OPENING, VICTORY, CHOSEN, FINALE de
// ui/tridentgala.js, BANGS de ui/tridentprize.js) : chaque feu part 0,66 s avant son explosion.
const EVENING = {
  night: { from: 0, sounds: [['trident-feux-ouverture', 3.49, 0.75], ['trident-feux-victoire', 8.89, 0.74]] },
  prize: { from: 16.86, sounds: [['trident-foule', 20.55, 0.55], ['trident-feux-prix', 21.69, 0.725]] },
  next: { from: 26.86, last: true, sounds: [['trident-feux-hote', 32.94, 0.725], ['trident-feux-final', 35.94, 0.74]] },
};
const FIREWORKS = ['leo', 'petruta', 'max']; // leurs scènes de prix ont des feux ; celle de Viktor, un service rendu en secret, n'a pas la foule non plus
const prizeSounds = (host) => (host === 'viktor' ? [] : EVENING.prize.sounds.slice(0, FIREWORKS.includes(host) ? 2 : 1));
function prizeFilm(state, cid, p, lang, me) {
  const winner = who(state, cid, me), color = state.companies[cid].color, o = { lang, host: p.host, winner };
  if (p.ship) return tridentPrize({ ...o, ship: { type: p.ship.type, look: artKey(p.ship.type, p.ship.gen, [], p.ship.look), name: p.ship.name, ...(p.host === 'leo' ? { color } : {}) }, cash: p.cash });
  if (p.host === 'petruta') return tridentPrize({ ...o, port: tr(portName(p.port)) });
  if (p.host === 'grace') return tridentPrize({ ...o, side: p.side, before: p.before, after: p.after });
  if (p.host === 'max') return tridentPrize({ ...o, cash: p.cash });
  return tridentPrize({ ...o, favour: p.favour, target: p.target != null ? who(state, p.target, me) : undefined, before: p.before, after: p.after, what: tr('La prochaine amende') });
}
const WORK_DONE = { deep: 'un port plus profond', yard: 'un grand chantier naval', dock: 'un nouveau terminal' };
// Le prix, en une phrase : qui y gagne et qui le paie, « vous » quand c'est vous (la carte se lit aussi quand on a passé les
// films). tone : vert quand vous y gagnez, rouge quand c'est vous qui payez.
function prizeLine(state, p, cid, me) {
  if (p.host === 'guest') return { text: words(`isleNews${FAR_IDS.indexOf(p.port)}`, state.companies[cid].name), tone: cid === me ? 'pos' : null };
  const w = state.companies[cid].name, mine = cid === me, S = p.ship && SHIP_TYPES[p.ship.type].name.toLowerCase(), port = p.port && portName(p.port);
  const say = (text, tone = mine ? 'pos' : null) => ({ text, tone });
  if (p.host === 'leo') {
    if (p.cash) return say(mine ? `Le ${p.ship.name}, un ${S} neuf, vous attend à ${port}, avec ${money(p.cash)} à bord.` : `${w} reçoit le ${p.ship.name}, un ${S} neuf, avec ${money(p.cash)} à bord.`);
    return say(mine ? `Le ${p.ship.name}, un ${S} neuf, vous attend à ${port}.` : `${w} reçoit le ${p.ship.name}, un ${S} neuf.`);
  }
  if (p.host === 'augustin') return say(mine ? `Le ${p.ship.name} vous attend à ${port}. Il ne s'usera jamais.` : `${w} reçoit le ${p.ship.name}, un vieux cargo qui ne s'usera jamais.`);
  if (p.host === 'petruta' && p.work) return mine ? say(`Le port de ${port} est à vous, et le grand ouvrage y est bâti : ${WORK_DONE[p.work]}.`) : say(`Le port de ${port} est à ${w}, et le grand ouvrage y est bâti : ${WORK_DONE[p.work]}. Vous et les autres lui payez désormais vos droits de port là-bas.`, 'neg');
  if (p.host === 'petruta') return mine ? say(`Le port de ${port} est à vous, avec son avantage de port d'attache. Tous les concurrents vous y paient leurs droits de port.`) : say(`Le port de ${port} est à ${w}. Vous et les autres lui payez désormais vos droits de port là-bas.`, 'neg');
  if (p.host === 'grace') {
    if (p.side === 'chaos') return say(mine ? `Vous poussez le cap moral de ${num(p.before)} à ${num(p.after)}, vers le chaos, pour tout le monde.` : `${w} pousse le cap moral de ${num(p.before)} à ${num(p.after)}, vers le chaos, pour tout le monde.`, null);
    return say(mine ? `Le cap moral passe de ${num(p.before)} à ${num(p.after)}, vers l'ordre, pour tout le monde. Vous gagnez ${TRIDENT.compassVirtue} points de vertu.` : `Le cap moral passe de ${num(p.before)} à ${num(p.after)}, vers l'ordre, pour tout le monde. ${w} gagne ${TRIDENT.compassVirtue} points de vertu.`);
  }
  if (p.host === 'max' && p.team) {
    if (p.team.includes(me)) return { text: `Max partage son sac entre associées : ${money(p.cash)} pour vous.`, tone: 'pos' };
    return say(`Max partage son sac entre ${namesOf(state, p.team)} : ${money(p.cash)} chacune.`, null);
  }
  if (p.host === 'max') return say(mine ? `Max vous verse ${money(p.cash)}, un dixième de ce que valent toutes les compagnies.` : `Max verse ${money(p.cash)} à ${w}, un dixième de ce que valent toutes les compagnies.`);
  if (p.favour === 'wipe') return say(mine ? 'Viktor effacera votre prochaine amende, détention ou saisie.' : `Viktor effacera la prochaine amende, détention ou saisie de ${w}.`);
  if (p.favour === 'trust') return say(mine ? `Votre confiance passe de ${num(p.before)} à ${num(p.after)}.` : `La confiance de ${w} passe de ${num(p.before)} à ${num(p.after)}.`);
  const t = state.companies[p.target].name;
  if (p.target === me) return say(`${w} vous vise : votre confiance tombe de ${num(p.before)} à ${num(p.after)}.`, 'neg');
  return say(mine ? `Vous visez ${t} : sa confiance tombe de ${num(p.before)} à ${num(p.after)}.` : `${w} vise ${t} : sa confiance tombe de ${num(p.before)} à ${num(p.after)}.`);
}
// La carte du prix à choisir (vous avez gagné). host : 'any' = le second prix, chez un autre hôte. Rend { host, opt }, ou null (plus tard).
function choiceCard(state, cid, host, last, done) {
  const any = host === 'any', body = h('div.tri-choice'), foot = h('div.dialog-buttons');
  let at = any ? null : host, opt = null;
  const tile = (title, sub, value, on, tag = null) => h('button.tri-pick', { class: on ? 'on' : '', onclick: () => { opt = value; draw(); } }, [h('b', title), sub ? h('span.small', sub) : null, tag]);
  const draw = () => {
    const kids = [];
    if (any && !at) kids.push(h('div.tri-picks', Object.entries(TRIDENT_HOSTS).filter(([id]) => id !== last.host).map(([id, H]) => h('button.tri-pick', { onclick: () => { at = id; opt = null; draw(); } }, [advisorPortrait(id, 88), h('b', H.prize), h('span.small', H.what)]))));
    else {
      const ch = prizeChoices(state, cid, at, at === last.host ? last : null), same = (v) => JSON.stringify(v) === JSON.stringify(opt);
      if (at === 'petruta' && ch.works) { // « Le grand ouvrage » : les neuf pièces sont là, le port est connu, reste à dire ce qu'il devient
        opt ??= { port: ch.ports[0] };
        kids.push(h('p', `Les neuf pièces sont arrivées, et ${portName(ch.ports[0])} est à vous. Que bâtit-on ?`), h('div.tri-picks', ch.works.map((x) => { const [title, sub] = workWords(x); return tile(title, sub, { port: ch.ports[0], work: x.k }, opt.work === x.k); })));
      } else if (at === 'petruta') kids.push(h('p', 'Quel port portera votre nom ? Vous n\'y paierez plus de droits, chaque concurrent vous versera les siens, et son avantage de port d\'attache s\'ajoutera au vôtre.'), h('div.tri-picks.many', [...ch.ports].sort((a, b) => tr(portName(a)).localeCompare(tr(portName(b)))).map((p) => tile(portName(p), harbourOwner(state, p) ? `au nom de ${harbourOwner(state, p).name}` : FLAGS[PORTS[p].flag].name, { port: p }, same({ port: p }), p === state.companies[cid].homePort ? h('span.small.muted', 'Votre port d\'attache : vous avez déjà son avantage') : homeTag(p)))));
      else if (at === 'grace') kids.push(h('p', 'De quel côté poussez-vous le monde ?'), h('div.tri-picks', [tile('Vers l\'ordre', `Cap moral +${TRIDENT.compass}, 💚 +${TRIDENT.compassVirtue} pour vous`, { side: 'order' }, same({ side: 'order' }), h('span.small.muted', restText(state, 1))), tile('Vers le chaos', `Cap moral −${TRIDENT.compass}`, { side: 'chaos' }, same({ side: 'chaos' }), h('span.small.muted', restText(state, -1)))]));
      else if (at === 'viktor') kids.push(h('p', 'Que demandez-vous à Viktor ?'), h('div.tri-picks', ch.favours.flatMap((f) => (f === 'trust' ? [tile('Un mot pour vous', `🤝 +${TRIDENT.trust} de confiance (vous : ${num(standing(state.companies[cid]).confidence)})`, { favour: 'trust' }, same({ favour: 'trust' }))] : f === 'wipe' ? [tile('Un ami haut placé', 'Votre prochaine amende, détention ou saisie est effacée, une fois', { favour: 'wipe' }, same({ favour: 'wipe' }))]
        : ch.targets.map((t) => tile(`Un doute sur ${state.companies[t].name}`, `Sa confiance −${TRIDENT.trust}, jamais sous ${TRIDENT.trustFloor} (aujourd'hui ${num(standing(state.companies[t]).confidence)})`, { favour: 'doubt', target: t }, same({ favour: 'doubt', target: t })))))));
      else opt ??= {};
      if (!ch) kids.push(h('p', TRIDENT_HOSTS[at].what));
    }
    body.replaceChildren(...kids);
    foot.replaceChildren(...[at === 'petruta' && opt && opt.port !== state.companies[cid].homePort ? wonBonusBox(opt.port, state.companies[cid], false) : null, h('button.btn.ghost', { onclick: () => done(null) }, 'Plus tard'), any && at ? h('button.btn', { onclick: () => { at = null; opt = null; draw(); } }, 'Un autre prix') : null, h('button.btn.primary', { disabled: !at || !opt || (at === 'petruta' && at === last.host && !!last.build && !opt.work), onclick: () => done({ host: at, opt }) }, 'C\'est mon choix')].filter(Boolean));
  };
  draw();
  return h('div.tri-card', { style: { '--host': TRIDENT_HOSTS[last.host].color } }, [h('h2', any ? 'Le grand capitaine : un second prix, au choix' : TRIDENT_HOSTS[last.host].prize), any ? h('p', `C'est votre ${last.n}e trident : ce soir, un second prix chez un autre hôte.`) : null, body, foot]);
}
// La carte du soir : qui l'emporte, le classement, et la suite.
function nightCard(state, last, me, done, tail = null) {
  const H = TRIDENT_HOSTS[last.host], w = last.cid != null ? state.companies[last.cid] : null, guest = last.host === 'guest';
  return h('div.tri-card', { style: { '--host': H.color } }, [
    h('h2', last.team ? (last.team.includes(me) ? `Votre équipe soulève ${H.of}` : `${namesOf(state, last.team)} soulèvent ${H.of}`) : w ? (w.id === me ? `Vous soulevez ${H.of}` : `${w.name} soulève ${H.of}`) : guest ? last.said : `${H.name} garde son trident`),
    h('p.muted', `« ${TRIDENT_GAMES[last.game].name} »`),
    guest && w ? h('p', last.said) : null,
    rankingEl(state, { ...last, closed: true, won: w ? { cid: w.id } : null }, me),
    last.boat ? h('p.tri-won', { class: w.id === me ? 'pos' : '' }, [h('b', 'Le voilier de la course'), h('span', w.id === me ? `Le ${last.boat.name} est à vous : ${num(SHIP_TYPES.voilier.dwt)} t, aucun carburant, et la vitesse que le vent lui donne. Il vous attend à ${portName(last.boat.port)}.` : `${w.name} garde le ${last.boat.name}.`)]) : null,
    ...last.prizes.map((p) => { const { text, tone } = prizeLine(state, p, last.cid, me); return h('p.tri-won', { class: tone || '' }, [h('b', TRIDENT_HOSTS[p.host].prize), h('span', text)]); }),
    tail,
    h('div.dialog-buttons', [guest && w ? h('button.btn', { onclick: () => done('isle') }, say('isleSee')) : null, h('button.btn.primary', { onclick: () => done(true) }, 'Continuer')]),
  ]);
}
const nextLine = (last) => { const N = last.next, H = TRIDENT_HOSTS[N.host]; return h('p.tri-next', [advisorPortrait(N.host, 66), h('span', last.host === 'guest' ? say('nextHost', H.name) : N.ship ? `L'été prochain, l'hôte sera ${H.name}. À gagner : le ${N.ship.name}, un ${SHIP_TYPES[N.ship.type].name.toLowerCase()} neuf. Le jeu reste secret jusqu'au 1er juin.` : `L'été prochain, l'hôte sera ${H.name}. À gagner : « ${H.prize} ». Le jeu reste secret jusqu'au 1er juin.`)]); };

const nextShip = (state, last) => { const s = last.next.ship; return s && { type: s.type, look: artKey(s.type, genNow(state)), name: s.name }; };
const HARBOUR = 4.86; // seconde du film du soir : les projecteurs réunis sur la scène, avant le blanc qui y mène
// Toute la soirée (note 'gala' du 15 septembre), ou seulement le prix resté à choisir (alone).
export async function tridentEvening(app, { alone = false } = {}) {
  const { state } = app, last = state.trident.last, me = app.ui.activeCompany, films = filmsOn();
  if (!last) return;
  if (last.host === 'guest') { await guestEvening(app, last, me, films, alone); return; }
  const S = openStage(app), lang = getLang(), w = last.cid, play = (film, part, sounds = part.sounds) => S.film(film, { song: 'tridentNight', ...part, sounds });
  if (films) app.audio?.loadCues?.();
  const card = (tail) => S.card((done) => nightCard(state, last, me, done, tail));
  const show = async (p) => { if (films) await play(prizeFilm(state, w, p, lang, me), EVENING.prize, prizeSounds(p.host)); };
  const night = tridentNight({ lang, host: last.host, winner: w != null ? who(state, w, me) : {} });
  if (!alone && films && w != null) await play(night, EVENING.night); else S.still(night, HARBOUR);
  if (!alone && (w !== me || !last.pending)) await card(films ? null : nextLine(last));
  if (!alone) for (const p of last.prizes) await show(p);
  while (w === me && last.pending?.length) {
    const pick = await S.card((done) => choiceCard(state, me, last.pending[0], last, done));
    if (!pick) break;
    const r = app.act(() => takePrize(state, app.ctx, me, pick.host, pick.opt), { sound: 'cash' });
    if (!r?.ok) break;
    if (films) await show(r.prize);
    else await card(last.pending ? null : nextLine(last));
  }
  if (!alone && films) await play(tridentNext({ lang, host: last.host, next: last.next.host, ship: nextShip(state, last) }), EVENING.next);
  S.close();
  app.refresh();
}
// La même nuit, un hôte de passage (sim/trident.js) : les lumières s'éteignent encore, puis la carte, et les lanternes de l'hôte
// qui n'a pas pu parler. Au quatrième trident, le second prix se choisit comme les autres années.
async function guestEvening(app, last, me, films, alone) {
  const { state } = app, S = openStage(app), lang = getLang(), pick = async () => {
    const p = last.cid === me && last.pending?.length ? await S.card((done) => choiceCard(state, me, last.pending[0], last, done)) : null;
    const r = p && app.act(() => takePrize(state, app.ctx, me, p.host, p.opt), { sound: 'cash' });
    if (r?.ok && films) { app.audio?.loadCues?.(); await S.film(prizeFilm(state, me, r.prize, lang, me), { song: 'tridentNight', ...EVENING.prize, sounds: prizeSounds(r.prize.host) }); }
  };
  let to = null;
  S.still(tridentNight({ lang, host: last.stead, winner: {} }), HARBOUR);
  if (!alone) {
    if (scenesOn()) await lightsOut(app, 'galaNote', { text: tr(last.said) });
    to = await S.card((done) => nightCard(state, last, me, done, films ? null : nextLine(last)));
  }
  await pick();
  if (!alone && films) await S.film(tridentNext({ lang, host: last.before, next: last.next.host, ship: nextShip(state, last) }), { song: 'tridentNight', ...EVENING.next });
  S.close();
  const F = farOf(state);
  if (to === 'isle' && F) { app.open('port', F.id); setTimeout(() => app.map.centerOn(PORTS[F.id].lon, PORTS[F.id].lat, Math.max(app.map.minScale, 6)), 450); } // le panneau sorti, à gauche de lui
  app.refresh();
}
