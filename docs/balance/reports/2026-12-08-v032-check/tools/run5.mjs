// Bilan des villes de départ (2026-12-08, v0.032) : chaque port d'attache non saisonnier joue trois parties de victoire
// (14 ans, arrêtées à la première victoire) dans trois marchés tirés des 32 parties de référence (run4.mjs), là où la visée
// testée gagne avec un port ordinaire : la ville testée remplace le port d'attache du vainqueur de référence, les trois
// autres compagnies gardent leur port et leur visée. Marchés : graine 1 (réputation à 8,5 ans depuis Le Pirée, conquérant
// faible), graine 23 (réputation à 8,8 ans depuis Rotterdam, conquérant fort), graine 2 (seul maître à 8,7 ans depuis
// Singapour) ; pour les quatre ports de l'ombre, la graine 17 (flotte fantôme à 11,0 ans depuis Singapour) remplace la 23.
// Si la ville testée est le port d'un concurrent, celui-ci prend le port laissé libre. Même relevé mensuel que run4.mjs ;
// la compagnie testée est à l'indice `test`. Avec la ville d'origine, la partie rejoue la référence à l'identique.
// usage : node run5.mjs --game <dossier du jeu> --tag cities [--jobs 4] [--years 14] [--only port1,port2]
//         node run5.mjs --one '<json spec>'
import { fork } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ADVISOR = { conquerant: 'zafir', vertueux: 'grace', batisseur: 'leo', ombre: 'viktor' };

async function playOne(spec) {
  const W = pathToFileURL(resolve(spec.game, 'web/js') + '/').href;
  const { makeContext } = await import(W + 'sim/context.js');
  const { newGame, tick } = await import(W + 'sim/game.js');
  const { netWorth, shipsOf, bookTotal } = await import(W + 'sim/core.js');
  const { VICTORY_KINDS, victoryProgress } = await import(W + 'sim/victory.js');
  const { deedCount, recordsHeld } = await import(W + 'sim/honours.js');
  const { advisorRoute, newAdvisor } = await import(W + 'sim/advisors.js');
  const { SHIP_TYPES } = await import(W + 'data/ships.js');
  const ctx = makeContext();
  const Y = 365 * 24, years = spec.years || 14;
  const homes = spec.homes || ['rotterdam', 'singapour', 'houston', 'piree'];
  const st = newGame({ seed: spec.seed, duration: 0, difficulty: 'normal', companies: homes.map((h, i) => ({ name: h, human: false, homePort: h, ...(spec.leanings ? { leaning: spec.leanings[i] } : {}) })) }, ctx);
  const yr = (t) => +(t / Y).toFixed(3);
  const M = (v) => Math.round(v / 1e5) / 10;
  const lean = (c) => c.ai?.leaning || '?';
  // L'étape de « La route » où en serait la compagnie avec ce conseiller (sans rien changer à la partie).
  const stageOf = (c, id) => {
    const had = c.advisor;
    if (!had) c.advisor = newAdvisor(false);
    let r = null;
    try { const R = advisorRoute(st, c, id); r = { at: R.at, n: R.stages.length, keys: R.stages.map((s) => s.key) }; } catch (e) { r = { at: -1, n: 0, keys: [], err: String(e.message || e).slice(0, 80) }; }
    if (!had) delete c.advisor;
    return r;
  };
  const trips = (c) => shipsOf(st, c.id).reduce((x, s) => x + (s.st?.n || 0), 0) + (c.pastShips || []).reduce((x, p) => x + (p.n || 0), 0);
  const co = st.companies.map((c) => ({
    id: c.id, home: c.homePort, lean: lean(c), style: c.ai?.style || null,
    nw: [], ships: [], level: [], cash: [], result: [], trips: [], ports: [], deeds: [], recs: [], prog: Object.fromEntries(VICTORY_KINDS.map((k) => [k, []])),
    max: [], own: [], keys: null, ev: [], out: null, black: null, _recs: new Set(), _top: 0, _lvl: c.level ?? 0, _deeds: new Set(),
  }));
  for (let m = 0; m < years * 12 && !st.over; m++) {
    tick(st, ctx, 730);
    const t = yr(st.t);
    for (const c of st.companies) {
      const R = co[c.id];
      if (c.bankrupt) { if (!R.out) { R.out = { y: yr(c.absorbed ? c.absorbed.t : st.t), how: c.absorbed ? 'bought' : 'bankrupt', by: c.absorbed ? lean(st.companies[c.absorbed.by]) : null }; R.ev.push([R.out.y, 'out', R.out.how]); } continue; }
      const n = shipsOf(st, c.id).length;
      R.nw.push(M(netWorth(st, c.id))); R.ships.push(n); R.level.push(c.level ?? 0); R.cash.push(M(c.cash - c.debt)); R.result.push(M(bookTotal(c.lastMonth)));
      R.trips.push(trips(c)); R.ports.push((c.portsServed || []).length); R.deeds.push(deedCount(c));
      const held = recordsHeld(st, c.id); R.recs.push(held.length);
      for (const k of VICTORY_KINDS) R.prog[k].push(+victoryProgress(st, c, k).frac.toFixed(3));
      // Événements : ce qu'un joueur vivrait comme un objectif atteint.
      if (n > R._top) { for (let i = R._top + 1; i <= n; i++) R.ev.push([t, 'ship', i]); R._top = n; }
      if ((c.level ?? 0) > R._lvl) { for (let i = R._lvl + 1; i <= (c.level ?? 0); i++) R.ev.push([t, 'level', i + 1]); R._lvl = c.level ?? 0; }
      for (const [id, when] of Object.entries(c.hon?.deeds || {})) if (when != null && !R._deeds.has(id)) { R._deeds.add(id); R.ev.push([typeof when === 'number' ? yr(when) : t, 'deed', id]); }
      for (const id of held) if (!R._recs.has(id)) { R._recs.add(id); R.ev.push([t, 'record', id]); }
      for (const id of [...R._recs]) if (!held.includes(id)) { R._recs.delete(id); R.ev.push([t, 'recordLost', id]); }
      if (R.black == null && c.blacklisted) { R.black = t; R.ev.push([t, 'blacklist', 0]); }
      const a = stageOf(c, 'max'), b = ADVISOR[lean(c)] ? stageOf(c, ADVISOR[lean(c)]) : null;
      R.max.push(a.at); R.own.push(b ? b.at : -1);
      if (!R.keys) R.keys = { max: a.keys, own: b ? b.keys : [], err: a.err || b?.err || null };
    }
  }
  const win = st.over?.kind ? { kind: st.over.kind, y: yr(st.over.t), leaning: lean(st.companies[st.over.winner]), who: st.over.winner } : null;
  const end = st.companies.map((c) => ({ lean: lean(c), home: c.homePort, nw: c.bankrupt ? null : M(netWorth(st, c.id)), ships: shipsOf(st, c.id).length, dwt: Math.round(shipsOf(st, c.id).reduce((x, s) => x + SHIP_TYPES[s.type].dwt, 0) / 1000),
    level: c.level ?? 0, deeds: deedCount(c), records: recordsHeld(st, c.id), trust: Math.round(c.confidence ?? 0), virtue: Math.round(c.virtue ?? 0), infamy: Math.round(c.infamy || 0),
    fleet: Object.entries(shipsOf(st, c.id).reduce((o, s) => { const f = SHIP_TYPES[s.type].holds[0]; o[f] = (o[f] || 0) + 1; return o; }, {})), book: Object.fromEntries(Object.entries(c.total || {}).map(([k, v]) => [k, M(v)])) }));
  for (const R of co) { delete R._recs; delete R._top; delete R._lvl; delete R._deeds; }
  return { ...spec, win, endY: yr(st.t), co, end };
}

