// Cartes d'opportunité : restent à l'écran (en bas à gauche, au-dessus du classement) tant que
// le joueur ne les ferme pas. Les nouvelles du monde sur lesquelles vous pouvez agir : appels d'offres des
// villes, lots soldés, lots louches, ventes aux enchères, missions d'aide d'urgence, et vos pistes de
// démarchage. Une affaire en or ne s'annonce pas : on la découvre au port (fiche du navire). Construites à
// partir de l'état de la partie : elles survivent à un chargement et montrent toujours les chiffres du moment.
// Le monde n'en ouvre pas plus de cinq à la fois (sim/trade.js OPPS), les plus pressées d'abord.
import { PORTS } from '../data/ports.js';
import { GOODS, isCleanGood } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import * as eco from '../sim/economy.js';
import { portName, shipsOf, VIRTUE_SOURCES } from '../sim/core.js';
import { aidVirtue } from '../sim/dark.js';
import { lotStory, dubiousStory, DUBIOUS, tenderSeen, tenderBonusShare } from '../sim/trade.js';
import { auctionOpen, nextBid, auctionResale } from '../sim/auction.js';
import { yardDealOpen, yardDealResale, yardDealDays, YARD_DEAL } from '../sim/yarddeal.js';
import { dealWindow } from './panels.js';
import { yardBrand } from './yards.js';
import { yardMark } from './yardlogos.js';
import { optionName } from './tech.js';
import { BUILD_OPTIONS } from '../data/tech.js';
import { h, money, tonnes, date, days, pct, pctOf, numMax1, arrow } from './dom.js';
import { etaOf } from './panel-ship.js';
import { logoBadge } from './logos.js';
import { localRect, viewport } from './scale.js';
import { KEYS, readFlag, writeFlag } from './storage.js';
import { auctionDialog } from './auction.js';
import { shipDwt } from '../sim/tech.js';
import { rank } from '../sim/crew.js';
import { bestSources } from '../sim/intel.js';
import { onOrders } from '../sim/orders.js';
import { PREP_RANK, prepFocus } from './intel.js';
import { animationsOn } from './motion.js';
import { showOf, showOpen } from '../sim/boatshow.js';
import { boatShowCard } from './boatshow.js';

const D = 24;

// Délai (jours) pour qu'un navire soit disponible dans un port : fin du voyage ou de l'escale en
// cours, puis la traversée. null s'il ne peut pas y aller (immobilisé, passage fermé).
function reachDays(state, ctx, s, port) {
  if (s.status === 'laidup' || s.seized || s.hijacked) return null;
  const at = s.status === 'sea' ? s.voyage.to : s.port;
  const t0 = s.status === 'sea' ? etaOf(state, ctx, s) : Math.max(state.t, s.busyUntil || 0);
  const info = at === port ? { nm: 0 } : ctx.distanceInfo(at, port, ctx.closedCanals(state, SHIP_TYPES[s.type].draft, s));
  if (!info) return null;
  return (t0 + info.nm / SHIP_TYPES[s.type].speed - state.t) / D;
}
// Ces navires, du plus proche au plus lointain : [{ ship, days }].
function reachList(state, ctx, ships, port) {
  return ships.map((ship) => ({ ship, days: reachDays(state, ctx, ship, port) })).filter((r) => r.days != null).sort((a, b) => a.days - b.days);
}

// Un appel d'offres que l'un de vos navires peut servir (une cale pour cette marchandise, et il entre
// dans le port acheteur). Sinon, ni carte, ni alerte : « Aucun navire pour cette cargaison » ne sert à rien.
export function tenderServable(state, cid, t) {
  if (!tenderSeen(state, t, state.companies[cid])) return false; // l'oreille des villes : pas encore public
  return usable(state, cid).some((s) => eco.holdFor(s.type, t.good) && eco.fitsPort(t.port, s));
}
// Un lot soldé ou louche que l'un de vos navires peut charger (cale adaptée, terminal du port, tirant d'eau).
const lotFits = (s, l) => { const hold = eco.holdFor(s.type, l.good); return !!hold && eco.fitsPort(l.port, s) && eco.portHandles(l.port, hold); };
export function lotServable(state, cid, l) {
  return usable(state, cid).some((s) => lotFits(s, l));
}

// Échéance d'une carte (pour mettre les plus pressées en tête).
const deadlineOf = (o) => (o.kind === 'show' ? o.s.t : o.kind === 'tender' ? o.t.until : o.kind === 'lot' || o.kind === 'dubious' ? o.l.until : o.kind === 'auction' ? o.a.until : o.kind === 'yarddeal' ? o.d.until
  : o.kind === 'lead' ? o.c.reservedUntil : Math.max(...o.list.map((c) => c.expires)));

