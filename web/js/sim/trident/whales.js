// La route des baleines (Grace) : cinq groupes suivent chacun un courant de la carte, 30 à 60 milles par jour, et font demi-tour au
// bout. Chaque compagnie inscrit deux navires (enter.js). Un navire inscrit qui passe à moins de 100 milles d'un groupe : une
// observation, une par navire, par groupe et par semaine. Chaque lundi, tout le monde sait où chaque groupe vient d'être vu. On peut
// faire passer un navire par un point de la mer (sim/waypoints.js), lentement : c'est là que se joue le pari.
import { TRIDENT } from '../../data/trident.js';
import { CURRENTS } from '../../data/currents.js';
import { haversineNm } from '../routing.js';
import { dateOf } from '../util.js';
import { alive, byCount, draw } from './kit.js';
import { axisOf, onAxis } from './drift.js';
import { enteredIds } from './enter.js';

const H = TRIDENT.whales, D = 24;
export const PODS = [['bleues', 'Les baleines bleues'], ['bosses', 'Les baleines à bosse'], ['grises', 'Les baleines grises'], ['cachalots', 'Les cachalots'], ['orques', 'Les orques']];
export const podName = (id) => PODS.find((p) => p[0] === id)[1];
const long = (id) => axisOf(id).at(-1).nm;
// Des courants assez longs, là où passent des navires : ni l'océan Austral, ni les hautes latitudes.
const ROADS = CURRENTS.filter((c) => c.months !== 'winter' && c.id !== 'west_wind' && long(c.id) >= H.road && axisOf(c.id).every((p) => Math.abs(p.lat) <= 62)).map((c) => c.id);
const place = (p) => { const a = onAxis(p.road, p.nm, p.side); return { lon: a.lon, lat: a.lat }; };
const MONDAY = 3 * D; // le premier lundi de la partie (le 4 janvier 2027)
const week = (t) => Math.floor((t - MONDAY) / (7 * D)); // une semaine va d'un lundi à l'autre

export const WHALES = {
  id: 'whales',
  open(state, year) {
    const roads = ROADS.map((id) => ({ id, r: draw(state, year, 'courant', id) })).sort((a, b) => a.r - b.r).map((x) => x.id), pods = [];
    for (const road of roads) {
      if (pods.length >= H.pods) break;
      const id = PODS[pods.length][0], p = { id, road, nm: Math.round((0.1 + 0.6 * draw(state, year, 'depart', id)) * long(road)), side: Math.round((draw(state, year, 'cote', id) * 1.2 - 0.6) * 100) / 100, dir: 1, pace: 45 };
      Object.assign(p, place(p));
      if (pods.some((o) => haversineNm(o.lon, o.lat, p.lon, p.lat) < H.apart)) continue;
      p.seen = { lon: p.lon, lat: p.lat, t: state.t, dir: 1 };
      pods.push(p);
    }
    return { pods, ship: {}, seen: {} }; // ship : les navires inscrits ; seen : { cid: { n, t, last: { 'navire:groupe': t } } }
  },
  daily(state, now) {
    const monday = dateOf(state.t).getUTCDay() === 1, X = now.data;
    for (const p of X.pods) {
      if (monday || p.pace == null) p.pace = Math.round(H.slow + (H.fast - H.slow) * draw(state, now.year, 'allure', p.id, week(state.t)));
      p.nm += p.pace * p.dir;
      if (p.nm >= long(p.road)) { p.nm = long(p.road); p.dir = -1; } else if (p.nm <= 0) { p.nm = 0; p.dir = 1; }
      Object.assign(p, place(p));
      if (monday) p.seen = { lon: p.lon, lat: p.lat, t: state.t, dir: p.dir };
    }
    return monday ? [{ k: 'pods', quiet: true, text: 'Les baleines ont été revues : leurs positions sont à jour sur la carte.' }] : null;
  },
  // Toutes les heures, un navire inscrit en mer (game.js) : un groupe tout près ?
  hour(state, now, ship, at) {
    const X = now.data, c = ship.owner;
    if (!enteredIds(now, c).includes(ship.id)) return null;
    const p = X.pods.find((o) => haversineNm(o.lon, o.lat, at.lon, at.lat) <= H.near && !spotted(state, now, ship, o.id));
    if (!p) return null;
    const S = (X.seen[c] ??= { n: 0, t: null, last: {} });
    S.n += 1; S.t = state.t; S.last[`${ship.id}:${p.id}`] = state.t;
    if (ship.voyage?.spots) for (const s of ship.voyage.spots) if (s.k === 'whales') s.met = true;
    const who = podName(p.id).replace(/^Les/, 'les');
    return { k: 'whales', text: S.n > 1 ? `Le ${ship.name} a vu ${who} : ${S.n} observations pour vous.` : `Le ${ship.name} a vu ${who} : 1 observation pour vous.`, good: true };
  },
  // Le point choisi est passé sans rien voir.
  passed(state, now, ship, spot) {
    if (spot.met) return null;
    const near = now.data.pods.map((p) => ({ p, nm: haversineNm(p.lon, p.lat, spot.lon, spot.lat) })).sort((a, b) => a.nm - b.nm)[0];
    if (near.nm <= H.near) return null;
    return { k: 'noWhales', text: `Le ${ship.name} n'a rien vu : la mer était vide.`, warn: true };
  },
  rows: (state, now) => byCount(alive(state).filter((c) => enteredIds(now, c.id).length).map((c) => ({ cid: c.id, v: now.data.seen[c.id]?.n || 0, t: now.data.seen[c.id]?.t ?? null, ok: !!now.data.seen[c.id]?.n }))),
};
// Ce navire a-t-il déjà vu ce groupe cette semaine (depuis lundi) ?
export const spotted = (state, now, ship, pod) => { const t = now.data.seen[ship.owner]?.last[`${ship.id}:${pod}`]; return t != null && week(t) === week(state.t); };
// Où le groupe devrait être dans tant de jours, à son allure moyenne : ce que la carte laisse deviner (le lundi, et le courant).
export function podGuess(state, p, days) {
  const nm0 = nearestOn(p.road, p.seen), run = ((H.slow + H.fast) / 2) * ((state.t - p.seen.t) / D + days), end = long(p.road);
  let nm = nm0 + run * p.seen.dir;
  if (nm > end) nm = 2 * end - nm;
  if (nm < 0) nm = -nm;
  const a = onAxis(p.road, Math.max(0, Math.min(end, nm)), 0);
  return { lon: a.lon, lat: a.lat };
}
const nearestOn = (road, at) => axisOf(road).reduce((b, q) => { const d = haversineNm(q.lon, q.lat, at.lon, at.lat); return d < b.d ? { d, nm: q.nm } : b; }, { d: Infinity, nm: 0 }).nm;
// Vers où ce groupe allait quand on l'a vu : { ux, uy } (est, nord).
export function podWay(p) { const a = onAxis(p.road, nearestOn(p.road, p.seen), 0); return { ux: a.ux * p.seen.dir, uy: a.uy * p.seen.dir }; }
