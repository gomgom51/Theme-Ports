// Le Trident des Sept Mers (choix du propriétaire, 2026-12-26 ; data/trident.js, doc 19) : l'année.
//  1er juin : l'hôte de l'année (désigné en septembre, tiré au sort la première année) annonce son jeu à tout le monde.
//  31 août au soir : le classement se ferme, le journal donne le vainqueur (la caisse de Viktor peut se trouver avant).
//  15 septembre : la nuit du Trident. Le vainqueur reçoit le trident de l'hôte et son prix, l'hôte suivant est désigné ; seul
//   son prix se dit, le jeu reste secret jusqu'en juin (« i want the players to not be able to anticipate too much »).
// Toutes les compagnies jouent aux mêmes règles, l'ordinateur aussi (sim/trident/minds.js). Ignorer un défi ne coûte rien.
// Un fichier par jeu dans sim/trident/ : open (ce que le jeu retient), unload (un navire a déchargé), daily, close, et rows
// (le classement, le premier d'abord : { cid, v, t, ok } ; ok : peut gagner). Ce module n'importe jamais les actions du joueur
// (sim/actions.js l'appelle) : ce qu'un joueur ou l'ordinateur fait est dans sim/trident/acts.js.
import { TRIDENT, TRIDENT_HOSTS, TRIDENT_HOST_IDS, TRIDENT_GAMES } from '../data/trident.js';
import { bookNow, bookTotal, news, portName } from './core.js';
import { dateOf, yearOf } from './util.js';
import { shipDwt } from './tech.js';
import { alive, dayOf, draw, live, oneOf } from './trident/kit.js';
import { aiPrize, aiSecond, givePrize, prizeChoices, yearShip } from './trident/prizes.js';
import { NINETY } from './trident/ninety.js';
import { TEN } from './trident/ten.js';
import { GRANARY } from './trident/granary.js';
import { PROMISE } from './trident/promise.js';
import { CRATE, crateBack, crateFound } from './trident/crate.js';
import { MAKEOVER, foundWreck } from './trident/makeover.js';
import { lentDaily } from './trident/lent.js';

export const GAMES = Object.fromEntries([NINETY, TEN, GRANARY, PROMISE, CRATE, MAKEOVER].map((g) => [g.id, g]));

// next : l'hôte annoncé en septembre ({ host, ship }) ; now : le défi de l'été ; last : la dernière soirée ; wins : toutes les
// victoires ({ year, host, game, cid }) ; done : les jeux déjà joués ; ships : les navires déjà offerts par Leo ;
// summer : le bénéfice du dernier été de chaque compagnie ; mark : ses comptes au 1er juin ; built : ce que les étés de Petruța ont
// bâti dans un port, pour de bon (works.js syncWorks).
export const newTrident = () => ({ next: null, now: null, last: null, wins: [], done: [], ships: [], summer: {}, mark: null, built: [] });
export const tridentNow = (state) => state.trident?.now || null;
export const tridentWins = (state, cid) => (state.trident?.wins || []).filter((w) => w.cid === cid).length;

// Le classement du défi en cours (figé une fois fermé), le premier d'abord.
export const tridentRows = (state, now = tridentNow(state)) => (!now ? [] : now.rows || GAMES[now.game].rows(state, now));

const say = (state, notes, step, text, extra = {}, only = null) => {
  for (const c of state.companies) if (c.human && !c.bankrupt && (only == null || only === c.id)) (notes || (state.queuedNotes ??= [])).push({ kind: 'trident', step, company: c.id, text, ...extra });
};
// Les comptes d'une compagnie sans les rachats ni les prix du Trident : ce que gagnent ses navires et son commerce.
const profitMark = (state, c) => { const b = bookNow(state, c, 'total'); return bookTotal(b) - (b.rachats || 0) - (b.trident || 0); };
// Ce qu'une compagnie a gagné depuis le 1er juin.
export const summerProfit = (state, c) => Math.round(profitMark(state, c) - (state.trident.mark?.[c.id] ?? profitMark(state, c)));