// Les opportunités du moment pour une compagnie (sans celles qu'elle a fermées).
export function opportunities(state, ctx, cid) {
  const co = state.companies[cid];
  const dismissed = co?.dismissedOpps || {};
  const out = [];
  const aid = new Map();
  for (const c of state.contracts) {
    if (!c.charity || c.takenBy !== null || c.expires <= state.t) continue;
    const key = `aid:${c.to}:${c.charity.t ?? 0}`;
    if (dismissed[key] != null) continue;
    if (!aid.has(key)) aid.set(key, { key, kind: 'aid', to: c.to, charity: c.charity, list: [] });
    aid.get(key).list.push(c);
  }
  out.push(...aid.values());
  // Pistes de démarchage : un contrat réservé dans un port (souvent proche), le temps d'y aller.
  for (const c of state.contracts) {
    if (!c.prospect || c.reservedFor !== cid || c.takenBy !== null || !(c.reservedUntil > state.t)) continue;
    const key = `lead:${c.id}`;
    if (dismissed[key] != null) continue;
    out.push({ key, kind: 'lead', c, open: true });
  }
  // Appels d'offres des villes : ceux qu'un de vos navires peut servir, et quelques jours encore une
  // fois complets (une carte déjà montrée reste jusqu'au bout).
  for (const t of state.tenders || []) {
    const key = `tender:${t.id}`;
    if (dismissed[key] != null) continue;
    const open = t.left > 0 && t.until > state.t;
    if ((open && tenderServable(state, cid, t)) || co.seenOpps?.[key] != null) out.push({ key, kind: 'tender', t, open });
  }
  // Lots soldés : ceux qu'un de vos navires peut charger (une carte déjà montrée reste jusqu'au bout).
  for (const l of state.lots || []) {
    const key = `lot:${l.id}`;
    if (dismissed[key] != null) continue;
    const open = l.left > 0 && l.until > state.t;
    if ((open && lotServable(state, cid, l)) || co.seenOpps?.[key] != null) out.push({ key, kind: 'lot', l, open });
  }
  // Lots louches : de même (ils disparaissent dès qu'ils sont partis : rien dans les nouvelles).
  for (const l of state.dubiousLots || []) {
    const key = `dubious:${l.id}`;
    if (dismissed[key] != null || !(l.left > 0 && l.until > state.t) || !lotServable(state, cid, l)) continue;
    out.push({ key, kind: 'dubious', l, open: true });
  }
  // Vente aux enchères : pas besoin de navire, sauf si vous vous en êtes retiré.
  const a = state.auction;
  if (auctionOpen(state) && dismissed[`auction:${a.id}`] == null && !a.out.includes(cid)) out.push({ key: `auction:${a.id}`, kind: 'auction', a, open: true });
  // Commande annulée dans un chantier : pas besoin de navire non plus.
  const d = state.yardDeal;
  if (yardDealOpen(state) && dismissed[`yarddeal:${d.id}`] == null) out.push({ key: `yarddeal:${d.id}`, kind: 'yarddeal', d, open: true });
  // Défilé du salon naval (sim/boatshow.js) : annoncé à tous, hors du plafond des opportunités du monde.
  const sh = showOf(state);
  if (sh && showOpen(state) && dismissed[`show:${sh.year}`] == null) out.push({ key: `show:${sh.year}`, kind: 'show', s: sh, open: true });
  // Les ouvertes d'abord, les plus pressées en tête ; les cartes « complet » ensuite.
  return out.sort((a, b) => (a.open === false) - (b.open === false) || deadlineOf(a) - deadlineOf(b));
}

// Vos navires capables de transporter cette cargaison (type de cale, capacité, tirant d'eau, vitesse).
function shipsFor(state, cid, c) {
  return shipsOf(state, cid).filter((s) => {
    const T = SHIP_TYPES[s.type], hold = eco.holdFor(s.type, c.good);
    return hold && shipDwt(s) >= c.qty && eco.fitsPort(c.from, s) && eco.fitsPort(c.to, s)
      && eco.portHandles(c.from, hold) && eco.portHandles(c.to, hold) && (!c.minSpeed || T.maxSpeed >= c.minSpeed);
  });
}
// « Jusqu'au 7 janv. (7 j) » (sans l'année : les opportunités durent quelques semaines)
const dshort = (t) => date(t, true).replace(/\s\d{4}$/, '');
const daysLeft = (state, t) => `(${Math.max(0, Math.ceil((t - state.t) / D))} j)`;
const untilLine = (state, t, extra = null) => h('div.opp-until', [h('span', `Jusqu'au ${dshort(t)}`), ' ', h('span.muted', daysLeft(state, t)), ...(extra || [])]);
const logo = (co, px = 16) => co ? h('span.opp-logo', { html: logoBadge(co.logo, co.color, px), title: co.name }) : null;
const when = (d) => (d < 0.5 ? 'sur place' : days(d));
// Un navire : nom, type, délai pour être sur place.
const shipBits = (r) => [h('b', { 'data-no-tr': '' }, r.ship.name), ' · ', h('span', SHIP_TYPES[r.ship.type].name), ' · ', h('span', when(r.days))];
// La ligne « navires » de la carte : le plus proche, et combien d'autres.
function shipsRow(list, none) {
  if (!list.length) return h('div.opp-ships.muted', none);
  return h('div.opp-ships', [h('span.opp-ship-icon', '🚢'), ' ', ...shipBits(list[0]), list.length > 1 ? h('span.muted', ` +${list.length - 1}`) : null]);
}
// Le détail (carte ouverte au survol) : jusqu'à quatre navires, un par ligne.
function shipsMore(list) {
  if (list.length < 2) return [];
  return [h('div.muted', 'Vos navires :'), ...list.slice(0, 4).map((r) => h('div.opp-ship-line', ['🚢 ', ...shipBits(r)])), list.length > 4 ? h('div.muted', `+${list.length - 4}`) : null];
}
const usable = (state, cid) => shipsOf(state, cid).filter((s) => s.status !== 'laidup' && !s.seized && !s.hijacked);

