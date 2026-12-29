// Robot « Saboteur » (docs/testing/qa.md) : abîme exprès ce qui entoure la partie (sauvegardes coupées, stockage plein ou
// interdit, deux onglets, fichiers faux) et pousse la partie à l'extrême (sans argent, sans navire, tout en grève, tous les
// événements le même jour…), puis regarde si le jeu tient : pas d'erreur, un message clair, la bonne sauvegarde intacte, et
// toutes les pages s'ouvrent. Les états extrêmes sont fabriqués : certains ne se voient jamais en jeu, le rapport le dit.
// Usage : node tools/qa/saboteur.mjs [--only mot] [--jobs 4] [--web chemin/vers/web] [--out dossier]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableParallelism, tmpdir } from 'node:os';
import { playwright, serve, openGame, loadGame, fixtures, fixture } from './browser.mjs';
import { Findings, crashOf } from './checks.mjs';
import { SCREENS } from './screens.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const WEB = resolve(arg('--web', fileURLToPath(new URL('../../web', import.meta.url)))), OUT = resolve(arg('--out', join(tmpdir(), 'saboteur'))), ONLY = arg('--only', '');
const LAST = fixtures().filter((f) => f.startsWith('v12')).pop() || fixtures().pop(), LONG = 'v9-bundle56';
mkdirSync(OUT, { recursive: true });
const SAVE = 'portdattache.save.';

