// Lecture des parties de run5.mjs (villes de départ) : pour chaque ville, ce que fait sa compagnie (indice 0) dans les
// trois marchés, comparé aux autres villes du même marché (même visée, mêmes concurrents).
// usage : node an5.mjs vic-cities.jsonl [--json sortie.json]
import { readFileSync, writeFileSync } from 'node:fs';
const games = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((g) => !g.error);
const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f1 = (x) => (x == null ? '–' : (Math.round(x * 10) / 10).toFixed(1));
const PATH = { vertueux: 'reputation', conquerant: 'domination', batisseur: 'legend', ombre: 'shadow' };

const rows = games.map((g) => {
  const T = g.test ?? 0, c = g.co[T], lean = g.leanings[T], path = PATH[lean];
  const at = (m) => (c.nw.length > m ? c.nw[m] : c.out ? (c.out.how === 'bankrupt' ? 0 : c.nw[c.nw.length - 1]) : c.nw[c.nw.length - 1]);
  const prog = c.prog[path], best = prog.length ? Math.max(...prog) : 0;
  const endNw = g.end.map((e, i) => ({ i, nw: e.nw ?? -1 })).sort((a, b) => b.nw - a.nw);
  return {
    city: g.city, kind: g.kind || 'aucun', flag: g.flag, size: g.size, seed: g.seed, market: g.market || String(g.seed), lean, path,
    won: !!(g.win && g.win.who === T), winY: g.win && g.win.who === T ? g.win.y : null,
    winner: g.win ? g.win.kind : null, endY: g.endY,
    prog: prog.length ? prog[prog.length - 1] : 0, best,
    nw5: at(60), nw8: at(96), start: c.nw[0], ships: Math.max(...c.ships), out: c.out ? c.out.how : null, outY: c.out ? c.out.y : null,
    rank: endNw.findIndex((e) => e.i === T) + 1, level5: c.ev.find((e) => e[1] === 'level' && e[2] === 5)?.[0] ?? null,
    deeds: c.deeds[c.deeds.length - 1] ?? 0, recs: Math.max(0, ...c.recs),
  };
});
// Rang de chaque ville dans son marché (0 = la plus faible, 1 = la plus forte), sur la valeur à cinq ans et sur l'avancement.
const MK = [...new Set(rows.map((r) => r.market))];
for (const market of MK) {
  const R = rows.filter((r) => r.market === market && r.lean !== 'ombre');
  const pct = (key) => { const s = [...R].sort((a, b) => a[key] - b[key]); s.forEach((r, i) => { r['p_' + key] = R.length > 1 ? i / (R.length - 1) : 0.5; }); };
  pct('nw5'); pct('best');
}
const out = { games: games.length, markets: {}, kinds: {}, cities: {} };
console.log(`${games.length} parties`);
for (const seed of MK) {
  const R = rows.filter((r) => r.market === seed);
  const byLean = {};
  for (const r of R) (byLean[r.lean] ??= []).push(r);
  for (const [lean, a] of Object.entries(byLean)) {
    const w = a.filter((r) => r.won);
    const winners = a.reduce((o, r) => { const k = r.won ? 'elle' : r.winner || 'personne'; o[k] = (o[k] || 0) + 1; return o; }, {});
    console.log(`marché ${seed} · ${lean} : ${a.length} villes ; gagne ${w.length} (médiane ${f1(q(w.map((r) => r.winY), 0.5))} ans, ${f1(q(w.map((r) => r.winY), 0))}–${f1(q(w.map((r) => r.winY), 1))}) ; avancement le plus haut médian ${f1(q(a.map((r) => r.best), 0.5) * 100)} % ; valeur à 5 ans médiane ${f1(q(a.map((r) => r.nw5), 0.5))} M$ (déciles ${f1(q(a.map((r) => r.nw5), 0.1))}–${f1(q(a.map((r) => r.nw5), 0.9))}) ; faillites ${a.filter((r) => r.out === 'bankrupt').length}, rachetées ${a.filter((r) => r.out === 'bought').length} ; issue : ${JSON.stringify(winners)}`);
    out.markets[`${seed}:${lean}`] = { n: a.length, won: w.length, winY: q(w.map((r) => r.winY), 0.5), nw5: q(a.map((r) => r.nw5), 0.5), nw5lo: q(a.map((r) => r.nw5), 0.1), nw5hi: q(a.map((r) => r.nw5), 0.9), best: q(a.map((r) => r.best), 0.5), bankrupt: a.filter((r) => r.out === 'bankrupt').length, bought: a.filter((r) => r.out === 'bought').length, winners };
  }
}
// Par ville.
const cities = [...new Set(rows.map((r) => r.city))];
for (const city of cities) {
  const a = rows.filter((r) => r.city === city).sort((x, y) => MK.indexOf(x.market) - MK.indexOf(y.market));
  const p = a.filter((r) => r.p_nw5 != null).map((r) => r.p_nw5), pb = a.filter((r) => r.p_best != null).map((r) => r.p_best);
  out.cities[city] = { kind: a[0].kind, flag: a[0].flag, size: a[0].size, wins: a.filter((r) => r.won).length, games: a.length, grow: p.length ? p.reduce((x, y) => x + y, 0) / p.length : null, growMin: p.length ? Math.min(...p) : null, growMax: p.length ? Math.max(...p) : null, adv: pb.length ? pb.reduce((x, y) => x + y, 0) / pb.length : null,
    g: a.map((r) => ({ market: r.market, lean: r.lean, won: r.won, winY: r.winY, best: +r.best.toFixed(2), nw5: r.nw5, nw8: r.nw8, endY: r.endY, deeds: r.deeds, recs: r.recs, ships: r.ships, p: r.p_nw5 == null ? null : +r.p_nw5.toFixed(2), out: r.out, outY: r.outY, rank: r.rank, winner: r.winner })) };
}
const full = cities.filter((c) => out.cities[c].games === 3);
const list = full.map((c) => ({ c, ...out.cities[c] })).sort((a, b) => a.grow - b.grow);
const show = (x) => `${x.c} [${x.kind}, taille ${x.size}] victoires ${x.wins}/3, rang moyen de croissance ${Math.round(x.grow * 100)} % (${Math.round(x.growMin * 100)}–${Math.round(x.growMax * 100)}) ; ${x.g.map((g) => `${g.lean.slice(0, 4)} ${g.won ? 'GAGNE ' + f1(g.winY) : g.out ? g.out : Math.round(g.best * 100) + ' %'} ${f1(g.nw5)} M$`).join(' | ')}`;
console.log(`\n${full.length} villes complètes. Les plus faibles :`); for (const x of list.slice(0, 12)) console.log('  ' + show(x));
console.log('Les plus fortes :'); for (const x of list.slice(-10).reverse()) console.log('  ' + show(x));
console.log(`\nvictoires par ville : ${[0, 1, 2, 3].map((n) => `${n} : ${full.filter((c) => out.cities[c].wins === n).length}`).join(' ; ')}`);
console.log('jamais gagné :', full.filter((c) => out.cities[c].wins === 0).join(', '));
console.log('faillite ou rachat :', rows.filter((r) => r.out).map((r) => `${r.city}/${r.lean} ${r.out} ${f1(r.outY)}`).join(' ; '));
// Par avantage de port.
const kinds = [...new Set(rows.map((r) => r.kind))];
console.log('');
for (const k of kinds) {
  const cs = full.filter((c) => out.cities[c].kind === k), a = rows.filter((r) => r.kind === k && full.includes(r.city));
  const per = (lean) => { const x = a.filter((r) => r.lean === lean); return x.length ? `${lean.slice(0, 4)} ${x.filter((r) => r.won).length}/${x.length}` : ''; };
  out.kinds[k] = { cities: cs.length, wins: a.filter((r) => r.won).length, games: a.length, grow: q(cs.map((c) => out.cities[c].grow), 0.5), byLean: Object.fromEntries(['vertueux', 'conquerant', 'batisseur', 'ombre'].map((l) => { const x = a.filter((r) => r.lean === l); return [l, { n: x.length, won: x.filter((r) => r.won).length }]; })) };
  console.log(`avantage ${k} : ${cs.length} villes, victoires ${a.filter((r) => r.won).length}/${a.length} (${['vertueux', 'conquerant', 'batisseur', 'ombre'].map(per).filter(Boolean).join(', ')}), rang de croissance médian ${Math.round((q(cs.map((c) => out.cities[c].grow), 0.5) ?? 0) * 100)} %`);
}
// Par taille de port et par pavillon sous embargo.
for (const s of [1, 2, 3, 4, 5]) { const cs = full.filter((c) => out.cities[c].size === s); if (cs.length) console.log(`taille ${s} : ${cs.length} villes, victoires ${cs.reduce((x, c) => x + out.cities[c].wins, 0)}/${cs.length * 3}, rang de croissance médian ${Math.round(q(cs.map((c) => out.cities[c].grow), 0.5) * 100)} %`); }
const j = process.argv.indexOf('--json');
if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(out));