// Chaque carte : { reach, head, lines, actions, more } — reach = false quand aucun de vos navires ne peut s'en charger
// (carte grisée, rangée après les autres) ; more = le détail qui se déplie au survol.
// Bonus des livraisons répétées (appel d'offres, aide d'urgence) : « 40 %, 16 %… » (VIRTUE_SOURCES.repeat).
const repeatSteps = () => `${pctOf(VIRTUE_SOURCES.repeat)}, ${pctOf(VIRTUE_SOURCES.repeat ** 2)}…`;
function aidCard(app, o) {
  const { state } = app;
  const cid = app.ui.activeCompany;
  const until = Math.max(...o.list.map((c) => c.expires));
  // Chaque navire capable qui peut signer avant la fin de l'appel, avec son délai jusqu'au port de départ le plus proche
  // (le délai de livraison court à partir de la signature : arriver tard ne met pas en retard).
  const best = new Map();
  let capable = false;
  for (const c of o.list) for (const r of reachList(state, app.ctx, shipsFor(state, cid, c).filter((s) => !(s.status === 'port' && (s.cargo || s.dark))), c.from)) {
    capable = true;
    if (state.t + r.days * D > c.expires) continue;
    if (!best.has(r.ship.id) || best.get(r.ship.id).days > r.days) best.set(r.ship.id, r);
  }
  const able = [...best.values()].sort((a, b) => a.days - b.days);
  const goTo = (p) => { app.open('port', p); app.map.centerOn(PORTS[p].lon, PORTS[p].lat, Math.max(app.map.view.scale, 4)); };
  return {
    reach: able.length > 0,
    head: [h('span.opp-icon', '❤'), h('b', `Aide · ${portName(o.to)}`)],
    lines: [
      h('div.opp-from', [...new Set(o.list.map((c) => c.from))].map((p) => {
        const here = o.list.filter((c) => c.from === p);
        return h('button.opp-port', { type: 'button', onclick: () => goTo(p), title: here.map((c) => `${GOODS[c.good].name} · ${tonnes(c.qty)}`).join(' ; ') }, `${[...new Set(here.map((c) => GOODS[c.good].icon))].join('')} ${portName(p)}`);
      })),
      shipsRow(able, capable ? 'Aucun navire à temps' : 'Aucun navire capable'),
      untilLine(state, until, [' · ', h('span.pos', `💚 +${numMax1(Math.max(...o.list.map((c) => aidVirtue(state, state.companies[cid], c))))}`)]),
    ],
    actions: [],
    more: [
      h('b', 'Aide d\'urgence'),
      h('div', [h('span', { 'data-no-tr': '' }, o.charity.name), ' ', h('span', `cherche des navires. Payée à prix coûtant partiel ; vertu +${o.charity.rep} si elle arrive à l'heure.`)]),
      h('div', 'Le délai de livraison court à partir de la signature.'),
      h('div.muted', `Par marchandise : vertu entière à votre 1re livraison, puis ${repeatSteps()}`),
      ...shipsMore(able),
    ],
  };
}

function leadCard(app, o) {
  const { state } = app;
  const c = o.c, G = GOODS[c.good];
  const ship = c.prospectShip != null ? state.ships.find((s) => s.id === c.prospectShip && s.owner === app.ui.activeCompany) : null;
  const here = ship && ship.status === 'port' && ship.port === c.from;
  const reach = ship ? reachList(state, app.ctx, [ship], c.from) : [];
  const go = () => {
    if (here) app.open('ship', ship.id, 'contrats');
    else if (ship && ship.status === 'port') { app.form.dest[ship.id] = c.from; app.open('ship', ship.id, 'depart'); }
    else app.open('port', c.from);
    if (ship) app.focusShip(ship.id); else app.map.centerOn(PORTS[c.from].lon, PORTS[c.from].lat, Math.max(app.map.view.scale, 4));
  };
  return {
    reach: !ship || reach.length > 0,
    head: [h('span.opp-icon', '📋'), h('b', `${portName(c.from)} → ${portName(c.to)}`)],
    lines: [
      h('div.opp-body', [h('span', `${G.icon} ${tonnes(c.qty)}`), ' · ', h('b.pos', money(c.pay))]),
      ship ? shipsRow(reach, 'Navire réservé indisponible') : null,
      untilLine(state, c.reservedUntil),
    ],
    actions: [h('button.btn.small', { onclick: go }, here ? 'Voir' : ship && ship.status === 'port' ? 'Y aller' : 'Port')],
    more: [
      h('b', 'Piste de démarchage'), h('div', `${G.name} · ${tonnes(c.qty)} de ${portName(c.from)} à ${portName(c.to)}`),
      ship ? h('div', [h('span', 'Réservée pour le'), ' ', h('b', { 'data-no-tr': '' }, ship.name), here ? h('span', ' (sur place)') : null]) : null,
    ],
  };
}