// ---------- Les sauvegardes et la page ----------
// Chaque épreuve : (outils) → rien si tout va bien, ou une phrase qui dit ce qui ne va pas.
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('#toasts .toast-text')].map((e) => e.innerText).join(' | '));
const mode = (p) => p.evaluate(() => window.__app.mode);
const pass = (p, days) => p.evaluate(async (days) => { const { tick } = await import('./js/sim/game.js'); const app = window.__app; for (let h = 0; h < days * 24 && !app.state.over; h++) { const n = tick(app.state, app.ctx, 1); if (n.length) app.handleNotes(n); if (h % 24 === 0) { document.querySelectorAll('.dialog-wrap .btn.ghost').forEach((b) => b.click()); document.querySelectorAll('.scene-wrap, .dialog-wrap').forEach((e) => e.remove()); } } app.refresh(); return app.state.t; }, days);
const again = async (T, p) => { const q = await openGame(p.context(), T.url, { keep: true }); return q; };
const PAGE = {
  'sauvegarde automatique coupée en deux': async (T) => {
    const p = await T.open(); await loadGame(p, fixture(LAST));
    await p.evaluate((S) => { window.__app.toTitle(); const v = localStorage.getItem(`${S}auto`); localStorage.setItem(`${S}auto`, v.slice(0, v.length >> 1)); }, SAVE);
    await p.evaluate(() => window.__app.loadSlot('auto')); await p.waitForTimeout(400);
    if (await mode(p) !== 'title') return 'une partie s\'ouvre quand même'; if (!await toasts(p)) return 'aucun message';
  },
  'sauvegarde du joueur abîmée (serrée)': async (T) => {
    const p = await T.open(); await loadGame(p, fixture(LAST));
    for (const cut of [0.5, 0.999]) {
      await p.evaluate(async ({ S, cut }) => { const { saveGame } = await import('./js/ui/save.js'); saveGame(window.__app.state, '1', 'Essai'); const v = localStorage.getItem(`${S}1`); localStorage.setItem(`${S}1`, v.slice(0, Math.floor(v.length * cut))); window.__app.toTitle(); window.__app.loadSlot('1'); }, { S: SAVE, cut }); await p.waitForTimeout(400);
      if (await mode(p) !== 'title') return `coupée à ${cut} : une partie s'ouvre quand même`; if (!await toasts(p)) return 'aucun message';
      await loadGame(p, fixture(LAST));
    }
  },
  'fiche de sauvegarde illisible': async (T) => {
    const p = await T.open(); await loadGame(p, fixture(LAST)); await p.evaluate((S) => { window.onbeforeunload = null; localStorage.setItem(`${S}2.meta`, '{oups'); localStorage.setItem(`${S}3.meta`, 'null'); localStorage.setItem(`${S}4.meta`, '{}'); }, SAVE);
    const q = await again(T, p); if (!await q.locator('.title-buttons').count()) return 'l\'accueil ne s\'affiche plus';
    const b = q.locator('.title-buttons .btn.ghost').first(); await b.click(); await q.waitForTimeout(400); const t = await q.evaluate(() => document.querySelector('#screen').innerText); if (/undefined|NaN/.test(t)) return `liste des sauvegardes : ${/.*(undefined|NaN).*/.exec(t)[0]}`;
  },
  'stockage plein': async (T) => {
    const p = await T.open(); await loadGame(p, fixture(LAST));
    const kept = await p.evaluate((S) => { const v = localStorage.getItem(`${S}auto`); let n = 1 << 20; for (let i = 0; n > 64;) try { localStorage.setItem(`plein${i}`, 'x'.repeat(n)); i++; } catch { n >>= 1; } return v.length; }, SAVE);
    const t = await p.evaluate(() => window.__app.state.t); await p.evaluate(() => { window.__app.state.settings.autoPause = false; });
    await p.evaluate(() => { const app = window.__app; const id = setInterval(() => { document.querySelectorAll('.scene-wrap, .dialog-wrap').forEach((e) => e.remove()); app.setSpeed(3); }, 200); setTimeout(() => clearInterval(id), 14000); }); await p.waitForTimeout(14500);
    if (await p.evaluate(() => window.__app.state.t) - t < 24 * 7) return 'le temps n\'a pas avancé d\'une semaine : non vérifié';
    const now = await p.evaluate((S) => { try { return JSON.parse(localStorage.getItem(`${S}auto`)).t; } catch { return 'perdue'; } }, SAVE); if (now === 'perdue') return `la sauvegarde d'avant (${kept} caractères) est perdue`;
    if (await p.evaluate(async () => { const { saveGame } = await import('./js/ui/save.js'); return saveGame(window.__app.state, '1', 'Essai'); })) return 'la sauvegarde du joueur se dit réussie, stockage plein';
  },
  'stockage interdit par le navigateur': async (T) => {
    const c = await T.context(); await c.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('interdit', 'SecurityError'); } }); });
    const p = await openGame(c, T.url); T.watch(p); await p.evaluate(() => window.__app.newGame({ seed: 5, companies: [{ name: 'Sans mémoire', human: true, homePort: 'lagos' }] })); await pass(p, 20); if (await mode(p) !== 'game') return 'la partie ne démarre pas';
  },
  'fichiers faux importés': async (T) => {
    const p = await T.open(); await loadGame(p, fixture(LAST)); const t = await p.evaluate(() => window.__app.state.seed);
    const good = JSON.parse(fixture(LAST)), files = { vide: '', texte: 'bonjour', nombre: '42', nul: 'null', liste: '[]', objet: '{}', 'sans navires': JSON.stringify({ ...good, ships: undefined }), 'sans compagnies': JSON.stringify({ ...good, companies: [] }), 'version future': JSON.stringify({ ...good, version: 99 }), 'port inconnu': JSON.stringify({ ...good, ships: good.ships.map((s) => (s.port ? { ...s, port: 'atlantide' } : s)) }), 'modèle inconnu': JSON.stringify({ ...good, ships: good.ships.map((s, i) => (i ? s : { ...s, type: 'galion' })) }), 'marché vide': JSON.stringify({ ...good, market: {} }) }, bad = [];
    for (const [name, text] of Object.entries(files)) {
      await p.evaluate(() => document.querySelectorAll('.toast, .dialog-wrap').forEach((e) => e.remove()));
      const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 8000 }), p.evaluate(() => { window.__app.importSave(); })]); await fc.setFiles({ name: 'partie.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await p.waitForTimeout(700);
      const said = await toasts(p), ok = await p.evaluate(() => !!window.__app.state?.companies?.length && window.__app.mode === 'game'), errs = p.errs.splice(0);
      if (!said) bad.push(`${name} : aucun message`); if (!ok) bad.push(`${name} : la partie en cours est perdue`); if (errs.length) bad.push(`${name} : ${errs[0].message}`);
      if (/JSON|undefined|token|property|read/i.test(said)) bad.push(`${name} : message de machine au joueur, « ${said.slice(0, 120)} »`);
      await loadGame(p, fixture(LAST));
    }
    void t; if (bad.length) return bad.join('\n');
  },
  'issues définitives dans deux onglets': async (T) => {
    const p = await T.open(); await p.evaluate(() => { window.__app.newGame({ seed: 9, hardcore: true, autoPause: false, companies: [{ name: 'Une seule', human: true, homePort: 'lagos' }] }); }); await p.waitForTimeout(300);
    const q = await again(T, p); await q.evaluate(() => window.__app.loadSlot('hardcore')); await pass(q, 8); await q.evaluate(async () => { const { saveHardcore } = await import('./js/ui/save.js'); return saveHardcore(window.__app.state); });
    const r = await p.evaluate(async () => { const { saveHardcore } = await import('./js/ui/save.js'); return saveHardcore(window.__app.state); }); if (r !== 'stale') return `l'onglet en retard écrase la partie (${r})`;
  },
  'réglages impossibles dans le stockage': async (T) => {
    const { KEYS } = await import(new URL(`file://${WEB}/js/ui/storage.js`)); const c = await T.context();
    const store = Object.fromEntries(Object.values(KEYS).filter((k) => typeof k === 'string' && k !== 'pda-lang').map((k, i) => [k, ['oups', '{}', '-1', 'NaN', 'null'][i % 5]]));
    const p = await openGame(c, T.url, { store }); T.watch(p); await loadGame(p, fixture(LAST)); await pass(p, 5); await sweep(p, true);
  },
  'fenêtre minuscule puis géante, langue et nuit changées en route': async (T) => {
    const p = await T.open(); await loadGame(p, fixture(LAST));
    for (const [width, height] of [[320, 240], [5120, 1440], [800, 2000], [1920, 1080]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(250); await p.evaluate(async () => { const { setLang, getLang } = await import('./js/i18n.js'); setLang(getLang() === 'fr' ? 'en' : 'fr'); window.__app.open('office'); }); await p.waitForTimeout(250); }
  },
};

