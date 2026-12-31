// Le Trident des Sept Mers (choix du propriétaire, 2026-12-26 ; data/trident.js, doc 19) : l'année.
//  1er juin : l'hôte de l'année (désigné en septembre, tiré au sort la première année) annonce son jeu à tout le monde.
//  31 août au soir : le classement se ferme, le journal donne le vainqueur (la caisse de Viktor peut se trouver avant).
//  15 septembre : la nuit du Trident. Le vainqueur reçoit le trident de l'hôte et son prix, l'hôte suivant est désigné ; seul
//   son prix se dit, le jeu reste secret jusqu'en juin (« i want the players to not be able to anticipate too much »).
// Toutes les compagnies jouent aux mêmes règles, l'ordinateur aussi (sim/trident/minds.js). Ignorer un défi ne coûte rien.
// Un fichier par jeu dans sim/trident/ : fits (peut-il se jouer cette année ?), open (ce que le jeu retient), arrived (un navire
// arrive), unload (il a déchargé), late (sa cargaison noire arrive trop tard), hour (un navire en mer, chaque heure), passed (il
// passe un point choisi, sim/waypoints.js), daily, last (le 31 août, avant le classement), close, rows (le classement, le premier
// d'abord : { cid, v, t, ok } ; ok : peut gagner), ports (ceux que Petruța peut donner au vainqueur) et build (le port où il
// choisit un ouvrage). arrived, unload, late, hour et passed rendent ce qui se dit à la compagnie : { k, text, good, warn, news } ; daily, une liste de la même chose (only : pour elle seule). Ce module n'importe jamais les actions du joueur
// (sim/actions.js l'appelle) : ce qu'un joueur ou l'ordinateur fait est dans sim/trident/acts.js.
import { TRIDENT, TRIDENT_HOSTS, TRIDENT_HOST_IDS, TRIDENT_GAMES } from '../data/trident.js';
import { news, portName } from './core.js';
import { dateOf, rand01, START_YEAR, yearOf, HOURS_PER_DAY } from './util.js';
import { GOODS } from '../data/goods.js';
import { FAR_IDS } from '../data/ports.js';
import { shipDwt } from './tech.js';
import { num } from './format.js';
import { alive, dayOf, draw, live, oneOf, profitMark, summerProfit } from './trident/kit.js';
import { aiPrize, aiSecond, giveBoat, givePrize, prizeChoices, yearShip } from './trident/prizes.js';
import { STREAK } from './trident/streak.js';
import { DANCE } from './trident/dance.js';
import { CITIES } from './trident/cities.js';
import { LIGHT } from './trident/light.js';
import { CARGO } from './trident/cargo.js';
import { BOTTLE } from './trident/bottle.js';
import { PAIRS } from './trident/pairs.js';
import { RACE } from './trident/race.js';
import { CALL } from './trident/call.js';
import { WHALES } from './trident/whales.js';
import { BRIEF } from './trident/brief.js';
import { PAINT } from './trident/paint.js';
import { DUCKS } from './trident/ducks.js';
import { NINETY } from './trident/ninety.js';
import { TEN } from './trident/ten.js';
import { GRANARY } from './trident/granary.js';
import { PROMISE } from './trident/promise.js';
import { CRATE, crateBack, crateFound } from './trident/crate.js';
import { MAKEOVER, foundWreck } from './trident/makeover.js';
import { lentDaily } from './trident/lent.js';
import { delivered, KNOWN, newKnown, sailed } from './trident/known.js';
import { HABIT, landName } from './trident/habit.js';
import { WAIT } from './trident/wait.js';
import { boxesDaily, farOf } from './far.js';
import { leaderTrident, tridentBrag } from './leadersay.js';
import { say as words } from '../data/guest.js';

export const GAMES = Object.fromEntries([NINETY, STREAK, RACE, TEN, CITIES, LIGHT, GRANARY, CALL, WHALES, PROMISE, CARGO, PAIRS, CRATE, BRIEF, PAINT, MAKEOVER, BOTTLE, DANCE, DUCKS, KNOWN, HABIT, WAIT].map((g) => [g.id, g]));

