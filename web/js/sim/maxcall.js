// L'appel à Max Mako avant d'acheter une cargaison (choix du propriétaire 2026-12-31 : « buy a goods trader advice that would be
// able to estimate the trend at arrival », « having an option to get a clearer picture could be good », et le trader du jeu, c'est
// Max). Les vieux briscards sentent la tendance (le retour du cours vers la normale, sim/trade.js sellTrend) ; Max, lui, connaît les
// jours qui viennent : ce que le marché mondial va faire de ce cours, à sa propre erreur près. Il ne voit pas venir un événement du
// monde (une guerre, une sécheresse) : celui-là change encore tout.
// Comment il les connaît : les tirages quotidiens du cours mondial de cette marchandise sont faits d'avance (market.ahead, lus par
// economy.js dailyMarketUpdate), et il les lit. Ce qu'il annonce est donc vrai, pas un tirage à part.
// Sa fourchette est `clear` fois celle d'un joueur sans lui (priceSwing, un écart type : deux voyages sur trois finissent dedans) ;
// ce qui reste : le cours propre au port d'arrivée, et l'erreur de Max (la même pour une compagnie et une marchandise pendant `keep`
// jours, pour qu'un deuxième appel ne la corrige pas). Il prend `fee` de ce qui est en jeu (le ± en argent de la vente), au moins
// `min` : il ne vaut la peine que sur une affaire risquée. Le même prix quel que soit votre conseiller (les conseillers ne donnent
// aucun avantage, docs/mechanics/15). Les rivaux ne l'appellent pas : ils comptent le risque dans leur marge (sim/ai.js).
import { GOODS } from '../data/goods.js';
import { clamp } from './util.js';
import { book } from './core.js';
import { money } from './format.js';
import * as eco from './economy.js';
import { priceSwing } from './trade.js';

// clear : sa fourchette, en part de celle d'un joueur sans lui ; fee : sa part de ce qui est en jeu ; min : son prix le plus bas ;
// keep : les jours où son erreur reste la même pour une compagnie et une marchandise.
export const MAX_CALL = { clear: 0.5, fee: 0.1, min: 10000, keep: 30 };
const D = 24;
const OIL = new Set(['brut', 'raffines']);

// Les tirages qu'il faut pour lire `n` jours d'une marchandise (le brut et le raffiné partagent un choc pétrolier, 'oil').
function foresee(state, rng, g, n) {
  const ahead = (state.market.ahead ??= {});
  for (const k of OIL.has(g) ? ['oil', g] : [g]) {
    const list = (ahead[k] ??= []);
    while (list.length < n) list.push(rng.normal());
  }
}
// Le cours mondial dans `n` jours si aucun événement ne s'en mêle : le même pas que dailyMarketUpdate, avec les tirages d'avance
// et l'instabilité déjà annoncée (sa date de fin est connue).
function seenWorld(state, g, n) {
  const G = GOODS[g], a = state.market.ahead, s = eco.shakenOf(state, g);
  let x = Math.log(state.market.world[g]);
  for (let i = 0; i < n; i++) {
    const z = OIL.has(g) ? 0.8 * a.oil[i] + 0.6 * a[g][i] : a[g][i];
    const v = G.vol * (s && state.t + (i + 1) * D < s.until ? eco.SHAKEN.k : 1);
    x = Math.log(clamp(Math.exp(x - x / 180 + v * z - (v * v - G.vol * G.vol) / 2), 0.45, 2.6));
  }
  return Math.exp(x);
}

// Son prix pour une vente : `value`, la part de la vente au cours (sans appel d'offres ni prix fixe), qui bougerait d'environ ±priceSwing.
export const callFee = (state, g, days, value) => Math.max(MAX_CALL.min, Math.round((MAX_CALL.fee * value * priceSwing(state, g, days)) / 1000) * 1000);

// L'appel déjà payé aujourd'hui pour cette affaire (même compagnie, marchandise, port de départ et d'arrivée), ou null.
const dayOf = (state) => Math.floor(state.t / D);
export const maxCallFor = (state, cid, g, from, to) =>
  (state.maxCalls?.list || []).find((c) => c.cid === cid && c.g === g && c.from === from && c.to === to && c.day === dayOf(state)) || null;

// Appeler Max : son estimation du cours de vente à `to` dans `days` jours, en écart au cours d'aujourd'hui (est : ln du rapport) et sa
// fourchette (band : un écart type, en part du prix). from : le port où l'on achète.
export function ringMax(state, rng, cid, g, from, to, days, value) {
  const company = state.companies[cid], fee = callFee(state, g, days, value);
  const known = maxCallFor(state, cid, g, from, to);
  if (known) return { ok: true, call: known, fee: 0 };
  if (company.cash < fee) return { ok: false, msg: `Il faut ${money(fee)} en caisse.` };
  const n = Math.max(1, Math.round(days)), sd = priceSwing(state, g, days), G = GOODS[g];
  foresee(state, rng, g, n);
  const calls = (state.maxCalls ??= { list: [], errs: {} });
  const key = `${cid}:${g}`, err = calls.errs[key]?.until > state.t ? calls.errs[key] : (calls.errs[key] = { z: rng.normal(), until: state.t + MAX_CALL.keep * D });
  // Ce qu'il ne lit pas : le cours propre au port d'arrivée (son hasard, comme dans priceSwing) ; son erreur comble le reste.
  const local = G.vol * Math.sqrt(3.7 * (1 - Math.exp(-days / 10))), band = MAX_CALL.clear * sd;
  const errSd = Math.sqrt(Math.max(0, band * band - local * local));
  const world0 = state.market.world[g], expected = Math.exp(Math.log(world0) * Math.exp(-days / 180));
  const drift = eco.quoteTradeAt(state, to, g, 1, 'sell', days).avg / eco.quoteTrade(state, to, g, 1, 'sell').avg;
  const est = Math.log(drift) + Math.log(seenWorld(state, g, n) / expected) + err.z * errSd;
  book(state, company, -fee, 'divers');
  const call = { cid, g, from, to, day: dayOf(state), est, band, n: (calls.made = (calls.made || 0) + 1) };
  calls.list = [...calls.list.filter((c) => c.day === dayOf(state)), call];
  return { ok: true, call, fee };
}

// Les tirages d'avance déjà joués s'en vont un par un (economy.js) ; les erreurs de Max passées aussi.
export function forgetCalls(state) {
  const calls = state.maxCalls;
  if (!calls) return;
  calls.list = calls.list.filter((c) => c.day === dayOf(state));
  for (const [k, e] of Object.entries(calls.errs)) if (!(e.until > state.t)) delete calls.errs[k];
}