// ---------- La partie poussée à l'extrême ----------
// real : un joueur peut s'y trouver ; sinon l'état est fabriqué et une panne y compte moins.
const EXTREMES = {
  'ruiné, très endetté': { real: true, run: ({ me }) => { me.cash = -5e7; me.debt = 8e7; } },
  'cinq mille milliards en caisse': { run: ({ me }) => { me.cash = 5e12; } },
  'plus un seul navire': { real: true, run: ({ st }) => { st.ships = st.ships.filter((s) => s.owner !== 0); } },
  'tous les rivaux ont disparu': { real: true, run: ({ st }) => { for (const c of st.companies.slice(1)) { c.bankrupt = true; c.cash = 0; } st.ships = st.ships.filter((s) => s.owner === 0); } },
  'aucun contrat ni navire à vendre': { run: ({ st }) => { st.contracts = st.contracts.filter((c) => st.ships.some((s) => s.cargo?.contractId === c.id || s.pendingDelivery === c.id || s.plan?.contractId === c.id)); st.offers = []; st.used = []; } },
  'tous les événements le même jour': { run: ({ st, EVENTS, rng }) => { for (const e of EVENTS) if (!e.possible || e.possible(st)) e.run(st, rng); } },
  'cent vingt navires': { run: ({ st }) => { const own = st.ships.filter((s) => s.owner === 0 && !s.cargo && s.status === 'port'), src = own.length ? own : st.ships.filter((s) => s.status === 'port' && !s.cargo); for (let i = 0; i < 120; i++) st.ships.push({ ...structuredClone(src[i % src.length]), id: st.nextId++, owner: 0, name: `Clone ${i}` }); } },
  'flotte à bout, soutes vides': { real: true, run: ({ st }) => { for (const s of st.ships) { s.condition = 1; if (s.status === 'port') s.fuel = 0; } } },
  'confiance et vertu à zéro': { real: true, run: ({ me }) => { me.confidence = 0; me.virtue = 0; me.reputation = 0; me.secretInfamy = 100; } },
  'confiance et vertu à cent': { real: true, run: ({ me }) => { me.confidence = 100; me.virtue = 100; me.reputation = 100; } },
  'canaux fermés, tous les ports en grève': { run: ({ st, PORTS }) => { for (const p of Object.keys(PORTS)) st.strikes[p] = st.t + 24 * 20; for (const c of ['suez', 'panama']) st.canals[c] = { closed: true, until: st.t + 24 * 60 }; } },
  'noms bizarres': { real: true, run: ({ st }) => { const N = ['<img src=x onerror=alert(1)>', '{0}', '', '"\'`\\', 'W'.repeat(32), '🚢⚓', 'constructor', 'undefined', '$1 $& $$']; st.ships.forEach((s, i) => { s.name = N[i % N.length]; }); st.companies.forEach((c, i) => { c.name = N[(i * 3) % N.length] || ' '; }); } },
  'trente ans plus tard': { run: ({ st }) => { st.t += 24 * 365 * 30; } },
  'joueur en faillite': { real: true, run: ({ st, me }) => { me.cash = -9e9; me.debt = 9e9; me.bankNotice = st.t - 24 * 400; } },
  'dernier jour de la partie': { real: true, run: ({ st }) => { st.settings.duration = Math.ceil(st.t / (24 * 365)) || 1; st.t = st.settings.duration * 365 * 24 - 24 * 3; } },
};