// Une fois par jour (game.daily).
export function tridentDaily(state, ctx, notes) {
  const T = state.trident, d = dateOf(state.t), at = ({ month, day }) => d.getUTCMonth() === month && d.getUTCDate() === day;
  if (T.now && !T.now.closed && state.t >= T.now.end) close(state, notes);
  if (T.now?.closed && state.t >= T.now.gala) gala(state, ctx, notes);
  if (!T.now && at(TRIDENT.opens)) open(state, ctx, notes);
  lentDaily(state, ctx);
  const now = live(state);
  const ev = now && GAMES[now.game].daily?.(state, now);
  if (ev?.k === 'clue') {
    news(state, `La caisse disparue : ${ev.text}`, { kind: 'event' });
    say(state, notes, 'clue', `La caisse disparue, un indice : ${ev.text}`, { left: ev.left });
  }
}

// ---------- 1er juin ----------
const gamesOf = (state, host) => { const all = TRIDENT_HOSTS[host].games, fresh = all.filter((g) => !state.trident.done.includes(g)); return fresh.length ? fresh : all; };
function drawHost(state, year, not = null) {
  // Un hôte dont tous les jeux ont servi attend que les autres aient servi aussi ; jamais le même deux années de suite.
  const fresh = TRIDENT_HOST_IDS.filter((h) => h !== not && TRIDENT_HOSTS[h].games.some((g) => !state.trident.done.includes(g)));
  return oneOf(fresh.length ? fresh : TRIDENT_HOST_IDS.filter((h) => h !== not), draw(state, year, 'hote'));
}
function open(state, ctx, notes) {
  const T = state.trident, year = yearOf(state.t);
  if (alive(state).length < 2) return; // seul en mer : personne à battre
  if (T.last?.pending) settlePending(state, ctx); // le prix de l'an dernier jamais choisi : il l'est
  const left = crateFound(state);
  if (left && !state.companies[left.cid].bankrupt) crateBack(state, left); // la caisse jamais ouverte : rendue
  const host = T.next?.host || drawHost(state, year), games = gamesOf(state, host), game = oneOf(games, draw(state, year, 'jeu'));
  const now = { year, host, game, t0: state.t, end: dayOf(year, TRIDENT.closes), gala: dayOf(year, TRIDENT.gala), closed: false, rows: null, won: null, profit: {}, ship: T.next?.ship || (host === 'leo' ? yearShip(state, year) : null) };
  T.now = now; T.next = null;
  T.done.push(game);
  if (TRIDENT_HOST_IDS.every((h) => TRIDENT_HOSTS[h].games.every((g) => T.done.includes(g)))) T.done = [game]; // tous joués : on recommence
  if (now.ship) T.ships.push(now.ship.type);
  T.mark = Object.fromEntries(alive(state).map((c) => [c.id, profitMark(state, c)]));
  now.data = GAMES[game].open(state, year, now);
  const H = TRIDENT_HOSTS[host], text = `Le Trident des Sept Mers ${year} : ${H.name} propose « ${TRIDENT_GAMES[game].name} » à toutes les compagnies, jusqu'au 31 août.`;
  news(state, text, { kind: 'event', ev: 'trident', host });
  say(state, notes, 'open', text, { year, host, game, first: !T.last && !T.wins.length });
}

