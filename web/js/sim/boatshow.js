// Le défilé du salon naval (idée et choix du propriétaire, 2026-12-19 : « une parade où envoyer quelques navires, qui
// doivent avoir belle allure », une fois par an, au salon naval du 1er janvier). Chaque compagnie y montre jusqu'à trois
// navires ; un jury les note de 0 à 5 ⚓ sur ce que la foule voit : la coque et le pont du carnet d'avaries (les machines ne
// se voient pas du quai), l'âge et la propulsion électrique. La vertu suit les ancres ; la compagnie qui en totalise le
// plus gagne le Pavillon d'honneur (vertu en plus, la une du journal), et quatre victoires font le haut fait « Grand pavois »
// (sim/honours.js). Aucun risque : un navire absent le jour dit ne coûte rien (règle n° 1).
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { DEFECTS } from '../data/defects.js';
import { TECH_TRUST } from '../data/tech.js';
import { HOURS_PER_DAY, START_YEAR, yearOf, rand01 } from './util.js';
import { news, changeVirtue, portName, shipsOf, book } from './core.js';
import { moveOrder, orderK } from './order.js';
import { starIn, DARK_FLAGS } from './mafia.js';
import { defectsOf } from './defects.js';
import { isElectric, realKnots } from './tech.js';
import { hon } from './honours.js';
import { pointsEarned, rank } from './crew.js';
import * as eco from './economy.js';

const D = HOURS_PER_DAY, YEAR = 365 * D;

export const SHOW = {
  // Grands ports des pays soucieux de leur image (IMAGE_PORT_FLAGS : NL, DE, FR, SG, JP, CA), assez grands pour tous les
  // navires ; jamais deux fois de suite le même.
  ports: ['rotterdam', 'hambourg', 'le_havre', 'singapour', 'yokohama', 'vancouver'],
  notice: 60,      // jours d'annonce avant le 1er janvier
  minNotice: 15,   // une partie commencée plus tard saute ce salon-là
  remind: 30,      // jours avant le salon : la carte revient dans les opportunités (même fermée) et un rappel dit vos inscrits
  max: 3,          // navires par compagnie
  oldYears: 20,    // à partir de cet âge, une ancre de moins (récent : moins de TECH_TRUST.recentYears ans, une de plus)
  perAnchor: 0.5,  // vertu par ancre…
  virtueMax: 2,    // … au plus, par navire
  prize: 2,        // vertu du Pavillon d'honneur (la ou les compagnies qui totalisent le plus d'ancres)
  trust: 3,        // … et sa cible de confiance, jusqu'au salon suivant (showTrustBonus, lu par sim/trust.js)
  aiLead: 30,      // l'ordinateur cesse de prendre du fret pour un inscrit à moins de 30 jours du salon (trajet compris) : il y va
  aiRepairShare: 0.2, // part de sa caisse que l'ordinateur met, en tout, à remettre ses inscrits en état au chantier du salon
  // « Coup de cœur du jury » (choix du propriétaire, 2026-12-19) : un navire par défilé gagne une 6e ancre et sa vertu en
  // plus du plafond. Tiré au sort parmi ceux qui défilent (pas les refusés) : chacun a `luck` chance(s), et le jury en
  // ajoute pour ce qu'il ne dit pas : équipage aguerri (`seasoned` points d'expérience gagnés ou plus), spécialistes de
  // l'entretien (par niveau), port d'attache dans le pays du salon. Rien n'est montré avant : ce n'est qu'un bonus
  // (règle n° 1) ; les résultats disent pourquoi.
  fav: { virtue: 0.5, luck: 1, seasoned: 3, seasonedW: 1, careW: 1, homeW: 2 },
  // Le sabotage de l'écluse (clé `fireship` : d'abord un brûlot ; le tableau choisi par le propriétaire est l'écluse
  // bloquée, le sabotage en a pris le nom) (choix du propriétaire, 2026-12-19 : « an option for the shadow fleet to sabotage the parade, and earn some
  // chaos points », « make it fail for the nice guys » ; puis, 12:29 UTC : « the shadow fleet only able to prevent the
  // last part of the gala, the parade with the winning boats. This would impact also the virtue gains ») : une compagnie
  // à ✮`star` ou plus dans un gang paie `price` avant le jour dit. Le 1er janvier, le jury note, désigne son coup de cœur
  // et le Pavillon d'honneur comme d'habitude (la victoire compte pour « Grand pavois »), mais le brûlot barre la passe :
  // pas de parade. Les vainqueurs gardent `keep.winners` de la vertu de leurs notes, les autres `keep.others`, et le
  // Pavillon perd son bonus ; l'ordre des mers recule de ORDER.moves.fireship, à sa traction. Pris (chances `caught` × la
  // douane de l'ordre des mers, fixées à l'achat) : la parade a lieu, son nom au journal, vertu −`virtue`, amende `fine`
  // × le prix, l'ordre remonte de ORDER.moves.foiled. Un brûlot par salon. L'ordinateur de l'ombre en envoie un `aiDays`
  // jours avant, une fois sur `aiOdds`, s'il a `aiCash` fois le prix.
  fireship: { price: 6e6, star: 2, caught: 0.25, virtue: 6, fine: 0.5, keep: { winners: 0, others: 1 }, aiDays: 20, aiOdds: 0.5, aiCash: 3 },
};