// « Préparer ‹navire› » (vieux briscards au niveau PREP_RANK, choix du propriétaire 2026-12-07) : parmi vos navires à
// quai, cales vides, hors ordres permanents, celui qui atteint le plus tôt un port d'achat puis l'acheteur à temps
// (bestSources, comme le conseil des vieux briscards). null s'il n'y en a pas.
function tenderPrep(state, ctx, cid, t) {
  let best = null;
  const crews = usable(state, cid).filter((s) => s.status === 'port' && !s.cargo && !s.dark && !onOrders(s) && rank(s, 'briscard') >= PREP_RANK && eco.holdFor(s.type, t.good));
  for (const ship of crews.slice(0, 6)) {
    const src = bestSources(state, ctx, cid, t.good, t.port, 1, { ship })[0];
    if (src && (!best || src.days < best.src.days)) best = { ship, src };
  }
  return best;
}
const hasPrepCrew = (state, cid) => shipsOf(state, cid).some((s) => rank(s, 'briscard') >= PREP_RANK);

function tenderCard(app, o) {
  const { state } = app;
  const t = o.t, G = GOODS[t.good], cid = app.ui.activeCompany;
  const market = eco.sellPrice(state, t.port, t.good);
  const diff = Math.round(t.unit - market);
  const committed = t.commits.reduce((s, c) => s + c.qty, 0);
  // Vos navires qui transportent cette marchandise, et leur délai jusqu'au port acheteur.
  const able = reachList(state, app.ctx, usable(state, cid).filter((s) => eco.holdFor(s.type, t.good) && eco.fitsPort(t.port, s)), t.port);
  const look = () => { app.form.good = t.good; app.open('markets', null, 'produits'); };
  const prep = o.open ? tenderPrep(state, app.ctx, cid, t) : null;
  const prepare = () => {
    const { ship, src } = prep;
    prepFocus(app, ship, t, src);
    if (src.port === ship.port) app.open('ship', ship.id, 'negoce');
    else { app.form.dest[ship.id] = src.port; app.open('ship', ship.id, 'depart'); }
    app.focusShip(ship.id);
  };
  return {
    reach: !o.open || able.length > 0,
    head: [h('span.opp-icon', '📣'), h('b', `${portName(t.port)} · ${G.icon} ${G.name}`)],
    lines: [
      // 2 816 $/t (+312 $/t) · 16 000 / 16 000 t
      h('div.opp-body', [h('b.pos', `${money(t.unit)}/t`), ' ', h('span', { class: diff >= 0 ? 'pos' : 'neg' }, `(${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))}/t)`), ' · ', h('span', `${tonnes(t.left).replace(/\s?t$/, '')} / ${tonnes(t.qty)}`)]),
      // L'oreille des villes (port d'attache) : vu avant les concurrents, jusqu'à sa date publique.
      t.pub > state.t ? h('div.opp-early', [h('span.tag.home-tag.pk-tender', { title: 'L\'oreille des villes : vos concurrents ne le voient pas encore.' }, '📣 avant tout le monde'), ' ', h('span.muted', `public le ${date(t.pub, true)}`)]) : null,
      // [logo] 4 232 t · 7 janv. (chaque concurrent engagé, sa quantité, son arrivée)
      t.commits.length ? h('div.opp-commits', [...t.commits.slice(0, 2).map((c) => h('span.opp-commit', [logo(state.companies[c.company]), h('span', tonnes(c.qty)), h('span.muted', '·'), h('span', dshort(c.eta))])), t.commits.length > 2 ? h('span.muted', `+${t.commits.length - 2}`) : null]) : null,
      o.open ? shipsRow(able, 'Aucun navire pour cette cargaison') : null,
      o.open ? untilLine(state, t.until) : h('div.opp-until.muted', t.left <= 0 ? 'Complet.' : 'Terminé.'),
    ],
    actions: o.open ? [prep ? h('button.btn.small.opp-prep', { onclick: prepare }, `Préparer ${prep.ship.name}`) : null, h('button.btn.small', { title: `Les ports qui vendent ${G.name.toLowerCase()} (Marchés)`, onclick: look }, 'Où acheter')].filter(Boolean) : [],
    more: o.open ? [
      h('b', 'Appel d\'offres'),
      h('div', `${portName(t.port)} achète ${G.name.toLowerCase()} à ${money(t.unit)}/t, premier arrivé premier servi.`),
      t.why ? h('div', `Pourquoi : ${t.why}.`) : null,
      ...t.commits.map((c) => h('div', [h('b', { 'data-no-tr': '' }, state.companies[c.company]?.name || '?'), ' ', h('span', `livrera ${tonnes(c.qty)} vers le ${date(c.eta, true)}`)])),
      t.commits.length ? h('div', `Libre après ces livraisons : ${tonnes(Math.max(0, t.left - committed))}`) : null,
      prep ? h('div', [h('span', 'Vos vieux briscards préparent le'), ' ', h('b', { 'data-no-tr': '' }, prep.ship.name), ' ', h('span', `pour acheter ${tonnes(prep.src.qty)} à ${portName(prep.src.port)} (${money(prep.src.unit)}/t), livraison vers le ${date(state.t + prep.src.days * D, true)}.`)])
        : hasPrepCrew(state, cid) ? null : h('div.muted', `Un équipage de vieux briscards (niveau ${PREP_RANK}) prépare un navire d'un clic.`),
      h('div', t.need ? '🤝 Confiance et 💚 vertu à chaque livraison (la ville est dans le besoin).' : isCleanGood(t.good) ? '🤝 Confiance et 💚 vertu à chaque livraison (marchandise ni fossile ni polluante).' : '🤝 Confiance à chaque livraison.'),
      h('div.muted', tenderBonusShare(t, cid) < 1 ? `Votre prochaine livraison : ${pctOf(tenderBonusShare(t, cid))} de ce bonus.` : `Bonus entier à votre 1re livraison, puis ${repeatSteps()}`),
      ...shipsMore(able),
    ] : null,
  };
}

