// Cartes d'opportunité : restent à l'écran (en bas à gauche, au-dessus du classement) tant que
// le joueur ne les ferme pas. Les nouvelles du monde sur lesquelles vous pouvez agir : appels d'offres des
// villes, lots soldés, lots louches, ventes aux enchères, missions d'aide d'urgence, récifs à replanter, missions spéciales de l'ordre
// des mers (convois de danger, cargaisons d'État), et vos pistes de démarchage. Une affaire en or ne s'annonce pas : on la découvre au port (fiche du navire). Construites à
// partir de l'état de la partie : elles survivent à un chargement et montrent toujours les chiffres du moment.
// Le monde n'en ouvre pas plus de cinq à la fois (sim/trade.js OPPS), les plus pressées d'abord.
import { PORTS } from '../data/ports.js';
import { GOODS, isCleanGood } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import * as eco from '../sim/economy.js';
import { portName, shipsOf, VIRTUE_SOURCES } from '../sim/core.js';
import { formatDay } from '../sim/util.js';
import { getLang } from '../i18n.js';
import { aidVirtue } from '../sim/dark.js';
import { NAVY, navyOp, navyDone, navyName } from '../sim/navy.js';
import { reefName, reefAid, reefOpen, payBlock } from '../sim/reefs.js';
import { REEF } from '../data/reefs.js';
import { reefIcon, reefCause, openReef } from './reefs.js';
import { hasDeed } from '../sim/perks.js';
import { associationId } from '../data/clients.js';
import { isEmbargoed } from '../sim/shady.js';
import { shipperLogo } from './shipperlogo.js';
import { lotStory, dubiousStory, DUBIOUS, tenderSeen, lotSeen, tenderBonusShare } from '../sim/trade.js';
import { sequelWarn } from '../data/sequels.js';
import { followLine } from './sequels.js';
import { auctionOpen, nextBid, auctionResale } from '../sim/auction.js';
import { yardDealOpen, yardDealPrice, yardDealResale, yardDealDays, YARD_DEAL } from '../sim/yarddeal.js';
import { dealWindow } from './panel-orders.js';
import { yardBrand } from './yards.js';
import { yardMark } from './yardlogos.js';
import { optionName } from './tech.js';
import { BUILD_OPTIONS } from '../data/tech.js';
import { h, money, tonnes, date, days, pct, pctOf, numMax1 } from './dom.js';
import { tellEl, lockEl, sign, pro, but, risk, leftFact } from './tile.js';
import { buyingPower } from '../sim/actions.js';
import { etaOf } from './panel-ship-kit.js';
import { localRect, viewport } from './scale.js';
import { filmRoom } from './smallfilm.js';
import { KEYS, readFlag, writeFlag } from './storage.js';
import { auctionDialog } from './auction.js';
import { shipDwt } from '../sim/tech.js';
import { rank } from '../sim/crew.js';
import { bestSources } from '../sim/intel.js';
import { onOrders } from '../sim/orders.js';
import { PREP_RANK, prepFocus } from './intel.js';
import { taintActive } from '../sim/shady.js';
import { openJob } from '../sim/seajobs.js';
import { JOB_ICON, jobTitle, jobMore, jobReasons, jobDetails } from './seajobs.js';
import { animationsOn } from './motion.js';
import { showOf, showOpen } from '../sim/boatshow.js';
import { boatShowCard } from './boatshow.js';
import { challengeCard, challengeOpen } from './challenge.js';
import { firstGame, isOpen } from './firstgame.js';
import { guideBottom } from './calm.js';
import { backOpen, closeBack } from './letter.js';

const D = 24;

// Délai (jours) pour qu'un navire soit disponible dans un port : fin du voyage ou de l'escale en
// cours, puis la traversée. null s'il ne peut pas y aller (immobilisé, passage fermé).
function reachDays(state, ctx, s, port) {
  if (s.status === 'laidup' || s.seized || s.hijacked) return null;
  const at = s.status === 'sea' ? s.voyage.to : s.port;
  const t0 = s.status === 'sea' ? etaOf(state, ctx, s) : Math.max(state.t, s.busyUntil || 0);
  const info = at === port ? { nm: 0 } : ctx.distanceInfo(at, port, ctx.closedCanals(state, s));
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
  if (!lotSeen(state, l, state.companies[cid])) return false; // réservé à une autre compagnie (sim/sequels.js)
  return usable(state, cid).some((s) => lotFits(s, l));
}

// Une mission spéciale que l'un de vos navires peut prendre (cale, ports, taille ; pour l'État, pas de tampon d'embargo).
const jobShips = (state, cid, c) => shipsFor(state, cid, c).filter((s) => !s.seized && !s.hijacked && s.status !== 'laidup' && !(c.special.kind === 'state' && taintActive(state, s)));
export const jobServable = (state, cid, c) => jobShips(state, cid, c).length > 0;

// Échéance d'une carte (pour mettre les plus pressées en tête).
const deadlineOf = (o) => (o.kind === 'show' ? o.s.t : o.kind === 'trident' ? o.n.end : o.kind === 'tender' ? o.t.until : o.kind === 'lot' || o.kind === 'dubious' ? o.l.until : o.kind === 'auction' ? o.a.until : o.kind === 'yarddeal' ? o.d.until : o.kind === 'navy' ? o.op.until : o.kind === 'reef' ? o.r.call
  : o.kind === 'lead' ? o.c.reservedUntil : o.kind === 'convoy' || o.kind === 'state' ? o.c.expires : Math.max(...o.list.map((c) => c.expires)));

