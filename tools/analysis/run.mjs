// Une série de parties enregistrées puis le rapport d'analyse (guide docs/testing/analysis.md). Chaque partie est un
// tools/experts/play.mjs --record, en parallèle ; le rapport (tools/analysis/report.mjs) s'écrit à la fin.
// Outil d'analyse (pas en CI) : le lancer seulement à la demande du propriétaire (ce qui tourne, pourquoi, combien de temps).
//
//   node tools/analysis/run.mjs [--path leaders] [--seeds 1-8] [--years 12] [--jobs 4] [--out runs/nom]
//        [--ref nom=branche] [--ref nom2=branche2] [--play-on]
// (--out : par défaut un dossier daté sous le dossier temporaire du système, hors du dépôt.)
//
// --path  : comme play.mjs (leaders : les quatre dirigeants de l'ordinateur ; all : les quatre joueurs experts ; un chemin :
//           son expert contre trois IA).
// --seeds : « 1-8 » ou « 1,3,5 ». --years : la durée au plus (une partie s'arrête à la première victoire).
// --ref   : jouer une autre version (worktree git détaché, comme tools/balance/compare.mjs), avec les outils d'analyse
//           d'aujourd'hui copiés dedans ; deux --ref : les deux versions sur les mêmes graines, et un rapport qui les compare.
// Sans --ref : la version du dossier courant.
// --play-on : une victoire n'arrête pas la partie, qui continue sans ce chemin (plus de victoires pour tools/analysis/accuracy.mjs,
//             dont le compte rendu s'écrit dans accuracy.txt à côté du rapport).
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, copyFileSync, openSync, closeSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { cpus, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadRun, buildPage } from './report.mjs';

const here = dirname(fileURLToPath(import.meta.url)), repo = resolve(here, '../..');
const argv = process.argv.slice(2);
const all = (k) => argv.flatMap((a, i) => (a === k ? [argv[i + 1]] : []));
const one = (k, d) => all(k)[0] ?? d;
const playOn = argv.includes('--play-on'); // après une victoire, la partie continue sans ce chemin (play.mjs --play-on)
const path = one('--path', 'leaders'), years = Number(one('--years', 12)), jobs = Number(one('--jobs', Math.min(4, cpus().length)));
const seeds = one('--seeds', '1-4').split(',').flatMap((p) => { const [a, b] = p.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const out = resolve(one('--out', join(tmpdir(), 'pda-analysis', 'runs', stamp))); // hors du dépôt par défaut
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const versionOf = (dir) => { try { return /^## (v[\d.]+)/m.exec(readFileSync(join(dir, 'docs/changelog.md'), 'utf8'))?.[1] ?? null; } catch { return null; } };

// Les versions jouées : le dossier courant, ou un worktree par --ref (les outils d'analyse et play.mjs d'aujourd'hui
// copiés dedans : une version plus ancienne n'a pas l'option --record).
const refs = all('--ref').map((r) => { const [name, spec] = r.includes('=') ? r.split('=') : [r, r]; return { name, spec }; });
const versions = refs.length ? refs.map(({ name, spec }) => {
  const dir = join(tmpdir(), 'pda-analysis', name), sha = git(repo, 'rev-parse', spec);
  if (existsSync(dir)) { try { git(repo, 'worktree', 'remove', '--force', dir); } catch { rmSync(dir, { recursive: true, force: true }); } }
  git(repo, 'worktree', 'prune');
  git(repo, 'worktree', 'add', '--detach', dir, sha);
  mkdirSync(join(dir, 'tools/analysis'), { recursive: true });
  for (const f of ['recorder.mjs', 'checks.mjs', 'report.mjs', 'page.js', 'page.css']) copyFileSync(join(here, f), join(dir, 'tools/analysis', f));
  copyFileSync(join(repo, 'tools/experts/play.mjs'), join(dir, 'tools/experts/play.mjs'));
  return { label: name, dir, commit: sha.slice(0, 7), worktree: true };
}) : [{ label: 'run', dir: repo, commit: (() => { try { return git(repo, 'rev-parse', '--short', 'HEAD'); } catch { return null; } })() }];

const tasks = versions.flatMap((v) => seeds.map((seed) => ({ v, seed })));
for (const v of versions) {
  v.out = versions.length > 1 ? join(out, v.label) : out;
  mkdirSync(v.out, { recursive: true });
  writeFileSync(join(v.out, 'run.json'), JSON.stringify({ label: v.label, version: versionOf(v.dir), commit: v.commit, date: new Date().toISOString().slice(0, 10), path, years, seeds, playOn }, null, 1));
}
console.log(`${tasks.length} parties (${path}, ${years} ans au plus, graines ${seeds.join(',')}), ${jobs} à la fois → ${out}`);

const t0 = Date.now();
let next = 0, failed = 0;
function play({ v, seed }) {
  return new Promise((done) => {
    const log = openSync(join(v.out, `log-${seed}.txt`), 'w');
    const p = spawn(process.execPath, [join(v.dir, 'tools/experts/play.mjs'), '--path', path, '--seed', String(seed), '--years', String(years), '--record', join(v.out, `record-${seed}.json`), ...(playOn ? ['--play-on'] : [])], { cwd: v.dir, stdio: ['ignore', log, log] });
    p.on('close', (code) => {
      closeSync(log);
      if (code) failed++;
      console.log(`${v.label} graine ${seed} : ${code ? `ÉCHEC (voir log-${seed}.txt)` : 'ok'} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      done();
    });
  });
}
await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, async () => { while (next < tasks.length) await play(tasks[next++]); }));
for (const v of versions) if (v.worktree) { try { git(repo, 'worktree', 'remove', '--force', v.dir); } catch { /* déjà parti */ } }

const runs = versions.map((v) => loadRun(v.out, v.label));
writeFileSync(join(out, 'report.html'), buildPage(runs));
for (const r of runs) {
  console.log(`${r.label} : ${r.games.length} parties, ${r.games.filter((g) => g.data.meta.wins.length).length} gagnées`);
  for (const p of r.patterns.slice(0, 8)) console.log(`  ${p.title} : ${p.leaders} dirigeants, ${p.games} parties`);
}
// La justesse du % de victoire (tools/analysis/accuracy.mjs), pour les versions dont les relevés ont la route (PR 305).
for (const v of versions) {
  const text = execFileSync(process.execPath, [join(here, 'accuracy.mjs'), v.out, '--json', join(v.out, 'accuracy.json')], { encoding: 'utf8' });
  writeFileSync(join(v.out, 'accuracy.txt'), text);
  console.log(`${v.label} : ${text.split('\n')[0]}`);
}
console.log(`rapport : ${join(out, 'report.html')}${failed ? ` · ${failed} parties en échec` : ''}`);