// next : l'hôte annoncé en septembre ({ host, ship }) ; now : le défi de l'été ; last : la dernière soirée ; wins : toutes les
// victoires ({ year, host, game, cid }) ; done : les jeux déjà joués ; ships : les navires déjà offerts par Leo ;
// summer : le bénéfice du dernier été de chaque compagnie ; mark : ses comptes au 1er juin ; built : ce que les étés de Petruța ont
// bâti dans un port, pour de bon (works.js syncWorks) ; known : ce que la partie a déjà vu (trident/known.js) ; far, boxes : sim/far.js.
// Les mots de l'hôte de passage (ui/guestwords.js) : { said, t : le dernier, upTo : dernier jour regardé, due : attendu, notes }.
export const newPassage = (t = 0) => ({ said: [], t: null, upTo: Math.floor(t / HOURS_PER_DAY), due: false, notes: 0 });
export const newTrident = () => ({ next: null, now: null, last: null, wins: [], done: [], ships: [], summer: {}, mark: null, built: [], known: newKnown(), far: null, boxes: [] });
export const tridentNow = (state) => state.trident?.now || null;
export const tridentWins = (state, cid) => (state.trident?.wins || []).filter((w) => w.cid === cid).length;

// Le classement du défi en cours (figé une fois fermé), le premier d'abord.
export const tridentRows = (state, now = tridentNow(state)) => (!now ? [] : now.rows || GAMES[now.game].rows(state, now));

const say = (state, notes, step, text, extra = {}, only = null) => {
  for (const c of state.companies) if (c.human && !c.bankrupt && (only == null || only === c.id)) (notes || (state.queuedNotes ??= [])).push({ kind: 'trident', step, company: c.id, text, ...extra });
};

// Une fois par jour (game.daily).
export function tridentDaily(state, ctx, notes) {
  const T = state.trident, d = dateOf(state.t), at = ({ month, day }) => d.getUTCMonth() === month && d.getUTCDate() === day;
  if (T.now && !T.now.closed && state.t >= T.now.end) close(state, notes);
  if (T.now?.closed && state.t >= T.now.gala) gala(state, ctx, notes);
  if (!T.now && at(TRIDENT.opens)) open(state, ctx, notes);
  lentDaily(state, ctx);
  boxesDaily(state, (c, text, ship) => say(state, notes, 'box', text, { shipId: ship.id }, c.id));
  const now = live(state);
  if (!now) return;
  for (const { k, text, news: line, only = null, ...more } of GAMES[now.game].daily?.(state, now, ctx) || []) {
    if (line) news(state, line, { kind: 'event' });
    if (text) say(state, notes, k, text, more, only);
  }
  if (now.won && !now.told && now.host !== 'guest') tell(state, notes, now); // le vainqueur est connu avant la fin (la grande course, le tableau)
}

