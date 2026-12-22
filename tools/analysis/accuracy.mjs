// Justesse du % de victoire (la route de sim/closeness.js) sur des parties enregistrées (tools/analysis/run.mjs,
// recorder.mjs : road[chemin] = { f, eta, of, parts: [clé, id, %, —, points] } chaque mois). Outil d'analyse (pas en CI) :
// il ne joue rien, il lit les relevés. Il lit aussi les relevés d'avant l'échelle à points fixes (2026-12-22), pour comparer.
//
//   node tools/analysis/accuracy.mjs <dossier des relevés> [--json f.json]
//
// Ce qu'il mesure (demande du propriétaire, 2026-12-20 : « build a test and measure if your new build actually is working
// accurately » ; revu le 2026-12-22 : le % dit ce qui reste à faire, plus une date) :
// 1. Les victoires : le % du gagnant 36, 24, 12, 6 et 3 mois avant, son rang, et le temps passé au-dessus de 75 %.
// 2. Il monte : le % médian, année par année, des compagnies qui suivent ce chemin.
// 3. Il est stable : les mois où il bouge de plus de 5 points, et les parts qui l'ont fait bouger.
// 4. Les alertes à 75 % et 90 % : premières traversées, suivies ou non de cette victoire, et les allers-retours.
// 5. Ce que voient les cerveaux : le chemin de tête quand une compagnie est à 50 % ou plus (LEAD_RULE.front).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const dir = argv.find((a) => !a.startsWith('--'));
const jsonOut = argv.includes('--json') ? argv[argv.indexOf('--json') + 1] : null;
if (!dir) { console.error('usage : node tools/analysis/accuracy.mjs <dossier des relevés> [--json f.json]'); process.exit(1); }

const games = readdirSync(dir).filter((f) => /^record-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
  .filter((g) => Object.values(g.months).some((ms) => ms.some((m) => m.road)));
if (!games.length) { console.log('Aucun relevé avec la route (recorder sur une version d\'avant la PR 305) : rien à mesurer.'); process.exit(0); }

const KINDS = ['domination', 'reputation', 'legend', 'shadow'], LINES = [0.75, 0.9], FRONT = 0.5, JUMP = 0.05;
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : 0);
const p100 = (v) => (v == null ? '—' : `${Math.round(v * 100)} %`);
const each = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

const out = { games: games.length, wins: [], years: {}, moves: {}, alerts: [], seen: { months: 0, nobody: 0 } };
for (const g of games) {
  const { seed, companies: cos } = g.meta;
  const wins = (g.meta.wins || []).map((w) => ({ ...w, cid: cos.find((c) => c.name === w.winner)?.id }));
  const months = new Map(); // mois → les % de chaque compagnie et chemin
  for (const [cidS, ms] of Object.entries(g.months)) {
    const cid = Number(cidS), who = cos[cid]?.who ?? cidS;
    for (const m of ms) for (const [kind, r] of Object.entries(m.road || {})) {
      const k = Math.round(m.y * 12);
      if (!months.has(k)) months.set(k, []);
      months.get(k).push({ cid, kind, f: r.f });
      if (m.plan === kind && k % 12 === 0 && k) ((out.years[kind] ??= {})[k / 12] ??= []).push(r.f);
    }
    for (const kind of KINDS) {
      const won = wins.find((w) => w.kind === kind && w.cid === cid);
      const rows = ms.filter((m) => m.road?.[kind]).map((m) => ({ y: m.y, plan: m.plan, ...m.road[kind] }));
      const M = (out.moves[kind] ??= { months: 0, up: 0, down: 0, by: {}, turns: 0 });
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i], d = b.f - a.f;
        M.months++;
        if ((a.f >= LINES[0]) !== (b.f >= LINES[0])) M.turns++;
        if (Math.abs(d) <= JUMP) continue;
        each(M, d > 0 ? 'up' : 'down');
        // La part qui a le plus bougé dans ce sens (ses points ; sur les anciens relevés, sa longueur).
        const gain = (r) => { const o = {}; for (const p of r.parts) each(o, `${p[0]}${p[1] != null ? ` ${p[1]}` : ''}`, p[2] * p[4]); return o; };
        const A = gain(a), B = gain(b), top = [...new Set([...Object.keys(A), ...Object.keys(B)])].map((k) => [k, ((B[k] || 0) - (A[k] || 0)) * Math.sign(d)]).sort((x, y) => y[1] - x[1])[0];
        each(M.by, `${d > 0 ? '+' : '−'} ${top?.[1] > 0 ? top[0].replace(/^(rival|pay|offer) \d+$/, '$1') : 'weights only'}`);
      }
      for (const line of LINES) {
        const i = rows.findIndex((r) => r.f >= line);
        if (i >= 0) out.alerts.push({ seed, kind, who, plan: rows[i].plan, line, y: rows[i].y, later: won ? won.y : null, parts: rows[i].parts });
      }
      if (won) {
        const at = (lag) => rows.filter((r) => r.y <= won.y - lag / 12 + 1e-6).pop()?.f ?? null;
        out.wins.push({ seed, kind, who, y: won.y, before: Object.fromEntries([36, 24, 12, 6, 3].map((l) => [l, at(l)])), over: rows.find((r) => r.f >= LINES[0])?.y ?? null, cid, rank: null });
      }
    }
  }
  for (const list of months.values()) {
    const top = list.reduce((a, x) => (x.f > (a?.f ?? 0) ? x : a), null);
    out.seen.months++;
    if (top && top.f >= FRONT) each(out.seen, top.kind); else out.seen.nobody++;
  }
  for (const w of out.wins.filter((x) => x.seed === seed)) { // son rang sur ce chemin, 12 mois avant
    const L = (months.get(Math.round(w.y * 12) - 12) || []).filter((x) => x.kind === w.kind).sort((a, b) => b.f - a.f);
    w.rank = L.findIndex((x) => x.cid === w.cid) + 1 || null;
  }
}

