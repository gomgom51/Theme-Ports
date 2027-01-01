// Le relevé d'une partie pour l'analyse des dirigeants de l'ordinateur et des joueurs experts (choix du propriétaire
// 2026-12-20, option A : « un rapport automatique » ; guide docs/testing/analysis.md).
//
// Il regarde les cerveaux de l'extérieur (méthodes d'Expert enveloppées, sim/brains/base.js) et lit l'état du jeu, sans
// rien changer à la partie : aucun tirage au sort, aucune écriture dans l'état, et aucun appel hors de leurs propres appels
// aux fonctions qui gardent un résultat en cache pour la journée ou l'heure (closeness.js threatTo, et
// spendable / sprint / promiseBehind / reserved d'un cerveau) : un appel du relevé à une autre heure que le cerveau lui
// donnerait une valeur d'une autre heure. Les lectures faites ici sont pures (closeness, victoryProgress, canTakeover,
// canBreak, aiOffer, creditLimit, shipYield, yieldOf).
//
//   const rec = attachRecorder(st, ctx, { experts, meta });   // après newGame (experts : les Expert des sièges joueurs)
//   rec.day();                                                 // chaque jour de jeu, après tick et le jour des experts
//   const data = rec.finish({ wins, turns });                  // l'objet JSON du relevé (tools/analysis/report.mjs le lit)
//
// Ce qu'il garde : un relevé par mois et par compagnie (trajectoires, bourse du plan, étapes refusées, l'étape où le plan
// bloque), les notes des cerveaux, chaque navire (attendu et gagné), chaque offre de rachat et créance et ce qu'elle est
// devenue, chaque réunion des actionnaires, les occasions (affaires en or, appels d'aide, appels d'offres, concurrents
// rachetables ou cassables, salon naval) et qui pouvait les prendre, les comptes à rebours et alertes et qui y a répondu.
import { Expert, D, YEAR } from '../../web/js/sim/brains/base.js';
import { shipsOf, netWorth, levelOf, creditLimit, isIdle, bookTotal, shipYield, standing } from '../../web/js/sim/core.js';
import { closeness } from '../../web/js/sim/closeness.js';
import { VICTORY, VICTORY_KINDS, victoryProgress, victoryOn, dominationRivals } from '../../web/js/sim/victory.js';
import { TAKEOVER, canTakeover, canBreak, aiOffer, mayBuy, ownBid, ownBreak, overLimit } from '../../web/js/sim/takeover.js';
import { recordCount, deedCount } from '../../web/js/sim/honours.js';
// records : le compte du jeu (recordCount : « Toutes les escales » compte double depuis la PR 306), pas le nombre de records tenus.
import { orderOf } from '../../web/js/sim/order.js';
import { clockOf } from '../../web/js/sim/brains/counter.js';
import { holdFor, ageYears, exportsGood, portHandles, fitsPort, isEmbargoedPort } from '../../web/js/sim/economy.js';
import { PORT_IDS } from '../../web/js/data/ports.js';
import { showOf, showOpen, entriesOf } from '../../web/js/sim/boatshow.js';
import { shipDwt } from '../../web/js/sim/tech.js';
import { dateOf } from '../../web/js/sim/util.js';
import { trustTarget } from '../../web/js/sim/trust.js';
import { warMoves } from '../../web/js/sim/warroom.js';
import { SHIP_TYPES } from '../../web/js/data/ships.js';
import { LEADER_ROSTER } from '../../web/js/data/leaders.js';
import { OIL_GOODS } from '../../web/js/data/goods.js';

const M = (v) => Math.round((v || 0) / 1e5) / 10; // millions de dollars, à 0,1 près
const pc = (v) => Math.round((v || 0) * 1000) / 10; // pour cent, à 0,1 près
const yr = (t) => Math.round((t / YEAR) * 1000) / 1000;
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