// ---------- 1er juin ----------
// Peut-il se jouer cette année ? (les associés demandent quatre compagnies, les deux villes deux ports qui se valent…)
const canPlay = (state, g, year, ctx) => GAMES[g].fits?.(state, year, ctx) ?? true;
// Les jeux d'un hôte qui peuvent se jouer cette année, ceux qui n'ont pas encore servi d'abord.
const gamesOf = (state, host, year, ctx) => {
  const all = TRIDENT_HOSTS[host].games, can = all.filter((g) => canPlay(state, g, year, ctx)), fresh = can.filter((g) => !state.trident.done.includes(g));
  return fresh.length ? fresh : can.length ? can : all;
};
// Reste-t-il à cet hôte un jeu qui n'a pas servi ? Un jeu qui ne peut pas se jouer ne retient personne.
const hasFresh = (state, host, year, ctx) => TRIDENT_HOSTS[host].games.some((g) => !state.trident.done.includes(g) && canPlay(state, g, year, ctx));
function drawHost(state, year, ctx, not = null) {
  // Un hôte dont tous les jeux ont servi attend que les autres aient servi aussi ; jamais le même deux années de suite.
  const fresh = TRIDENT_HOST_IDS.filter((h) => h !== not && hasFresh(state, h, year, ctx));
  return oneOf(fresh.length ? fresh : TRIDENT_HOST_IDS.filter((h) => h !== not), draw(state, year, 'hote'));
}
// Un hôte de passage prend la place de l'hôte annoncé, au plus une fois par partie, dans une partie sur trois environ : son été est
// fixé dès le départ. L'hôte à qui il prend la parole la retrouve l'année d'après (gala).
function guestYear(state, year) {
  const G = TRIDENT.guest, r = (k) => rand01(state.seed, 'trident', 'passage', k), [from, to] = G.years;
  return r('vient') < G.odds && year === START_YEAR + from + Math.floor(r('quand') * (to - from + 1)) && !state.trident.wins.some((w) => w.host === 'guest');
}
function openGuest(state, ctx, notes, year) {
  const T = state.trident, stead = T.next?.host || drawHost(state, year, ctx), games = TRIDENT_HOSTS.guest.games.filter((g) => canPlay(state, g, year, ctx)), game = oneOf(games, draw(state, year, 'passage'));
  const now = T.now = { year, host: 'guest', stead, before: T.last?.host ?? TRIDENT_HOST_IDS.find((h) => h !== stead), kept: T.next?.ship || null, game, t0: state.t, end: dayOf(year, TRIDENT.closes), gala: dayOf(year, TRIDENT.gala), closed: false, rows: null, won: null, profit: {}, ship: null };
  T.next = null;
  T.mark = Object.fromEntries(alive(state).map((c) => [c.id, profitMark(state, c)]));
  now.data = GAMES[game].open(state, year, now, ctx);
  const text = words('june', TRIDENT_HOSTS[stead].name);
  news(state, text, { kind: 'event' });
  say(state, notes, 'open', text, { year, host: 'guest', game });
}
function open(state, ctx, notes) {
  const T = state.trident, year = yearOf(state.t);
  if (alive(state).length < 2) return; // seul en mer : personne à battre
  if (T.last?.pending) settlePending(state, ctx); // le prix de l'an dernier jamais choisi : il l'est
  const left = crateFound(state);
  if (left && !state.companies[left.cid].bankrupt) crateBack(state, left); // la caisse jamais ouverte : rendue
  if (guestYear(state, year)) { openGuest(state, ctx, notes, year); return; }
  const host = T.next?.host || drawHost(state, year, ctx), games = gamesOf(state, host, year, ctx), game = oneOf(games, draw(state, year, 'jeu'));
  const now = { year, host, game, t0: state.t, end: dayOf(year, TRIDENT.closes), gala: dayOf(year, TRIDENT.gala), closed: false, rows: null, won: null, profit: {}, ship: T.next?.ship || (host === 'leo' ? yearShip(state, year) : null) };
  T.now = now; T.next = null;
  T.done.push(game);
  if (!TRIDENT_HOST_IDS.some((h) => hasFresh(state, h, year, ctx))) T.done = [game]; // tous joués : on recommence
  if (now.ship) T.ships.push(now.ship.type);
  T.mark = Object.fromEntries(alive(state).map((c) => [c.id, profitMark(state, c)]));
  now.data = GAMES[game].open(state, year, now, ctx);
  const H = TRIDENT_HOSTS[host], text = `Le Trident des Sept Mers ${year} : ${H.name} propose « ${TRIDENT_GAMES[game].name} » à toutes les compagnies, jusqu'au 31 août.`;
  news(state, text, { kind: 'event', ev: 'trident', host });
  say(state, notes, 'open', text, { year, host, game, first: !T.last && !T.wins.length });
}

