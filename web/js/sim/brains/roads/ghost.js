// « La flotte fantôme », nouvel expert (sim/brains/planner.js) : la liste noire, ✮4 avec un gang de chacun des quatre pays sous
// embargo, le cap moral à 10 tenu six mois (règles : sim/victory.js, sim/mafia.js, sim/dark.js, sim/order.js).
// - Le travail des gangs entre dans la même liste que le négoce (extra) : une affaire noire, un colis, une visite aux
//   contacts se comparent à une cargaison par ce qu'ils rapportent en moyenne (la chance de la douane × ce qu'elle prend).
// - Dans chaque pays, une seule ville : la plus avancée (cities) ; chaque mission qui lui manque est un pas de la route.
// - Une affaire qui attend à un tableau attire un navire capable, un seul (lure).
// - Le pire d'une affaire reste payable, et les amendes en route tiennent ensemble dans la caisse et le crédit (stakeOk).
// - La seule ville ✮4 d'un pays se protège à mesure que les autres sont acquises ; pendant le compte à rebours, plus aucun
//   risque pour elle (shadow.js keepsStar, closeToWin).
import { PORTS } from '../../../data/ports.js';
import { SHIP_TYPES } from '../../../data/ships.js';
import { OFFICE_TIERS } from '../../../data/offices.js';
import * as eco from '../../economy.js';
import * as act from '../../actions.js';
import { coverReady, coverOwed } from '../../cover.js';
import { assetWorth, creditRoom, infamyTotal } from '../../core.js';
import { darkPort, darkPorts, boardOf, boardPay, jobFor, acceptDark, jobOdds, darkCapable, kindCapable, grudgeAt, vendettaOf, jobKind, jobLv, sanctionCapable, darkFine, bailOf } from '../../dark.js';
import { MAFIA, DARK_FLAGS, starAt, starIn, ladderOf, rungs, contactsWhy, contactsDays, startContacts, acceptFavour, declineFavour, hideoutOdds } from '../../mafia.js';
import { firstCatch, seizureFine, acceptOffer, proposeParcel, acceptProposal } from '../../shady.js';
import { parcelOdds } from './parcel.js';
import { sealedTransponder } from '../../tech.js';
import { ORDER, orderOf } from '../../order.js';
import { ROAD } from '../../closeness.js';
import { VICTORY } from '../../victory.js';
import { BLACKLIST } from '../../shadow.js';
import { SUPPLY, supplyPay } from '../../supplies.js';
import { shadow } from '../shadow.js';
import { D, m } from '../base.js';

const R = ROAD.shadow, flagOf = (p) => PORTS[p].flag;
const MISSIONS = Object.keys(MAFIA.ladder).reduce((a, lv) => a + rungs(lv), 0);
const COUNTRY = R.star / 100, STEP = COUNTRY / MISSIONS; // ✮4 dans un pays, une mission, sur la route
const WORST = 0.35;   // le pire d'une affaire (amende et caution) au plus cette part des actifs
const finesAtSea = (x) => x.ships.reduce((s, sh) => s + (sh.dark ? darkFine(sh.dark.pay) : 0) + (sh.contraband ? seizureFine(sh.contraband.pay) : 0), 0);