if (process.argv.includes('--one')) {
  const r = await playOne(JSON.parse(arg('--one')));
  process.stdout.write(JSON.stringify(r) + '\n');
} else {
  const jobs = Number(arg('--jobs', 4)), game = resolve(arg('--game', 'game')), tag = arg('--tag', 'cities');
  const out = arg('--out', new URL(`./vic-${tag}.jsonl`, import.meta.url).pathname);
  const { PORTS } = await import(pathToFileURL(resolve(game, 'web/js/data/ports.js')).href);
  const { portKind } = await import(pathToFileURL(resolve(game, 'web/js/sim/home.js')).href);
  const only = arg('--only', null)?.split(',');
  const cities = Object.keys(PORTS).filter((p) => !PORTS[p].ice).filter((p) => !only || only.includes(p));
  const MARKETS = {
    rep1: { seed: 1, homes: ['rotterdam', 'singapour', 'houston', 'piree'], leanings: ['conquerant', 'ombre', 'batisseur', 'vertueux'], test: 3 },
    rep2: { seed: 23, homes: ['rotterdam', 'singapour', 'houston', 'piree'], leanings: ['vertueux', 'batisseur', 'conquerant', 'ombre'], test: 0 },
    dom: { seed: 2, homes: ['rotterdam', 'singapour', 'houston', 'piree'], leanings: ['ombre', 'conquerant', 'vertueux', 'batisseur'], test: 1 },
    shadow: { seed: 17, homes: ['rotterdam', 'singapour', 'houston', 'piree'], leanings: ['batisseur', 'ombre', 'conquerant', 'vertueux'], test: 1 },
  };
  const list = [];
  for (const city of cities) {
    const kind = portKind(city);
    for (const market of ['rep1', 'dom', kind === 'ombre' ? 'shadow' : 'rep2']) {
      const M = MARKETS[market], homes = [...M.homes], free = homes[M.test], at = homes.indexOf(city);
      if (at >= 0 && at !== M.test) homes[at] = free;
      homes[M.test] = city;
      list.push({ game, tag, market, seed: M.seed, years: Number(arg('--years', 14)), city, kind, flag: PORTS[city].flag, size: PORTS[city].size, homes, leanings: M.leanings, test: M.test });
    }
  }
  if (process.argv.includes('--list')) { console.log(list.length, cities.length, JSON.stringify(list.slice(0, 3))); process.exit(0); }
  writeFileSync(out, '');
  const self = fileURLToPath(import.meta.url);
  let next = 0, done = 0;
  const t0 = Date.now();
  await new Promise((res) => {
    const run = () => {
      if (next >= list.length) { if (done === list.length) res(); return; }
      const spec = list[next++];
      let buf = '';
      const child = fork(self, ['--one', JSON.stringify(spec)], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
      child.stdout.on('data', (d) => { buf += d; });
      child.on('exit', (code) => {
        done++;
        if (code === 0 && buf.trim()) appendFileSync(out, buf.trim().split('\n').pop() + '\n');
        else appendFileSync(out, JSON.stringify({ ...spec, error: code }) + '\n');
        console.log(`${done}/${list.length} ${tag} ${spec.city} ${spec.market} (${Math.round((Date.now() - t0) / 1000)} s)`);
        if (done === list.length) res(); else run();
      });
    };
    for (let i = 0; i < jobs; i++) run();
  });
}