// ---------- 31 août au soir ----------
function close(state, notes) {
  const T = state.trident, now = T.now, X = GAMES[now.game];
  for (const c of alive(state)) if (T.mark?.[c.id] != null) now.profit[c.id] = summerProfit(state, c);
  T.summer = { ...now.profit };
  X.last?.(state, now);
  now.closed = true;
  now.rows = X.rows(state, now);
  X.close?.(state, now);
  now.won ??= now.rows[0]?.ok ? { cid: now.rows[0].cid, t: state.t } : null;
  for (const s of state.ships) s.errand = null; // ni drapeau, ni fouille après l'été
  if (now.host === 'guest') now.told = true; // rien ne se dit avant septembre
  if (!now.told) tell(state, notes, now);
}
// Les noms d'une équipe (pairs.js), à la suite.
export const namesOf = (state, ids) => ids.map((id) => state.companies[id].name).join(' + ');
// Le vainqueur est connu : la une du journal. Le 31 août, ou le jour où la caisse est trouvée (sim/trident/acts.js).
export function tell(state, notes, now) {
  now.told = true;
  const H = TRIDENT_HOSTS[now.host], G = TRIDENT_GAMES[now.game], w = now.won && state.companies[now.won.cid], team = now.won?.all?.length > 1 ? now.won.all : null;
  const text = team ? `« ${G.name} » : ${namesOf(state, team)} remportent ${H.of}, remis le 15 septembre.`
    : w && now.data.found?.how === 'owner' ? `« ${G.name} » : personne n'a trouvé. Le tableau était à bord d'un navire de ${w.name}, qui remporte ${H.of}, remis le 15 septembre.`
    : w ? `« ${G.name} » : ${w.name} remporte ${H.of}, remis le 15 septembre.`
    : now.game === 'granary' && now.data.got ? `« ${G.name} » : grenier rempli, mais seulement partiellement. Personne ne gagne, et des pirates s'installent autour de ${now.data.ports.map(portName).join(', ')} pour un an.`
    : now.game === 'granary' ? `« ${G.name} » : le grenier est resté vide. Personne ne gagne, et des pirates s'installent autour de ${now.data.ports.map(portName).join(', ')} pour un an.`
      : now.game === 'promise' && now.rows.length ? `« ${G.name} » : personne n'a tenu sa promesse. ${H.name} garde son argent.`
        : now.game === 'pairs' ? `« ${G.name} » : aucune équipe n'a fait mieux que l'été dernier. ${H.name} garde son argent.`
        : `« ${G.name} » : personne ne l'emporte. ${H.name} garde son trident.`;
  news(state, text, { kind: 'event', ev: 'trident', company: w?.id, host: now.host });
  say(state, notes, 'closed', text, { year: now.year, host: now.host, game: now.game, winner: now.won?.cid ?? null });
}