// ---------- 31 août au soir ----------
function close(state, notes) {
  const T = state.trident, now = T.now, X = GAMES[now.game];
  for (const c of alive(state)) if (T.mark?.[c.id] != null) now.profit[c.id] = summerProfit(state, c);
  T.summer = { ...now.profit };
  now.closed = true;
  now.rows = X.rows(state, now);
  X.close?.(state, now);
  now.won ??= now.rows[0]?.ok ? { cid: now.rows[0].cid, t: state.t } : null;
  for (const s of state.ships) s.errand = null; // ni drapeau, ni fouille après l'été
  if (!now.told) tell(state, notes, now);
}
// Le vainqueur est connu : la une du journal. Le 31 août, ou le jour où la caisse est trouvée (sim/trident/acts.js).
export function tell(state, notes, now) {
  now.told = true;
  const H = TRIDENT_HOSTS[now.host], G = TRIDENT_GAMES[now.game], w = now.won && state.companies[now.won.cid];
  const text = w ? `« ${G.name} » : ${w.name} remporte ${H.of}, remis le 15 septembre.`
    : now.game === 'granary' ? `« ${G.name} » : le grenier est resté vide. Personne ne gagne, et des pirates s'installent autour de ${now.data.ports.map(portName).join(', ')} pour un an.`
      : now.game === 'promise' && now.rows.length ? `« ${G.name} » : personne n'a tenu sa promesse. ${H.name} garde son argent.`
        : `« ${G.name} » : personne ne l'emporte. ${H.name} garde son trident.`;
  news(state, text, { kind: 'event', ev: 'trident', company: w?.id, host: now.host });
  say(state, notes, 'closed', text, { year: now.year, host: now.host, game: now.game, winner: now.won?.cid ?? null });
}

// ---------- 15 septembre ----------
// last : la soirée, pour les films et l'écran : { …le défi, cid, n (sa combientième victoire), prizes : [ce qui a été remis],
// pending : [les hôtes dont le vainqueur, un joueur, doit encore choisir le prix ; 'any' : un second prix au choix], next,
// crate : la caisse trouvée cet été-là, tant que son sort peut rester à décider }.
function gala(state, ctx, notes) {
  const T = state.trident, now = T.now, w = now.won && !state.companies[now.won.cid]?.bankrupt ? state.companies[now.won.cid] : null;
  const last = T.last = { year: now.year, host: now.host, game: now.game, t: state.t, rows: now.rows, cid: w?.id ?? null, n: 0, ship: now.ship, flagged: null, prizes: [], pending: null, next: null, crate: now.game === 'crate' ? now.data.found : null };
  T.now = null;
  if (w) {
    T.wins.push({ year: now.year, host: now.host, game: now.game, cid: w.id });
    last.n = tridentWins(state, w.id);
    if (now.game === 'ten') last.flagged = Object.entries(now.data.at).filter(([, f]) => f.cid === w.id).map(([p]) => p);
    const second = last.n >= TRIDENT.record;
    if (!w.human) {
      give(state, ctx, last, now.host, aiPrize(state, w.id, now.host, last.flagged));
      if (second) { const h = aiSecond(state, w.id, now.host); give(state, ctx, last, h, aiPrize(state, w.id, h)); }
    } else {
      last.pending = [now.host, ...(second ? ['any'] : [])];
      if (!prizeChoices(state, w.id, now.host, last.flagged)) takePrize(state, ctx, w.id, now.host); // rien à choisir : remis le soir même
    }
    news(state, `La nuit du Trident : ${w.name} soulève ${TRIDENT_HOSTS[now.host].of}.`, { kind: 'event', ev: 'trident', company: w.id, host: now.host });
  }
  const host = drawHost(state, now.year + 1, now.host);
  T.next = last.next = { host, ship: host === 'leo' ? yearShip(state, now.year + 1) : null };
  news(state, `L'été prochain, l'hôte du Trident sera ${TRIDENT_HOSTS[host].name}. À gagner : « ${TRIDENT_HOSTS[host].prize} ». Le jeu reste secret jusqu'au 1er juin.`, { kind: 'event' });
  say(state, notes, 'gala', w ? `La nuit du Trident : ${w.name} reçoit ${TRIDENT_HOSTS[now.host].of}.` : 'La nuit du Trident : aucun vainqueur cette année.', { year: now.year, host: now.host, game: now.game, winner: w?.id ?? null });
}
const give = (state, ctx, last, host, opt) => last.prizes.push(givePrize(state, ctx, last.cid, host, opt, host === last.host ? { ship: last.ship, flagged: last.flagged } : {}));