// Les services rendus, la grosse affaire, la famille et le certificat de complaisance : les gestes du cerveau d'avant.
export const ghost = Object.assign(Object.create(shadow), {
  id: 'fantôme', kind: 'shadow', homes: ['bandar_abbas', 'novorossiysk', 'puerto_la_cruz', 'nampo'],
  needs: OFFICE_TIERS[3].min, // de quoi payer une prise de la douane sans plier (planner.js enough)
  init(x) { x.mem = {}; },
  buyFilter: null, yieldK: null, shipWish: null, repositionBonus: null,
  // La vertu ne compte pas pour lui, sauf un peu : la limite de navires, les votes, la vente du négoce.
  virtueCost: (x) => (x.c.blacklisted ? 2000 : Math.max(5000, x.yearProfit() * 0.0006)),
  // La ville de chaque pays : la plus haute en étoile, puis celle où il manque le moins de missions, puis la première.
  cities(x) {
    const day = Math.floor(x.st.t / D);
    if (x._cities?.day === day) return x._cities.v;
    const v = {};
    for (const f of DARK_FLAGS) {
      let best = null;
      for (const p of darkPorts()) {
        if (flagOf(p) !== f || grudgeAt(x.st, x.c, p) || vendettaOf(x.st, x.c, p)) continue;
        const L = ladderOf(x.c, p), s = L.lv * 10 - L.left;
        if (!best || s > best.s) best = { p, s };
      }
      if (best) v[f] = best.p;
    }
    x._cities = { day, v };
    return v;
  },
  // Un pas : une mission `kind` pour le gang de `port` (la ville du pays : le pas entier ; une autre : un cinquième). Pour une
  // étoile prise par un rival (need.any, sim/mafia.js regain), toute mission compte et le pas est plus grand : deux font l'étoile.
  mission(x, port, kind) {
    if (!darkPort(port)) return 0;
    const f = flagOf(port), L = ladderOf(x.c, port);
    if (starIn(x.c, f) >= 4 && !(x.c.contactDebt || []).some((d) => d.flag === f)) return 0;
    const any = !!L.need?.any, k = any ? 'any' : kind;
    const busy = any || kind === 'favour' ? x.ships.filter((s) => s.envelope?.from === port || s.hideout?.port === port || (any && (s.dark?.from === port || s.contraband?.from === port))).length : 0; // des missions déjà en route
    if (!L.need?.[k] || (L.have[k] || 0) + busy >= L.need[k]) return 0;
    return ((STEP * rungs(L.lv)) / L.size) * (this.cities(x)[f] === port ? 1 : 0.2);
  },
  // Ce qu'une affaire noire livrée fait gagner de plus : la liste noire qui approche, puis la boussole qui descend.
  jobGain(x, j) {
    const { st, c } = x, need = Math.max(0, orderOf(st) - VICTORY.shadowOrder);
    const list = c.blacklisted ? 0 : (Math.min(jobKind(j).infamy || 0, Math.max(0, BLACKLIST.infamy - infamyTotal(c))) / BLACKLIST.infamy) * (R.list / 100);
    const order = need > 0 && c.blacklisted ? (Math.min(need, -ORDER.moves.dark) / (ORDER.rest - VICTORY.shadowOrder)) * (R.order / 100) : 0;
    return list + order;
  },
  // Ce que des points de cap moral en moins font gagner sur la route, une fois sur la liste.
  orderGain(x, points) { const need = Math.max(0, orderOf(x.st) - VICTORY.shadowOrder); return x.c.blacklisted ? (Math.min(need, points) / (ORDER.rest - VICTORY.shadowOrder)) * (R.order / 100) : 0; },
  stakeOk(x, fine, loss) {
    const { st, c } = x, liquid = Math.max(0, c.cash) + creditRoom(st, c) * 0.8;
    return finesAtSea(x) + fine <= liquid * 0.8 * x.R.odds && loss <= WORST * Math.max(5e6, assetWorth(st, x.cid));
  },
  // La première prise étouffée par la Mafia (sim/cover.js) : tant qu'elle n'a pas servi et qu'aucun autre de ses navires ne
  // cache rien, une fouille ne coûte presque que la marchandise ; un quart de la peine reste compté, la couverture ne sert qu'une fois.
  shield(x, ship) { return coverReady(x.c) && !x.ships.some((s) => s.id !== ship.id && (s.contraband || s.dark)) ? 0.25 : 1; },
  // Une mission due contre une prise étouffée : l'addition qu'elle évite, tant qu'aucun navire n'en fait déjà une.
  owed(x) {
    const C = coverOwed(x.c);
    return C && !x.ships.some((s) => s.dark || s.envelope || (s.contraband && darkPort(s.contraband.from))) ? C.bill + C.virtue * x.virtueCost() : 0;
  },
  // Une affaire noire pour ce navire : ce qu'elle rapporte en moyenne ({ p, ev }), null si le pire ne se paie pas.
  worth(x, ship, j, pay) {
    const { st, c } = x, p = jobOdds(st, x.ctx, ship, j);
    if (p > this.riskCap(x, j.from) * 1.4) return null; // shadow.js : la seule ville ✮4 d'un pays, le compte à rebours
    const fine = darkFine(pay), loss = fine + Math.min(eco.shipValue(st, ship), bailOf(st, ship));
    const k = this.shield(x, ship);
    if (k === 1 && !this.stakeOk(x, fine, loss)) return null;
    const star = starAt(c, j.from) > MAFIA.keep && this.cities(x)[flagOf(j.from)] === j.from ? x.worthOfGain(COUNTRY * 0.5) : x.worthOfGain(STEP);
    const ev = pay * (1 - p) - p * k * (loss + star) + this.owed(x) * (1 - p) - (jobKind(j).virtue ? -jobKind(j).virtue * this.virtueCost(x) : 0);
    return ev > 0 ? { p, ev } : null;
  },
  parcel(x, ship, o) {
    const { st, c } = x, p = parcelOdds(x, ship, o), light = firstCatch(st, c) && !x.ships.some((s) => s.id !== ship.id && s.contraband); // une seule prise par an est légère
    const fine = seizureFine(o.pay, light);
    const k = this.shield(x, ship);
    if (p > 0.3 || (k === 1 && !this.stakeOk(x, fine, fine))) return null;
    const gang = darkPort(o.from), gain = gang ? this.mission(x, o.from, 'parcel') : 0, ev = (o.pay + (gang ? this.owed(x) : 0)) * (1 - p) - p * k * (fine + x.worthOfGain(STEP));
    return ev + x.worthOfGain(gain) > 0 ? { p, ev, gain: gain * (1 - p) } : null;
  },
  extra(x, ship, out) {
    const { st, ctx, c } = x, here = ship.port, T = SHIP_TYPES[ship.type], rows = [];
    if (sealedTransponder(ship) && !darkPort(here)) return rows;
    const daysTo = (p) => { const nm = ctx.distanceInfo(here, p, ctx.closedCanals(st, ship))?.nm; return nm ? nm / (24 * T.speed) + 1 : null; };
    if (darkPort(here) && !vendettaOf(st, c, here)) {
      // Ravitailler les pirates (shadow.js supplyFor) : la paie et la baisse du cap moral, face au voyage et à la marine.
      const S = this.supplyFor(x, ship);
      if (S) {
        const trip = (S.plan.fuelCost || 0) + (S.plan.fees || 0) + S.plan.seaDays * eco.fixedDayCost(T, c.flag, 'active', eco.ageYears(st, ship), ship.crew);
        rows.push({ kind: 'supply', to: S.port, days: S.plan.seaDays + 1, net: S.ev - trip, profit: S.ev - trip, gain: this.orderGain(x, -SUPPLY.order) * (1 - S.p), run: () => this.supplyGo(x, ship, S) });
      }
      for (const j of boardOf(st, c, here)) {
        const q = jobFor(st, ctx, ship, j), r = q.ok ? this.worth(x, ship, j, q.pay) : null, days = q.ok ? daysTo(q.to) : null;
        if (!r || !days) continue;
        const trip = days * (eco.burnPerDay(T, T.speed, eco.ageYears(st, ship)) * eco.fuelPrice(st, here, ship) + eco.fixedDayCost(T, c.flag, 'active', eco.ageYears(st, ship), ship.crew));
        rows.push({ kind: 'dark', to: q.land || q.to, days, net: r.ev - trip, profit: r.ev - trip, gain: (this.mission(x, here, 'dark') + this.jobGain(x, j)) * (1 - r.p), run: () => {
          if (!x.fuelFor(ship, q.to, T.speed) || !acceptDark(st, ctx, ship.id, j).ok) return false;
          x.note(`affaire noire (${jobKind(j).low}) de ${PORTS[here].name} pour ${PORTS[q.to].name} : ${m(q.pay)}, fouille ${Math.round(r.p * 100)} %`);
          act.depart(st, ctx, ship.id, q.to, T.speed, true);
          return true;
        } });
      }
      // Les contacts : quelques jours d'attente, puis trois fois sur quatre une mission de l'étoile en cours.
      if (!contactsWhy(st, ship)) {
        const L = ladderOf(c, here), [a, b] = contactsDays(c, here), days = (a + b) / 2;
        const kinds = ['favour', ...(L.lv >= 3 && darkCapable(ship) ? ['dark'] : [])], g = Math.max(...kinds.map((k) => this.mission(x, here, k)));
        const job = L.lv >= MAFIA.board && darkCapable(ship) ? 0.45 * 1.6e6 : 60000;
        if (g > 0 || L.lv >= MAFIA.board) rows.push({ kind: 'contacts', to: here, days, net: job - days * eco.fixedDayCost(T, c.flag, 'active', 0, ship.crew), profit: job, gain: g * MAFIA.contacts.found * 0.9, run: () => {
          const r = x.withRng((rng) => startContacts(st, rng, ship));
          if (r.ok) x.note(`contacts activés à ${PORTS[here].name} (★${starAt(c, here)})`);
          return r.ok;
        } });
      }
    }
    // Un colis d'ici, avec le meilleur chargement vers sa destination, ou à vide.
    if (!ship.contraband && !sealedTransponder(ship)) for (const o of st.offers || []) {
      if (o.from !== here || o.deadline <= st.t || grudgeAt(st, c, o.to) || !eco.fitsPort(o.to, ship)) continue;
      const r = this.parcel(x, ship, o);
      if (!r) continue;
      const base = out.find((b) => b.to === o.to && !b.run && st.t + (b.days * 1.1 + 0.5) * D < o.deadline);
      if (!base) continue;
      rows.push({ ...base, kind: 'parcel', net: base.net + r.ev, gain: r.gain + (base.kind === 'empty' ? 0 : base.gain || 0), run: () => {
        if (!acceptOffer(st, ship.id, o.id).ok) return false;
        x.note(`colis discret de ${PORTS[here].name} pour ${PORTS[o.to].name} : ${m(o.pay)}, fouille ${Math.round(r.p * 100)} %`);
        return (base.kind !== 'empty' && x.take(ship, base)) || x.sail(ship, o.to, T.speed);
      } });
    }
    return rows;
  },
  // Ce qui attend ailleurs : une affaire au tableau d'un gang qui le connaît, pas encore visée par un autre de ses navires ;
  // l'enveloppe à bord, attendue avant sa date.
  waiting(x) {
    const day = Math.floor(x.st.t / D);
    if (x._waiting?.day === day) return x._waiting.v;
    const v = {};
    for (const p of darkPorts()) {
      if (starAt(x.c, p) < MAFIA.board || grudgeAt(x.st, x.c, p) || vendettaOf(x.st, x.c, p)) continue;
      const list = boardOf(x.st, x.c, p);
      if (list.length) v[p] = list;
    }
    x._waiting = { day, v };
    return v;
  },
  lure(x, ship, p, days) {
    const { st, c } = x;
    let v = 0;
    const E = ship.envelope;
    if (E && (E.back ? E.from : E.to) === p) v += x.worthOfGain(STEP) + 300000;
    if (darkPort(p) && p !== ship.port && !sealedTransponder(ship) && (st.offers || []).some((q) => q.from === p && q.deadline > st.t + (days + 3) * D)) v += this.owed(x) * 0.4; // un colis y attend, pour la mission due
    if (starAt(c, p) >= SUPPLY.star && p !== ship.port && this.supplyPort(x, ship)?.p === p && !x.ships.some((s) => s.id !== ship.id && darkCapable(s) && (s.port === p || s.voyage?.to === p))) v += (supplyPay(st, x.cid) + x.worthOfGain(this.orderGain(x, -SUPPLY.order))) * 0.5; // les pirates attendent leur livraison
    const list = this.waiting(x)[p];
    if (!list || p === ship.port || sealedTransponder(ship)) return v;
    const fits = list.filter((j) => j.until > st.t + (days + 1) * D && jobLv(j) <= starAt(c, p) && (j.kind === 'sanction' ? sanctionCapable(ship, j.good) : kindCapable(ship, j.kind)));
    const going = x.ships.filter((s) => s.id !== ship.id && s.voyage?.to === p && darkCapable(s)).length;
    if (fits.length <= going) return v;
    const best = Math.max(0, ...fits.map((j) => { const pay = j.kind === 'sanction' ? 1.2e6 : boardPay(st, c, j), r = this.worth(x, ship, j, pay); return r ? r.ev + x.worthOfGain(this.mission(x, p, 'dark') + this.jobGain(x, j)) : 0; }));
    return v + best * 0.65; // un autre peut la prendre avant lui
  },
  // Être vu chez un gang dont il manque des missions : un colis ou des contacts y attendent.
  pull(x, ship, p, o) {
    if (!darkPort(p) || sealedTransponder(ship)) return 0;
    const L = ladderOf(x.c, p), k = L.lv >= MAFIA.contactsFrom ? Math.max(this.mission(x, p, 'favour'), this.mission(x, p, 'dark')) * 0.6 : (x.st.offers || []).some((q) => q.from === p) ? this.mission(x, p, 'parcel') * 0.8 : 0;
    const there = x.ships.filter((s) => s.id !== ship.id && (s.port === p || s.voyage?.to === p)).length;
    return (o && o.kind !== 'empty' ? 0.6 : 1) * k / (1 + there);
  },
  // Services et enveloppe : répondre dès qu'il est à quai.
  shipHook(x, ship) {
    const { st } = x;
    for (const f of [...(x.c.favours || [])].filter((f) => f.shipId === ship.id || f.kind === 'pret')) {
      const yes = f.kind === 'pret' ? x.c.cash >= f.amount + x.floor() * 2 : f.kind === 'planque' ? hideoutOdds(st, ship) < 0.15 : true;
      if (yes && acceptFavour(st, x.cid, f.id).ok) { x.note(`service (${f.kind}) pour ${PORTS[f.port].name}`); if (f.kind === 'planque') return true; } else declineFavour(st, x.cid, f.id);
    }
    return false;
  },
  // Après un contrat : le colis proposé sur le quai, au même calcul.
  afterLoad(x, ship, o) {
    if (ship.contraband || o.kind !== 'contract') return;
    const offer = x.withRng((rng) => proposeParcel(x.st, x.ctx, rng, ship, o.to));
    if (offer && this.parcel(x, ship, offer)) acceptProposal(x.st, ship.id, offer);
  },
  // Une coque qui porte les affaires noires (cargo ou porte-conteneurs à transpondeur libre) est un pas tant qu'il en manque :
  // deux navires capables, puis un de plus par pays encore à gagner.
  hullGain(x, l) {
    const type = l.type, able = SHIP_TYPES[type].holds.some((h) => h === 'divers' || h === 'conteneurs') && !sealedTransponder({ gen: l.gen || 0 });
    if (!able) return 0;
    const have = x.ships.filter((s) => darkCapable(s)).length, want = 2 + DARK_FLAGS.filter((f) => starIn(x.c, f) < 4).length;
    return have < want ? STEP * 3 : 0;
  },
  honoursAhead: () => 1,
});
