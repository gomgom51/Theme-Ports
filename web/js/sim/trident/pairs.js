// Drôles d'associés (Max) : la plus riche avec la plus pauvre, la deuxième avec l'avant-dernière… trois ensemble au milieu si le
// nombre est impair. L'équipe dont les bénéfices battent le plus ceux de l'été d'avant l'emporte, en moyenne de ses compagnies (la
// même barre que la promesse scellée). Associés : l'avantage de port d'attache de l'autre (company.guests, sim/home.js), aucun coup
// du QG stratégique entre eux (warroom.moveWhy), et un contrat à la fois passé à l'autre (acts.js passContract).
import { TRIDENT } from '../../data/trident.js';
import { netWorth } from '../core.js';
import { alive, summerProfit } from './kit.js';
import { summerBar } from './promise.js';

const P = TRIDENT.pairs;
export const PAIRS = {
  id: 'pairs',
  fits: (state) => alive(state).length >= P.least,
  open(state) {
    const by = alive(state).map((c) => ({ id: c.id, w: netWorth(state, c.id) })).sort((a, b) => b.w - a.w || a.id - b.id).map((x) => x.id), teams = [];
    while (by.length > 3) teams.push([by.shift(), by.pop()]);
    if (by.length) teams.push(by); // les deux du milieu, ou les trois
    for (const team of teams) for (const id of team) state.companies[id].guests = team.filter((o) => o !== id).map((o) => state.companies[o].homePort);
    return { teams, bar: Object.fromEntries(alive(state).map((c) => [c.id, summerBar(state, c)])), passed: {} }; // passed : le contrat gardé pour l'associé, par compagnie qui l'a passé
  },
  // Une ligne par équipe : v, le bénéfice de l'été en % de la barre, en moyenne ; each : celui de chacune.
  rows(state, now) {
    const got = (id) => (now.closed ? now.profit[id] ?? 0 : summerProfit(state, state.companies[id]));
    return now.data.teams.map((team) => team.filter((id) => !state.companies[id].bankrupt)).filter((t) => t.length).map((all) => {
      const each = Object.fromEntries(all.map((id) => [id, (got(id) / Math.max(1, now.data.bar[id] || 1)) * 100])), v = all.reduce((a, id) => a + each[id], 0) / all.length;
      return { cid: all.find((id) => state.companies[id].human) ?? all[0], all, each, v, t: null, ok: v > 100 };
    }).sort((a, b) => b.v - a.v);
  },
  close(state, now) {
    for (const c of state.companies) c.guests = [];
    if (now.rows[0]?.ok) now.won = { cid: now.rows[0].cid, all: now.rows[0].all, t: state.t };
  },
};