// ---------- 15 septembre ----------
// last : la soirée, pour les films et l'écran : { …le défi, cid, n (sa combientième victoire), prizes : [ce qui a été remis],
// pending : [les hôtes dont le vainqueur, un joueur, doit encore choisir le prix ; 'any' : un second prix au choix], next,
// crate : la caisse trouvée cet été-là, tant que son sort peut rester à décider, brag : { leader, text } la phrase du dirigeant qui
// gagne, ou rien }.
function gala(state, ctx, notes) {
  const T = state.trident, now = T.now, ids = (now.won?.all || (now.won ? [now.won.cid] : [])).filter((id) => state.companies[id] && !state.companies[id].bankrupt);
  const w = ids.length ? state.companies[ids.includes(now.won.cid) ? now.won.cid : ids[0]] : null, X = GAMES[now.game];
  const last = T.last = { year: now.year, host: now.host, stead: now.stead, before: now.before, game: now.game, t: state.t, rows: now.rows, cid: w?.id ?? null, n: 0, team: ids.length > 1 ? ids : null, ship: now.ship, flagged: X.ports?.(now, w?.id) ?? null, build: X.build?.(now) ?? null, prizes: [], pending: null, next: null, crate: now.game === 'crate' ? now.data.found : null };
  T.now = null;
  if (w) {
    for (const id of ids) T.wins.push({ year: now.year, host: now.host, game: now.game, cid: id });
    last.n = tridentWins(state, w.id);
    if (now.game === 'race') last.boat = giveBoat(state, ctx, w.id); // il garde le voilier de la course
    const second = last.n >= TRIDENT.record;
    if (!w.human) {
      give(state, ctx, last, now.host, aiPrize(state, w.id, now.host, last));
      if (second) { const h = aiSecond(state, w.id, now.host); give(state, ctx, last, h, aiPrize(state, w.id, h)); }
    } else {
      last.pending = [now.host, ...(second ? ['any'] : [])];
      if (!prizeChoices(state, w.id, now.host, last)) takePrize(state, ctx, w.id, now.host); // rien à choisir : remis le soir même
    }
    // Les associées du vainqueur (pairs.js) : le même trident, et leur second prix le même soir si c'est leur quatrième.
    for (const id of ids) if (id !== w.id && tridentWins(state, id) >= TRIDENT.record) { const h = aiSecond(state, id, now.host); givePrize(state, ctx, id, h, aiPrize(state, id, h)); }
    if (now.host !== 'guest') news(state, last.team ? `La nuit du Trident : ${namesOf(state, last.team)} soulèvent ${TRIDENT_HOSTS[now.host].of}.` : `La nuit du Trident : ${w.name} soulève ${TRIDENT_HOSTS[now.host].of}.`, { kind: 'event', ev: 'trident', company: w.id, host: now.host });
  }
  const guest = now.host === 'guest', host = now.stead || drawHost(state, now.year + 1, ctx, now.host);
  T.next = last.next = { host, ship: host === 'leo' ? now.kept || yearShip(state, now.year + 1) : null };
  if (guest) {
    last.said = guestResult(state, now);
    news(state, words('galaNews'), { kind: 'event' });
    if (farOf(state)) news(state, words(`isleNews${FAR_IDS.indexOf(farOf(state).id)}`, state.companies[farOf(state).cid].name), { company: farOf(state).cid, kind: 'event' });
  }
  news(state, `L'été prochain, l'hôte du Trident sera ${TRIDENT_HOSTS[host].name}. À gagner : « ${TRIDENT_HOSTS[host].prize} ». Le jeu reste secret jusqu'au 1er juin.`, { kind: 'event' });
  say(state, notes, 'gala', guest ? words('galaNote') : w ? `La nuit du Trident : ${w.name} reçoit ${TRIDENT_HOSTS[now.host].of}.` : 'La nuit du Trident : aucun vainqueur cette année.', { year: now.year, host: now.host, game: now.game, winner: w?.id ?? null });
  if (w && !guest) { // les dirigeants de l'ordinateur (sim/leadersay.js) : le vainqueur sur la carte du soir, les battus dans leur boîte
    last.brag = tridentBrag(state, ids, now.data.found?.how === 'owner' ? 'paintOwner' : now.game);
    leaderTrident(state, ids, now.rows, notes);
  }
}
// Ce que la nuit de septembre dit de l'été de l'hôte de passage, en une phrase.
function guestResult(state, now) {
  const w = now.won && state.companies[now.won.cid], X = now.data;
  if (!w) return words('septNone');
  if (now.game === 'known') { const b = X.best[w.id]; return b.good ? words('septKnown', GOODS[b.good].name, portName(b.from), portName(b.to), b.ship) : words('septDark', portName(b.from), portName(b.to), b.ship); }
  if (now.game === 'habit') return words('septHabit', w.name, landName(X.land[w.id]));
  const x = X.light.list.find((r) => r.cid === w.id);
  return words('septWait', x.name, Math.max(1, Math.round((X.light.t - x.since) / 24)));
}
const give = (state, ctx, last, host, opt) => last.prizes.push(givePrize(state, ctx, last.cid, host, opt, host === last.host ? { ship: last.ship, last } : {}));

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
  while (L.pending?.length) { const h = L.pending[0] === 'any' ? aiSecond(state, L.cid, L.host) : L.pending[0]; if (!takePrize(state, ctx, L.cid, h, aiPrize(state, L.cid, h, h === L.host ? L : null)).ok) break; }
  L.pending = null;
}