// Début (heure de jeu) du 1er janvier d'une année.
export const yearStart = (y) => (Date.UTC(y, 0, 1) - Date.UTC(START_YEAR, 0, 1)) / 3600e3;
export const showOf = (state) => state.boatShow || null;
export const showOpen = (state) => !!state.boatShow && state.t < state.boatShow.t;
export const entriesOf = (state, cid) => state.boatShow?.entries?.[cid] || [];
export const entered = (state, ship) => entriesOf(state, ship.owner).includes(ship.id);

// La note du jury pour un navire, aujourd'hui (l'écran et le jugement lisent la même) :
//  allure (coque et pont) : 3 sans avarie, 2 pour une ou deux légères, 1 au-delà ; refusé avec une avarie grave ou
//  « Coque rouillée à vue » ; récent +1, vieux −1, électrique +1 ; de 0 à 5. Vertu : perAnchor par ancre, virtueMax au plus.
//  list : un autre carnet (ce que donnerait une réparation, à l'écran).
export function showAnchors(state, ship, list = defectsOf(ship)) {
  const seen = list.filter((e) => DEFECTS[e.id].part !== 'machines');
  const engines = list.length - seen.length;
  const refused = seen.some((e) => e.s === 1 || e.id === 'rouille_vue');
  const looks = refused ? 0 : !seen.length ? 3 : seen.length <= 2 ? 2 : 1;
  const age = (state.t - ship.builtT) / YEAR;
  const recent = age < TECH_TRUST.recentYears, old = age >= SHOW.oldYears, electric = isElectric(ship);
  const anchors = refused ? 0 : Math.max(0, looks + (recent ? 1 : 0) - (old ? 1 : 0) + (electric ? 1 : 0));
  return { anchors, looks, seen, engines, refused, recent, old, electric, age, virtue: Math.min(SHOW.virtueMax, anchors * SHOW.perAnchor) };
}

// Ce que donnerait une remise en état de la coque et du pont au chantier de `port` : le devis (q) et la note après (r),
// ou null (rien à voir, pas de chantier, ou le chantier ne sait rien en faire). L'écran le propose, l'ordinateur s'en sert.
export function afterRepair(state, ship, port) {
  const seen = showAnchors(state, ship).seen;
  if (!seen.length || !PORTS[port]?.repair) return null;
  const q = eco.repairCost(state, ship, port, 100, seen.map((e) => e.id));
  if (!q?.jobs?.length) return null;
  const done = new Set(q.jobs.filter((j) => j.how === 'fix').map((j) => j.id));
  const list = defectsOf(ship).filter((e) => !done.has(e.id)).map((e) => (q.jobs.some((j) => j.id === e.id && j.how === 'patch') ? { ...e, s: 0 } : e));
  return { q, r: showAnchors(state, ship, list) };
}

