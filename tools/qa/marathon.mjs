// Robot « Marathon » (docs/testing/qa.md) : des parties entières, jouées à la place d'un joueur humain, pour trouver ce qui
// casse. Le port d'attache, le conseiller choisi, la difficulté, la façon de jouer et la durée tournent d'une partie à
// l'autre. Il ne juge pas l'équilibre : seulement les erreurs, les valeurs impossibles, les textes troués ou restés en
// français dans la version anglaise, les jours trop lents, et une partie rechargée qui ne donne pas la même suite.
// Usage : node tools/qa/marathon.mjs [--games 66] [--years 10] [--from 0] [--jobs 4] [--web chemin/vers/web] [--out dossier]
//         --keep   garde aussi la partie à son dernier jour (game-K-end.json.gz)
//         --one K  une seule partie, la K-ième, dans ce processus (pour refaire une panne)
// Durée : une partie de dix ans prend une à trois minutes sur un cœur. Pas dans la CI ; lancé à la demande du propriétaire.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { availableParallelism, tmpdir } from 'node:os';
import { badNumbers, badText, badState, firstDiff, crashOf, Findings } from './checks.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const WEB = resolve(arg('--web', fileURLToPath(new URL('../../web', import.meta.url)))), YEARS = +arg('--years', 10), OUT = resolve(arg('--out', join(tmpdir(), 'marathon')));
mkdirSync(OUT, { recursive: true });
if (arg('--one', null) != null) await play(+arg('--one'));
else {
  const n = +arg('--games', 66), from = +arg('--from', 0), jobs = +arg('--jobs', availableParallelism()), queue = Array.from({ length: n }, (_, i) => from + i), t0 = Date.now();
  await Promise.all(Array.from({ length: jobs }, async () => {
    for (let k = queue.shift(); k != null; k = queue.shift()) await new Promise((ok) => {
      spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', k, '--years', YEARS, '--web', WEB, '--out', OUT, ...(process.argv.includes('--keep') ? ['--keep'] : [])], { stdio: ['ignore', 'inherit', 'inherit'], timeout: (YEARS * 3 + 5) * 60000, killSignal: 'SIGKILL' }).on('exit', (code, signal) => { if (code || signal) console.log(`partie ${k} : arrêtée (${signal ? 'figée, trop longue' : `code ${code}`}), dernier jour dans day-${k}.txt`); ok(); }); // un jour qui ne finit jamais gèle la partie : le délai le voit
    });
  }));
  const all = new Findings(); let days = 0;
  for (let k = from; k < from + n; k++) { const f = join(OUT, `game-${k}.json`); if (existsSync(f)) { const g = JSON.parse(readFileSync(f, 'utf8')); days += g.days; all.merge(g.findings); } else all.add({ key: 'partie sans résultat', text: `partie ${k}` }, `partie ${k}`); }
  writeFileSync(join(OUT, 'findings.json'), JSON.stringify(all.list(), null, 1));
  console.log(`\n${n} parties, ${Math.round(days / 365)} années jouées en ${Math.round((Date.now() - t0) / 1000)} s : ${all.list().length} panne(s) différente(s).`);
  for (const f of all.list()) console.log(`\n[${f.n} fois · ${f.at.join(', ')}] ${f.key}\n  ${f.text.replace(/\n/g, '\n  ')}`);
}

