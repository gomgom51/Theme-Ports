// Justesse du % de victoire et de son estimation (la route de sim/closeness.js, PR 305) sur des parties enregistrées
// (tools/analysis/run.mjs, recorder.mjs : road[chemin] = { f, eta, parts: [clé, id, %, jours, longueur] } chaque mois).
// Outil d'analyse (pas en CI) : il ne joue rien, il lit les relevés.
//
//   node tools/analysis/accuracy.mjs <dossier des relevés> [--json f.json]
//
// Ce qu'il mesure (demande du propriétaire, 2026-12-20 : « build a test and measure if your new build actually is working
// accurately ») :
// 1. Les victoires : l'estimation du gagnant 24, 12, 6 et 3 mois avant, contre le temps qu'il a vraiment fallu ; son rang
//    au % sur ce chemin 12 et 6 mois avant.
// 2. Les parts : chaque mois, les jours annoncés pour chaque part (un niveau, un record, un haut fait, un concurrent, une
//    étoile…) contre le jour où elle a vraiment été faite. Les victoires sont rares, les parts se font souvent.
// 3. Les fausses alertes : une victoire annoncée avant la fin de la partie qui n'est pas venue.
// 4. Les baisses : chaque baisse mensuelle de plus de 5 points, et ce qui l'a faite (une part qui recule, la route qui
//    change, ou seulement les longueurs des parts qui bougent).
// 5. Les estimations « pas à ce rythme » (eta null) par chemin, et la part qui la bloque (jours infinis).
// 6. Les alertes à 75 % et 90 % : une victoire a-t-elle suivi dans les 18 mois ?
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const dir = argv.find((a) => !a.startsWith('--'));
const jsonOut = argv.includes('--json') ? argv[argv.indexOf('--json') + 1] : null;
if (!dir) { console.error('usage : node tools/analysis/accuracy.mjs <dossier des relevés> [--json f.json]'); process.exit(1); }