// Heure à laquelle le navire peut être à quai dans `port` : fin du voyage ou de l'escale en cours, puis la traversée à la
// vitesse de service. null s'il ne peut pas y aller (désarmé, saisi, détourné, passage fermé, port trop petit).
export function reachT(state, ctx, ship, port) {
  if (ship.status === 'laidup' || ship.seized || ship.hijacked || !eco.fitsPort(port, ship)) return null;
  const T = SHIP_TYPES[ship.type];
  let at = ship.port, t0 = Math.max(state.t, ship.busyUntil || 0);
  if (ship.status === 'sea') {
    const route = ctx.shipRoute(ship), v = ship.voyage;
    at = v.to;
    t0 = state.t + (route ? Math.ceil(Math.max(0, route.nm - v.progress) / realKnots(ship, v.speed)) : 0);
  }
  if (at === port) return t0;
  const info = ctx.distanceInfo(at, port, ctx.closedCanals(state, ship));
  return info ? t0 + info.nm / realKnots(ship, T.speed) : null;
}
// À quai au port du salon, le jour dit.
const present = (ship, port) => ship.status === 'port' && ship.port === port && !ship.seized && !ship.hijacked;

// ---------- Le brûlot ----------
// Chances d'être pris aujourd'hui (celles de la douane suivent l'ordre des mers, sim/order.js).
export const fireshipOdds = (state) => Math.min(0.9, SHOW.fireship.caught * orderK(state, 'customs'));
export const fireshipStar = (c) => Math.max(0, ...DARK_FLAGS.map((f) => starIn(c, f)));
// Pourquoi une compagnie ne peut pas envoyer de brûlot (null : elle peut).
export function fireshipWhy(state, cid) {
  const S = showOf(state), c = state.companies[cid], F = SHOW.fireship;
  if (!S || !showOpen(state)) return 'Aucun salon naval annoncé.';
  if (S.fireship?.cid === cid) return 'Votre sabotage attend le jour dit.';
  if (S.fireship) return 'L\'écluse est déjà sabotée.';
  if (fireshipStar(c) < F.star) return `Il faut ✮${F.star} dans un gang.`;
  if (c.cash < F.price) return 'Trésorerie insuffisante.';
  return null;
}
export function sendFireship(state, cid) {
  const why = fireshipWhy(state, cid);
  if (why) return fail(why);
  const c = state.companies[cid], F = SHOW.fireship;
  book(state, c, -F.price, 'divers');
  state.boatShow.fireship = { cid, odds: fireshipOdds(state), price: F.price };
  return { ok: true };
}
// L'ordinateur de l'ombre, un jour avant le salon : un brûlot si d'autres y défilent et que sa caisse le permet.
function aiFireship(state) {
  const S = state.boatShow, F = SHOW.fireship;
  if (!S || S.fireship || Math.round((S.t - state.t) / D) !== F.aiDays) return;
  for (const c of state.companies) {
    if (c.human || c.bankrupt || c.ai?.leader || c.ai?.leaning !== 'ombre' || c.cash < F.price * F.aiCash) continue; // un dirigeant : son cerveau (sim/brains/base.js sabotage)
    if (!Object.entries(S.entries).some(([k, ids]) => Number(k) !== c.id && ids.length)) continue;
    if (rand01(state.seed, 'brulot-ia', S.year, c.id) >= F.aiOdds || fireshipWhy(state, c.id)) continue;
    sendFireship(state, c.id);
    return;
  }
}
// Le jour dit : le brûlot barre la passe (pas de parade des vainqueurs) ou il est pris (elle a lieu) : { blocked, last }
// (last : pour la cérémonie, qui l'a envoyé, pris ou non, l'amende).
function fireship(state, S) {
  const F = S.fireship, c = state.companies[F?.cid];
  if (!F || !c) return { blocked: false, last: null };
  if (rand01(state.seed, 'brulot', S.year) < F.odds) {
    const fine = Math.round((F.price * SHOW.fireship.fine) / 1e4) * 1e4;
    changeVirtue(c, -SHOW.fireship.virtue, 'scandales');
    book(state, c, -fine, 'sinistres');
    moveOrder(state, 'foiled', F.cid);
    news(state, `Salon naval ${S.year} : un sabotage de l'écluse de ${portName(S.port)} déjoué, ${c.name} est démasquée. La parade a lieu.`, { company: F.cid, kind: 'disaster' });
    return { blocked: false, last: { cid: F.cid, caught: true, fine } };
  }
  moveOrder(state, 'fireship', F.cid);
  news(state, `Salon naval ${S.year} : l'écluse de ${portName(S.port)} sabotée, pas de parade cette année.`, { kind: 'disaster' });
  return { blocked: true, last: { cid: F.cid, caught: false } };
}