// Navires libres (cales vides) qui peuvent charger ce lot et arriver avant la fin, du plus proche au plus lointain.
const lotReach = (state, ctx, cid, l) => reachList(state, ctx, usable(state, cid).filter((s) => lotFits(s, l) && !(s.status === 'port' && (s.cargo || s.dark))), l.port).filter((r) => state.t + r.days * D <= l.until);
// Le bouton d'un lot : acheter (navire sur place), y aller (navire à quai ailleurs), ou voir le port.
function lotGo(app, l, first, tickLot) {
  const here = first && first.status === 'port' && first.port === l.port;
  const go = () => {
    if (here) app.open('ship', first.id, 'negoce');
    else if (first && first.status === 'port') { app.form.dest[first.id] = l.port; if (tickLot) app.form.lotBuy[first.id] = l.id; app.open('ship', first.id, 'depart'); }
    else app.open('port', l.port);
    if (first) app.focusShip(first.id); else app.map.centerOn(PORTS[l.port].lon, PORTS[l.port].lat, Math.max(app.map.view.scale, 4));
  };
  return h('button.btn.small', { onclick: go }, here ? 'Acheter' : first && first.status === 'port' ? 'Y aller' : 'Port');
}

// Lot soldé : un négociant solde un petit lot sous le cours, premier arrivé premier servi. Le navire le plus
// proche peut y aller avec la case « acheter le lot à l'arrivée » déjà cochée.
function lotCard(app, o) {
  const { state, ctx } = app;
  const l = o.l, G = GOODS[l.good], cid = app.ui.activeCompany;
  const market = eco.buyPrice(state, l.port, l.good);
  const diff = Math.round(market - l.unit);
  const committed = l.commits.reduce((s, c) => s + c.qty, 0);
  const able = o.open ? lotReach(state, ctx, cid, l) : [];
  const first = able[0]?.ship;
  const here = first && first.status === 'port' && first.port === l.port;
  return {
    reach: !o.open || able.length > 0,
    head: [h('span.opp-icon', '💰'), h('b', `${portName(l.port)} · ${G.icon} ${G.name}`)],
    lines: [
      h('div.opp-body', [h('b.pos', `${money(l.unit)}/t`), ' ', h('span.pos', `(−${money(Math.max(0, diff))}/t)`), ' · ', h('span', `${tonnes(l.left).replace(/\s?t$/, '')} / ${tonnes(l.qty)}`)]),
      l.commits.length ? h('div.opp-commits', [...l.commits.slice(0, 2).map((c) => h('span.opp-commit', [logo(state.companies[c.company]), h('span', tonnes(c.qty)), h('span.muted', '·'), h('span', dshort(c.eta))])), l.commits.length > 2 ? h('span.muted', `+${l.commits.length - 2}`) : null]) : null,
      o.open ? shipsRow(able, 'Aucun navire à temps') : null,
      o.open ? untilLine(state, l.until) : h('div.opp-until.muted', l.left <= 0 ? 'Épuisé.' : 'Terminé.'),
    ],
    actions: o.open ? [lotGo(app, l, first, true)] : [],
    more: o.open ? [
      h('b', 'Lot soldé'),
      h('div', `${lotStory(l)}.`),
      h('div', `Un petit lot (${tonnes(l.qty)}), à ${money(l.unit)}/t au lieu de ${money(market)}/t : premier arrivé, premier servi ; revente au cours.`),
      h('div', `🤝 Confiance + : le lui acheter rend service.`),
      ...l.commits.map((c) => h('div', [h('b', { 'data-no-tr': '' }, state.companies[c.company]?.name || '?'), ' ', h('span', `viendra acheter ${tonnes(c.qty)} vers le ${date(c.eta, true)}`)])),
      l.commits.length ? h('div', `Libre après ces achats : ${tonnes(Math.max(0, l.left - committed))}`) : null,
      first && first.status === 'port' && !here ? h('div.muted', '« Y aller » coche « Acheter le lot soldé à l\'arrivée » au départ : le navire achète en arrivant, s\'il en reste.') : null,
      ...shipsMore(able),
    ] : null,
  };
}