async function play(k) {
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en' }, configurable: true }); // la traduction anglaise, active
  const from = (p) => import(pathToFileURL(join(WEB, 'js', p)));
  const [{ makeContext }, { newGame, tick }, core, util, { PORTS }, { SHIP_TYPES }, { GOODS }, adv, i18n, mig, { ROADS }, { Planner }, base, { domination }, { reputation }, { legend }, { shadow }] = await Promise.all([
    'sim/context.js', 'sim/game.js', 'sim/core.js', 'sim/util.js', 'data/ports.js', 'data/ships.js', 'data/goods.js', 'sim/advisors.js', 'i18n.js', 'sim/migrations.js',
    'sim/brains/roads/index.js', 'sim/brains/planner.js', 'sim/brains/base.js', 'sim/brains/domination.js', 'sim/brains/reputation.js', 'sim/brains/legend.js', 'sim/brains/shadow.js'].map(from));
  const { newGuide } = await from('ui/guide.js').catch(() => ({}));
  const FIRST = { domination, reputation, legend, shadow }, KINDS = Object.keys(FIRST), IDS = Object.keys(PORTS), ADV = Object.keys(adv.ADVISOR_PATH), HARD = ['facile', 'normal', 'difficile', 'tresdifficile'];
  const home = IDS[k % IDS.length], advisor = ADV[k % ADV.length], kind = KINDS[(k >> 1) % 4], difficulty = HARD[(k * 3 + (k >> 2)) % 4], skilled = k % 3 !== 0, duration = [0, YEARS, 5][k % 3], hardcore = k % 7 === 3, two = k % 11 === 5;
  const second = home === 'busan' ? 'vancouver' : 'busan', label = `partie ${k} (${home}, ${advisor}, ${difficulty}, ${kind}${two ? ', 2 joueurs' : ''})`;
  const F = new Findings(), ctx = makeContext(), t0 = Date.now(), D = 24, seed = 9000 + k;
  const seats = [{ name: 'QA & Fils', human: true, homePort: home, logo: 'ancre' }, ...(two ? [{ name: 'la Deuxième', human: true, homePort: second, logo: 'ancre' }] : [])];
  // Un à trois dirigeants tirés au sort, comme l'écran de la nouvelle partie (ui/screens.js startFromSetup).
  const { castLeaders, leaderHome } = await from('sim/leaders.js'), { LEADER_ROSTER } = await from('data/leaders.js'), taken = new Set(seats.map((s) => s.homePort));
  for (const id of castLeaders(Array(1 + (k % 3)).fill('random'), new util.Rng(seed))) { const homePort = leaderHome(id, taken); taken.add(homePort); seats.push({ name: LEADER_ROSTER[id].company, human: false, homePort, leader: id, logo: 'ancre' }); }
  let st = newGame({ seed, duration, difficulty, hardcore, autoPause: true, victories: k % 5 === 4 ? { shadow: false } : {}, companies: seats }, ctx);
  if (k % 4 === 1 && newGuide) st.guide = newGuide(st);
  const humans = seats.map((s, i) => (s.human ? i : -1)).filter((i) => i >= 0);
  const brain = (i) => new (skilled ? Planner : base.Expert)(st, ctx, i, (skilled ? ROADS : FIRST)[KINDS[(KINDS.indexOf(kind) + i) % 4]], { mind: minds[i] ??= {} });
  for (const c of st.companies) c.insurance ??= 'complete'; // la formule par défaut, que le chargement écrit noir sur blanc
  const minds = {}; let xs = humans.map(brain);
  const report = (list, at) => { for (const x of list) F.add(x, `${label}, ${at}`); };
  const texts = new Map(); let overs = 0, dayNotes = [], slow = 0;
  const day = () => util.formatDate(st.t), english = JSON.parse(readFileSync(new URL('../i18n-ignore.json', import.meta.url), 'utf8'));
  i18n.registerNames(english.names); i18n.registerNames(seats.map((s) => s.name));
  const quiet = new Set(english.texts);
  const proper = new Set((readFileSync(join(WEB, 'js/data/names.js'), 'utf8').toLowerCase().match(/\p{L}+/gu))); // les noms tirés au sort (« Navegação Santos »)
  // Un texte de la partie : pas de trou, et rien de français une fois traduit (le même texte, aux nombres près, une fois).
  const read = (text, where) => {
    if (typeof text !== 'string') return;
    report(badText(text, where), day());
    const shape = text.replace(/\d[\d\s.,]*/g, '#');
    if (texts.has(shape) || !/[A-Za-zÀ-ÿ]{3}/.test(text) || quiet.has(text)) return;
    texts.set(shape, 1);
    const t1 = process.cpuUsage(), en = i18n.tr(text), ms = process.cpuUsage(t1).user / 1000, left = i18n.frenchWords(en).filter((w) => !proper.has(w.toLowerCase()));
    if (ms > 400) F.add({ key: `traduction lente ${where}`, text: `${Math.round(ms)} ms : ${text.slice(0, 160)}` }, `${label}, ${day()}`);
    report(badText(en, `${where} en anglais`), day());
    if (left.length) F.add({ key: `français resté ${where} : ${left.slice(0, 3).join(' ')}`, text: `${en.slice(0, 240)}` }, `${label}, ${day()}`);
  };
  const crash = (e, what) => {
    const c = crashOf(e, what), f = join(OUT, `crash-${k}.json`);
    F.add(c, `${label}, ${day()}`);
    if (!existsSync(f)) writeFileSync(f, JSON.stringify(st));
  };
  // La partie rechargée doit donner la même suite que celle restée ouverte : vingt jours sans le joueur, joués deux fois, une
  // fois sur une copie exacte de la partie, une fois sur la partie enregistrée puis relue. Les deux partent sans les calculs du
  // jour que les dirigeants gardent en mémoire (sim/brains/ahead.js marketOf) : les refaire change leurs choix, sans rien perdre.
  const replay = () => {
    try {
      const raw = JSON.stringify(st), A = mig.migrate(JSON.parse(raw)), B = structuredClone(st), before = firstDiff(JSON.parse(raw), JSON.parse(JSON.stringify(A))), at = `${label}, ${day()}`, cA = makeContext(), cB = makeContext();
      if (before) F.add({ key: `le chargement change la partie : ${before.split(' : ')[0].replace(/\.\d+/g, '[]')}`, text: before }, at);
      for (let d = 1; d <= 20 && !B.over; d++) {
        tick(B, cB, D); tick(A, cA, D);
        const diff = firstDiff(JSON.parse(JSON.stringify(B)), JSON.parse(JSON.stringify(A)));
        if (diff) { F.add({ key: `partie rechargée, suite différente : ${diff.split(' : ')[0].replace(/\.\d+/g, '[]')}`, text: `au jour ${d} : ${diff}` }, at); break; }
      }
      tick(st, ctx, 0); // les repères partagés (embargos levés, ports agrandis) reviennent à cette partie
    } catch (e) { crash(e, 'après rechargement'); }
  };
  // Une partie sur six : un joueur qui décroche au printemps et ne passe plus qu'un jour sur dix. Loin derrière les autres, il
  // entend et voit ce qu'un bon joueur ne voit jamais (la v0.110 gelait pour lui le premier jour d'un trimestre).
  const absent = k % 6 === 5, awake = () => !absent || st.t < 100 * D || Math.floor(st.t / D) % 10 === 0;
  let halted = 0, replays = 0;
  while (st.t < YEARS * 365 * D && halted < 40) {
    const t1 = process.cpuUsage(); let notes = []; // le temps du processeur, pas l'attente d'un ordinateur chargé
    try { notes = tick(st, ctx, 1); } catch (e) { crash(e, 'du temps'); halted++; }
    const ms = process.cpuUsage(t1).user / 1000; slow = Math.max(slow, ms);
    if (ms > 1000) F.add({ key: 'une heure de jeu prend plus d\'une seconde', text: `${Math.round(ms)} ms` }, `${label}, ${day()}`);
    dayNotes.push(...notes);
    if (notes.length) i18n.registerGameNames(st); // les noms de la partie, comme la boucle du jeu (main.js) : l'un d'eux change avec la langue
    for (const n of notes) for (const f of ['text', 'title', 'body', 'you']) read(n[f], `message ${n.kind}`);
    if (!awake() && st.t % D === 0) dayNotes = [];
    for (const x of xs) try { if (!x.c.bankrupt && awake()) x.hour(notes); } catch (e) { crash(e, 'du robot joueur (heure)'); }
    if (st.t % D) continue;
    writeFileSync(join(OUT, `day-${k}.txt`), `${label}, ${day()}\n`);
    for (const x of xs) try { if (!x.c.bankrupt && awake()) x.day(dayNotes); } catch (e) { crash(e, 'du robot joueur (jour)'); }
    dayNotes = [];
    // Le conseiller se choisit le deuxième mois, comme un joueur après son premier contrat ; il en change tous les 13 mois.
    const month = Math.floor(st.t / 730);
    if (st.t % (30 * D) === 0 && month >= 1) for (const i of humans) if (!st.companies[i].bankrupt) {
      const id = ADV[(k + i + Math.floor(month / 13)) % ADV.length];
      try { if (!st.companies[i].advisor.picked || st.companies[i].advisor.id !== id) adv.chooseAdvisor(st, i, id); adv.advisorRoute?.(st, st.companies[i]); } catch (e) { crash(e, 'du choix du conseiller'); }
    }
    if (st.t % (7 * D) === 0) { report(badState(st, { PORTS, SHIP_TYPES, GOODS }), day()); for (const n of st.news.filter((x) => st.t - x.t <= 7 * D)) read(n.text, 'journal'); }
    if (st.t % (30 * D) === 0) report(badNumbers(st), day());
    if (Math.floor(st.t / (300 * D)) > replays) { replays++; replay(); }
    if (st.over) { // une victoire ou la fin : le joueur continue sans limite, comme « Continuer sans fin »
      if (++overs > 6) break;
      read(st.over.reason, 'fin de partie');
      st.settings.duration = 0; if (st.over.kind) st.settings.victories[st.over.kind] = false; st.over = null; st.victoryClaimed = null;
      if (humans.every((i) => st.companies[i].bankrupt)) break;
    }
  }
  const days = Math.round(st.t / D);
  if (process.argv.includes('--keep')) writeFileSync(join(OUT, `game-${k}-end.json.gz`), gzipSync(JSON.stringify(st))); // la partie à son dernier jour
  writeFileSync(join(OUT, `game-${k}.json`), JSON.stringify({ k, label, days, secs: Math.round((Date.now() - t0) / 1000), slow: Math.round(slow), findings: F.list() }));
  console.log(`${label} : ${(days / 365).toFixed(1)} ans en ${Math.round((Date.now() - t0) / 1000)} s · ${overs} fin(s) · heure la plus lente ${Math.round(slow)} ms · ${core.shipsOf(st, 0).length} navires · ${F.list().length} panne(s)`);
}