// ---------- Inscriptions (joueur et ordinateur) ----------
const fail = (msg) => ({ ok: false, msg });
export function canEnter(state, ship) {
  const S = showOf(state);
  if (!S || !showOpen(state)) return 'Aucun salon naval annoncé.';
  if (ship.status === 'laidup') return 'Navire désarmé.';
  if (ship.seized || ship.hijacked) return 'Navire retenu.';
  if (!eco.fitsPort(S.port, ship)) return `Trop grand pour ${portName(S.port)}.`;
  return null;
}
export function enterShow(state, cid, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship || ship.owner !== cid) return fail('Navire introuvable.');
  const why = canEnter(state, ship);
  if (why) return fail(why);
  const list = (state.boatShow.entries[cid] ??= []);
  if (list.includes(shipId)) return { ok: true };
  if (list.length >= SHOW.max) return fail(`${SHOW.max} navires au plus par compagnie.`);
  list.push(shipId);
  return { ok: true };
}
export function leaveShow(state, cid, shipId) {
  const S = showOf(state);
  if (!S?.entries[cid]) return { ok: true };
  S.entries[cid] = S.entries[cid].filter((id) => id !== shipId);
  return { ok: true };
}

// L'ordinateur inscrit à l'annonce ses navires les plus beaux qui peuvent y être à temps : trois pour une compagnie
// vertueuse (la vertu est son chemin), un pour les autres (son navire amiral), deux ancres au moins, au besoin après une
// remise en état au chantier du salon qu'il peut payer (aiRepairShare de sa caisse en tout ; sim/ai.js la fait à quai).
function aiEntries(state, ctx) {
  const S = state.boatShow;
  for (const c of state.companies) {
    if (c.human || c.bankrupt || c.ai?.leader) continue; // un dirigeant inscrit les siens avec son cerveau (sim/brains/base.js show)
    const n = c.ai?.leaning === 'vertueux' ? SHOW.max : 1;
    const ships = shipsOf(state, c.id).filter((s) => !canEnter(state, s)).map((s) => {
      const r = showAnchors(state, s), fix = afterRepair(state, s, S.port), better = fix && fix.r.anchors > r.anchors;
      return { s, anchors: better ? fix.r.anchors : r.anchors, cost: better ? fix.q.cost : 0, at: reachT(state, ctx, s, S.port) };
    }).filter((x) => x.anchors >= 2 && x.at != null && x.at <= S.t - SHOW.aiLead * D)
      .sort((a, b) => b.anchors - a.anchors || a.cost - b.cost || a.at - b.at);
    let budget = Math.max(0, c.cash) * SHOW.aiRepairShare;
    const picks = [];
    for (const x of ships) {
      if (picks.length >= n) break;
      if (x.cost > budget) continue;
      budget -= x.cost;
      picks.push(x.s.id);
    }
    if (picks.length) S.entries[c.id] = picks;
  }
}