// Lot louche : le gang du port écoule un petit lot sans papiers. L'achat se décide à quai (onglet Négoce) :
// tel quel ou avec des papiers réécrits ; le risque et la sanction sont dits ici et avant la vente.
function dubiousCard(app, o) {
  const { state, ctx } = app;
  const l = o.l, G = GOODS[l.good], cid = app.ui.activeCompany;
  const market = eco.buyPrice(state, l.port, l.good);
  const able = lotReach(state, ctx, cid, l);
  const first = able[0]?.ship;
  return {
    reach: able.length > 0,
    head: [h('span.opp-icon', '🕴'), h('b', `${portName(l.port)} · ${G.icon} ${G.name}`)],
    lines: [
      h('div.opp-body', [h('b.pos', `${money(l.unit)}/t`), ' ', h('span.pos', `(−${money(Math.max(0, Math.round(market - l.unit)))}/t)`), ' · ', h('span', tonnes(l.left)), ' · ', h('span.warn-text', 'sans papiers')]),
      shipsRow(able, 'Aucun navire à temps'),
      untilLine(state, l.until),
    ],
    actions: [lotGo(app, l, first, false)],
    more: [
      h('b', 'Lot louche'),
      h('div', `À ${portName(l.port)}, ${dubiousStory(l)}.`),
      h('div', '• Tel quel : ne se revend que dans un port louche.'),
      h('div', `• Papiers réécrits (+${pct(DUBIOUS.papers * 100)}) : se vend partout ; hors des ports louches, risque de douane dit avant la vente.`),
      h('div.warn-text', `Pris : marchandise saisie, amende de la moitié de sa valeur, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue}.`),
      h('div.muted', 'Payé comptant, cales vides. Le choix se fait à quai, onglet Négoce.'),
      ...shipsMore(able),
    ],
  };
}

// Vente aux enchères : un navire sans armateur, à quai ; les enchères s'ouvrent quand on clique.
function auctionCard(app, o) {
  const { state } = app;
  const a = o.a, T = SHIP_TYPES[a.type];
  return {
    head: [h('span.opp-icon', '🏛'), h('b', `Enchères · ${portName(a.port)}`)],
    lines: [
      h('div.opp-body', [h('span', T.name), ' · ', h('span', `${Math.round(a.age)} ans`), ' · ', h('span', `état ${pct(a.condition)}`)]),
      h('div.opp-ships', [h('span', a.leader ? 'Enchère en cours' : 'Mise à prix'), ' ', h('b', money(a.leader ? a.price : a.start)), h('span.muted', ` · revente ≈ ${money(auctionResale(state, a))}`)]),
      untilLine(state, a.until),
    ],
    actions: [h('button.btn.small', { onclick: () => auctionDialog(app) }, 'Enchérir')],
    more: [
      h('b', 'Vente aux enchères'),
      h('div', [h('span', 'Le'), ' ', h('b', { 'data-no-tr': '' }, a.name), ' ', h('span', `(${T.name.toLowerCase()}), ${a.why}.`)]),
      h('div', `Enchères palier par palier dès ${money(nextBid(a))}, contre d'autres acheteurs ; sortez et revenez avant la date, ou retirez-vous.`),
      h('div.muted', 'Payé comptant, livré à quai dans l\'état annoncé.'),
    ],
  };
}

// Commande annulée : un navire à moitié construit, au chantier ; la fenêtre ouvre sa salle, bassin à moitié vidé.
function yardDealCard(app, o) {
  const { state } = app;
  const d = o.d, T = SHIP_TYPES[d.type], cid = app.ui.activeCompany;
  const icons = d.opts.map((x) => BUILD_OPTIONS[x].icon).join(' ');
  return {
    head: [h('span.opp-icon.yard-mark', { html: yardMark(d.yard) }), h('b', 'Commande annulée'), h('span', ' · '), h('b', { 'data-no-tr': '' }, yardBrand(d.yard))],
    lines: [
      h('div.opp-body', [h('span', T.name), icons ? h('span', ` · ${icons}`) : null, ' · ', h('span', `livré en ${yardDealDays(state, d, cid)} j`)]),
      h('div.opp-ships', [h('span', 'Prix'), ' ', h('b', money(d.price)), h('span.muted', ` · revente ≈ ${money(yardDealResale(state, d))}`)]),
      untilLine(state, d.until),
    ],
    actions: [h('button.btn.small', { onclick: () => dealWindow(app) }, 'Voir')],
    more: [
      h('b', 'Commande annulée'),
      h('div', [h('span', `Un ${T.name.toLowerCase()} à moitié construit chez`), ' ', h('span', { 'data-no-tr': '' }, yardBrand(d.yard)), h('span', ` (${portName(d.yard)}) : `), h('span', `${d.why}.`)]), // la raison dans son propre nœud : le traducteur coupe à sa virgule
      d.opts.length ? h('div', `Options : ${d.opts.map((x) => `${BUILD_OPTIONS[x].icon} ${optionName(x)}`).join(', ')}.`) : null,
      h('div', `${pctOf(YARD_DEAL.cut)} sous le prix du chantier, sans aide de l'État ; la cote du navire suit son prix.`),
      h('div.muted', 'Premier arrivé, premier servi : vos concurrents peuvent l\'acheter.'),
    ],
  };
}