const games = readdirSync(dir).filter((f) => /^record-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
const withRoad = games.filter((g) => Object.values(g.months).some((ms) => ms.some((m) => m.road)));
if (!withRoad.length) { console.log('Aucun relevé avec la route (recorder sur une version d\'avant la PR 305) : rien à mesurer.'); process.exit(0); }

const DONE = 0.999, YD = 365;
const med = (a) => { const b = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const q = (a, p) => { const b = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : null; };
const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
const pct = (n, d) => (d ? Math.round((100 * n) / d) : 0);
const yrs = (days) => (days == null ? 'never at this pace' : days >= 365 ? `${r2(days / YD)} y` : `${Math.round(days / 30.4)} mo`);

const out = { games: withRoad.length, wins: [], parts: {}, alarms: [], drops: [], nulls: {}, alerts: [], steadiness: {} };

for (const g of withRoad) {
  const seed = g.meta.seed, end = g.meta.end, cos = g.meta.companies;
  const cidOf = (name) => cos.find((c) => c.name === name)?.id;
  const wins = (g.meta.wins || []).map((w) => ({ ...w, cid: cidOf(w.winner) }));
  // Un chemin gagné se ferme pour tous (--play-on : la partie continue sur les autres ; closeness rend alors null).
  const closed = (kind) => Math.min(...wins.filter((w) => w.kind === kind).map((w) => w.y), Infinity);
  for (const [cidS, ms] of Object.entries(g.months)) {
    const cid = Number(cidS), who = cos[cid]?.who ?? cidS, last = ms.length ? ms[ms.length - 1].y : end;
    const kinds = new Set(ms.flatMap((m) => Object.keys(m.road || {})));
    for (const kind of kinds) {
      const stop = Math.min(last, closed(kind)); // la route s'arrête à la victoire sur ce chemin (ou à la fin de la compagnie)
      const rows = ms.filter((m) => m.road?.[kind] && m.y <= stop + 1e-6).map((m) => ({ y: m.y, ...m.road[kind] }));
      if (!rows.length) continue;
      const won = wins.find((w) => w.kind === kind && w.cid === cid);

      // 5. « Pas à ce rythme » : la part aux jours infinis.
      const N = (out.nulls[kind] ??= { months: 0, nulls: 0, by: {}, stuck: {} });
      for (const r of rows) {
        N.months++;
        if (r.eta == null) {
          N.nulls++;
          for (const p of r.parts) if (p[3] < 0) N.by[p[0]] = (N.by[p[0]] || 0) + 1;
          // Seul maître (PR 305, b45d9ec) : la raison donnée au joueur (grow, level, cash, vote ; none : relevés manquants).
          if (kind === 'domination') { const w = r.stuck?.why ?? 'none'; N.stuck[w] = (N.stuck[w] || 0) + 1; }
        }
      }

      // 2. Les parts : jours annoncés contre le jour où la part est faite. Les étapes d'un concurrent (taille, trésorerie,
      // vote ; dette, trésorerie, créance) se jugent comme des parts, sous la clé « rival.size »…
      const flat = (r) => [...r.parts, ...r.parts.flatMap((p) => (Array.isArray(p[5]) ? p[5].map((l) => [`${p[0]}.${l[0]}`, p[1], l[1], l[2], l[3]]) : []))];
      const ids = new Set(rows.flatMap((r) => flat(r).map((p) => `${p[0]}|${p[1]}`)));
      for (const id of ids) {
        const key = id.split('|')[0];
        const [k0, sub] = key.split('.');
        const series = rows.map((r) => {
          const p = flat(r).find((x) => `${x[0]}|${x[1]}` === id);
          if (p) return { y: r.y, frac: p[2], days: p[3] };
          // L'étape d'un concurrent sorti par la compagnie : la part « rival » passe à 100 % sans étapes, l'étape est faite.
          const top = sub && r.parts.find((x) => x[0] === k0 && `${x[1]}` === id.split('|')[1] && x[2] >= DONE);
          return top ? { y: r.y, frac: 1, days: 0 } : null;
        });
        // La victoire fait toutes les parts du gagnant (le chemin se ferme : plus de relevé où les voir à 100 %).
        if (won && series[series.length - 1]) series.push({ y: won.y, frac: 1, days: 0 });
        const P = (out.parts[key] ??= { said: 0, done: 0, close: 0, faster: 0, slower: 0, missed: 0, gone: 0, beyond: 0, waits: 0, ratios: [] });
        const lastSeen = series.reduce((a, x, k) => (x ? k : a), -1);
        for (let i = 0; i < series.length; i++) {
          const s = series[i];
          if (!s || s.frac >= DONE || s.days < 0) continue;
          // Le compte à rebours pas commencé : ses jours sont sa durée, pas une date ; une part à 0 jour pas faite attend
          // les autres (la réputation à son plafond attend les hauts faits).
          if ((key === 'hold' || key.endsWith('.vote') || key.endsWith('.claim')) && s.frac <= 0) continue; // vote, créance : leur durée aussi
          if (s.days === 0) { P.waits++; continue; }
          P.said++;
          const j = series.findIndex((x, k) => k > i && x && x.frac >= DONE);
          if (j >= 0) {
            const actual = (series[j].y - s.y) * YD, ratio = actual / Math.max(15, s.days); // un mois de relevé près
            P.done++; P.ratios.push(ratio);
            if (ratio < 0.5) P.faster++; else if (ratio > 2) P.slower++; else P.close++;
          } else if (lastSeen < series.length - 1) P.gone++; // sortie de la route (un concurrent sorti par un autre, un record plus loin)
          else if (s.days <= (stop - s.y) * YD) P.missed++; // annoncée avant la fin, jamais faite
          else P.beyond++; // annoncée après la fin : pas de quoi la juger
        }
      }

      // 1. La victoire : l'estimation 24, 12, 6 et 3 mois avant ; le rang au %.
      if (won) {
        const at = (lag) => rows.filter((r) => r.y <= won.y - lag / 12 + 1e-6).pop() || null;
        const rankAt = (lag) => {
          const y = won.y - lag / 12;
          const fs = Object.entries(g.months).map(([c, mm]) => { const m = mm.filter((x) => x.y <= y + 1e-6).pop(); return { c: Number(c), f: m && y - m.y < 0.1 ? m.road?.[kind]?.f : null }; })
            .filter((x) => x.f != null).sort((a, b) => b.f - a.f); // les compagnies encore là ce mois
          const k = fs.findIndex((x) => x.c === cid);
          return k < 0 ? null : k + 1;
        };
        out.wins.push({ seed, kind, who, y: won.y,
          before: [24, 12, 6, 3].map((lag) => { const r = at(lag); return { lag, f: r ? r.f : null, eta: r ? r.eta : null, real: r ? Math.round((won.y - r.y) * YD) : null }; }),
          rank12: rankAt(12), rank6: rankAt(6), f24: at(24)?.f ?? null });
      }

      // 3. Fausses alertes : victoire annoncée avant la fin de la partie, jamais venue.
      if (!won) {
        const said = rows.filter((r) => r.eta != null && r.eta <= (stop - r.y) * YD);
        const by = wins.find((w) => w.kind === kind);
        if (said.length) out.alarms.push({ seed, kind, who, months: said.length, first: said[0].y, smallest: Math.min(...said.map((r) => r.eta)), end: stop,
          why: by ? `${cos[by.cid]?.who ?? by.winner} won it first` : last < end - 0.05 ? 'company left the game' : 'game ended' });
      }

      // 4. Les baisses, et la part du mouvement qui vient d'un vrai progrès.
      const S = (out.steadiness[kind] ??= { moves: 0, progress: 0, weights: 0 });
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i];
        if (b.y > stop) break;
        const tot = a.parts.reduce((s, p) => s + p[4], 0) || 1;
        const prev = new Map(a.parts.map((p) => [`${p[0]}|${p[1]}`, p]));
        let progress = 0;
        for (const p of b.parts) { const o = prev.get(`${p[0]}|${p[1]}`); if (o) progress += (o[4] * (p[2] - o[2])) / tot; }
        const d = b.f - a.f;
        S.moves += Math.abs(d); S.progress += Math.min(Math.abs(d), Math.abs(progress)); S.weights += Math.max(0, Math.abs(d) - Math.abs(progress));
        if (d > -0.05) continue;
        const back = b.parts.filter((p) => { const o = prev.get(`${p[0]}|${p[1]}`); return o && p[2] < o[2] - 0.02; }).map((p) => `${p[0]}${p[1] != null ? ` ${p[1]}` : ''} ${Math.round(prev.get(`${p[0]}|${p[1]}`)[2] * 100)}→${Math.round(p[2] * 100)} %`);
        const set = (r) => r.parts.map((p) => `${p[0]}|${p[1]}`).sort().join(',');
        const changed = set(a) !== set(b);
        out.drops.push({ seed, kind, who, y: b.y, from: Math.round(a.f * 100), to: Math.round(b.f * 100),
          why: back.length ? 'a part went back' : changed ? 'the road changed (a part came or went)' : 'weights only (no part went back)', back });
      }

      // 6. Les alertes à 75 % et 90 % : une victoire dans les 18 mois ?
      for (const line of [0.75, 0.9]) {
        const i = rows.findIndex((r, k) => r.f >= line && (k === 0 || rows[k - 1].f < line));
        if (i < 0) continue;
        out.alerts.push({ seed, kind, who, plan: ms.find((m) => m.y === rows[i].y)?.plan ?? null, line, y: rows[i].y, f: rows[i].f, eta: rows[i].eta, parts: rows[i].parts,
          won: !!won && won.y - rows[i].y <= 1.5 && won.y >= rows[i].y, later: won ? won.y : null });
      }
    }
  }
}

