// La vitesse du jeu, dans un navigateur caché : à comparer d'une version à l'autre sur la même machine, jamais à citer comme celle
// d'un joueur (pas de carte graphique ici : la carte du monde y coûte bien plus qu'en vrai). Règles : docs/code-health.md.
//   node tools/speed.mjs                                   cette version
//   node tools/speed.mjs --root /tmp/pda-main              une autre (git worktree add /tmp/pda-main origin/main)
//   --save v9-bundle56   la partie jouée (tests/saves/)    --page fleet   la page ouverte pendant la mesure (none : aucune)
//   --slow 4             processeur ralenti 4 fois         --seconds 12   durée de la mesure à la vitesse 3
// Ce qu'il dit : l'accueil (ms avant sa première image), puis, en jouant : images par seconde, part du temps occupée, blocages de
// plus de 50 ms (nombre, total, le plus long), mémoire ; et les images de la carte par seconde, temps arrêté. À la fin, en
// 2560 × 1440, nuit à l'heure réelle affichée (le réglage du propriétaire, ui/looks.js), il zoome sur deux styles de carte : le plus
// long blocage, et les copies qui figent la page dans Firefox (code-health.md, « Two kinds of canvas ») : il doit y en avoir zéro.
// Les tempêtes n'y sont pas (elles demandent une carte graphique).
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright, serve, fixture } from './qa/browser.mjs';

const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : or; };
const root = resolve(arg('root', fileURLToPath(new URL('..', import.meta.url)))), save = arg('save', 'v9-bundle56'), panel = arg('page', 'fleet');
const slow = +arg('slow', 1), seconds = +arg('seconds', 12), SPEED = 3;

const site = await serve(join(root, 'web')), browser = await playwright().chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })).newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
await page.addInitScript(() => {
  if (!sessionStorage.getItem('speed')) { sessionStorage.setItem('speed', '1'); localStorage.setItem('pda-lang', 'en'); localStorage.setItem('pda-looks-told', '1'); }
  window.speedLong = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.speedLong.push(e.duration); }).observe({ entryTypes: ['longtask'] });
});

const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
// Joue `ms` à cette vitesse, films et fenêtres retirés pour que le temps ne s'arrête pas ; rend les images du jeu et de la carte.
const play = (speed, ms) => page.evaluate(async ({ speed, ms }) => {
  const app = window.__app, frame = app.map.frame, out = { images: 0, map: 0 }, end = performance.now() + ms;
  app.map.frame = function (...a) { out.map++; return frame.apply(this, a); };
  const count = () => { out.images++; if (performance.now() < end) requestAnimationFrame(count); };
  requestAnimationFrame(count);
  while (performance.now() < end) {
    for (const e of document.querySelectorAll('.dialog-wrap, .small-film')) e.remove();
    app.sceneQueue.length = 0;
    if (app.speed !== speed) app.setSpeed(speed);
    await new Promise((ok) => setTimeout(ok, 60));
  }
  app.setSpeed(0);
  app.map.frame = frame;
  return out;
}, { speed, ms });

await page.goto(`${site.url}?dev`);
await page.waitForFunction(() => window.__app?.map);
const first = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now());
await page.waitForTimeout(1000);
await page.evaluate(async (raw) => {
  const { saveGame } = await import('./js/ui/save.js'), { hideScreen } = await import('./js/ui/screens.js'), state = JSON.parse(raw);
  state.settings.autoPause = false;
  saveGame(state, 'auto');
  window.__app.loadSlot('auto');
  hideScreen();
  for (const e of document.querySelectorAll('.intro')) e.click();
}, fixture(save));
await page.waitForTimeout(1500);
const still = await play(0, 3000);
await page.evaluate((p) => { window.__app.close(); if (p !== 'none') window.__app.open(p); }, panel);
await page.waitForTimeout(500);
await page.evaluate(() => { window.speedLong.length = 0; });
const a = await read(), run = await play(SPEED, seconds * 1000), b = await read();
const long = await page.evaluate(() => window.speedLong);
await cdp.send('HeapProfiler.collectGarbage');
const heap = await cdp.send('Runtime.getHeapUsage'), total = long.reduce((x, y) => x + y, 0);

// Les copies d'une toile que Firefox garde sur la carte graphique vers une toile qu'il garde dans le processeur, en zoomant.
await page.setViewportSize({ width: 2560, height: 1440 });
await page.evaluate(() => {
  const P = CanvasRenderingContext2D.prototype, waits = (window.speedWaits = {}), SMALL = 128 * 128;
  const card = (c) => { const g = c.getContext('2d'); return !g || (c.width * c.height >= SMALL && !g.getContextAttributes().willReadFrequently); };
  for (const k of ['drawImage', 'createPattern']) {
    const real = P[k];
    P[k] = function (src, ...a) {
      if (src instanceof HTMLCanvasElement && card(src) && !card(this.canvas)) {
        const at = (new Error().stack.split('\n')[2] || '').match(/[\w-]+\.js:\d+/)?.[0];
        waits[at] = (waits[at] || 0) + 1;
      }
      return real.call(this, src, ...a);
    };
  }
  window.__app.close();
});
await page.evaluate(async () => { (await import('./js/ui/mapambient.js')).setNightShown(true); });
let stuck = 0; // le plus long blocage en zoomant (ms)
for (const style of ['seasons', 'pixel']) {
  await page.evaluate(async (v) => { (await import('./js/ui/mapstyle.js')).setMapStyle(v); window.__app.map.fitWorld(); window.__app.map.dirty = true; }, style);
  await page.mouse.move(1500, 650);
  await page.waitForTimeout(3000); // les tuiles et les lumières du monde entier
  await page.evaluate(() => { window.speedLong.length = 0; });
  for (const way of [-1, 1]) {
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, way * 100); await page.waitForTimeout(40); }
    await page.waitForTimeout(1500);
  }
  stuck = Math.max(stuck, ...await page.evaluate(() => window.speedLong));
}
const waits = Object.entries(await page.evaluate(() => window.speedWaits));

console.log(`${root}\npartie ${save}, page ${panel}, vitesse ${SPEED}, ${seconds} s${slow > 1 ? `, processeur ralenti ${slow} fois` : ''}`);
console.log(`accueil            ${Math.round(first)} ms avant la première image`);
console.log(`en jouant          ${Math.round(run.images / seconds)} images par seconde, occupé ${Math.round((b.TaskDuration - a.TaskDuration) / seconds * 100)} % du temps`);
console.log(`blocages > 50 ms   ${long.length}, ${Math.round(total)} ms en tout, le plus long ${Math.round(Math.max(0, ...long))} ms`);
console.log(`temps arrêté       ${Math.round(still.map / 3)} images de la carte par seconde`);
console.log(`mémoire            ${Math.round(heap.usedSize / 1e6)} Mo d'objets, ${Math.round((heap.backingStorageSize || 0) / 1e6)} Mo de tables (routes, cartes) ; les images peintes n'y sont pas`);
console.log(`zoom, la nuit      le plus long blocage ${Math.round(stuck)} ms`);
console.log(`attentes (Firefox) ${waits.length ? `À CORRIGER, ${waits.map(([at, n]) => `${at} : ${n} fois`).join(' ; ')}` : 'aucune en zoomant'}`);
if (waits.length) process.exitCode = 1;
if (errors.length) { console.log(`ERREURS : ${errors.join(' ; ')}`); process.exitCode = 1; }
await browser.close();
site.close();