// Dernière minute (choix du propriétaire, 2026-12-09 : le son « Maritime Alert » sonne comme un flash d'information) :
// une carte sur laquelle vous pouvez agir arrive avec son son. La place se fait (les cartes du dessous descendent),
// la carte entre par la gauche sous un bandeau « FLASH » à sa couleur, s'arrête net, le bandeau repart à droite et
// la découvre ; un reflet doré la traverse et son bord clignote trois fois. Seulement quand le son joue (main.js
// appelle breakingNews), jamais avec les animations coupées. La colonne se redessine souvent : l'effet reprend sur
// la nouvelle carte là où il en était. Colonne repliée : le bouton « Opportunités » reçoit le flash.
const FLASH = { ms: 2800, slot: 200, slide: 300, settle: 5, band: 1500, sheenAt: 1350, sheen: 600 };
const EASE = 'cubic-bezier(.55,0,.25,1)';
const breaking = new Map(); // « compagnie|clé de carte » → instant (performance.now()) où son flash a commencé
export function breakingNews(app, cid, key) {
  if (!animationsOn()) return;
  breaking.set(`${cid}|${key}`, performance.now());
  lastKey = ''; // la carte tout de suite, sur le coup du son
  renderOpps(app);
}
// Le flash sur une carte (ou sur le bouton de la colonne repliée, kind : la sorte de la carte), t ms après son début.
function flash(el, t, card, kind) {
  el.querySelector(':scope > .opp-flash')?.remove();
  if (!card) el.classList.add(kind); // le bouton prend la couleur de la carte
  const band = h('div.flash-band', [h('span.flash-word', 'FLASH'), h('span.flash-chev', Array.from({ length: 14 }, () => h('i')))]);
  const sheen = h('div.flash-sheen');
  el.append(h('div.opp-flash', { 'aria-hidden': 'true' }, [band, sheen]));
  const go = (node, frames, o) => { const a = node.animate(frames, { fill: 'backwards', ...o }); a.currentTime = t; return a; };
  if (card) {
    const gap = 5; // l'écart entre deux cartes (.opps gap)
    go(el, [{ marginTop: `${-(el.offsetHeight + gap)}px`, easing: EASE }, { marginTop: '0px' }], { duration: FLASH.slot });
    go(el, [
      { transform: 'translateX(calc(-100% - 40px))', easing: EASE }, { transform: `translateX(${FLASH.settle}px)`, offset: 0.82, easing: 'ease-in-out' }, { transform: 'none' },
    ], { duration: FLASH.slide, delay: 40 });
  }
  go(band.lastChild, [{ transform: 'skewX(14deg) translateX(0)' }, { transform: 'skewX(14deg) translateX(60px)' }], { duration: FLASH.band - 200 });
  go(band, [
    // Sur le bouton (qui ne bouge pas), le bandeau entre seul par la gauche.
    ...(card ? [] : [{ transform: 'skewX(-14deg) translateX(calc(-100% - 40px))', easing: EASE }, { transform: 'skewX(-14deg) translateX(0)', offset: FLASH.slide / FLASH.band }]),
    { transform: 'skewX(-14deg) translateX(0)' }, { transform: 'skewX(-14deg) translateX(0)', offset: 0.6, easing: 'cubic-bezier(.6,0,.4,1)' },
    { transform: 'skewX(-14deg) translateX(calc(100% + 40px))' },
  ], { duration: FLASH.band, fill: 'both' });
  go(sheen, [{ transform: 'skewX(-18deg) translateX(0)' }, { transform: `skewX(-18deg) translateX(${el.offsetWidth + 140}px)` }], { duration: FLASH.sheen, delay: FLASH.sheenAt, easing: 'ease-in-out', fill: 'both' });
  if (card) {
    // Le bord gauche clignote dans la couleur des chevrons (or, ou crème sur une carte dorée), sur le rythme.
    const cs = getComputedStyle(el), on = cs.getPropertyValue('--flash-chev').trim(), off = cs.borderLeftColor;
    go(el, [[0, on], [0.45, on], [0.55, off], [0.65, on], [0.75, off], [0.85, on], [1, off]].map(([offset, c]) => ({ offset, borderLeftColor: c })), { duration: FLASH.ms });
  }
  // L'effet fini, plus rien ne reste sur la carte.
  setTimeout(() => el.querySelector(':scope > .opp-flash')?.remove(), Math.max(0, FLASH.ms - t));
}

// La carte survolée se déplie (après un court instant, pour qu'un passage de souris ne fasse pas
// sauter la colonne). Elle reste dépliée si la carte est redessinée pendant le survol.
const OPEN_DELAY = 140;
let openKey = null, openTimer = 0;