// ---------- Chaque jour : l'annonce, puis le jugement le 1er janvier ----------
export function boatShowDaily(state, ctx, notes) {
  if (state.boatShow && state.t >= state.boatShow.t) judge(state);
  aiFireship(state);
  remindShow(state, notes);
  const y = yearOf(state.t) + 1, t = yearStart(y), left = (t - state.t) / D;
  if (state.boatShow || state.boatShowLast?.year === y || y <= START_YEAR || left > SHOW.notice || left < SHOW.minNotice) return;
  const last = state.boatShowLast?.port;
  const pool = SHOW.ports.filter((p) => p !== last && PORTS[p]);
  const port = pool[Math.floor(rand01(state.seed, 'salon', y) * pool.length)];
  state.boatShow = { year: y, port, t, entries: {}, told: left <= SHOW.remind }; // annoncé à moins d'un mois : pas de rappel en plus
  aiEntries(state, ctx);
  news(state, `Salon naval ${y} : le défilé des navires aura lieu à ${portName(port)} le 1er janvier. Chaque compagnie peut y montrer jusqu'à ${SHOW.max} navires ; le jury note leur allure.`, { kind: 'event', topic: 'opp' });
  for (const c of state.companies) {
    if (c.human && !c.bankrupt) notes.push({ kind: 'boatshow', company: c.id, port, year: y, text: `Salon naval ${y} : défilé à ${portName(port)} le 1er janvier. Montrez jusqu'à ${SHOW.max} navires : le jury note leur allure, la vertu suit.` });
  }
}

// Le Pavillon d'honneur relève aussi la cible de confiance des vainqueurs, l'année du salon (le suivant le remplace) :
// une ligne « Pavillon d'honneur » dans la cible (sim/trust.js, Guide, rapport trimestriel). Choix du propriétaire,
// 2026-12-19 : « could the winner of the boat gala actually win respect points, meaning virtue and trust? », carte
// « +3 sur la cible pendant un an ». Gardée même si l'écluse sabotée a bloqué la parade (propriétaire, 2026-12-20 :
// « They do not lose virtue. However, they do not win it either. Only the trust gets credited. »).
export function showTrustBonus(state, company) {
  const L = state.boatShowLast;
  if (!L || yearOf(state.t) !== L.year || !L.winners.includes(company.id)) return 0;
  return SHOW.trust;
}

// Le rappel, un mois avant (demande du propriétaire, 2026-12-19 : « pour garder un œil dessus », en plus de l'annonce) :
// la carte revient dans la colonne des opportunités avec son flash, même fermée (main.js), et le rappel dit où en sont
// vos inscriptions. Une seule fois par salon (`told`).
function remindShow(state, notes) {
  const S = state.boatShow;
  if (!S || S.told || !showOpen(state) || S.t - state.t > SHOW.remind * D) return;
  S.told = true;
  const days = Math.ceil((S.t - state.t) / D), port = portName(S.port);
  for (const c of state.companies) {
    if (!c.human || c.bankrupt) continue;
    const n = entriesOf(state, c.id).length;
    const text = n ? `Salon naval à ${port} dans ${days} jours : ${n} navire${n > 1 ? 's' : ''} inscrit${n > 1 ? 's' : ''}.`
      : `Salon naval à ${port} dans ${days} jours : aucun navire inscrit.`;
    notes.push({ kind: 'boatshow', remind: true, entered: n, company: c.id, port: S.port, year: S.year, text });
  }
}

// Le coup de cœur du jury parmi les navires qui défilent : ses raisons (ce qui a pesé), pour les résultats.
function favReasons(state, ship, port) {
  const F = SHOW.fav, home = PORTS[state.companies[ship.owner]?.homePort];
  const out = [];
  if (pointsEarned(ship) >= F.seasoned) out.push({ id: 'crew', w: F.seasonedW });
  if (rank(ship, 'entretien')) out.push({ id: 'care', w: F.careW * rank(ship, 'entretien') });
  if (home && home.flag === PORTS[port].flag) out.push({ id: 'home', w: F.homeW });
  return out;
}
function pickFavourite(state, S, cands) {
  if (!cands.length) return null;
  const w = cands.map((x) => SHOW.fav.luck + x.why.reduce((a, r) => a + r.w, 0));
  let k = rand01(state.seed, 'coeur', S.year) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cands.length; i++) { k -= w[i]; if (k < 0) return cands[i]; }
  return cands.at(-1);
}