// ---------- Le compte rendu ----------
const L = [];
L.push(`# Victory % accuracy: ${out.games} games (seeds ${games.map((g) => g.meta.seed).join(', ')}), ${out.wins.length} wins`);
L.push('', '## 1. The winners before their win');
if (!out.wins.length) L.push('No win in these games.');
for (const w of out.wins) L.push(`- Seed ${w.seed}, ${w.who}, ${w.kind} at ${w.y} y: ${Object.entries(w.before).sort((a, b) => b[0] - a[0]).map(([l, f]) => `${l} mo ${p100(f)}`).join(' · ')}; past 75 % ${w.over == null ? 'never before the win' : `since ${w.over} y`}; rank on this path 12 months before: ${w.rank ?? '—'}.`);
L.push('', '## 2. Does it rise? Median % of the companies following each path, year by year');
for (const k of KINDS) if (out.years[k]) L.push(`- ${k}: ${Object.entries(out.years[k]).map(([y, v]) => `y${y} ${p100(med(v))} (${v.length})`).join(' · ')}`);
L.push('', '## 3. Is it steady? Months with a move of more than 5 points');
for (const [k, M] of Object.entries(out.moves)) L.push(`- ${k}: ${pct(M.up + M.down, M.months)} % of ${M.months} months (up ${M.up}, down ${M.down}); crossed 75 % back or forth ${M.turns} times. By: ${Object.entries(M.by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, n]) => `${p} ${n}`).join(', ') || '—'}`);
L.push('', '## 4. Alerts: first crossings, and that win afterwards');
for (const line of LINES) {
  const A = out.alerts.filter((a) => a.line === line);
  L.push(`- ${p100(line)}: ${A.length} crossings, ${A.filter((a) => a.later != null).length} won it.`);
  for (const a of A) L.push(`  - Seed ${a.seed}, ${a.who} (plan ${a.plan ?? '—'}), ${a.kind} at ${a.y} y: ${a.later != null ? `won at ${a.later} y` : 'not won'} · ${a.parts.map((p) => `${p[0]}${p[1] != null ? ` ${p[1]}` : ''} ${Math.round(p[2] * 100)}`).join(', ')}`);
}
L.push('', `## 5. What the computer players see: the leading path when someone is at ${p100(FRONT)} or more`);
L.push(`- ${KINDS.map((k) => `${k} ${pct(out.seen[k] || 0, out.seen.months)} %`).join(' · ')} · nobody ${pct(out.seen.nobody, out.seen.months)} % (of ${out.seen.months} months)`);
console.log(L.join('\n'));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(out, null, 1));
