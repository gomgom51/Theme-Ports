// Lecture des parties de run4.mjs : victoires, puis le calendrier des objectifs atteints (les temps morts).
// usage : node an4.mjs vic-v032.jsonl [--json sortie.json]
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const games = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((g) => !g.error);
const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f1 = (x) => (x == null ? '–' : (Math.round(x * 10) / 10).toFixed(1));
const out = {};

// ---------- Victoires ----------
const wins = games.filter((g) => g.win);
console.log(`${games.length} parties, ${wins.length} gagnées ; première victoire médiane ${f1(q(wins.map((g) => g.win.y), 0.5))} ans (quartiles ${f1(q(wins.map((g) => g.win.y), 0.25))}–${f1(q(wins.map((g) => g.win.y), 0.75))}) ; avant 8 ans : ${wins.filter((g) => g.win.y < 8).length}, 8–10 : ${wins.filter((g) => g.win.y >= 8 && g.win.y <= 10).length}, après 10 : ${wins.filter((g) => g.win.y > 10).length}`);
const kinds = ['domination', 'reputation', 'legend', 'shadow'];
out.vic = { games: games.length, won: wins.length, median: q(wins.map((g) => g.win.y), 0.5), by: {} };
for (const k of kinds) {
  const w = wins.filter((g) => g.win.kind === k);
  out.vic.by[k] = { n: w.length, median: q(w.map((g) => g.win.y), 0.5), min: q(w.map((g) => g.win.y), 0), max: q(w.map((g) => g.win.y), 1), leanings: w.reduce((o, g) => { o[g.win.leaning] = (o[g.win.leaning] || 0) + 1; return o; }, {}) };
  console.log(`  ${k} : ${w.length} (médiane ${f1(out.vic.by[k].median)} ans, ${f1(out.vic.by[k].min)}–${f1(out.vic.by[k].max)}) par ${JSON.stringify(out.vic.by[k].leanings)}`);
}
out.vic.years = wins.map((g) => ({ y: g.win.y, kind: g.win.kind, seed: g.seed }));
// Sorties : faillites et rachats.
const outs = games.flatMap((g) => g.co.filter((c) => c.out).map((c) => ({ seed: g.seed, lean: c.lean, ...c.out })));
console.log(`sorties : ${outs.filter((o) => o.how === 'bankrupt').length} faillites (${outs.filter((o) => o.how === 'bankrupt').map((o) => `${o.lean} ${f1(o.y)}`).join(', ')}), ${outs.filter((o) => o.how === 'bought').length} rachats`);
out.outs = outs;
// Le plus avancé sur chaque chemin dans les parties sans vainqueur, et à la fin de chaque partie.
for (const k of kinds) {
  const best = games.map((g) => Math.max(...g.co.map((c) => (c.prog[k].length ? c.prog[k][c.prog[k].length - 1] : 0))));
  console.log(`  avancement final le meilleur sur ${k} : médiane ${f1(q(best, 0.5) * 100)} %, ≥ 90 % dans ${best.filter((b) => b >= 0.9).length} parties`);
}