// Toutes les pages, tous leurs onglets, tous les replis ouverts : une erreur ou un texte troué sort ici.
const sweep = (p, quick = false) => p.evaluate(async (quick) => {
  const { badText, badNumbers } = await import('./__checks.js'), app = window.__app, st = app.state, out = [], wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  if (!st || app.mode !== 'game') return out;
  const { PORTS } = await import('./js/data/ports.js'), { showScene } = await import('./js/ui/scenes.js'); void showScene;
  const mine = st.ships.filter((s) => s.owner === 0).slice(0, quick ? 2 : 6).map((s) => s.id), rivals = st.ships.filter((s) => s.owner !== 0).slice(0, 2).map((s) => s.id), ports = Object.keys(PORTS).filter((_, i) => i % (quick ? 16 : 5) === 0);
  const pages = [['fleet'], ['broker'], ['office'], ['markets'], ['news'], ['help'], ['alerts'], ['advisor'], ['ports'], ...['domination', 'reputation', 'legend', 'shadow'].map((v) => ['victory', v]), ...[...mine, ...rivals].map((id) => ['ship', id]), ...ports.map((id) => ['port', id])];
  const look = (where) => { const t = document.querySelector('#panel').innerText || '', m = /[^\n]*(undefined|\bNaN\b|\[object |\$\{|Infinity)[^\n]*/.exec(st.ships.some((s) => s.name === 'undefined') ? t.replaceAll('undefined', '') : t); if (m) out.push(...badText(m[0], where)); if (t.trim().length < 5) out.push({ key: `page vide ${where}`, text: t }); };
  for (const [type, id] of pages) {
    try { app.open(type, id ?? null); } catch (e) { out.push({ key: `page ${type} ne s'ouvre pas : ${e.message.replace(/\d+/g, '#').slice(0, 80)}`, text: (e.stack || '').split('\n').slice(0, 6).join('\n') }); continue; }
    await wait(15);
    for (const t of [null, ...[...document.querySelectorAll('#panel .tabs [data-tab]')].slice(1).map((b) => b.dataset.tab)]) {
      try { if (t) app.openTab(t); document.querySelectorAll('#panel details.fold:not([open]) > summary').forEach((s) => s.click()); } catch (e) { out.push({ key: `onglet ${type}/${t} ne s'ouvre pas : ${e.message.replace(/\d+/g, '#').slice(0, 80)}`, text: (e.stack || '').split('\n').slice(0, 6).join('\n') }); }
      await wait(15); look(`${type}/${t ?? ''}`);
    }
  }
  app.close(); out.push(...badNumbers(st)); return out;
}, quick);
const push = (p, name) => p.evaluate(async ({ src }) => {
  const app = window.__app, st = app.state, { EVENTS } = await import('./js/sim/events.js'), { PORTS } = await import('./js/data/ports.js'), { Rng } = await import('./js/sim/util.js');
  (0, eval)(`(${src})`)({ st, me: st.companies[0], EVENTS, PORTS, rng: new Rng(3) }); app.refresh();
}, { src: EXTREMES[name].run.toString() });

// ---------- Tout lancer ----------
const site = await serve(WEB), F = new Findings(), t0 = Date.now(), done = [], jobs = [];
for (const [name, run] of Object.entries(PAGE)) jobs.push([`sauvegardes : ${name}`, async (T) => { const r = await run(T); if (r) T.add({ key: `${name}`, text: r }); }]);
for (const [name, run] of Object.entries(SCREENS)) jobs.push([`écran : ${name}`, async (T) => { const r = await run(T, fixture('v12-bundle70')); if (r) T.add({ key: name, text: r }); }]); // les bugs déjà corrigés, sur la partie où ils ont été prouvés
for (const name of Object.keys(EXTREMES)) for (const save of [LAST, LONG]) jobs.push([`extrême : ${name}${EXTREMES[name].real ? '' : ' (fabriqué)'}, ${save}`, async (T) => {
  const p = await T.open(save === LONG ? 'fr' : 'en'); await loadGame(p, fixture(save)); await push(p, name);
  for (const f of await sweep(p, save === LONG)) T.add(f); await pass(p, 45); for (const f of await sweep(p, true)) T.add(f);
}]);
for (const save of fixtures()) jobs.push([`ancienne partie ${save}`, async (T) => { const p = await T.open(); await loadGame(p, fixture(save)); for (const f of await sweep(p, true)) T.add(f); await pass(p, 12); for (const f of await sweep(p, true)) T.add(f); }]);
const queue = jobs.filter(([n]) => n.includes(ONLY)), total = queue.length;
await Promise.all(Array.from({ length: +arg('--jobs', Math.min(4, availableParallelism())) }, async () => {
  const browser = await playwright().chromium.launch();
  for (let j = queue.shift(); j; j = queue.shift()) {
    const [name, run] = j, pages = [], contexts = [], t1 = Date.now(); let late = 0;
    const T = { url: site.url, add: (f) => F.add(f, name), watch: (p) => pages.push(p), context: async () => { const c = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' }); contexts.push(c); c.on('page', (p) => pages.push(p)); return c; }, open: async (lang) => openGame(await T.context(), site.url, { lang }) };
    let n = 0; const add = T.add; T.add = (f) => { n++; add(f); };
    await Promise.race([run(T).catch((e) => T.add({ key: `épreuve arrêtée : ${e.message.split('\n')[0].slice(0, 120)}`, text: e.message.slice(0, 500) })), new Promise((ok) => { late = setTimeout(ok, 150000); }).then(() => T.add({ key: 'épreuve de plus de 150 s', text: name }))]); clearTimeout(late);
    for (const p of new Set(pages)) for (const e of p.errs || []) T.add(crashOf(e, 'à l\'écran'));
    done.push(name); console.log(`${n ? '✗' : '✓'} ${name} (${Math.round((Date.now() - t1) / 1000)} s)${n ? ` : ${n}` : ''}`);
    await Promise.all(contexts.map((c) => c.close().catch(() => {})));
  }
  await browser.close();
}));
site.close();
writeFileSync(join(OUT, 'findings.json'), JSON.stringify(F.list(), null, 1));
console.log(`\n${total} épreuves en ${Math.round((Date.now() - t0) / 1000)} s : ${F.list().length} panne(s) différente(s).`);
for (const f of F.list()) console.log(`\n[${f.n} fois · ${f.at.join(' | ')}] ${f.key}\n  ${f.text.replace(/\n/g, '\n  ')}`);
process.exit(0);