// Le jour dit : chaque navire inscrit et à quai défile ; le jury désigne son coup de cœur ; vertu à chacun, Pavillon
// d'honneur au plus beau total.
function judge(state) {
  const S = state.boatShow, results = {}, cands = [];
  const fire = fireship(state, S), K = SHOW.fireship.keep;
  for (const [key, ids] of Object.entries(S.entries)) {
    const cid = Number(key), c = state.companies[cid];
    if (!c || c.bankrupt || !ids.length) continue;
    const rows = [];
    for (const id of ids) {
      const ship = state.ships.find((s) => s.id === id && s.owner === cid);
      if (!ship) continue;
      const r = showAnchors(state, ship), here = present(ship, S.port);
      // seen, bad, age : de quoi dire, à la cérémonie, ce qui a coûté à un navire noté 0 ou 1 (ui/salon.js).
      const why = r.refused ? r.seen.find((e) => e.s === 1 || e.id === 'rouille_vue') : null, bad = why ? { id: why.id, s: why.s } : null;
      const row = { id, name: ship.name, type: ship.type, here, anchors: here ? r.anchors : 0, refused: r.refused, recent: r.recent, old: r.old, electric: r.electric, looks: r.looks, seen: r.seen.length, bad, age: Math.floor(r.age), virtue: here ? r.virtue : 0, fav: null };
      rows.push(row);
      if (here && !r.refused) cands.push({ row, why: favReasons(state, ship, S.port) });
    }
    if (rows.length) results[cid] = { rows };
  }
  const fav = pickFavourite(state, S, cands);
  if (fav) { fav.row.anchors += 1; fav.row.virtue += SHOW.fav.virtue; fav.row.fav = fav.why.map((r) => r.id); }
  for (const res of Object.values(results)) res.total = res.rows.reduce((a, r) => a + r.anchors, 0);
  const best = Math.max(0, ...Object.values(results).map((r) => r.total));
  const winners = best > 0 ? Object.keys(results).map(Number).filter((cid) => results[cid].total === best) : [];
  // Vertu : celle des notes, et le Pavillon d'honneur ; sans parade (brûlot), une part seulement (keep), sans Pavillon.
  // share : la part gardée ; lost : ce que la parade manquée a coûté (pour la cérémonie et les résultats).
  for (const [key, res] of Object.entries(results)) {
    const cid = Number(key), won = winners.includes(cid), c = state.companies[cid];
    const share = fire.blocked ? (won ? K.winners : K.others) : 1, full = res.rows.reduce((a, r) => a + r.virtue, 0);
    const virtue = full * share, prize = won && !fire.blocked ? SHOW.prize : 0;
    if (virtue + prize > 0) changeVirtue(c, virtue + prize, 'salon naval');
    Object.assign(res, { virtue, prize, share, lost: full - virtue + (won && fire.blocked ? SHOW.prize : 0) });
    if (won) hon(c).showWins = (hon(c).showWins || 0) + 1; // « Grand pavois » (sim/honours.js) : le jury a parlé
  }
  const names = winners.map((cid) => state.companies[cid].name);
  if (names.length === 1) news(state, `Salon naval ${S.year} à ${portName(S.port)} : ${names[0]} remporte le Pavillon d'honneur, ${best} ⚓ au défilé.`, { company: winners[0], kind: 'event' });
  else if (names.length) news(state, `Salon naval ${S.year} à ${portName(S.port)} : ${names.length} compagnies se partagent le Pavillon d'honneur, ${best} ⚓ chacune au défilé (${names.join(', ')}).`, { kind: 'event' });
  const favCid = fav ? Number(Object.keys(results).find((k) => results[k].rows.includes(fav.row))) : null;
  if (fav) news(state, `Salon naval ${S.year} : coup de cœur du jury pour le ${fav.row.name} (${state.companies[favCid].name}).`, { company: favCid, kind: 'event' });
  state.boatShowLast = { year: S.year, port: S.port, results, winners, best, fav: fav ? { cid: favCid, id: fav.row.id } : null, fireship: fire.last };
  state.boatShow = null;
}