// ---------- Le compte rendu ----------
const L = [];
L.push(`# Victory % accuracy: ${withRoad.length} games (seeds ${withRoad.map((g) => g.meta.seed).join(', ')}), ${out.wins.length} wins`);
L.push('', '## 1. Wins: the estimate before each win');
if (!out.wins.length) L.push('No win in these games: only the parts (2) can judge the estimates.');
for (const w of out.wins) {
  L.push(`- Seed ${w.seed}, ${w.who}, ${w.kind} at ${w.y} y. Rank on this path's %: ${w.rank12 ?? '—'} twelve months before, ${w.rank6 ?? '—'} six months before; % two years before: ${w.f24 == null ? '—' : Math.round(w.f24 * 100) + ' %'}.`);
  L.push(`  ${w.before.map((b) => (b.real == null ? `${b.lag} mo before: —` : `${b.lag} mo before: said ${yrs(b.eta)}, took ${yrs(b.real)} (${b.f == null ? '' : Math.round(b.f * 100) + ' %'})`)).join(' · ')}`);
}
L.push('', '## 2. Parts: days announced against the day the part was done');
L.push('Each month, each unfinished part with a finite estimate counts once. Close: done within half to double the estimate.');
for (const [key, P] of Object.entries(out.parts).sort((a, b) => b[1].said - a[1].said)) {
  if (!P.said) continue;
  L.push(`- ${key}: ${P.said} estimates; done ${P.done} (close ${pct(P.close, P.done)} %, faster ${pct(P.faster, P.done)} %, slower ${pct(P.slower, P.done)} %; actual ÷ said: median ${r2(med(P.ratios)) ?? '—'}, middle half ${r2(q(P.ratios, 0.25)) ?? '—'} to ${r2(q(P.ratios, 0.75)) ?? '—'}); never done though due before the end: ${P.missed}; left the road first: ${P.gone}; due after the end: ${P.beyond}; « 0 days » while waiting on other parts: ${P.waits}.`);
}
L.push('', '## 3. False alarms: a win announced before the end that never came');
if (!out.alarms.length) L.push('None.');
for (const a of out.alarms) L.push(`- Seed ${a.seed}, ${a.who}, ${a.kind}: ${a.months} months said it would win before the end (first at ${a.first} y, shortest estimate ${yrs(a.smallest)}); no win by ${a.end} y (${a.why}).`);
L.push('', '## 4. Drops of more than 5 points in a month');
const dropWhy = {}, backKeys = {};
for (const d of out.drops) {
  dropWhy[`${d.kind}: ${d.why}`] = (dropWhy[`${d.kind}: ${d.why}`] || 0) + 1;
  for (const k of new Set(d.back.map((x) => x.split(' ')[0]))) backKeys[`${d.kind} ${k}`] = (backKeys[`${d.kind} ${k}`] || 0) + 1;
}
L.push(Object.keys(dropWhy).length ? Object.entries(dropWhy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${v}`).join('\n') : 'None.');
if (Object.keys(backKeys).length) L.push(`Parts that went back in those drops: ${Object.entries(backKeys).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
for (const d of out.drops.filter((x) => x.why.startsWith('weights')).slice(0, 8)) L.push(`  e.g. seed ${d.seed}, ${d.who}, ${d.kind} at ${d.y} y: ${d.from} → ${d.to} %`);
L.push('', 'Share of all monthly movement in the % that came from parts moving (the rest: the parts\' lengths changing):');
for (const [k, S] of Object.entries(out.steadiness)) L.push(`- ${k}: ${pct(S.progress, S.moves)} % from progress, ${pct(S.weights, S.moves)} % from weights`);
L.push('', '## 5. « Not at this pace » (no estimate)');
for (const [k, N] of Object.entries(out.nulls)) {
  L.push(`- ${k}: ${pct(N.nulls, N.months)} % of company-months; the part with no pace: ${Object.entries(N.by).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ${n}`).join(', ') || '—'}`);
  if (Object.keys(N.stuck).length) L.push(`  reason shown to the player: ${Object.entries(N.stuck).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w === 'none' ? 'none given' : w} ${n}`).join(', ')}`);
}
L.push('', '## 6. Alerts at 75 % and 90 %');
for (const line of [0.75, 0.9]) {
  const A = out.alerts.filter((a) => a.line === line);
  L.push(`- ${Math.round(line * 100)} %: ${A.length} crossings, followed by that win within 18 months: ${A.filter((a) => a.won).length}`);
}
// Chaque première traversée, avec ses parts (et les étapes d'un concurrent) : pour voir ce qui la porte.
const partText = (p) => `${p[0]}${p[1] != null ? ' ' + p[1] : ''} ${Math.round(p[2] * 100)} % / ${p[3] < 0 ? '∞' : p[3]} d / len ${p[4]}${Array.isArray(p[5]) ? ` [${p[5].map((l) => `${l[0]} ${Math.round(l[1] * 100)} % / ${l[2] < 0 ? '∞' : l[2]} d / len ${l[3]}`).join('; ')}]` : ''}`;
for (const line of [0.75, 0.9]) {
  L.push('', `First crossings of ${Math.round(line * 100)} %:`);
  for (const a of out.alerts.filter((x) => x.line === line)) {
    L.push(`- Seed ${a.seed}, ${a.who} (plan that month ${a.plan ?? '—'}), ${a.kind} at ${a.y} y: ${Math.round(a.f * 100)} %, eta ${yrs(a.eta)}; won it ${a.later != null ? `at ${a.later} y` : 'never'}`);
    L.push(`  ${a.parts.map(partText).join(' | ')}`);
  }
}
console.log(L.join('\n'));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ ...out, parts: Object.fromEntries(Object.entries(out.parts).map(([k, P]) => [k, { ...P, ratios: undefined, median: med(P.ratios) }])) }, null, 1));