// ---------- Objectifs atteints ----------
// Un « objectif atteint » : un navire de plus (nouveau maximum), un niveau du bureau, un haut fait, un record pris,
// l'entrée sur la liste noire, une étape de « La route » franchie (celle du chemin de la compagnie).
const GOAL = ['ship', 'level', 'deed', 'record', 'stage', 'blacklist'];
const cos = [];
for (const g of games) for (const c of g.co) {
  const months = c.nw.length; if (months < 12) continue;
  const ev = c.ev.filter((e) => e[1] !== 'recordLost' && e[1] !== 'out').map((e) => ({ t: e[0], kind: e[1], what: e[2] }));
  // Étapes de La route (chemin de la compagnie) : la première fois que l'indice dépasse son maximum.
  let top = 0;
  c.own.forEach((at, m) => { if (at > top) { for (let i = top + 1; i <= at; i++) ev.push({ t: (m + 1) / 12, kind: 'stage', what: c.keys.own[i - 1] }); top = at; } });
  let topMax = 0; const maxStages = [];
  c.max.forEach((at, m) => { if (at > topMax) { for (let i = topMax + 1; i <= at; i++) maxStages.push({ t: (m + 1) / 12, what: c.keys.max[i - 1] }); topMax = at; } });
  ev.sort((a, b) => a.t - b.t);
  cos.push({ seed: g.seed, lean: c.lean, home: c.home, months, end: months / 12, won: g.win && g.win.who === c.id ? g.win.kind : null, ev, maxStages, c });
}
console.log(`\n${cos.length} compagnies suivies`);
// 1. Objectifs par année de jeu et par sorte (moyenne par compagnie encore en jeu cette année-là).
const maxY = 14;
const perYear = [];
for (let y = 0; y < maxY; y++) {
  const alive = cos.filter((x) => x.end >= y + 0.5);
  if (alive.length < 8) break;
  const row = { y: y + 1, alive: alive.length };
  for (const k of GOAL) row[k] = alive.reduce((s, x) => s + x.ev.filter((e) => e.kind === k && e.t > y && e.t <= y + 1).length, 0) / alive.length;
  row.total = GOAL.reduce((s, k) => s + row[k], 0);
  // sans les navires : ce qui reste quand acheter un navire de plus n'est plus un objectif
  row.noShip = row.total - row.ship;
  row.none = alive.filter((x) => !x.ev.some((e) => e.t > y && e.t <= y + 1)).length / alive.length; // part des compagnies sans aucun objectif atteint dans l'année
  row.noneNoShip = alive.filter((x) => !x.ev.some((e) => e.kind !== 'ship' && e.t > y && e.t <= y + 1)).length / alive.length;
  perYear.push(row);
}
console.log('année | en jeu | navires | niveaux | hauts faits | records | étapes | liste noire | total | sans objectif (tous) | sans objectif (hors navires)');
for (const r of perYear) console.log(`${r.y} | ${r.alive} | ${f1(r.ship)} | ${f1(r.level)} | ${f1(r.deed)} | ${f1(r.record)} | ${f1(r.stage)} | ${f1(r.blacklist)} | ${f1(r.total)} | ${Math.round(r.none * 100)} % | ${Math.round(r.noneNoShip * 100)} %`);
out.perYear = perYear;
// 2. Les temps morts : le plus long intervalle sans objectif atteint, par compagnie, et quand il tombe.
const gapsOf = (x, filter = () => true) => {
  const ts = [0, ...x.ev.filter(filter).map((e) => e.t), x.end];
  const gaps = [];
  for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > 0) gaps.push({ from: ts[i - 1], to: ts[i], len: ts[i] - ts[i - 1] });
  return gaps;
};
const longest = cos.map((x) => { const g = gapsOf(x).sort((a, b) => b.len - a.len)[0]; return { ...g, lean: x.lean, won: x.won, end: x.end }; });
console.log(`\nplus long temps mort par compagnie : médiane ${f1(q(longest.map((g) => g.len), 0.5))} ans (quartiles ${f1(q(longest.map((g) => g.len), 0.25))}–${f1(q(longest.map((g) => g.len), 0.75))}), il commence à l'année médiane ${f1(q(longest.map((g) => g.from), 0.5))}`);
const longestNS = cos.map((x) => { const g = gapsOf(x, (e) => e.kind !== 'ship').sort((a, b) => b.len - a.len)[0]; return { ...g, lean: x.lean, end: x.end }; });
console.log(`hors navires : médiane ${f1(q(longestNS.map((g) => g.len), 0.5))} ans (quartiles ${f1(q(longestNS.map((g) => g.len), 0.25))}–${f1(q(longestNS.map((g) => g.len), 0.75))}), commence à l'année ${f1(q(longestNS.map((g) => g.from), 0.5))}`);
// Part du temps de jeu passée dans un temps mort d'au moins 12 mois, par tempérament.
const leans = ['conquerant', 'vertueux', 'batisseur', 'ombre'];
out.byLean = {};
for (const L of leans) {
  const xs = cos.filter((x) => x.lean === L);
  const share = (min, filter) => xs.reduce((s, x) => s + gapsOf(x, filter).filter((g) => g.len >= min).reduce((a, g) => a + g.len, 0), 0) / xs.reduce((s, x) => s + x.end, 0);
  const lg = xs.map((x) => gapsOf(x).sort((a, b) => b.len - a.len)[0]);
  out.byLean[L] = { n: xs.length, dead12: share(1), dead24: share(2), dead12NoShip: share(1, (e) => e.kind !== 'ship'), longest: q(lg.map((g) => g.len), 0.5), longestFrom: q(lg.map((g) => g.from), 0.5), goalsPerYear: xs.reduce((s, x) => s + x.ev.length, 0) / xs.reduce((s, x) => s + x.end, 0) };
  console.log(`${L} (${xs.length}) : ${f1(out.byLean[L].goalsPerYear)} objectifs par an ; temps de jeu dans un temps mort ≥ 12 mois : ${Math.round(out.byLean[L].dead12 * 100)} % (≥ 24 mois : ${Math.round(out.byLean[L].dead24 * 100)} %) ; hors navires : ${Math.round(out.byLean[L].dead12NoShip * 100)} % ; plus long temps mort médian ${f1(out.byLean[L].longest)} ans, à partir de l'année ${f1(out.byLean[L].longestFrom)}`);
}
// Temps morts par année : part des compagnies en jeu qui sont, à la mi-année, dans un intervalle ≥ 12 mois sans objectif.
const deadByYear = [];
for (let y = 0; y < maxY; y++) {
  const alive = cos.filter((x) => x.end >= y + 0.5);
  if (alive.length < 8) break;
  const inGap = (x, filter) => gapsOf(x, filter).some((g) => g.len >= 1 && g.from <= y + 0.5 && g.to >= y + 0.5);
  deadByYear.push({ y: y + 1, all: alive.filter((x) => inGap(x)).length / alive.length, noShip: alive.filter((x) => inGap(x, (e) => e.kind !== 'ship')).length / alive.length,
    byLean: Object.fromEntries(leans.map((L) => { const a = alive.filter((x) => x.lean === L); return [L, a.length ? a.filter((x) => inGap(x)).length / a.length : null]; })) });
}
console.log('\nannée : part des compagnies dans un temps mort ≥ 12 mois (tous objectifs | hors navires | conquérant, vertueux, bâtisseur, ombre)');
for (const r of deadByYear) console.log(`${r.y} : ${Math.round(r.all * 100)} % | ${Math.round(r.noShip * 100)} % | ${leans.map((L) => (r.byLean[L] == null ? '–' : Math.round(r.byLean[L] * 100) + ' %')).join(', ')}`);
out.deadByYear = deadByYear;