// Les opportunités du moment pour une compagnie (sans celles qu'elle a fermées).
export function opportunities(state, ctx, cid) {
  const co = state.companies[cid];
  const dismissed = co?.dismissedOpps || {};
  const out = [];
  const aid = new Map();
  for (const c of state.contracts) {
    if (!c.charity || c.charity.relief || c.charity.reef || c.takenBy !== null || c.expires <= state.t) continue; // relief : sur la page de son port (ui/sequels.js) ; reef : la carte du récif
    const key = `aid:${c.to}:${c.charity.t ?? 0}`;
    if (dismissed[key] != null) continue;
    if (!aid.has(key)) aid.set(key, { key, kind: 'aid', to: c.to, charity: c.charity, list: [] });
    aid.get(key).list.push(c);
  }
  out.push(...aid.values());
  // Les cargaisons promises à la marine (sim/navy.js) que personne n'a encore chargées.
  const op = navyOp(state, cid), left = op ? state.contracts.filter((c) => c.navy === op.id && c.takenBy === null) : [];
  if (left.length && dismissed[`navy:${op.id}`] == null) out.push({ key: `navy:${op.id}`, kind: 'navy', op, list: left, open: true });
  // Un récif blanchi à replanter (sim/reefs.js).
  for (const [id, r] of Object.entries(state.reefs)) {
    const key = `reef:${id}:${r.t}`;
    if (reefOpen(state, id) && dismissed[key] == null) out.push({ key, kind: 'reef', id, r, open: true });
  }
  // Pistes de démarchage : un contrat réservé dans un port (souvent proche), le temps d'y aller.
  for (const c of state.contracts) {
    if (!c.prospect || c.reservedFor !== cid || c.takenBy !== null || !(c.reservedUntil > state.t)) continue;
    const key = `lead:${c.id}`;
    if (dismissed[key] != null) continue;
    out.push({ key, kind: 'lead', c, open: true });
  }
  // Mission spéciale de l'ordre des mers (sim/seajobs.js) : si un de vos navires peut la prendre (une carte déjà montrée reste).
  const job = openJob(state);
  if (job) {
    const key = `${job.special.kind}:${job.id}`;
    if (dismissed[key] == null && (jobServable(state, cid, job) || co.seenOpps?.[key] != null)) out.push({ key, kind: job.special.kind, c: job, open: true });
  }
  // Appels d'offres des villes : ceux qu'un de vos navires peut servir, et quelques jours encore une
  // fois complets (une carte déjà montrée reste jusqu'au bout).
  for (const t of state.tenders || []) {
    const key = `tender:${t.id}`;
    if (t.relief || dismissed[key] != null) continue; // relief : sur la page de son port (ui/sequels.js)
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
  // Le défi de l'été (ui/challenge.js), du 1er juin au 31 août.
  const tri = challengeOpen(state);
  if (tri && dismissed[tri.key] == null) out.push(tri);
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
// « 7 jours restants », « Dernier jour » : le temps qu'il reste, en mots ; la date au survol.
const daysLeft = (state, t) => { const n = Math.ceil((t - state.t) / D); return n > 1 ? `${n} jours restants` : 'Dernier jour'; };
const until = (state, t) => h('span', { title: `Jusqu'au ${date(t, true)}` }, daysLeft(state, t));
const factsLine = (state, t, ...before) => [...before, leftFact(state, t)];
const tooLate = (t) => `Trop loin pour le ${formatDay(t)}`;
// Pourquoi aucun navire ne peut : la cause la plus durable d'abord (cale, taille, port, vitesse), puis le temps, puis « occupés ».
// n = le rang de la cause : d'une aide à plusieurs cargaisons, la carte dit celle qui a failli marcher.
function noShip(state, cid, { good, qty = 0, ports, minSpeed = 0, until: end, late }) {
  let list = shipsOf(state, cid).filter((s) => eco.holdFor(s.type, good));
  if (!list.length) return { n: 0, text: 'Aucun navire pour cette cargaison' };
  list = list.filter((s) => shipDwt(s) >= qty);
  if (!list.length) return { n: 1, text: `Navires trop petits : ${tonnes(qty)} à porter` };
  list = list.filter((s) => ports.every((p) => eco.fitsPort(p, s) && eco.portHandles(p, eco.holdFor(s.type, good))));
  if (!list.length) return { n: 2, text: ports.length > 1 ? 'Vos navires n\'entrent pas dans ces ports' : `Vos navires n'entrent pas à ${portName(ports[0])}` };
  if (!list.some((s) => SHIP_TYPES[s.type].maxSpeed >= minSpeed)) return { n: 3, text: 'Navires trop lents' };
  return late ? { n: 5, text: tooLate(end) } : { n: 4, text: 'Navires occupés ou à l\'arrêt' };
}
// Les quantités déjà promises : les vôtres (rassurent), celles des autres (à savoir ; tout promis, c'est dit à coup sûr).
const promised = (list, cid, mine) => list.filter((c) => (c.company === cid) === mine).reduce((s, c) => s + c.qty, 0);
const forYou = (x) => sign('⭐', 'rien que pour vous', `Rien que pour vous jusqu'au ${date(x.pub, true)}`, 'La suite de votre affaire : aucun concurrent ne la voit avant cette date.');
const FIRST = 'Premier arrivé, premier servi. Le détail se lit plus bas.';
// La part déjà promise aux concurrents.
const othersBut = (others, left) => (others >= left ? but('Tout est promis à d\'autres, arrivez avant eux', FIRST) : others > 0 ? but(`${tonnes(others)} déjà promises à d'autres`, FIRST) : null);
// Ce que l'affaire fait monter : 🤝 ▲, 💚 ▲ ; la flèche est plus petite quand le bonus a déjà baissé (livraisons répétées).
const arrow = (k) => h('b.pos', k < 1 ? '▴' : '▲');
const trustUp = (k = 1) => sign('🤝', arrow(k), k < 1 ? 'Relève encore un peu votre confiance' : 'Relève votre confiance');
const virtueUp = (k = 1) => sign('💚', arrow(k), k < 1 ? 'Relève encore un peu votre vertu' : 'Relève votre vertu');
// « 20 % sous le cours », sous la somme et sur la page du conseiller (gain).
const underSub = (text) => ({ sub: h('span.pos', text), gain: h('span.pos', text) });
const under = (unit, market) => Math.max(0, Math.round((1 - unit / market) * 100));
const when = (d) => (d < 0.5 ? 'sur place' : days(d));
export const thereIn = (ship, days) => { const n = Math.round(days); return days < 0.5 ? `${ship.name} : déjà sur place` : n > 1 ? `${ship.name} : sur place dans ${n} jours` : `${ship.name} : sur place demain`; };
// Le navire le plus proche : « 🚢 Polarstern · 4 j », « 🚢 Polarstern ⚓ » s'il est déjà sur place.
function shipSign(r, title = null) {
  if (!r) return null;
  return sign('🚢', [h('b', { 'data-no-tr': '' }, r.ship.name), ' ', h('span', r.days < 0.5 ? '⚓' : `${Math.max(1, Math.round(r.days))} j`)], thereIn(r.ship, r.days), title);
}
// Un navire : nom, type, délai pour être sur place.
const shipBits = (r) => [h('b', { 'data-no-tr': '' }, r.ship.name), ' · ', h('span', SHIP_TYPES[r.ship.type].name), ' · ', h('span', when(r.days))];
// Le détail (carte ouverte au survol) : jusqu'à quatre navires, un par ligne.
function shipsMore(list) {
  if (list.length < 2) return [];
  return [h('div.muted', 'Vos navires :'), ...list.slice(0, 4).map((r) => h('div.opp-ship-line', ['🚢 ', ...shipBits(r)])), list.length > 4 ? h('div.muted', `+${list.length - 4}`) : null];
}
const usable = (state, cid) => shipsOf(state, cid).filter((s) => s.status !== 'laidup' && !s.seized && !s.hijacked);

// Chaque carte est une tuile claire (ui/tile.js, choix du propriétaire 2026-12-22) : { head, sum, sub, reasons, facts,
// actions, more, shut, gone }. sum = la somme en grand, sub = ce qu'elle vaut ; reasons = ses signes (une icône et un mot, la
// phrase au survol), puis ce qui met en garde, écrit en toutes lettres (« most of the cards content can actually be done with clear
// icons », puis « some things still need a bit of phrasing. Also the warnings need to be written », 2026-12-29) : l'icône seule reste à
// 🤝, 💚, au navire avec ses jours et à ⏳ ;
// gain = ce qu'en dit la page du conseiller, en mots ; follow = la suite de quelle histoire, warn = ce qui arrive si personne ne
// vient, dit même sur une carte fermée ; shut = la phrase qui dit pourquoi vous ne pouvez pas (🔒, ni signes ni bouton, rangée après
// les autres) ; gone = terminée ; more = les phrases et les chiffres exacts, qui se déplient au survol.
// Bonus des livraisons répétées (appel d'offres, aide d'urgence) : « 40 %, 16 %… » (VIRTUE_SOURCES.repeat).
const repeatSteps = () => `${pctOf(VIRTUE_SOURCES.repeat)}, ${pctOf(VIRTUE_SOURCES.repeat ** 2)}…`;
function aidCard(app, o) {
  const { state } = app;
  const cid = app.ui.activeCompany;
  const end = Math.max(...o.list.map((c) => c.expires));
  // Chaque navire capable qui peut signer avant la fin de l'appel, avec son délai jusqu'au port de départ le plus proche
  // (le délai de livraison court à partir de la signature : arriver tard ne met pas en retard).
  const best = new Map();
  let late = false;
  for (const c of o.list) for (const r of reachList(state, app.ctx, shipsFor(state, cid, c).filter((s) => !(s.status === 'port' && (s.cargo || s.dark))), c.from)) {
    if (state.t + r.days * D > c.expires) { late = true; continue; }
    if (!best.has(r.ship.id) || best.get(r.ship.id).days > r.days) best.set(r.ship.id, r);
  }
  const able = [...best.values()].sort((a, b) => a.days - b.days);
  const why = able.length ? null : o.list.map((c) => noShip(state, cid, { ...c, ports: [c.from, c.to], until: end, late })).sort((a, b) => b.n - a.n)[0].text;
  const refund = hasDeed(state.companies[cid], 'aide'); // « Main tendue » : le voyage payé à son coût (PERKS.aidPay)
  const froms = [...new Set(o.list.map((c) => c.from))], barred = froms.find(isEmbargoed); // l'aide se charge aussi dans un pays sous embargo, sans tampon
  const goTo = (p) => { app.open('port', p); app.map.centerOn(PORTS[p].lon, PORTS[p].lat, Math.max(app.map.view.scale, 4)); };
  return {
    head: [h('span.opp-icon', '❤'), h('b', `Aide · ${portName(o.to)}`)],
    ...(o.charity.step ? { follow: 'la ville attend toujours de l\'aide', warn: risk('⚠', sequelWarn(null)) } : {}),
    sum: `💚 +${numMax1(Math.max(...o.list.map((c) => aidVirtue(state, state.companies[cid], c))))}`,
    shut: why,
    reasons: [shipSign(able[0]), refund ? sign('💰', 'voyage payé', '« Main tendue » : le coût du voyage vous est payé') : but('Non payée : le voyage est à vos frais', 'L\'association donne l\'aide ; vous donnez le voyage.'), barred && pro(`L'embargo sur ${portName(barred)} ne vaut pas pour l'aide`, 'Ni tampon sur le navire, ni amende.')],
    // L'association a déjà réuni l'aide (« it should be explained », le propriétaire, 2026-12-30) : où elle attend ; un toucher ouvre le port.
    row: h('div.opp-from', [h('div.opp-ready', [shipperLogo(associationId(o.charity.name)), h('span', `Aide déjà réunie par ${o.charity.name}. Elle attend à :`)]), ...froms.map((p) => {
      const here = o.list.filter((c) => c.from === p);
      return h('button.opp-port', { type: 'button', onclick: () => goTo(p), title: here.map((c) => `${GOODS[c.good].name} · ${tonnes(c.qty)}`).join(' ; ') }, `${[...new Set(here.map((c) => GOODS[c.good].icon))].join('')} ${portName(p)}`);
    })]),
    facts: factsLine(state, end),
    actions: [],
    more: [
      h('b', 'Aide d\'urgence'),
      h('div', `Vertu +${o.charity.rep} si elle arrive à l'heure.`),
      h('div', 'Le délai de livraison court à partir de la signature.'),
      h('div.muted', `Par marchandise : vertu entière à votre 1re livraison, puis ${repeatSteps()}`),
      ...shipsMore(able),
    ],
  };
}

// Les cargaisons promises à la marine : réservées, au fret d'habitude ; un toucher mène à leur port, ou au navire déjà là.
function navyCard(app, o) {
  const { state } = app, cid = app.ui.activeCompany, op = o.op, best = new Map();
  for (const c of o.list) for (const r of reachList(state, app.ctx, shipsFor(state, cid, c).filter((s) => !(s.status === 'port' && (s.cargo || s.dark))), c.from)) if (!best.has(r.ship.id) || best.get(r.ship.id).days > r.days) best.set(r.ship.id, r);
  const able = [...best.values()].sort((a, b) => a.days - b.days);
  return {
    head: [h('span.opp-icon', '🚷'), h('b', `Marine · ${navyDone(op)} sur ${op.cargoes.length} arrivées`)],
    sum: money(o.list.reduce((a, c) => a + c.pay, 0)), sub: h('span', o.list.length > 1 ? `${o.list.length} cargaisons` : '1 cargaison'),
    shut: able.length ? null : 'Navires occupés ou à l\'arrêt',
    reasons: [shipSign(able[0]), sign('🧭', `cap moral +${NAVY.order}`, `Toutes livrées à temps : ${NAVY.order} points de cap moral`), op.price ? but(`S'il en manque une, vos ${money(op.price)} sont perdus`) : null],
    row: h('div.opp-from', o.list.map((c) => {
      const s = able.find((r) => r.ship.status === 'port' && r.ship.port === c.from)?.ship;
      return h('button.opp-port', { type: 'button', title: `${GOODS[c.good].name} · ${tonnes(c.qty)} de ${portName(c.from)} à ${portName(c.to)} · ${money(c.pay)}`,
        onclick: () => { if (s) { app.open('ship', s.id, 'contrats'); app.focusShip(s.id); } else { app.open('port', c.from); app.map.centerOn(PORTS[c.from].lon, PORTS[c.from].lat, Math.max(app.map.view.scale, 4)); } } }, `${GOODS[c.good].icon} ${portName(c.from)}`);
    })),
    facts: factsLine(state, op.until, h('span', navyName(op))),
    actions: [],
    more: [h('b', 'Opération de la marine'),
      ...o.list.map((c) => h('div', `${GOODS[c.good].name} · ${tonnes(c.qty)} de ${portName(c.from)} à ${portName(c.to)} · ${money(c.pay)}`)),
      h('div.muted', 'Rien que pour vous : aucun concurrent ne peut les prendre.'), ...shipsMore(able)],
  };
}

// Un récif blanchi : payer, ou y mener un navire. Fermée si ni l'un ni l'autre n'est possible.
function reefCard(app, o) {
  const { state } = app, cid = app.ui.activeCompany, no = payBlock(state, state.companies[cid], o.id), c = reefAid(state, o.id);
  const ship = c ? reachList(state, app.ctx, shipsFor(state, cid, c), c.from)[0] : null;
  return {
    head: [reefIcon(18, true), h('b', reefName(o.id))],
    sum: `💚 +${REEF.payVirtue}`,
    shut: no && !ship ? no : null,
    reasons: [no ? null : sign('💰', `replanter : ${money(REEF.pay)}`, `Replanter le récif : ${money(REEF.pay)}`), ship ? sign('🚢', [h('b', { 'data-no-tr': '' }, ship.ship.name), ' ', h('span', 'peut le replanter')], `Ou le ${ship.ship.name} y apporte de jeunes coraux`) : null, but('Seule la première compagnie gagne la vertu')],
    facts: h('span', `Récif gris jusqu'au ${date(o.r.until, true)}`),
    actions: [h('button.btn.small', { onclick: () => openReef(app, o.id) }, 'Voir')],
    more: [
      h('b', 'Récif à replanter'), h('div', reefCause(state, o.r)),
      h('div', `Replanté, il retrouve ses couleurs en ${Math.round(REEF.heal / 30)} mois. Seule la première compagnie gagne la vertu.`),
      h('div.muted', 'Cette carte fermée, le pavillon gris du récif, sur la carte, ouvre la même fenêtre.'),
    ],
  };
}

// « Dubaï → Alexandrie » : chaque port dans son nœud, pour que son nom se traduise.
const fromTo = (c) => h('b', [h('span', portName(c.from)), ' → ', h('span', portName(c.to))]);
// Le bouton d'un contrat repéré de loin : le prendre (navire sur place), y aller (navire à quai ailleurs), ou voir le port.
function contractGo(app, c, ship) {
  const here = ship && ship.status === 'port' && ship.port === c.from;
  const go = () => {
    if (here) app.open('ship', ship.id, 'contrats');
    else if (ship && ship.status === 'port') app.sailTo(ship, c.from);
    else app.open('port', c.from);
    if (ship) app.focusShip(ship.id); else app.map.centerOn(PORTS[c.from].lon, PORTS[c.from].lat, Math.max(app.map.view.scale, 4));
  };
  return h('button.btn.small', { onclick: go }, here ? 'Voir' : ship && ship.status === 'port' ? 'Y aller' : 'Port');
}
function leadCard(app, o) {
  const { state } = app;
  const c = o.c, G = GOODS[c.good];
  const cid = app.ui.activeCompany;
  // Vos navires capables et à temps ; celui pour qui la piste a été trouvée d'abord. Un autre peut la prendre à sa place.
  const all = reachList(state, app.ctx, shipsFor(state, cid, c), c.from), able = all.filter((r) => state.t + r.days * D <= c.reservedUntil);
  const best = able.find((r) => r.ship.id === c.prospectShip) || able[0];
  return {
    head: [h('span.opp-icon', '📋'), fromTo(c)],
    sum: money(c.pay), sub: h('span', `${tonnes(c.qty)} ${G.icon}`),
    shut: best ? null : noShip(state, cid, { ...c, ports: [c.from, c.to], until: c.reservedUntil, late: all.length > 0 }).text,
    reasons: [shipSign(best), sign('⭐', 'réservé pour vous', 'Réservé pour vous : aucun concurrent ne peut le prendre')],
    facts: factsLine(state, c.reservedUntil),
    actions: [contractGo(app, c, best?.ship)],
    more: [
      h('b', 'Piste de démarchage'), h('div', `${G.name} · ${tonnes(c.qty)} de ${portName(c.from)} à ${portName(c.to)}`),
      h('div', 'Réservé pour vous : aucun concurrent ne peut le prendre.'),
      ...shipsMore(able),
    ],
  };
}

// Mission spéciale de l'ordre des mers : un convoi de danger ou une cargaison d'État (ui/seajobs.js : ce qu'elle risque, pour
// le navire le plus proche). Ouverte à toutes les compagnies, au premier arrivé.
function jobCard(app, o) {
  const { state, ctx } = app;
  const c = o.c, G = GOODS[c.good], cid = app.ui.activeCompany;
  const free = jobShips(state, cid, c), all = reachList(state, ctx, free, c.from), able = all.filter((r) => state.t + r.days * D <= c.expires);
  const best = able[0], ship = best?.ship, speed = ship ? SHIP_TYPES[ship.type].speed : 0;
  const route = ship ? ctx.route(c.from, c.to, ctx.closedCanals(state, ship)) : null;
  const stamped = !free.length && c.special.kind === 'state' && shipsFor(state, cid, c).some((s) => taintActive(state, s));
  return {
    head: [h('span.opp-icon', JOB_ICON[c.special.kind]), h('b', jobTitle(c)), ' · ', fromTo(c)],
    sum: money(c.pay), sub: jobMore(c),
    shut: best ? null : stamped ? 'Vos navires ont le tampon d\'un pays sous embargo' : noShip(state, cid, { ...c, ports: [c.from, c.to], until: c.expires, late: all.length > 0 }).text,
    reasons: best ? [shipSign(best), ...jobReasons(state, ship, c, route, speed)] : [],
    facts: factsLine(state, c.expires, h('span', `${G.name}, ${tonnes(c.qty)}`)),
    actions: [contractGo(app, c, ship)],
    more: best ? [
      h('b', jobTitle(c)),
      ...jobDetails(state, ship, c, route, speed),
      h('div.muted', `Ouverte à toutes les compagnies, au premier arrivé. Livraison : ${days(c.special.leg / D)} à partir de la signature.`),
      ...shipsMore(able),
    ] : null,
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
  const committed = t.commits.reduce((s, c) => s + c.qty, 0), others = promised(t.commits, cid, false), mine = promised(t.commits, cid, true);
  // Vos navires qui transportent cette marchandise, et leur délai jusqu'au port acheteur.
  const able = reachList(state, app.ctx, usable(state, cid).filter((s) => eco.holdFor(s.type, t.good) && eco.fitsPort(t.port, s)), t.port);
  const look = () => { Object.assign(app.form, { good: t.good, marketSide: 'buy' }); app.open('markets', null, 'produits'); };
  const prep = o.open ? tenderPrep(state, app.ctx, cid, t) : null;
  const prepare = () => {
    const { ship, src } = prep;
    prepFocus(app, ship, t, src);
    if (src.port === ship.port) app.open('ship', ship.id, 'negoce');
    else app.sailTo(ship, src.port);
    app.focusShip(ship.id);
  };
  const up = Math.round((t.unit / market - 1) * 100), first = able[0], late = first && state.t + first.days * D > t.until;
  const share = tenderBonusShare(t, cid), both = t.need || isCleanGood(t.good); // la vertu : ville dans le besoin, ou marchandise propre
  return {
    head: [h('span.opp-icon', '📣'), h('b', `${portName(t.port)} achète`), ' ', h('span', G.icon), ' ', h('b', G.name)],
    follow: t.step ? t.why : null, warn: t.step === 'again' ? risk('⚠', sequelWarn(t.good)) : null,
    sum: `${money(t.unit)}/t`, sub: h('span', { class: up >= 0 ? 'pos' : 'neg' }, up >= 0 ? `${up} % au-dessus du cours` : `${-up} % sous le cours`),
    gone: o.open ? null : t.left <= 0 ? 'Complet.' : 'Terminé.',
    shut: first && !late ? null : mine ? null : noShip(state, cid, { good: t.good, ports: [t.port], until: t.until, late: !!late }).text,
    reasons: [
      // L'oreille des villes (port d'attache) : vu avant les concurrents, jusqu'à sa date publique.
      t.first === cid && t.pub > state.t ? forYou(t) : t.pub > state.t ? sign('⭐', 'rien que pour vous', 'Vos concurrents ne le voient pas encore', `L'oreille des villes : public le ${date(t.pub, true)}.`) : null,
      mine ? sign('🚢', `vous livrez ${tonnes(mine)}`, `Vos navires en livreront ${tonnes(mine)}`) : shipSign(first, first?.ship.cargo?.good === t.good ? null : 'Sans compter le détour pour acheter la marchandise.'),
      trustUp(share), both ? virtueUp(share) : null, othersBut(others, t.left),
    ],
    facts: factsLine(state, t.until, h('span', `${tonnes(t.left)} demandées`)),
    actions: o.open ? [prep ? h('button.btn.small.opp-prep', { onclick: prepare }, `Préparer ${prep.ship.name}`) : null, h('button.btn.small', { title: `Les ports qui vendent ${G.name.toLowerCase()} (Marchés)`, onclick: look }, 'Où acheter')].filter(Boolean) : [],
    more: o.open ? [
      h('b', 'Appel d\'offres'),
      h('div', `${portName(t.port)} achète ${G.name.toLowerCase()} à ${money(t.unit)}/t, premier arrivé premier servi.`),
      t.why && !t.step ? h('div', `Pourquoi : ${t.why}.`) : null,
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
const lotAll = (state, ctx, cid, l) => reachList(state, ctx, usable(state, cid).filter((s) => lotFits(s, l) && !(s.status === 'port' && (s.cargo || s.dark))), l.port);
const lotReach = (state, ctx, cid, l) => lotAll(state, ctx, cid, l).filter((r) => state.t + r.days * D <= l.until);
const lotShut = (state, ctx, cid, l) => noShip(state, cid, { good: l.good, ports: [l.port], until: l.until, late: lotAll(state, ctx, cid, l).length > 0 }).text;
// Le bouton d'un lot : acheter (navire sur place), y aller (navire à quai ailleurs), ou voir le port.
function lotGo(app, l, first, tickLot) {
  const here = first && first.status === 'port' && first.port === l.port;
  const go = () => {
    if (here) app.open('ship', first.id, 'negoce');
    else if (first && first.status === 'port') { if (tickLot) app.form.lotBuy[first.id] = l.id; app.sailTo(first, l.port); }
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
  const committed = l.commits.reduce((s, c) => s + c.qty, 0), others = promised(l.commits, cid, false), mine = promised(l.commits, cid, true);
  const able = o.open ? lotReach(state, ctx, cid, l) : [];
  const first = able[0]?.ship;
  const here = first && first.status === 'port' && first.port === l.port;
  return {
    head: [h('span.opp-icon', '💰'), h('b', `${portName(l.port)} solde`), ' ', h('span', G.icon), ' ', h('b', G.name)],
    follow: l.step ? lotStory(l) : null,
    sum: `${money(l.unit)}/t`, ...underSub(`${under(l.unit, market)} % sous le cours`),
    gone: o.open ? null : l.left <= 0 ? 'Épuisé.' : 'Terminé.',
    shut: first || mine ? null : lotShut(state, ctx, cid, l),
    reasons: [l.first === cid && l.pub > state.t ? forYou(l) : null, mine ? sign('🚢', `vous prenez ${tonnes(mine)}`, `Vos navires viennent en prendre ${tonnes(mine)}`) : shipSign(able[0]), trustUp(), othersBut(others, l.left)],
    facts: factsLine(state, l.until, h('span', `${tonnes(l.left)} à vendre`)),
    actions: o.open ? [lotGo(app, l, first, true)] : [],
    more: o.open ? [
      h('b', 'Lot soldé'),
      l.step ? null : h('div', `${lotStory(l)}.`),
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
    head: [h('span.opp-icon', '🕴'), h('b', `${portName(l.port)} · lot louche`), ' ', h('span', G.icon), ' ', h('b', G.name)],
    sum: `${money(l.unit)}/t`, ...underSub(`${under(l.unit, market)} % sous le cours`),
    shut: first ? null : lotShut(state, ctx, cid, l),
    reasons: [shipSign(able[0]), but('Tel quel, ne se revend que dans un port louche'), risk('⚠', 'Sans papiers : saisie et amende si on vous prend')],
    facts: factsLine(state, l.until, h('span', `${tonnes(l.left)} à vendre`)),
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

// Ce qui manque à une compagnie pour l'enchère en cours (comptant) ou la commande annulée (crédit compris) ; 0 ou moins : à sa portée. Aussi
// pour ne pas sonner devant une affaire trop chère (ui/notes-offers.js ; choix du propriétaire, 2026-12-29).
export const shortOf = (state, c, kind) => (kind === 'auction' ? nextBid(state.auction) - c.cash : buyingPower(state, c, yardDealPrice(state, state.yardDeal, c.id)).short);
// Vente aux enchères : un navire sans armateur, à quai ; les enchères s'ouvrent quand on clique.
function auctionCard(app, o) {
  const { state } = app;
  const a = o.a, T = SHIP_TYPES[a.type], bid = nextBid(a), short = shortOf(state, app.company(), 'auction'), resale = auctionResale(state, a);
  return {
    head: [h('span.opp-icon', '🏛'), h('b', `Enchères · ${portName(a.port)}`)],
    sum: money(a.leader ? a.price : a.start), sub: h('span', a.leader ? 'enchère en cours' : 'mise à prix'),
    shut: short > 0 ? `Il manque ${money(short)} comptant` : null,
    reasons: [
      resale > bid ? sign('🔁', `revente ≈ ${money(resale)}`, `Revente ≈ ${money(resale)}`) : but(`Revente ≈ ${money(resale)}`),
      a.condition >= 70 ? sign('🔧', `bon état, ${pct(a.condition)}`, `En bon état : ${pct(a.condition)}`) : but(`À réparer : état ${pct(a.condition)}`),
    ],
    facts: factsLine(state, a.until, h('span', `${T.name}, ${Math.round(a.age)} ans`)),
    actions: [h('button.btn.small', { onclick: () => auctionDialog(app) }, 'Enchérir')],
    more: [
      h('b', 'Vente aux enchères'),
      h('div', [h('b', { 'data-no-tr': '' }, a.name), ' · ', h('span', T.name), ' · ', h('span', a.why)]),
      h('div', `Enchères palier par palier dès ${money(nextBid(a))}, contre d'autres acheteurs ; sortez et revenez avant la date, ou retirez-vous.`),
      h('div.muted', 'Payé comptant, livré à quai dans l\'état annoncé.'),
    ],
  };
}

// Commande annulée : un navire à moitié construit, au chantier ; la fenêtre ouvre sa salle, bassin à moitié vidé.
function yardDealCard(app, o) {
  const { state } = app;
  const d = o.d, T = SHIP_TYPES[d.type], cid = app.ui.activeCompany, price = yardDealPrice(state, d, cid), short = shortOf(state, app.company(), 'yarddeal');
  return {
    head: [h('span.opp-icon.yard-mark', { html: yardMark(d.yard) }), h('b', 'Commande annulée'), h('span', ' · '), h('b', { 'data-no-tr': '' }, yardBrand(d.yard))],
    sum: money(price), ...underSub(`${pctOf(YARD_DEAL.cut)} sous le prix neuf`),
    shut: short > 0 ? `Il manque ${money(short)}, crédit compris` : null,
    reasons: [
      sign('🚧', `livré en ${yardDealDays(state, d, cid)} j`, `Livré en ${yardDealDays(state, d, cid)} jours, à moitié construit`),
      but('Vos concurrents peuvent l\'acheter avant vous'),
    ],
    facts: factsLine(state, d.until, h('span', [h('span', T.name), ...d.opts.flatMap((x) => [' · ', h('span', optionName(x))])])),
    actions: [h('button.btn.small', { onclick: () => dealWindow(app) }, 'Voir')],
    more: [
      h('b', 'Commande annulée'),
      h('div', [h('span', `Un ${T.name.toLowerCase()} à moitié construit chez`), ' ', h('span', { 'data-no-tr': '' }, yardBrand(d.yard)), h('span', ` (${portName(d.yard)}) : `), h('span', `${d.why}.`)]), // la raison dans son propre nœud : le traducteur coupe à sa virgule
      d.opts.length ? h('div', `Options : ${d.opts.map((x) => `${BUILD_OPTIONS[x].icon} ${optionName(x)}`).join(', ')}.`) : null,
      h('div', `Revente ≈ ${money(yardDealResale(state, d))}.`),
      h('div', `${pctOf(YARD_DEAL.cut)} sous le prix du chantier, sans aide de l'État ; la cote du navire suit son prix.`),
      h('div.muted', 'Premier arrivé, premier servi : vos concurrents peuvent l\'acheter.'),
    ],
  };
}

// Dernière minute (choix du propriétaire, 2026-12-09 : le son « Maritime Alert » sonne comme un flash d'information) :
// une carte sur laquelle vous pouvez agir arrive avec son son. La place se fait (les cartes du dessous descendent),
// la carte entre par la gauche sous un bandeau « FLASH » à sa couleur, s'arrête net, le bandeau repart à droite et
// la découvre ; un reflet doré la traverse et son bord clignote trois fois. Seulement quand le son joue (ui/notes-offers.js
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

const CARDS = { show: boatShowCard, trident: challengeCard, tender: tenderCard, lot: lotCard, dubious: dubiousCard, auction: auctionCard, yarddeal: yardDealCard, lead: leadCard, aid: aidCard, navy: navyCard, reef: reefCard, convoy: jobCard, state: jobCard };
let lastKey = '';
// « Là où vous en étiez » (ui/letter.js) : les cartes se replient sous leur bouton tant qu'elle est là, puis reviennent seules
// (choix du propriétaire, 2026-12-24). Le réglage du joueur n'y touche pas ; un clic sur le bouton range la carte et déplie.
// Un petit film joue au-dessus du classement (ui/smallfilm.js) : la colonne s'arrête plus haut.
let aside = false, room = 0;
export function oppsTick(app) { if (aside !== backOpen() || room !== filmRoom()) renderOpps(app); }
export function renderOpps(app) {
  aside = backOpen(); room = filmRoom();
  let root = document.getElementById('opps');
  if (!root) { root = h('div.opps', { id: 'opps', 'aria-live': 'polite' }); document.body.append(root); }
  const { state } = app;
  if (app.mode !== 'game' || !state) { root.hidden = true; lastKey = ''; return; }
  const cid = app.ui.activeCompany, G = firstGame(app);
  let list = opportunities(state, app.ctx, cid);
  // Première partie guidée (choix du propriétaire, 2026-12-22) : seulement ce que le joueur peut saisir, les 🔒 attendent la
  // fin de la visite ; la première ouvre la colonne (ui/firstgame.js, porte « opps »).
  if (G) { list = list.filter((o) => !CARDS[o.kind](app, o).shut); G.oppsReach = list.length > 0; }
  // Mémorise les cartes montrées (un appel d'offres ou un lot déjà vu reste affiché jusqu'au bout).
  const co = state.companies[cid];
  if (isOpen(app, 'opps')) for (const o of list) (co.seenOpps ??= {})[o.key] ??= state.t;
  // Toute la hauteur entre la barre du haut (qui porte « En ce moment ») et le classement, à la largeur du classement.
  const st = document.getElementById('standings');
  const r = st && !st.hidden ? localRect(st) : null; // en px de l'interface (zoom de ui/scale.js)
  root.style.bottom = `${r && r.height ? Math.round(viewport().h - r.top + 8 + room) : 46 + room}px`;
  const hudEl = document.getElementById('hud');
  const hud = hudEl ? localRect(hudEl) : null;
  const above = guideBottom() ?? (hud && hud.height ? hud.bottom : null); // la carte de Petruța, sinon la barre du haut
  root.style.top = `${above != null ? Math.round(above + 8) : 70}px`;
  root.style.width = `${Math.max(372, Math.round(r?.width || 0))}px`;
  const collapsed = aside || readFlag(KEYS.oppsCollapsed, false);
  const fleet = shipsOf(state, cid).map((s) => `${s.id}${s.status}${s.port ?? s.voyage?.to}${s.cargo?.good ?? ''}`).join(); // un navire vendu, désarmé ou parti n'est plus « déjà sur place »
  const key = `${cid}|${getLang()}|${collapsed}|${Math.floor(state.t / 6)}|${fleet}|` + list.map((o) => `${o.key}:${o.open ?? ''}:${o.list?.length ?? ''}:${o.t ? `${o.t.left}/${o.t.commits.length}` : ''}${o.l ? `${o.l.left}/${o.l.commits?.length ?? 0}` : ''}${o.a ? `${o.a.price}` : ''}${o.s ? `${o.s.entries[cid]?.length || 0}` : ''}`).join(',');
  root.hidden = !list.length;
  if (key === lastKey) return;
  lastKey = key;
  if (!list.length) { root.replaceChildren(); return; }
  const redraw = () => { lastKey = ''; renderOpps(app); };
  const toggle = () => { if (aside) closeBack(); writeFlag(KEYS.oppsCollapsed, !collapsed); redraw(); };
  const dismiss = (k) => { (co.dismissedOpps ??= {})[k] = state.t; redraw(); };
  root.replaceChildren(
    h('button.opps-toggle', { type: 'button', 'data-guide': 'opps', 'aria-expanded': collapsed ? 'false' : 'true', onclick: toggle }, [h('span', `Opportunités (${list.length})`), ' ', h('span', collapsed ? '▴' : '▾')]),
    // À votre portée, puis hors de portée (grisées, 🔒 et la raison), puis terminées.
    ...(collapsed ? [] : list.map((o) => ({ o, k: CARDS[o.kind](app, o) }))
      .map((x) => ({ ...x, rank: x.k.gone ? 2 : x.k.shut ? 1 : 0 })).sort((a, b) => a.rank - b.rank).map(({ o, k, rank }) => {
      const card = h('div.opp', { class: `${o.kind}${rank === 2 ? ' gone' : rank === 1 ? ' unreach' : ''}${k.more && openKey === o.key ? ' open' : ''}`, 'data-key': o.key }, [
        k.follow ? followLine(k.follow) : null,
        h('div.opp-main', [h('div.opp-head', k.head), ...(k.gone ? [h('div.card-facts', k.gone)] : [k.shut ? lockEl(k.shut) : null, ...tellEl([...(k.shut ? [] : k.reasons), k.warn]), k.shut ? null : k.row, h('div.card-facts', k.facts)])]),
        h('div.opp-side', [h('button.opp-close', { type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: () => dismiss(o.key) }, '✕'), ...(k.gone ? [] : [h('div.price', k.sum), k.sub ? h('div.keep', k.sub) : null, ...(k.shut ? [] : k.actions)])]),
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
  root.classList.toggle('loose', root.scrollHeight <= root.clientHeight + 1); // rien à faire défiler : sous la dernière carte, la carte du monde se touche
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

// Les opportunités de ces sortes que la compagnie peut prendre aujourd'hui, pour la page du conseiller (ui/chances.js) :
// { o, card, left }, la carte et le temps qu'il reste, en mots.
export const openCards = (app, kinds) => opportunities(app.state, app.ctx, app.ui.activeCompany).filter((o) => kinds.includes(o.kind))
  .map((o) => ({ o, card: CARDS[o.kind](app, o), left: until(app.state, deadlineOf(o)) })).filter(({ card }) => !card.gone && !card.shut);
// « Montrez-moi » d'un conseiller (ui/advisors.js) : la première carte de cette sorte à votre portée (ou celle que choisit pick),
// colonne dépliée, avec son flash. Rien à montrer : false.
export function showOpp(app, kind, pick = null) {
  const cid = app.ui.activeCompany;
  const o = openCards(app, [kind]).find((x) => !pick || pick(x.o))?.o;
  if (!o) return false;
  if (aside) closeBack();
  writeFlag(KEYS.oppsCollapsed, false);
  lastKey = '';
  renderOpps(app);
  breakingNews(app, cid, o.key);
  return true;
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