// Le vainqueur choisit son prix (ou, à partir de sa quatrième victoire, celui d'un autre hôte en plus). opt : { port }, { side },
// { favour, target }.
export function takePrize(state, ctx, cid, host, opt = {}) {
  const last = state.trident.last;
  if (!last?.pending?.length || last.cid !== cid) return { ok: false, msg: 'Aucun prix à choisir.' };
  const want = last.pending[0];
  if (want === 'any' ? host === last.host || !TRIDENT_HOSTS[host] : host !== want) return { ok: false, msg: 'Ce prix n\'est pas pour ce soir.' };
  last.pending.shift();
  give(state, ctx, last, host, opt);
  if (!last.pending.length) last.pending = null;
  return { ok: true, prize: last.prizes.at(-1) };
}
export const prizePending = (state, cid) => { const L = state.trident?.last; return L?.cid === cid && L.pending?.length ? L.pending[0] : null; };
function settlePending(state, ctx) {
  const L = state.trident.last;
  while (L.pending?.length) { const h = L.pending[0] === 'any' ? aiSecond(state, L.cid, L.host) : L.pending[0]; if (!takePrize(state, ctx, L.cid, h, aiPrize(state, L.cid, h, L.flagged)).ok) break; }
  L.pending = null;
}

// ---------- Ce qui se passe en mer ----------
// Un navire vient de décharger (livraison d'un contrat, vente de négoce, cargaison noire). what : { company, ship, port, qty, contract }.
export function tridentUnload(state, what) {
  const now = live(state);
  if (!now || !GAMES[now.game].unload) return;
  const { company, ship, port } = what;
  const ev = GAMES[now.game].unload(state, now, { ...what, share: what.qty / Math.max(1, shipDwt(ship)) });
  if (!ev) return;
  const text = unloadText(state, now, ev, company, ship);
  if (text && company.human) say(state, null, ev.k, text, { shipId: ship.id, port }, company.id);
  if (ev.k === 'flag' && ev.over != null && state.companies[ev.over]?.human) say(state, null, 'flagLost', `${company.name} plante son drapeau à ${portName(port)} : le vôtre est tombé.`, { port }, ev.over);
  if (ev.k === 'granaryFull') {
    const all = `« ${TRIDENT_GAMES.granary.name} » : le grenier est plein. ${TRIDENT.granary.virtue} points de vertu fin août pour tous ceux qui ont aidé ; le prix se joue encore jusque-là.`;
    news(state, all, { kind: 'event' });
    say(state, null, 'granaryFull', all);
  }
}
// Un navire vient de passer un point en mer choisi pour le défi (sim/waypoints.js) ; spot.k : le jeu, spot.off : milles manqués.
export function tridentPassed(state, ship, spot, notes) {
  const now = live(state, spot.k), ev = now && GAMES[now.game].passed?.(state, now, ship, spot);
  if (ev && state.companies[ship.owner].human) notes.push({ kind: 'trident', step: ev.k, company: ship.owner, shipId: ship.id, text: ev.text });
}
function unloadText(state, now, ev, company, ship) {
  if (ev.k === 'country') return ev.n > 1 ? `Tour du monde : ${ev.n} pays pour le ${ship.name}.` : `Tour du monde : un premier pays pour le ${ship.name}.`;
  if (ev.k === 'flag') return `Votre drapeau flotte à ${portName(ev.port)} : ${ev.n} debout.`;
  if (ev.k === 'flagLight') return `Pas de drapeau à ${portName(ev.port)} : la cargaison du ${ship.name} remplissait moins d'un quart de sa cale.`;
  if (ev.k === 'grain') return ev.n > 1 ? `Le grenier vide : ${ev.n} voyages comptent pour vous.` : 'Le grenier vide : un voyage compte pour vous.';
  return null;
}
// Un navire d'occasion vient d'être acheté (actions.buyUsedShip) : une trouvaille pour la seconde jeunesse ?
export function tridentBought(state, cid, ship, price) {
  const now = live(state, 'makeover');
  if (now) foundWreck(state, now, cid, ship, price);
}
