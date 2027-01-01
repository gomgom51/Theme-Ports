// Ce que partagent les fenêtres des défis de l'été (ui/challenge.js, ui/summergames.js) : la ligne d'un navire, où il va, la case à
// cocher avec la destination, le choix du navire inscrit.
import { FLAGS, PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { TRIDENT, TRIDENT_GAMES } from '../data/trident.js';
import { errandOf, errandWhy, freeShips, loadWhy, setErrand } from '../sim/trident/acts.js';
import { enterCount, enteredShips, enterOpen, enterShip, enterWhy } from '../sim/trident/enter.js';
import { flagAt, flagKept, flagsLeft, flagWhy } from '../sim/trident/ten.js';
import { searchesLeft } from '../sim/trident/crate.js';
import { votesLeft, voteWhy } from '../sim/trident/cities.js';
import { oddPrice } from '../sim/trident/cargo.js';
import { dayOf, live, NOT_HERE } from '../sim/trident/kit.js';
import { feedsGranary } from '../sim/trident/grainprice.js';
import { grainDeal } from '../sim/actions.js';
import { contractById, portName } from '../sim/core.js';
import { flagEl } from './flags.js';
import { etaOf } from './panel-ship-kit.js';
import { artForShip } from './shipart.js';
import { logoBadge } from './logos.js';
import { lockEl } from './tile.js';
import { h, date, days, money, num1, tonnes } from './dom.js';

export const points = (n) => (n > 1 ? `${n} points` : `${n} point`);
export const signed = (v) => (v >= 0 ? `+${num1(v)} %` : `−${num1(-v)} %`);
export const badge = (c, size = 22) => h('span.opp-logo', { html: logoBadge(c.logo, c.color, size) });
// Où va ce navire : le port du voyage, du départ programmé ou du contrat à bord.
export const headed = (state, ship) => (ship.status === 'sea' ? ship.voyage?.to : ship.plan?.to ?? (ship.cargo?.contractId ? contractById(state, ship.cargo.contractId)?.to : null)) || null;
export const whereIs = (state, s) => { const to = headed(state, s); return s.status === 'sea' ? `en mer vers ${portName(to)}` : to ? `à ${portName(s.port)}, part pour ${portName(to)}` : `à quai à ${portName(s.port)}`; };
// Une ligne simple, pour les fenêtres hors de l'été (ui/deadship.js) ; dans la fenêtre du Trident, shipCard.
export const row = (state, s, sub, side, cls = '') => h('div.tri-row', { class: cls }, [h('span.tri-art', { html: artForShip(state, s, { sky: false, slot: 'thumb' }) }), h('div.tri-row-main', [h('div.tri-name', { 'data-no-tr': '' }, s.name), h('div.small.muted', sub)]), side]);
// La carte d'un navire dans la fenêtre de l'été : son nom, sa route en pointillés et où il en est, son port et le jour où il y sera, et ce
// que l'on peut lui demander (side). sub : ce qui le décrit, à côté du nom.
const ANY_TIME = new Set(['call', 'whales', 'brief', 'ducks']); // ce qui s'y joue se passe en mer : arriver après le 31 août n'y change rien
export function shipCard(app, s, sub, side, cls = '') {
  const { state, ctx } = app, now = live(state), to = headed(state, s), sea = s.status === 'sea', port = to || s.port, P = PORTS[port];
  const nm = sea ? ctx.shipRoute(s)?.nm || s.voyage.nm : 0, done = nm ? Math.min(1, s.voyage.progress / nm) : 0, eta = sea ? etaOf(state, ctx, s) : null, late = eta != null && now && eta > now.end && !ANY_TIME.has(now.game);
  const day = eta != null && date(eta, true).replace(/ \d{4}$/, ''), when = day ? (late ? `${day}, trop tard` : day) : to ? `part de ${portName(s.port)}` : 'à quai';
  return h('div.tw-ship', { class: cls, style: { '--co': state.companies[s.owner].color, '--done': done } }, [
    h('div.tw-go', [h('div.tw-named', [h('b', { 'data-no-tr': '' }, s.name), ...(Array.isArray(sub) ? sub : [sub ? h('small', sub) : null])]), h('span.tw-line', { class: to ? '' : 'still' }, h('span.tw-art', { html: artForShip(state, s, { sky: false, slot: 'thumb' }) }))]),
    h('div.tw-to', [h('span', [P && FLAGS[P.flag] ? flagEl(P.flag, FLAGS[P.flag].name) : null, ' ', h('button.tw-port', { onclick: () => leaveTo(app, 'port', port) }, portName(port))]), h('small', { class: late ? 'neg' : '' }, when)]),
    h('div.tw-side', side),
  ]);
}
export const line = (...kids) => h('div.tri-line', kids.filter(Boolean));
// Un titre et ce qu'il y a à savoir, sur la même ligne.
export const headLine = (title, say, more = {}, button = null) => h('div.tw-head', more, [h('h3', title), say ? h('span', say) : null, button]);
export const sumLine = (k, v, cls = '') => h('div.tri-sum', { class: cls }, [h('span', k), h('b', v)]);

// Aller voir un navire ou un port : la fenêtre du défi laisse la place à sa page.
export const closeWindow = () => document.querySelector('.tri-dialog')?.closest('.dialog-wrap')?.click();
export function leaveTo(app, kind, id) { closeWindow(); app.open(kind, id); }
export const portButton = (app, port, text = portName(port)) => h('button.tri-port', { onclick: () => leaveTo(app, 'port', port) }, text);

// Ce que la case fera à l'arrivée, par jeu (sim/trident/acts.js errandOf) : la phrase, puis ce qu'il faut savoir.
const TICKS = {
  search: (state, now, cid, port) => { const left = searchesLeft(now, cid); return [`🔱 Fouiller ${portName(port)} à l'arrivée : un jour à quai`, left > 1 ? ` · ${left} en réserve` : ' · votre dernière']; },
  piece: (state, now, cid, port) => { const p = now.data.pieces.find((x) => x.port === port); return [`🔱 Charger la pièce de ${portName(port)} : une demi-journée à quai`, p.pts > 1 ? ` · ${p.pts} points au chantier` : ' · 1 point au chantier']; },
  sell: (state, now, cid, port) => [`🔱 Vendre la cargaison de Max à ${portName(port)}`, ` · ${money(oddPrice(state, now, port))} au cours d'aujourd'hui`],
};
// Dix drapeaux : livrer en plante un, la case (cochée d'avance) sert à en garder un pour plus tard. Grande et encadrée : le
// propriétaire la veut évidente (2026-12-31). Ce que l'on fait tomber est dit avant (règle n° 1).
function flagBox(app, ship, port) {
  const { state } = app, left = flagsLeft(live(state), ship.owner), at = flagAt(state, port), rival = at && state.companies[at.cid], on = !flagKept(ship, port);
  const el = h('label.tri-plant', { class: on ? 'on' : '', title: TRIDENT_GAMES.ten.limit }, [
    h('input', { type: 'checkbox', checked: on, onchange: (e) => { app.act(() => setErrand(state, ship.id, port, e.target.checked)); el.replaceWith(flagBox(app, ship, port)); } }),
    h('span.tri-pin', { class: on ? 'up' : 'left', style: { '--c': state.companies[ship.owner].color } }),
    h('span.tri-plant-text', [h('b', on ? `Planter un drapeau à ${portName(port)}` : 'Drapeau gardé pour plus tard'),
      h('span', [h('span', on ? 'Décochez pour le garder' : `Cochez pour le planter à ${portName(port)}`), h('span', left > 1 ? ` · ${left} en réserve` : ' · votre dernier')]),
      on && rival ? h('span', `Celui de ${rival.name} tombera.`) : null]),
  ]);
  return el;
}
// Dans la fenêtre de l'été, la grande case au bout de la carte du navire : ce qu'il fera en arrivant, et ce qu'il faut savoir dessous.
const bigBox = (on, tip, go, [what, ...more], mark = null) => h('label.tw-plant', { class: on ? '' : 'no', title: tip }, [h('input', { type: 'checkbox', checked: on, onchange: (e) => go(e.target.checked) }), mark, h('span', [h('b', what), ...more.map((m) => (typeof m === 'string' ? h('small', m) : m))])]);
export function plantCard(app, s, to) {
  const { state } = app, left = flagsLeft(live(state), s.owner), why = flagWhy(state, s.owner, to) || loadWhy(state, s, to), on = !flagKept(s, to), at = flagAt(state, to), rival = at && state.companies[at.cid];
  const box = () => bigBox(on, on ? 'Décochez pour garder ce drapeau' : 'Cochez pour planter un drapeau', (v) => { app.act(() => setErrand(state, s.id, to, v)); el.replaceWith(plantCard(app, s, to)); },
    [on ? 'Planter' : 'Gardé', rival && on ? h('small.neg', [h('span', 'fait tomber'), badge(rival, 17)]) : null], h('span.tri-pin', { class: on ? 'up' : 'left', style: { '--c': state.companies[s.owner].color } }));
  const el = shipCard(app, s, null, why ? h('span.tw-no', left ? why : '') : box(), on && !why ? 'on' : '');
  return el;
}
const BOXES = {
  search: () => ['Fouiller', 'un jour à quai'],
  piece: (state, now, cid, port) => ['Charger la pièce', points(now.data.pieces.find((x) => x.port === port).pts)],
  sell: (state, now, cid, port) => ['La vendre là', money(oddPrice(state, now, port))],
};
export function errandBox(app, ship, port) {
  const { state } = app, k = errandOf(state), now = live(state), why = k && errandWhy(state, ship, port);
  if (!k || !now || why === NOT_HERE) return null;
  if (why) return h('span.tw-no', why);
  const box = bigBox(ship.errand?.port === port, TRIDENT_GAMES[now.game].limit, (v) => { app.act(() => setErrand(state, ship.id, port, v)); box.replaceWith(errandBox(app, ship, port) || ''); }, BOXES[k](state, now, ship.owner, port));
  return box;
}
// Deux villes, un port : livrer là, c'est voter, sans rien cocher.
const voteLine = (state, ship, port) => { const left = votesLeft(live(state), ship.owner); return line(h('span', `🔱 Livrer à ${portName(port)}, c'est voter pour elle`), h('span.muted', left > 1 ? `· ${left} voix en réserve` : '· votre dernière voix')); };
// La même, au bout de la carte du navire.
export function voteMark(state, ship, port) {
  const why = voteWhy(state, ship.owner, port) || loadWhy(state, ship, port);
  return why ? h('span.tw-no', why) : h('b.pos', 'une voix');
}
// La case de cette destination, ou la raison pour laquelle non ; rien si ce port n'a rien à voir avec le défi.
export function errandTick(app, ship, port) {
  const { state } = app, vote = !!live(state, 'cities'), k = vote ? 'vote' : errandOf(state);
  if (!k || !port) return null;
  const why = (vote ? voteWhy(state, ship.owner, port) : errandWhy(state, ship, port)) || (k === 'flag' || vote ? loadWhy(state, ship, port) : null), on = ship.errand?.port === port;
  if (why === NOT_HERE) return null;
  if (why) return h('div.tri-tick.off', `🔱 ${why}`);
  if (vote) return voteLine(state, ship, port);
  if (k === 'flag') return flagBox(app, ship, port);
  const now = live(state), [text, ...more] = TICKS[k](state, now, ship.owner, port);
  return h('label.check.tri-tick', { title: TRIDENT_GAMES[now.game].limit }, [
    h('input', { type: 'checkbox', checked: on, onchange: (e) => app.act(() => setErrand(state, ship.id, port, e.target.checked)) }),
    ' ', h('span', text), ...more.filter(Boolean).map((m) => h('span.muted', m)),
  ]);
}
// Appareiller vers un port du grenier vide (demande du propriétaire, 2026-12-30 : « a trident icon when you set sail to one of the
// affected cities ») : l'icône à côté de la ville, pour tout navire, sauf si un contrat le mène là (le grain du client ne compte pas).
export const grainCity = (state, ship, port) => (feedsGranary(state, port, 'cereales') && !ship.cargo?.contractId ? h('span.tri-mark', { title: 'Le grenier vide : cette ville manque de grain. Celui que vous y vendez compte pour le trident.' }, '🔱') : null);
// La même icône pour les deux villes de Petruța, tant qu'il reste une voix à donner : un contrat compte aussi.
export const voteCity = (state, ship, port) => (live(state, 'cities') && !voteWhy(state, ship.owner, port) ? h('span.tri-mark', { title: 'Deux villes, un port : livrer dans cette ville, c\'est voter pour elle.' }, '🔱') : null);
// Dans les listes de prix (ports, marchés) : le prix de vente de ces ports n'est pas un cours, il dépend du chargement.
export const fixedGrain = (state, port, good, tag = 'b') => (feedsGranary(state, port, good) ? h(tag, { title: 'Le grenier vide : jusqu\'au 31 août, ce port paie votre grain ce qu\'il vous a coûté, voyage compris.' }, '🔱 prix fixe') : null);
// Et sur la carte du départ, ce que le grain à bord y fera : son prix, ou qu'il arrivera trop tard (règle n° 1).
export function grainCityLine(app, ship, port, eta) {
  const { state, ctx } = app, C = ship.cargo, unit = C && !C.contractId ? grainDeal(state, ctx, ship, port, C) : null;
  if (unit == null) return null;
  return eta > live(state).end ? line(h('span.neg', '🔱 Arrivée après le 31 août : ce grain ne comptera pas pour le grenier.')) : line('🔱 ', h('span', `${tonnes(C.qty)} pour le grenier, à ${money(unit)}/t`), h('span.muted', '· prix fixe : l\'achat et le voyage, rien de plus'));
}
// Les navires de cette compagnie en route vers un port du défi, avec leur case.
export const goingTo = (app, ships, ok, side = (x) => errandBox(app, x.s, x.to)) => ships.map((s) => ({ s, to: headed(app.state, s) })).filter((x) => x.to && !x.s.seized && !x.s.hijacked && ok(x.to)).map((x) => shipCard(app, x.s, null, side(x)));

// ---------- Inscrire son navire (tour du monde, sans-faute, vieille dame…) ----------
const PORT_COUNT = Object.keys(PORTS).length;
const reach = (T) => { const n = Object.values(PORTS).filter((p) => p.draft >= T.draft).length; return n < PORT_COUNT ? `entre dans ${n} ports sur ${PORT_COUNT}` : null; };
// Ce qui aide à choisir un navire : son type, sa vitesse, et les ports où il n'entre pas.
// `first` : ce qui compte d'abord dans ce jeu-là, à la place du type (le dessin du navire le montre déjà).
export const runs = (s, first) => { const T = SHIP_TYPES[s.type]; return [first ?? T.name, `${num1(T.speed)} nœuds`, reach(T)].filter(Boolean).join(' · '); };
// Vite, partout : les meilleurs coureurs d'abord.
const RUNNERS = (a, b) => SHIP_TYPES[b.type].speed - SHIP_TYPES[a.type].speed || SHIP_TYPES[a.type].draft - SHIP_TYPES[b.type].draft;
// mine(s) : ce que l'on montre du navire inscrit ; sub(s) : ce qui aide à choisir ; none : si aucun navire ne convient.
export function signUp(app, now, cid, redraw, { mine, sub, sort = RUNNERS, none = 'Aucun navire à inscrire.' }) {
  const { state } = app, most = enterCount(now.game), all = enteredShips(state, now, cid), S = most === 1 ? all[0] : null, open = enterOpen(state, now);
  const drop = (s) => (open && most > 1 ? h('button.btn.small.ghost', { title: 'Le compte de votre compagnie repart de zéro.', onclick: () => { app.act(() => enterShip(state, cid, s.id, false)); redraw(); } }, 'Retirer') : null);
  const head = all.length ? [h('h3', all.length > 1 ? 'Vos navires' : 'Votre navire'), ...all.flatMap((s) => mine(s, drop(s)))] : [];
  if (!open) return all.length ? head : [lockEl('Il fallait choisir avant le 1er juillet.')];
  if (most > 1 && all.length >= most) return head;
  const list = freeShips(state, cid).filter((s) => !all.includes(s) && !enterWhy(state, cid, s)).sort(sort);
  const title = S ? 'En changer (le compte repart de zéro)' : most === 1 ? 'Choisissez votre navire' : all.length ? 'Choisissez-en un autre' : `Choisissez vos navires : ${most} au plus`;
  return [...head, headLine(title, `Avant le 1er juillet : encore ${days(Math.max(0, (dayOf(now.year, TRIDENT.signBy) - state.t) / 24))}.`),
    ...(list.length ? list.map((s) => shipCard(app, s, sub(s), h('button.btn.small', { class: S ? 'ghost' : 'primary', onclick: () => { app.act(() => enterShip(state, cid, s.id)); redraw(); } }, 'Choisir'))) : [all.length ? h('p.muted.small', 'Aucun autre navire ne convient.') : lockEl(none)])];
}