// Le genre d'une note (le texte vient des cerveaux, sim/brains/*.js, en français).
const NOTE_KINDS = [
  ['buy', /^achète |^commande |^emporte aux enchères|^rachète un/],
  ['sell', /^vend |^vendra |^remplacera /],
  ['takeover', /^offre de rachat|^créance déposée/],
  ['defence', /^QG stratégique : défense/],
  ['campaign', /^QG stratégique : « /], // un coup du QG stratégique (sim/brains/base.js warMove)
  ['counter', /^contre |^dénonce |^prévient la douane/],
  ['pact', /^réunion des actionnaires|^au-delà de la limite du pacte/],
  ['salon', /^salon naval|^sabote /],
  ['council', /^conseil maritime/],
  ['dark', /^affaire noire|^GROSSE AFFAIRE|^coup de la famille|^contacts activés|^service \(/],
];
const noteKind = (text) => NOTE_KINDS.find(([, re]) => re.test(text))?.[0] || 'other';

// Le plan d'une compagnie : celui de son dirigeant, celui d'un joueur expert, ou le tempérament d'une IA sans dirigeant.
const LEANING_PLAN = { conquerant: 'domination', vertueux: 'reputation', batisseur: 'legend', ombre: 'shadow' };
// Les parts de l'échelle de proximité (sim/closeness.js), en mots, pour dire où un plan bloque.
const PART_WORDS = {
  level: 'office level', rep: 'reputation to 100', deeds: 'deeds', hold: 'countdown running', records: 'records',
  list: 'infamy up to the blacklist', stars: 'gang stars (✮4 in each country)', order: 'order of the seas down to its line', pull: 'pull on the order of the seas',
};

let live = null; // le relevé en cours : un par processus (tools/experts/play.mjs joue une partie)
let wrapped = false;
// Une fois par processus : les méthodes du cerveau partagé, enveloppées. Chacune appelle l'originale avec les mêmes
// arguments et rend son résultat ; le relevé ne lit qu'après (ou avant, pour une estimation pure).
function wrapBrains() {
  if (wrapped) return;
  wrapped = true;
  const P = Expert.prototype;
  const around = (name, fn) => {
    const orig = P[name];
    if (typeof orig === 'function') P[name] = function wrappedMethod(...a) { return fn.call(this, orig, a); };
  };
  around('note', function note(orig, a) { live?.onNote(this, a[0]); return orig.apply(this, a); });
  around('spend', function spend(orig, a) { live?.onSpend(this, a[0], a[1]); return orig.apply(this, a); });
  around('choose', function choose(orig, a) { const pick = orig.apply(this, a); live?.onChoose(this, a[0], pick); return pick; });
  around('buyPlan', function buyPlan(orig, a) {
    if (!live) return orig.apply(this, a);
    const why = a[1]?.why || 'navires';
    live.buyWhy = why;
    try { const ship = orig.apply(this, a); live.onBuyPlan(this, why, ship); return ship; } finally { live.buyWhy = null; }
  });
  around('buyListing', function buyListing(orig, a) { const ship = orig.apply(this, a); if (ship) live?.onBought(this, ship); return ship; });
  around('orderNew', function orderNew(orig, a) { const ok = orig.apply(this, a); if (ok) live?.onOrdered(this, a[0]); return ok; });
  // recorder 6 : un navire libre à quai (shipStep) qui part à vide, et pourquoi (le geste qui l'a envoyé : repositionnement,
  // chantier, appel d'aide du plan ; sinon le salon naval d'après sa destination) ; ou qui attend ; et les chargements
  // qu'écartent les règles du plan (options, brain.keep).
  const sailWhy = (why) => function sentBy(orig, a) {
    if (!live) return orig.apply(this, a);
    const before = live.sailWhy;
    live.sailWhy = why;
    const out = orig.apply(this, a);
    if (!out) live.sailWhy = before;
    return out;
  };
  around('reposition', sailWhy('reposition'));
  around('repair', sailWhy('yard'));
  around('fixNow', sailWhy('yard'));
  around('toYard', sailWhy('yard'));
  around('shipStep', function shipStep(orig, a) {
    if (!live) return orig.apply(this, a);
    const ship = a[0], before = { status: ship.status, plan: !!ship.plan, from: ship.port };
    live.sailWhy = null; live.looked = false;
    hookBrain(this.brain);
    const out = orig.apply(this, a);
    live.onStep(this, ship, before);
    return out;
  });
  around('options', function options(orig, a) {
    if (!live || live.probing) return orig.apply(this, a);
    live.looked = true;
    const opts = orig.apply(this, a);
    live.onOptions(this, a[0], opts, orig);
    return opts;
  });
  around('purseMonth', function purseMonth(orig, a) {
    const before = this.mind.purse || 0, key = this.mind.purseM;
    const out = orig.apply(this, a);
    if (live && this.mind.purseM !== key) live.onPurse(this, before);
    return out;
  });
}

// Les gestes propres à un plan (objets brain, partagés par les compagnies du même plan), enveloppés une fois : un chargement
// écarté par brain.keep (compté hors sonde), un départ décidé par brain.shipHook (l'appel d'aide de la réputation).
const hooked = new WeakSet();
function hookBrain(B) {
  if (!B || hooked.has(B)) return;
  hooked.add(B);
  if (typeof B.keep === 'function') {
    const keep = B.keep;
    B.keep = function keptByPlan(x, ship, o) { const ok = keep.call(this, x, ship, o); if (!ok && live && !live.probing) live.onRefused(x, ship, o); return ok; };
  }
  if (typeof B.shipHook === 'function') {
    const hook = B.shipHook;
    B.shipHook = function planHook(x, ship) { const ok = hook.call(this, x, ship); if (ok && live) live.sailWhy = B.kind === 'reputation' ? 'aid' : 'plan hook'; return ok; };
  }
}

export function attachRecorder(st, ctx, { experts = [], meta = {} } = {}) {
  wrapBrains();
  const rec = new Recorder(st, ctx, experts, meta);
  live = rec;
  return rec;
}

class Recorder {
  constructor(st, ctx, experts, meta) {
    this.st = st; this.ctx = ctx;
    this.xs = new Map(experts.map((x) => [x.cid, x])); // le cerveau de chaque compagnie (les dirigeants s'ajoutent à leur premier appel)
    this.buyWhy = null;
    this.sailWhy = null; this.looked = false; this.probing = false; // recorder 6 : le tour de navire en cours (shipStep)
    const D0 = dateOf(st.t);
    this.data = {
      // recorder 2 (2026-12-20) : un appel d'offres à portée est livrable à temps (reachesTender) ; 3 : voyages, meilleurs
      // voyages et pirates par compagnie (honoursDaily) ; 4 : la route de chaque chemin chaque mois (road, dès la PR 305) ;
      // 5 : les coups du QG stratégique (war) et, chaque mois, la cible de confiance et les jours de tenue de la réputation
      // (repHold : tenus, en attente après « Semer le doute », dans les 30 jours pour revenir à 100) ; 6 : chaque mois, les
      // départs à vide et leur raison, les attentes, les chargements écartés par le plan, et pour la réputation ce que ses
      // règles lui ont fait laisser au port (jobs).
      meta: { ...meta, startYear: D0.getUTCFullYear(), recorder: 6, companies: st.companies.map((c) => this.companyMeta(c)) },
      months: Object.fromEntries(st.companies.map((c) => [c.id, []])),
      order: [], events: [], ships: [], bids: [], breaks: [], pacts: [], opps: [], threats: [], salons: [], plans: [],
      // Records et hauts faits (recorder 3) : voyages finis par compagnie et par an, les meilleurs voyages, les attaques de pirates.
      trips: {}, bestTrips: [], pirates: [],
      // QG stratégique (recorder 5) : chaque coup, le jour où il part (sim/warroom.js launchWar).
      war: [],
    };
    this.cur = new Map(); // compteurs du mois en cours, par compagnie
    this.ship = new Map(); // navire suivi : id → ligne de data.ships
    this.tags = new Map(); // navire acheté aujourd'hui : id → pourquoi (grandir, un pas du plan…)
    this.opp = new Map(); // occasion ouverte : clé → ligne de data.opps
    this.bid = new Map(); this.brk = new Map();
    this.pactOpen = new Map(); this.pactLast = new Map();
    this.clock = new Map(); this.alert = new Map();
    this.planNow = new Map(st.companies.map((c) => [c.id, this.planOf(c)]));
    this.dead = new Set();
    this.todayNotes = [];
    for (const c of st.companies) for (const s of shipsOf(st, c.id)) this.addShip(c, s, 'start');
  }

  // ---------- Qui est qui ----------
  companyMeta(c) {
    const L = c.ai?.leader, R = L ? LEADER_ROSTER[L.id] : null, x = this.xs.get(c.id);
    return {
      id: c.id, name: c.name, home: c.homePort, human: !!c.human,
      leader: L?.id || null, who: R ? R.name : x ? `Expert ${x.brain.id}` : c.name, nick: R?.nick || null,
      plan: this.planOf(c), brain: !!(L || x),
    };
  }
  planOf(c) { return c.ai?.leader?.plan || this.xs.get(c.id)?.brain.kind || LEANING_PLAN[c.ai?.leaning] || null; }
  mindOf(c) { return c.ai?.leader?.mind || this.xs.get(c.id)?.mind || null; }
  // Une compagnie que mène un cerveau (dirigeant ou expert) : celles que le rapport juge.
  judged(c) { return !c.bankrupt && !!(c.ai?.leader || this.xs.has(c.id)); }
  month(cid) {
    let m = this.cur.get(cid);
    if (!m) this.cur.set(cid, (m = { spent: {}, purseIn: 0, purseWhy: null, refused: 0, refusedWhy: {}, planTrips: 0, planCost: 0, counterTrips: 0, idle: 0, laid: 0, days: 0, over: 0, hold: 0, paused: 0, grace: 0, plansTried: {}, plansBought: {},
      jobs: { looks: 0, paying: 0, waits: 0, refused: {}, lost: {}, lostM: {}, empty: {}, emptyNm: {} } }));
    return m;
  }
  y() { return yr(this.st.t); }

  // ---------- Ce que disent les cerveaux ----------
  seen(x) { if (!this.xs.has(x.cid) || this.xs.get(x.cid) !== x) this.xs.set(x.cid, x); }
  onNote(x, text) {
    this.seen(x);
    const e = { y: this.y(), cid: x.cid, k: noteKind(text), text };
    this.data.events.push(e);
    this.todayNotes.push(e);
  }
  onSpend(x, v, why = 'plan') {
    if (!(v > 0)) return;
    this.seen(x);
    const s = this.month(x.cid).spent;
    s[why] = (s[why] || 0) + v;
  }
  // Un pas du plan pris (payé par la bourse ou gratuit), ou des pas voulus mais refusés : pourquoi (la bourse vide, une
  // promesse de bénéfice en retard qui la ferme, ou un pas plus cher que ce qu'elle a). spendable, sprint et
  // promiseBehind viennent d'être lus par l'originale à la même heure : leurs caches ne bougent pas.
  // recorder 6. Un chargement que brain.keep écarte, par raison (pour la réputation : pétrole, ☣, marge sur le délai).
  refusedWhy(x, ship, o) {
    const B = x.brain, g = o.kind === 'contract' ? o.c.good : o.good;
    if (B?.kind !== 'reputation') return 'plan rule';
    if (B.cargoOk && !B.cargoOk(x, g, o)) return OIL_GOODS.includes(g) ? 'oil' : 'dirty';
    return o.kind === 'contract' ? 'deadline' : 'plan rule';
  }
  onRefused(x, ship, o) {
    const J = this.month(x.cid).jobs, k = this.refusedWhy(x, ship, o);
    J.refused[k] = (J.refused[k] || 0) + 1;
  }
  // Un regard d'un navire libre (options). Pour la réputation, une sonde : les mêmes chargements sans les règles du plan
  // (keep, avoidEmbargo, portBlocked, skip), sans rien écrire ni tirer au sort ; quand le meilleur sans règles paie plus
  // que le meilleur avec, la règle qui l'a écarté et l'argent laissé (l'écart de bénéfice par jour sur ses jours).
  onOptions(x, ship, opts, orig) {
    const J = this.month(x.cid).jobs;
    J.looks++;
    if (opts[0]?.score > 0) J.paying++;
    const B = x.brain;
    if (B?.kind !== 'reputation') return;
    const free = Object.create(B, { keep: { value: () => true }, avoidEmbargo: { value: () => false }, portBlocked: { value: undefined }, skip: { value: undefined } });
    let all;
    this.probing = true;
    try { x.brain = free; all = orig.call(x, ship); } finally { x.brain = B; this.probing = false; }
    const p = all[0], have = Math.max(0, opts[0]?.score ?? 0);
    if (!p || !(p.score > have * 1.01 + 100)) return;
    let k;
    this.probing = true;
    try { k = B.keep && !B.keep(x, ship, p) ? this.refusedWhy(x, ship, p) : null; } finally { this.probing = false; }
    if (!k) k = (p.kind === 'contract' ? p.c.embargo : isEmbargoedPort(p.to)) ? 'embargo' : 'blocked port';
    J.lost[k] = (J.lost[k] || 0) + 1;
    J.lostM[k] = (J.lostM[k] || 0) + (p.score - have) * Math.max(1, p.days);
  }
  // La fin d'un tour de navire libre : parti à vide (et pourquoi, et combien de milles), ou resté à quai après avoir regardé.
  onStep(x, ship, before) {
    const { st } = this, J = this.month(x.cid).jobs;
    const left = (before.status === 'port' && ship.status === 'sea') || (!before.plan && !!ship.plan);
    if (!left) { if (this.looked && ship.status === 'port' && !ship.cargo && !ship.plan) J.waits++; return; }
    if (ship.cargo || ship.contraband) return;
    const to = ship.status === 'sea' ? ship.voyage?.to : ship.plan?.to, S = showOf(st);
    const k = this.sailWhy || (S && showOpen(st) && to === S.port && entriesOf(st, ship.owner).includes(ship.id) ? 'salon' : ship.dark ? 'dark' : 'other');
    J.empty[k] = (J.empty[k] || 0) + 1;
    J.emptyNm[k] = (J.emptyNm[k] || 0) + Math.round(this.ctx.distanceInfo(before.from, to)?.nm || 0);
  }
  onChoose(x, opts, pick) {
    this.seen(x);
    const m = this.month(x.cid);
    if (pick) { m.planTrips++; m.planCost += pick.cost || 0; if (pick.why === 'contre') m.counterTrips++; return; }
    if (!opts?.some((o) => o.gain > 0)) return;
    const purse = x.spendable();
    const why = purse > 0 ? 'too dear for the savings' : !x.sprint() && x.promiseBehind() ? 'profit promise behind' : 'no savings';
    m.refused++;
    m.refusedWhy[why] = (m.refusedWhy[why] || 0) + 1;
  }
  onBuyPlan(x, why, ship) {
    this.seen(x);
    const m = this.month(x.cid);
    m.plansTried[why] = (m.plansTried[why] || 0) + 1;
    if (ship) m.plansBought[why] = (m.plansBought[why] || 0) + 1;
  }
  onBought(x, ship) { this.seen(x); this.tags.set(ship.id, this.buyWhy ? `plan: ${this.buyWhy}` : 'growth'); }
  onOrdered(x, typeId) { this.seen(x); (this.orders ??= []).push({ cid: x.cid, type: typeId, t: this.st.t }); }
  // La bourse du plan, le 1er du mois : ce qui y est entré, ou pourquoi rien (sim/brains/base.js purseMonth).
  onPurse(x, before) {
    this.seen(x);
    const m = this.month(x.cid), c = x.c, L = c.lastMonth || {};
    const delta = (x.mind.purse || 0) - before;
    m.purseIn += delta;
    if (delta > 0) { m.purseWhy = 'saved'; return; }
    const result = bookTotal(L) - (L.rachats || 0);
    m.purseWhy = !c.lastMonth || result <= 0 ? 'no profit last month' : c.cash - x.safety() <= 0 ? 'cash under its safety line' : x.growing() ? 'fleet still growing' : 'capped';
  }

  // ---------- Chaque jour ----------
  // Chaque voyage fini (sa recette inscrite : sim/actions.js, sim/game.js) une fois : son genre et ce qu'il a rapporté, frais
  // du voyage déduits (le calcul de « Le coup de l'année », sim/honours.js onVoyageProfit) ; un nouveau meilleur voyage de
  // la compagnie au-delà de 2 M$ est gardé en détail. Les attaques de pirates : le journal du navire (sim/piracy.js).
  honoursDaily() {
    const { st } = this, seen = (this.tripSeen ??= new Set()), logT = (this.logT ??= new Map()), best = (this.bestOf ??= new Map());
    const year = Math.floor(st.t / YEAR);
    for (const s of st.ships) {
      const c = st.companies[s.owner];
      if (!c || !this.judged(c)) continue;
      for (const tr of s.st?.trips || []) {
        if (tr.rev == null) continue;
        const key = `${s.id}:${tr.d0}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const Y = ((this.data.trips[c.id] ??= {})[year] ??= {});
        Y[tr.kind] = (Y[tr.kind] || 0) + 1;
        const profit = tr.rev - (tr.cost || 0);
        if (profit > Math.max(2e6, best.get(c.id) || 0)) {
          best.set(c.id, profit);
          this.data.bestTrips.push({ cid: c.id, y: this.y(), ship: s.name, type: s.type, kind: tr.kind, good: tr.good, from: tr.from, to: tr.to, profit: M(profit), rev: M(tr.rev), cost: M(tr.cost), fill: tr.fill, days: tr.d1 != null ? Math.round((tr.d1 - tr.d0) / D) : null });
        }
      }
      const since = logT.get(s.id) ?? -1;
      for (const e of [...(s.log || [])].reverse()) {
        if (e.t <= since) continue;
        const m = /^(Attaque de pirates repoussée|Pillé par des pirates|Détourné par des pirates)(?: \((.+)\))?/.exec(e.text);
        if (m) this.data.pirates.push({ cid: c.id, y: this.y(), ship: s.name, type: s.type, outcome: m[1].startsWith('Attaque') ? 'repelled' : m[1].startsWith('Pillé') ? 'looted' : 'hijacked', zone: m[2] || null });
      }
      if (s.log?.length) logT.set(s.id, s.log[0].t);
    }
  }
  day() {
    const { st } = this;
    const first = dateOf(st.t).getUTCDate() === 1;
    for (const c of st.companies) {
      if (c.bankrupt) { this.gone(c); continue; }
      this.daily(c);
    }
    this.shipsDaily();
    this.bidsDaily();
    this.pactsDaily();
    this.oppsDaily();
    this.windowsDaily();
    this.salonDaily();
    this.threatsDaily();
    this.honoursDaily();
    this.warDaily();
    if (first && st.t > 0) this.monthly();
    this.todayNotes = [];
  }
  // Chaque coup du QG stratégique, une fois (state.war les garde deux mois après leur fin) : qui, contre qui, quel coup,
  // quelle voie, son cran, ce qu'il a coûté en sortes, ses points (« Semer le doute » : confiance en officiel, vertu sous la
  // table) et si la cible tenait alors son compte à rebours de réputation.
  warDaily() {
    const { st } = this, seen = (this.warSeen ??= new Set());
    for (const w of warMoves(st)) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      const tg = st.companies[w.target];
      this.data.war.push({ y: this.y(), id: w.id, move: w.move, route: w.route, by: w.by, partner: w.partner, target: w.target, level: w.level,
        kinds: w.kinds, points: w.points ?? null, score: w.move === 'doute' ? (w.route === 'official' ? 'trust' : 'virtue') : null,
        hold: !!tg?.repHold, trust: tg ? Math.round(standing(tg).confidence) : null, virtue: tg ? Math.round(tg.virtue ?? 0) : null });
    }
  }
  daily(c) {
    const { st } = this, m = this.month(c.id), ships = shipsOf(st, c.id);
    m.days++;
    // La tenue de « La plus respectée » (sim/victory.js) : jours tenus, en attente après « Semer le doute » (c.doubt), ou sous
    // 100 dans les jours pour y revenir (repHold.below).
    if (c.repHold) { m.hold++; if (c.doubt) m.paused++; else if (c.repHold.below != null) m.grace++; }
    if (ships.length) {
      m.idle += ships.filter((s) => isIdle(s) && !s.cargo && !s.dark && !s.seized).length / ships.length;
      m.laid += ships.filter((s) => s.status === 'laidup').length / ships.length;
    }
    if ((c.debt || 0) > creditLimit(st, c)) m.over++;
    const plan = this.planOf(c);
    if (plan !== this.planNow.get(c.id)) {
      this.data.plans.push({ y: this.y(), cid: c.id, from: this.planNow.get(c.id), to: plan });
      this.planNow.set(c.id, plan);
    }
  }
  gone(c) {
    if (this.dead.has(c.id)) return;
    this.dead.add(c.id);
    const by = c.absorbed ? this.st.companies[c.absorbed.by] : null;
    this.data.events.push({ y: this.y(), cid: c.id, k: 'out', text: by ? `${c.absorbed.broken ? 'broken' : 'bought'} by ${by.name}` : 'bankrupt' });
    this.sample(c); // son dernier relevé
  }

  // Les navires : arrivés (achat, chantier, rachat), partis (vente, naufrage, saisie), et ce que chacun a rapporté.
  addShip(c, s, how) {
    const x = this.xs.get(c.id), price = s.paid || 0;
    const exp = x && price > 0 ? x.yieldOf(s.type, ageYears(this.st, s), s.condition, price).yearly : null;
    const row = { id: s.id, cid: c.id, type: s.type, name: s.name, how, t0: this.y(), price: M(price), expected: exp == null ? null : M(exp), t1: null, result: null, perYear: null, why: this.tags.get(s.id) || null };
    this.ship.set(s.id, row);
    this.data.ships.push(row);
  }
  shipsDaily() {
    const { st } = this, here = new Set();
    for (const s of st.ships) {
      const c = st.companies[s.owner];
      if (!c) continue;
      here.add(s.id);
      let row = this.ship.get(s.id);
      if (row && row.cid !== s.owner) { row.t1 = this.y(); row.left = 'changed hands'; this.ship.delete(s.id); row = null; }
      if (!row) {
        const fromOrder = this.orders?.findIndex((o) => o.cid === s.owner && o.type === s.type) ?? -1;
        const how = this.tags.has(s.id) ? 'used' : fromOrder >= 0 ? 'new' : 'acquired';
        if (fromOrder >= 0 && how === 'new') this.orders.splice(fromOrder, 1);
        this.addShip(c, s, how);
        row = this.ship.get(s.id);
      }
      const yl = shipYield(st, s);
      row.result = M(yl.result);
      row.perYear = yl.days >= 30 ? M((yl.result / yl.days) * 365) : null;
      row.days = Math.round(yl.days);
      // Ses comptes par poste (M$) et son emploi du temps (% des heures), depuis l'achat (sim/core.js shipTrack) : ce
      // qui fait qu'un même modèle gagne moins chez l'un que chez l'autre (carburant, chantier, trajets à vide…).
      const T = s.st;
      if (T) {
        row.book = Object.fromEntries(Object.entries(T.book || {}).filter(([, v]) => Math.abs(v) >= 5000).map(([k, v]) => [k, M(v)]));
        const hours = Object.values(T.h || {}).reduce((a, v) => a + v, 0);
        row.time = hours ? Object.fromEntries(Object.entries(T.h).map(([k, v]) => [k, Math.round((1000 * v) / hours) / 10])) : null;
        row.nm = { laden: Math.round(T.nmL || 0), empty: Math.round(T.nmB || 0) };
        row.trips = T.n || 0;
        row.late = T.late || 0;
      }
    }
    for (const [id, row] of this.ship) if (!here.has(id)) { row.t1 = this.y(); row.left ??= 'sold or lost'; this.ship.delete(id); }
    this.tags.clear();
  }

  // Les offres de rachat et les créances, et ce qu'elles deviennent (le jour où elles tombent : pourquoi, et la
  // trésorerie nette face au prix).
  bidsDaily() {
    const { st } = this;
    const track = (list, map, out, kind) => {
      const now = new Set();
      for (const b of list || []) {
        now.add(b.id);
        let row = map.get(b.id);
        if (!row) {
          row = { id: b.id, kind, by: b.by, target: b.target, t: yr(b.t), until: yr(b.until), price: M(b.price), fee: M(b.fee), offer: b.offer ?? null, odds: b.odds != null ? pc(b.odds) : null, fate: 'pending' };
          map.set(b.id, row);
          out.push(row);
        }
        if (row.fate !== 'pending' || b.status === 'pending') continue;
        row.fate = b.status === 'done' ? (st.companies[b.target]?.absorbed?.by === b.by ? 'won' : 'void') : b.status;
        row.end = this.y();
        if (b.status === 'failed') {
          const k = kind === 'offer' ? canTakeover(st, b.by, b.target, { ignoreBid: b.id, offer: b.offer, feePaid: true }) : canBreak(st, b.by, b.target, { ignore: b.id, due: true });
          row.why = k.why || null;
          row.cash = M(k.cash); row.need = M((k.price || 0) + (k.fee || 0) + (k.embargo?.fine || 0));
        }
      }
      for (const [id, row] of map) {
        if (now.has(id) || row.fate !== 'pending') continue;
        const t = st.companies[row.target];
        row.fate = t?.absorbed?.by === row.by ? 'won' : 'gone';
        row.end = this.y();
      }
    };
    track(st.bids, this.bid, this.data.bids, 'offer');
    track(st.breaks, this.brk, this.data.breaks, 'claim');
  }

  // La réunion des actionnaires de fin juin : le verdict de la promesse de l'an passé et la nouvelle (sim/pact.js).
  pactsDaily() {
    const { st } = this;
    for (const c of st.companies) {
      const P = c.pact;
      if (!P || c.bankrupt) continue;
      const open = !!P.open, was = this.pactOpen.get(c.id);
      this.pactOpen.set(c.id, open);
      if (!was || open) continue;
      const last = P.last && P.last !== this.pactLast.get(c.id) ? P.last : null;
      this.pactLast.set(c.id, P.last);
      this.data.pacts.push({
        cid: c.id, y: this.y(), year: dateOf(st.t).getUTCFullYear(),
        verdict: last ? { grade: last.grade, kind: last.kind, tier: last.tier, reward: last.reward, have: last.money ? M(last.have) : r1(last.have), need: last.money ? M(last.need) : r1(last.need), money: !!last.money, paid: M(last.paid), sold: last.sold || null } : null, // sold : le navire vendu par le conseil (promesse rompue, flotte au-delà de la limite)
        promise: P.kind ? { kind: P.kind, tier: P.tier, reward: P.reward } : null, limit: P.limit, buys: P.buys || 0, bank: pc(P.bank), watch: !!P.watch,
      });
    }
  }

  // ---------- Les occasions ----------
  // Un navire libre de cette compagnie peut-il la prendre à temps ? (cale, tonnage, vitesse, réputation demandée, et
  // le trajet jusqu'au port de chargement avant la fin de l'offre, puis la livraison avant l'échéance).
  reaches(c, k) {
    const { st, ctx } = this;
    if ((k.minRep || 0) > standing(c).confidence) return false;
    for (const s of shipsOf(st, c.id)) {
      if (!isIdle(s) || s.cargo || s.dark || s.seized || s.hijacked) continue;
      if (!holdFor(s.type, k.good) || (k.qty || 0) > shipDwt(s)) continue;
      const T = SHIP_TYPES[s.type];
      if (k.minSpeed && (T.maxSpeed || T.speed) < k.minSpeed) continue;
      const toFrom = s.port === k.from ? 0 : (ctx.distanceInfo(s.port, k.from)?.nm ?? Infinity) / T.speed;
      const leg = k.to ? (ctx.distanceInfo(k.from, k.to)?.nm ?? Infinity) / T.speed : 0;
      if (st.t + toFrom <= (k.expires ?? Infinity) && (!k.deadline || st.t + toFrom + leg <= k.deadline)) return true;
    }
    return false;
  }
  // Un appel d'offres à sa portée : un navire libre et vide, la cale qui convient, et un port qui exporte la marchandise
  // (avec le terminal de cette cale) d'où il livre la ville avant la fin de l'appel, trajet à vide compris. Avant le
  // 2026-12-20 : tout navire libre avec la bonne cale, n'importe où (le rapport comptait des appels hors d'atteinte).
  reachesTender(c, t) {
    const { st, ctx } = this, until = t.until - st.t;
    if (!(until > 0)) return false;
    const from = PORT_IDS.filter((p) => exportsGood(p, t.good));
    for (const s of shipsOf(st, c.id)) {
      if (!isIdle(s) || s.cargo || s.dark || s.seized || s.hijacked) continue;
      const hold = holdFor(s.type, t.good);
      if (!hold || !portHandles(t.port, hold) || !fitsPort(t.port, s)) continue;
      const v = SHIP_TYPES[s.type].speed, hours = (a, b) => (a === b ? 0 : (ctx.distanceInfo(a, b)?.nm ?? Infinity) / v);
      if (from.some((p) => portHandles(p, hold) && fitsPort(p, s) && hours(s.port, p) + hours(p, t.port) <= until)) return true;
    }
    return false;
  }
  oppsDaily() {
    const { st } = this, judged = st.companies.filter((c) => this.judged(c)), live = new Set();
    // Affaires en or et appels d'aide d'urgence (contrats).
    for (const k of st.contracts || []) {
      if (!k.golden && !k.charity) continue;
      const key = `k${k.id}`;
      live.add(key);
      let o = this.opp.get(key);
      if (!o) {
        o = { kind: k.charity ? 'aid' : 'golden', id: k.id, call: k.charity ? `${k.charity.name} · ${k.from}` : null, t0: this.y(), from: k.from, to: k.to, good: k.good, pay: M(k.pay), reach: [], taken: null, t1: null };
        this.opp.set(key, o);
        this.data.opps.push(o);
      }
      if (o.t1 != null) continue;
      if (k.takenBy != null) { o.taken = k.takenCo ?? st.ships.find((s) => s.id === k.takenBy)?.owner ?? null; o.t1 = yr(k.takenAt ?? st.t); continue; }
      if (k.expires <= st.t) { o.t1 = this.y(); continue; }
      for (const c of judged) if (!o.reach.includes(c.id) && this.reaches(c, k)) o.reach.push(c.id);
    }
    // Appels d'offres des villes (sim/trade.js) : qui y a livré (t.by), qui avait un navire libre qui porte la marchandise.
    for (const t of st.tenders || []) {
      if (!t.announced) continue; // vu d'avance par « L'oreille des villes » seulement : pas encore une occasion pour tous
      const key = `t${t.id}`;
      live.add(key);
      let o = this.opp.get(key);
      if (!o) {
        o = { kind: 'tender', id: t.id, t0: this.y(), port: t.port, good: t.good, qty: t.qty, reach: [], by: {}, taken: null, t1: null };
        this.opp.set(key, o);
        this.data.opps.push(o);
      }
      o.by = Object.fromEntries(Object.entries(t.by || {}).map(([cid, q]) => [cid, q]));
      const top = Object.entries(o.by).sort((a, b) => b[1] - a[1])[0];
      o.taken = top ? Number(top[0]) : null;
      if (o.t1 == null && (t.left <= 0 || t.until <= st.t)) o.t1 = this.y();
      if (o.t1 != null) continue;
      for (const c of judged) if (!o.reach.includes(c.id) && this.reachesTender(c, t)) o.reach.push(c.id);
    }
    for (const [key, o] of this.opp) if ((key[0] === 'k' || key[0] === 't') && o.t1 == null && !live.has(key)) o.t1 = this.y();
  }
  // Un concurrent rachetable (l'offre de l'ordinateur passerait : aiOffer) ou cassable (créance possible), pour une
  // compagnie qui vise « Seul maître à bord » : la fenêtre, et si une offre ou une créance y a été faite.
  windowsDaily() {
    const { st } = this;
    for (const c of st.companies) {
      if (!this.judged(c) || this.planOf(c) !== 'domination' || !mayBuy(c) || levelOf(c) < TAKEOVER.minLevel) continue;
      for (const r of dominationRivals(st, c).left) {
        const buy = canTakeover(st, c.id, r.id).ok && !!aiOffer(st, c.id, r.id);
        const brk = canBreak(st, c.id, r.id).ok;
        this.window(c, r, 'buyable', buy, this.data.bids);
        this.window(c, r, 'breakable', brk, this.data.breaks);
      }
    }
    for (const [key, o] of this.opp) {
      if (o.t1 != null || (o.kind !== 'buyable' && o.kind !== 'breakable')) continue;
      if (st.companies[o.target]?.bankrupt || st.companies[o.by]?.bankrupt) this.closeWindow(key, o, o.kind === 'buyable' ? this.data.bids : this.data.breaks);
    }
  }
  window(c, r, kind, open, moves) {
    const key = `${kind}:${c.id}:${r.id}`, o = this.opp.get(key);
    if (open && (!o || o.t1 != null)) {
      const row = { kind, by: c.id, target: r.id, t0: this.y(), t1: null, used: false, reach: [c.id], taken: null };
      this.opp.set(key, row);
      this.data.opps.push(row);
    } else if (!open && o && o.t1 == null) this.closeWindow(key, o, moves);
  }
  closeWindow(key, o, moves) {
    o.t1 = this.y();
    o.used = moves.some((b) => b.by === o.by && b.target === o.target && b.t >= o.t0 - 0.01 && b.t <= o.t1 + 0.01);
    o.taken = o.used ? o.by : null;
  }
  // Le salon naval de l'année : combien de navires chaque compagnie a inscrits (sim/boatshow.js).
  salonDaily() {
    const { st } = this, S = showOf(st);
    if (!S || !showOpen(st)) return;
    let row = this.data.salons.find((s) => s.year === S.year);
    if (!row) this.data.salons.push((row = { year: S.year, port: S.port, y: yr(S.t), entries: {} }));
    for (const c of st.companies) if (!c.bankrupt) row.entries[c.id] = entriesOf(st, c.id).length;
  }

  // ---------- Les menaces ----------
  // Un compte à rebours (counter.js clockOf : légende, réputation, flotte fantôme, dernier rachat du seul maître) ou une
  // alerte officielle à 75 % (VICTORY.alerts) : quand elle part, et quand chaque autre cerveau y répond (son contre visé
  // sur cette compagnie, ou une campagne contre elle).
  threatsDaily() {
    const { st } = this;
    for (const c of st.companies) {
      if (c.bankrupt) { for (const m of [this.clock, this.alert]) for (const [k, e] of m) if (e.by === c.id && e.t1 == null) e.t1 = this.y(); continue; }
      const clk = clockOf(st, c);
      this.episode(this.clock, c.id, clk, () => ({ type: 'countdown', by: c.id, path: c.legendHold ? 'legend' : c.repHold ? 'reputation' : c.blacklisted && st.shadowHold ? 'shadow' : 'domination' }));
      for (const k of VICTORY_KINDS) {
        const on = victoryOn(st, k) && victoryProgress(st, c, k).frac >= VICTORY.alerts[0];
        this.episode(this.alert, `${c.id}:${k}`, on, () => ({ type: 'alert', by: c.id, path: k }));
      }
    }
    for (const m of [this.clock, this.alert]) for (const e of m.values()) if (e.t1 == null) this.reactions(e);
  }
  episode(map, key, on, make) {
    const e = map.get(key);
    if (on && (!e || e.t1 != null)) {
      const row = { ...make(), t0: this.y(), t1: null, reactions: {} };
      map.set(key, row);
      this.data.threats.push(row);
    } else if (!on && e && e.t1 == null) e.t1 = this.y();
  }
  reactions(e) {
    const { st } = this, target = st.companies[e.by];
    for (const c of st.companies) {
      if (c.id === e.by || !this.judged(c) || e.reactions[c.id]) continue;
      const k = this.mindOf(c)?.mem?.counter;
      if (k && k.by === e.by) { e.reactions[c.id] = { y: this.y(), how: `counter (effort ${Math.round((k.e || 0) * 100)} %)` }; continue; }
      const hit = this.todayNotes.find((n) => n.cid === c.id && n.k === 'campaign' && n.text.includes(target.name));
      if (hit) e.reactions[c.id] = { y: this.y(), how: 'war room move' };
    }
  }

  // ---------- Chaque mois ----------
  monthly() {
    const { st } = this;
    this.data.order.push({ y: this.y(), v: Math.round(orderOf(st)) });
    for (const c of st.companies) if (!c.bankrupt) this.sample(c);
    this.cur.clear();
  }
  sample(c) {
    const { st } = this, m = this.month(c.id), P = c.pact, L = c.lastMonth || {}, mind = this.mindOf(c), plan = this.planOf(c);
    const close = {}, early = {}, medal = {}, road = {};
    // Une part de route : [clé, id, %, −1 (les jours annoncés, avant la version 6), points sur 100].
    const leg = (p) => [p.key, p.id ?? null, Math.round(p.frac * 1000) / 1000, -1, Math.round(p.pts * 100) / 100];
    const LAST = ['hold', 'navy', 'pay', 'offer']; // la dernière ligne droite (sim/closeness.js ROAD.last)
    for (const k of VICTORY_KINDS) {
      const x = closeness(st, c, k);
      if (x) { close[k] = pc(x.frac); early[k] = pc(x.parts.reduce((a, p) => a + (LAST.includes(p.key) ? 0 : p.frac * p.pts), 0) / 100); }
      // La route (sim/closeness.js), pour le test de justesse (tools/analysis/accuracy.mjs) : le %, les jours qui restent si
      // le compte à rebours court (eta), ses parts et leurs points (of : leur total ; absent des relevés d'avant la version 6).
      if (x) road[k] = { f: Math.round(x.frac * 1000) / 1000, eta: x.eta == null ? null : Math.round(x.eta), of: 100, parts: x.parts.map(leg), ...(x.stuck ? { stuck: x.stuck } : {}) };
      if (victoryOn(st, k)) medal[k] = pc(victoryProgress(st, c, k).frac);
    }
    const vals = Object.values(L).filter((v) => typeof v === 'number');
    const per = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' && Math.abs(v) > 1000 ? M(v) : v]));
    this.data.months[c.id].push({
      y: this.y(), plan, cash: M(c.cash), debt: M(c.debt), limit: M(creditLimit(st, c)), worth: M(netWorth(st, c.id)),
      ships: shipsOf(st, c.id).length, orders: st.orders.filter((o) => o.owner === c.id).length,
      pact: P ? P.limit : null, buys: P ? P.buys || 0 : null, bank: P ? pc(P.bank) : null, cut: M(P?.lastCut?.amount),
      purse: mind ? M(mind.purse) : null, level: levelOf(c) + 1, trust: Math.round(standing(c).confidence), virtue: Math.round(c.virtue ?? 0),
      rep: Math.round(c.reputation ?? 0), deeds: deedCount(c), records: recordCount(st, c.id), black: !!c.blacklisted,
      trustTarget: Math.round(trustTarget(st, c).value * 10) / 10, ...(m.hold ? { repHold: { days: m.hold, paused: m.paused, grace: m.grace } } : {}),
      streak: c.hon?.streak ?? 0, bestStreak: c.hon?.best?.streak ?? 0, bestTrip: M(c.hon?.bestTrip ?? 0), repelled: c.hon?.repelled ?? 0,
      close, early, medal, ...(Object.keys(road).length ? { road } : {}),
      income: M(vals.filter((v) => v > 0).reduce((a, v) => a + v, 0)), costs: M(-vals.filter((v) => v < 0).reduce((a, v) => a + v, 0)), result: M(bookTotal(L) - (L.rachats || 0)),
      idle: m.days ? pc(m.idle / m.days) : 0, laid: m.days ? pc(m.laid / m.days) : 0, overDays: m.over,
      spent: per(m.spent), purseIn: M(m.purseIn), purseWhy: m.purseWhy, refused: m.refused, refusedWhy: m.refusedWhy,
      planTrips: m.planTrips, planCost: M(m.planCost), counterTrips: m.counterTrips, plansTried: m.plansTried, plansBought: m.plansBought,
      ...(m.jobs.looks || Object.keys(m.jobs.empty).length ? { jobs: { ...m.jobs, lostM: Object.fromEntries(Object.entries(m.jobs.lostM).map(([k, v]) => [k, M(v)])) } } : {}),
      stuck: plan ? this.stuckOf(c, plan) : null,
    });
  }
  // Où le plan bloque ce mois-ci. « Seul maître à bord » : la porte la plus avancée parmi les concurrents qui restent
  // (trop gros, actionnaires qui ne vendront pas, attente après un refus, pas de tentative du conseil, trésorerie trop
  // courte, offre ou créance en cours, ou il peut agir). Les autres chemins : la part la plus faible de l'échelle de
  // proximité (sim/closeness.js), le compte à rebours quand tout le reste est fait.
  stuckOf(c, plan) {
    const { st } = this, x = closeness(st, c, plan);
    if (!x) return { step: 'path closed' };
    if (plan === 'domination') {
      if (levelOf(c) < TAKEOVER.minLevel) return { step: 'office level', why: `level ${levelOf(c) + 1} of ${TAKEOVER.minLevel + 1}` };
      if (!mayBuy(c)) return { step: 'cannot buy rivals' };
      if (ownBid(st, c.id) || ownBreak(st, c.id)) return { step: 'offer or claim pending' };
      const left = dominationRivals(st, c).left;
      if (!left.length) return { step: 'every rival out' };
      return left.map((r) => this.gate(c, r)).sort((a, b) => b.rank - a.rank)[0];
    }
    const parts = x.parts.filter((p) => p.key !== 'hold');
    const low = parts.filter((p) => p.frac < 0.999).sort((a, b) => a.frac - b.frac)[0];
    if (!low) return { step: PART_WORDS.hold, why: `${pc(x.parts.find((p) => p.key === 'hold')?.frac)} %` };
    const why = low.key === 'deeds' ? `${x.done} of ${VICTORY.repDeeds}` : low.key === 'records' ? `${x.held} of ${VICTORY.legendRecords} held` : low.key === 'rep' ? `reputation ${Math.round(c.reputation)}`
      : low.key === 'level' ? `level ${levelOf(c) + 1} of ${VICTORY.repLevel + 1}, ${pc(low.frac)} % of the way`
      : low.key === 'order' ? `order ${Math.round(orderOf(st))}, line ${VICTORY.shadowOrder}` : low.key === 'stars' ? `${x.family} countries at ✮4` : `${pc(low.frac)} %`;
    return { step: PART_WORDS[low.key] || low.key, why };
  }
  gate(c, r) {
    const { st } = this, b = canBreak(st, c.id, r.id);
    if (b.ok) return { rank: 7, step: 'can act', why: `can file a claim on ${r.name}` };
    const k = canTakeover(st, c.id, r.id);
    if (k.ok) return aiOffer(st, c.id, r.id) ? { rank: 7, step: 'can act', why: `can bid for ${r.name}` } : { rank: 2, step: 'shareholders would refuse', why: `${r.name}: odds too low at any offer it can pay` };
    if (k.small) return overLimit(st, r) ? { rank: 3, step: 'rival in debt, not its top attacker', why: `${r.name} over its credit limit` } : { rank: 1, step: 'no rival small enough', why: `${r.name}: ${Math.round((k.ratio || 0) * 10) / 10}× of ${TAKEOVER.size}×` };
    if (k.never) return { rank: 2, step: 'shareholders would never sell', why: r.name };
    if (k.wait || k.reprieve) return { rank: 4, step: 'waiting after a refusal or reprieve', why: r.name };
    if (k.noBuys) return { rank: 5, step: 'no buy attempt left', why: `${r.name} is in reach; the shareholders grant attempts for a promise rewarded in buys` };
    if ((k.cash ?? 0) < (k.price || 0) + (k.fee || 0)) return { rank: 6, step: 'cash short', why: `${r.name}: net cash ${M(k.cash)} of ${M((k.price || 0) + (k.fee || 0))} M$` };
    return { rank: 0, step: 'other', why: `${r.name}: ${k.why || ''}` };
  }

  // ---------- Fin ----------
  finish({ wins = [], turns = [] } = {}) {
    const { st } = this;
    for (const c of st.companies) if (!c.bankrupt) this.sample(c);
    for (const [key, o] of this.opp) {
      if (o.t1 != null) continue;
      if (o.kind === 'buyable' || o.kind === 'breakable') this.closeWindow(key, o, o.kind === 'buyable' ? this.data.bids : this.data.breaks);
      else o.t1 = this.y();
    }
    for (const row of this.ship.values()) row.kept = true;
    for (const m of [this.clock, this.alert]) for (const e of m.values()) if (e.t1 == null) e.open = true;
    Object.assign(this.data.meta, { end: this.y(), wins, turns, companies: st.companies.map((c) => ({ ...this.companyMeta(c), plan0: this.data.meta.companies[c.id]?.plan ?? null, out: c.bankrupt ? (c.absorbed ? (c.absorbed.broken ? 'broken' : 'bought') : 'bankrupt') : null })) });
    live = null;
    return this.data;
  }
}