// 3. Les niveaux du bureau et les navires : quand.
const levelAt = (n) => cos.map((x) => x.ev.find((e) => e.kind === 'level' && e.what === n)?.t).filter((t) => t != null);
console.log('\nniveaux :', [2, 3, 4, 5].map((n) => `niveau ${n} : ${levelAt(n).length}/${cos.length} à ${f1(q(levelAt(n), 0.5))} ans`).join(' ; '));
out.levels = [2, 3, 4, 5].map((n) => ({ level: n, reached: levelAt(n).length, of: cos.length, median: q(levelAt(n), 0.5), q1: q(levelAt(n), 0.25), q3: q(levelAt(n), 0.75) }));
const shipAt = (n) => cos.map((x) => x.ev.find((e) => e.kind === 'ship' && e.what === n)?.t).filter((t) => t != null);
console.log('navires :', [3, 5, 8, 12, 16, 20].map((n) => `${n}e : ${shipAt(n).length}/${cos.length} à ${f1(q(shipAt(n), 0.5))} ans`).join(' ; '));
out.ships = [2, 3, 5, 8, 12, 16, 20].map((n) => ({ n, reached: shipAt(n).length, median: q(shipAt(n), 0.5) }));
// Flotte et décisions par mois (voyages) au fil des ans.
const fleetByYear = [];
for (let y = 1; y <= maxY; y++) {
  const a = cos.filter((x) => x.months >= y * 12);
  if (a.length < 8) break;
  const trips = a.map((x) => (x.c.trips[y * 12 - 1] - (x.c.trips[y * 12 - 13] ?? 0)) / 12);
  fleetByYear.push({ y, ships: q(a.map((x) => x.c.ships[y * 12 - 1]), 0.5), shipsHi: q(a.map((x) => x.c.ships[y * 12 - 1]), 0.9), trips: q(trips, 0.5), nw: q(a.map((x) => x.c.nw[y * 12 - 1]), 0.5) });
}
console.log('année : navires (médiane, 9e décile), voyages par mois, valeur nette M$');
for (const r of fleetByYear) console.log(`${r.y} : ${r.ships} (${r.shipsHi}), ${f1(r.trips)}, ${Math.round(r.nw)}`);
out.fleetByYear = fleetByYear;