// ---------- Ce qui se passe en mer ----------
// Ce qu'un jeu vient de noter, dit à la compagnie, et au journal si tout le monde doit le savoir.
function told(state, notes, ev, company, ship, port) {
  if (!ev) return;
  if (ev.text && company.human) say(state, notes, ev.k, ev.text, { shipId: ship.id, port, good: ev.good, warn: ev.warn, ...(ev.call ? { call: ev.call } : {}) }, company.id);
  if (ev.news) news(state, ev.news, { company: company.id, kind: 'event' });
}
// Un navire arrive au port (game.arrive), avant de décharger. trip : le voyage qui finit.
export function tridentArrived(state, ship, trip, notes) {
  sailed(state, trip);
  const now = live(state);
  told(state, notes, now && GAMES[now.game].arrived?.(state, now, ship, trip), state.companies[ship.owner], ship, ship.port);
}
// Une cargaison noire arrive trop tard (sim/dark.js) : ni contrat ni vente, mais le défi doit le savoir.
export function tridentLate(state, ship, notes) {
  const now = live(state);
  told(state, notes, now && GAMES[now.game].late?.(state, now, ship), state.companies[ship.owner], ship, ship.port);
}
// Un navire vient de décharger (livraison d'un contrat, vente de négoce, cargaison noire). what : { company, ship, port, qty, contract, good } ;
// good : ce qui a été vendu (un contrat dit le sien, une cargaison noire ne le dit pas).
export function tridentUnload(state, what) {
  const now = live(state), seen = delivered(state, what);
  if (!now || !GAMES[now.game].unload) return;
  const { company, ship, port } = what;
  const ev = GAMES[now.game].unload(state, now, { ...what, seen, good: what.good ?? what.contract?.good, share: what.qty / Math.max(1, shipDwt(ship)) });
  if (!ev) return;
  told(state, null, { ...ev, text: ev.text ?? unloadText(state, now, ev, company, ship) }, company, ship, port);
  if (ev.k === 'flag' && ev.over != null && state.companies[ev.over]?.human) say(state, null, 'flagLost', `${company.name} plante son drapeau à ${portName(port)} : le vôtre est tombé.`, { port }, ev.over);
  if (ev.k === 'granaryFull') {
    const all = `« ${TRIDENT_GAMES.granary.name} » : le grenier est plein. Chaque voyage de grain donne ${TRIDENT.granary.xp} jours d'expérience à son équipage. Fin août, ${TRIDENT.granary.virtue} points de vertu pour tous ceux qui ont aidé ; le prix se joue encore jusque-là.`;
    news(state, all, { kind: 'event' });
    say(state, null, 'granaryFull', all);
  }
}
// Un navire vient de passer un point en mer choisi pour le défi (sim/waypoints.js) ; spot.k : le jeu, spot.off : milles manqués.
export function tridentPassed(state, ship, spot, notes) {
  const now = live(state, spot.k);
  told(state, notes, now && GAMES[now.game].passed?.(state, now, ship, spot), state.companies[ship.owner], ship, null);
}
// Une heure de mer (game.js) ; pos : où il est.
export function tridentAtSea(state, ship, pos, notes) {
  const now = state.trident.now;
  if (now && !now.closed && GAMES[now.game].hour) told(state, notes, GAMES[now.game].hour(state, now, ship, pos), state.companies[ship.owner], ship, null);
}
function unloadText(state, now, ev, company, ship) {
  if (ev.k === 'country') return ev.n > 1 ? `Tour du monde : ${ev.n} pays pour le ${ship.name}.` : `Tour du monde : un premier pays pour le ${ship.name}.`;
  if (ev.k === 'flag') return `Votre drapeau flotte à ${portName(ev.port)} : ${ev.n} debout.`;
  if (ev.k === 'flagLight') return `Pas de drapeau à ${portName(ev.port)} : la cargaison du ${ship.name} remplissait moins d'un quart de sa cale.`;
  if (ev.k === 'grain') return `Le grenier vide : ${num(ev.qty)} t apportées par vous.`;
  return null;
}
// Un navire d'occasion vient d'être acheté (actions.buyUsedShip) : une trouvaille pour la seconde jeunesse ?
export function tridentBought(state, cid, ship, price) {
  const now = live(state, 'makeover');
  if (now) foundWreck(state, now, cid, ship, price);
}
