// Le rapport d'analyse : une page HTML autonome (données en JSON dans la page, courbes dessinées par tools/analysis/page.js)
// à partir des relevés d'une série de parties (tools/analysis/run.mjs, ou play.mjs --record). Guide : docs/testing/analysis.md.
//
//   node tools/analysis/report.mjs <dossier> [<dossier2>] [--label avant,après] [--out rapport.html]
//
// Un dossier : ses record-*.json (un par partie) et, s'il existe, run.json (version, commit, date, années). Deux dossiers :
// les deux versions côte à côte (mêmes graines), puis chacune en détail.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyseGame, patterns, saleReason } from './checks.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const NOTES_MAX = 600; // notes gardées par compagnie dans la page (les plus anciennes d'abord)

// Une série de parties lue sur le disque, analysée.
export function loadRun(dir, label) {
  const files = readdirSync(dir).filter((f) => /^record-.*\.json$/.test(f)).sort((a, b) => (parseInt(a.slice(7), 10) || 0) - (parseInt(b.slice(7), 10) || 0));
  const meta = existsSync(join(dir, 'run.json')) ? JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')) : {};
  const games = files.map((f) => {
    const data = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    return { data: trim(data), analysis: analyseGame(data) };
  });
  return { label: label || meta.label || basename(resolve(dir)), meta: { ...meta, years: meta.years ?? games[0]?.data.meta.years }, games, patterns: patterns(games) };
}

// Ce que la page n'a pas besoin de porter : les voyages à vide parmi les notes, et au-delà de NOTES_MAX par compagnie.
function trim(data) {
  const per = {};
  const events = data.events.filter((e) => e.k !== 'other' || !/^part à vide/.test(e.text)).filter((e) => (per[e.cid] = (per[e.cid] || 0) + 1) <= NOTES_MAX);
  // Le départ de chaque navire, d'après les notes (échange, au-delà de la limite, découvert), avant de couper les notes.
  const ships = data.ships.map((s) => (s.t1 != null ? { ...s, sale: saleReason(data, s) } : s));
  // (relevés d'avant le 2026-12-20 11 h : « no board attempt » s'appelle « no buy attempt left »)
  for (const list of Object.values(data.months)) for (const m of list) if (m.stuck?.step === 'no board attempt') m.stuck.step = 'no buy attempt left';
  return { ...data, events, ships };
}

// La page : le style, les données (« </ » échappé), le script.
export function buildPage(runs) {
  const css = readFileSync(join(here, 'page.css'), 'utf8'), js = readFileSync(join(here, 'page.js'), 'utf8');
  const payload = JSON.stringify({ runs }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>How the computer leaders played</title>
<meta name="claude:search" content="A report on how the computer players of a shipping management game behaved over a series of games. It lists the warning signs found across games, the results, then one card per player with month-by-month charts of ships, cash, debt, closeness to each victory and plan savings, plus tables of promises, ships, offers and missed opportunities.">
<style>
${css}
</style>
</head>
<body>
<main id="root" class="viz-root"></main>
<script type="application/json" id="payload">${payload}</script>
<script>
${js}
</script>
</body>
</html>
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : null; };
  const out = opt('--out'), labels = (opt('--label') || '').split(',').filter(Boolean);
  const dirs = argv.filter((a) => !a.startsWith('--'));
  if (!dirs.length) { console.error('usage : node tools/analysis/report.mjs <dossier> [<dossier2>] [--label a,b] [--out rapport.html]'); process.exit(1); }
  const runs = dirs.map((d, i) => loadRun(d, labels[i]));
  const file = out || join(dirs.at(-1), 'report.html');
  writeFileSync(file, buildPage(runs));
  for (const r of runs) {
    console.log(`${r.label} : ${r.games.length} parties`);
    for (const p of r.patterns) console.log(`  ${p.title} : ${p.leaders} dirigeants, ${p.games} parties`);
  }
  console.log(`écrit : ${file}`);
}