let lastKey = '';
export function renderOpps(app) {
  let root = document.getElementById('opps');
  if (!root) { root = h('div.opps', { id: 'opps', 'aria-live': 'polite' }); document.body.append(root); }
  const { state } = app;
  if (app.mode !== 'game' || !state) { root.hidden = true; lastKey = ''; return; }
  const cid = app.ui.activeCompany;
  const list = opportunities(state, app.ctx, cid);
  // Mémorise les cartes montrées (un appel d'offres ou un lot déjà vu reste affiché jusqu'au bout).
  const co = state.companies[cid];
  for (const o of list) (co.seenOpps ??= {})[o.key] ??= state.t;
  // Toute la hauteur entre la barre du haut (qui porte « En ce moment ») et le classement, à la largeur du classement.
  const st = document.getElementById('standings');
  const r = st && !st.hidden ? localRect(st) : null; // en px de l'interface (zoom de ui/scale.js)
  root.style.bottom = `${r && r.height ? Math.round(viewport().h - r.top + 8) : 46}px`;
  const hudEl = document.getElementById('hud');
  const hud = hudEl ? localRect(hudEl) : null;
  root.style.top = `${hud && hud.height ? Math.round(hud.bottom + 8) : 70}px`;
  root.style.width = `${Math.max(372, Math.round(r?.width || 0))}px`;
  const collapsed = readFlag(KEYS.oppsCollapsed, false);
  const key = `${cid}|${collapsed}|${Math.floor(state.t / 6)}|` + list.map((o) => `${o.key}:${o.open ?? ''}:${o.list?.length ?? ''}:${o.t ? `${o.t.left}/${o.t.commits.length}` : ''}${o.l ? `${o.l.left}/${o.l.commits?.length ?? 0}` : ''}${o.a ? `${o.a.price}` : ''}${o.s ? `${o.s.entries[cid]?.length || 0}` : ''}`).join(',');
  root.hidden = !list.length;
  if (key === lastKey) return;
  lastKey = key;
  if (!list.length) { root.replaceChildren(); return; }
  const redraw = () => { lastKey = ''; renderOpps(app); };
  const toggle = () => { writeFlag(KEYS.oppsCollapsed, !collapsed); redraw(); };
  const dismiss = (k) => { (co.dismissedOpps ??= {})[k] = state.t; redraw(); };
  const CARDS = { show: boatShowCard, tender: tenderCard, lot: lotCard, dubious: dubiousCard, auction: auctionCard, yarddeal: yardDealCard, lead: leadCard, aid: aidCard };
  root.replaceChildren(
    h('button.opps-toggle', { type: 'button', 'data-guide': 'opps', 'aria-expanded': collapsed ? 'false' : 'true', onclick: toggle }, [h('span', `Opportunités (${list.length})`), ' ', arrow(collapsed ? 'up' : 'down')]),
    // Ouvertes à votre portée, puis hors de portée (grisées : aucun navire ne peut s'en charger), puis terminées.
    ...(collapsed ? [] : list.map((o) => ({ o, k: CARDS[o.kind](app, o) }))
      .map((x) => ({ ...x, rank: x.o.open === false ? 2 : x.k.reach === false ? 1 : 0 })).sort((a, b) => a.rank - b.rank).map(({ o, k, rank }) => {
      const card = h('div.opp', { class: `${o.kind}${rank === 2 ? ' gone' : rank === 1 ? ' unreach' : ''}${k.more && openKey === o.key ? ' open' : ''}`, 'data-key': o.key }, [
        h('div.opp-main', [h('div.opp-head', k.head), ...k.lines.filter(Boolean)]),
        h('div.opp-side', [h('button.opp-close', { type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: () => dismiss(o.key) }, '✕'), ...k.actions]),
        k.more ? h('div.opp-more', [h('div.opp-more-in', [h('div.opp-more-body', k.more.filter(Boolean))])]) : null,
      ]);
      if (k.more) {
        // Souris : le détail s'ouvre au survol. Doigt (tablette) : un toucher sur la carte (hors boutons et liens)
        // l'ouvre ou le referme, et referme les autres.
        card.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(openTimer); openTimer = setTimeout(() => { openKey = o.key; card.classList.add('open'); }, OPEN_DELAY); });
        card.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(openTimer); if (openKey === o.key) openKey = null; card.classList.remove('open'); });
        card.addEventListener('pointerup', (e) => {
          if (e.pointerType === 'mouse' || e.target.closest('button, a, input, select, .city')) return;
          const open = !card.classList.contains('open');
          for (const other of root.querySelectorAll('.opp.open')) other.classList.remove('open');
          card.classList.toggle('open', open);
          openKey = open ? o.key : null;
        });
      }
      return card;
    })),
  );
  // Les flashs en cours (une carte arrivée avec son son) reprennent sur les cartes redessinées.
  if (!animationsOn()) breaking.clear(); // animations coupées entre-temps
  const now = performance.now();
  for (const [id, at] of breaking) {
    const t = now - at, [c, k] = id.split('|');
    if (+c !== cid) { if (t >= FLASH.ms) breaking.delete(id); continue; } // une autre compagnie humaine : pas sa colonne
    if (t >= FLASH.ms || !list.some((o) => o.key === k)) { breaking.delete(id); continue; }
    const card = root.querySelector(`.opp[data-key="${CSS.escape(k)}"]`);
    if (card) flash(card, t, true);
    else if (collapsed) flash(root.querySelector('.opps-toggle'), t, false, k.split(':')[0]);
  }
}

// Les fermetures anciennes sont oubliées (la sauvegarde ne grossit pas).
export function pruneDismissed(state) {
  for (const co of state.companies) {
    if (!co.dismissedOpps) continue;
    for (const [k, t] of Object.entries(co.dismissedOpps)) if (state.t - t > 120 * D) delete co.dismissedOpps[k];
  }
  for (const co of state.companies) {
    if (!co.seenOpps) continue;
    for (const [k, t] of Object.entries(co.seenOpps)) if (state.t - t > 120 * D) delete co.seenOpps[k];
  }
}