// 4. La route de chaque chemin : quand chaque étape est franchie, et combien de temps elle dure.
out.routes = {};
for (const L of leans) {
  const xs = cos.filter((x) => x.lean === L);
  const keys = xs[0]?.c.keys.own || [];
  const rows = keys.slice(0, -1).map((k, i) => {
    const t = xs.map((x) => x.ev.find((e) => e.kind === 'stage' && e.what === k)?.t).filter((v) => v != null);
    return { key: k, reached: t.length, of: xs.length, median: q(t, 0.5), q1: q(t, 0.25), q3: q(t, 0.75) };
  });
  // la dernière étape n'est jamais « franchie » : elle dure jusqu'à la victoire ou la fin
  const lastStart = xs.map((x) => { const k = keys[keys.length - 2]; const t = x.ev.find((e) => e.kind === 'stage' && e.what === k)?.t; return t == null ? null : { t, len: x.end - t, won: !!x.won }; }).filter(Boolean);
  out.routes[L] = { keys, rows, last: { key: keys[keys.length - 1], n: lastStart.length, start: q(lastStart.map((v) => v.t), 0.5), len: q(lastStart.map((v) => v.len), 0.5), won: lastStart.filter((v) => v.won).length, lenWon: q(lastStart.filter((v) => v.won).map((v) => v.len), 0.5) } };
  console.log(`\nroute ${L} (${xs.length} compagnies) : ${rows.map((r) => `${r.key} franchie par ${r.reached}/${r.of} à ${f1(r.median)} ans`).join(' ; ')} ; dernière étape « ${keys[keys.length - 1]} » commencée par ${lastStart.length} à ${f1(out.routes[L].last.start)} ans, dure ${f1(out.routes[L].last.len)} ans (gagnantes : ${out.routes[L].last.won}, ${f1(out.routes[L].last.lenWon)} ans)`);
}
// La route de Max (le conseiller par défaut), toutes compagnies.
{
  const keys = cos[0].c.keys.max;
  const rows = keys.slice(0, -1).map((k) => { const t = cos.map((x) => x.maxStages.find((e) => e.what === k)?.t).filter((v) => v != null); return { key: k, reached: t.length, of: cos.length, median: q(t, 0.5) }; });
  out.routes.max = { keys, rows };
  console.log(`\nroute max : ${rows.map((r) => `${r.key} franchie par ${r.reached}/${r.of} à ${f1(r.median)} ans`).join(' ; ')}`);
}

// 5. La fin de partie : du dernier objectif atteint à la victoire, et de 90 % d'avancement à la victoire.
const winners = cos.filter((x) => x.won);
out.endgame = {};
for (const k of kinds) {
  const w = winners.filter((x) => x.won === k);
  if (!w.length) continue;
  const tail = w.map((x) => x.end - (x.ev.length ? x.ev[x.ev.length - 1].t : 0));
  const from90 = w.map((x) => { const i = x.c.prog[k].findIndex((v) => v >= 0.9); return i < 0 ? null : x.end - (i + 1) / 12; }).filter((v) => v != null);
  const from75 = w.map((x) => { const i = x.c.prog[k].findIndex((v) => v >= 0.75); return i < 0 ? null : x.end - (i + 1) / 12; }).filter((v) => v != null);
  const from50 = w.map((x) => { const i = x.c.prog[k].findIndex((v) => v >= 0.5); return i < 0 ? null : x.end - (i + 1) / 12; }).filter((v) => v != null);
  out.endgame[k] = { n: w.length, tail: q(tail, 0.5), from90: q(from90, 0.5), from75: q(from75, 0.5), from50: q(from50, 0.5), ships: q(w.map((x) => x.c.ships[x.c.ships.length - 1]), 0.5) };
  console.log(`fin de partie ${k} (${w.length}) : dernier objectif atteint ${f1(out.endgame[k].tail)} ans avant la victoire ; de 50 % à la victoire ${f1(out.endgame[k].from50)} ans, de 75 % ${f1(out.endgame[k].from75)} ans, de 90 % ${f1(out.endgame[k].from90)} ans ; ${out.endgame[k].ships} navires`);
}
// Les perdantes : où en sont-elles sur leur propre chemin à la fin ?
const OWN = { conquerant: 'domination', vertueux: 'reputation', batisseur: 'legend', ombre: 'shadow' };
for (const L of leans) {
  const xs = cos.filter((x) => x.lean === L && !x.won);
  const p = xs.map((x) => x.c.prog[OWN[L]][x.c.prog[OWN[L]].length - 1]);
  console.log(`perdantes ${L} (${xs.length}) : avancement final sur leur chemin, médiane ${Math.round(q(p, 0.5) * 100)} % (quartiles ${Math.round(q(p, 0.25) * 100)}–${Math.round(q(p, 0.75) * 100)} %)`);
  out.byLean[L].loserProg = q(p, 0.5);
}
// Avancement médian sur son propre chemin au fil des ans (toutes compagnies du tempérament).
out.progByYear = {};
for (const L of leans) {
  out.progByYear[L] = [];
  for (let y = 1; y <= maxY; y++) { const a = cos.filter((x) => x.lean === L && x.months >= y * 12); if (a.length < 4) break; out.progByYear[L].push({ y, p: q(a.map((x) => x.c.prog[OWN[L]][y * 12 - 1]), 0.5), n: a.length }); }
  console.log(`avancement ${L} : ${out.progByYear[L].map((r) => `${r.y}:${Math.round(r.p * 100)}`).join(' ')}`);
}
const j = process.argv.indexOf('--json');
if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(out));
