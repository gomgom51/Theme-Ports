// Les petites images du panneau « L'apparence du jeu » (web/js/ui/looks.js) et du menu ☰ → Scènes (film), prises dans le jeu : web/img/looks/*.webp.
// À refaire quand un style de carte, une mer, les courants, les navires de la carte ou les portraits changent de dessin.
// Usage : node tools/looks/pictures.mjs [map] [sea] [current] [bar] [view] [draw] [face] [look] [film]   (rien : tout ; une dizaine de minutes sans carte
// graphique ; Playwright : déjà là dans les sessions Claude Code). Une famille seule, ou une image : « look-owner ».
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }

const ROOT = fileURLToPath(new URL('../..', import.meta.url)), WEB = join(ROOT, 'web'), OUT = join(WEB, 'img/looks');
const SAVE = 'tests/saves/v11-bundle65.json.gz', SHIP = 'Estrella del Mar'; // une partie avec un navire en Méditerranée
const asked = process.argv.slice(2), wanted = (family, id) => !asked.length || asked.includes(family) || asked.includes(`${family}-${id}`);
const W = 2560, H = 1440; // l'écran de référence : une image y est posée pixel pour pixel (4 pixels pour 3 de l'interface)
const PAINT = 32000, PAPER = 40000; // le temps de peindre une carte quand le processeur fait aussi l'eau et les tempêtes (ms)

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
// L'eau vivante et les tempêtes demandent une carte graphique (ui/mapgl.js) : ici le processeur les calcule, lentement, pour que
// les images montrent ce que voit un joueur et non le dessin de remplacement.
function anyCard(code) {
  const out = code.replace('failIfMajorPerformanceCaveat: true', 'failIfMajorPerformanceCaveat: false').replace('|| SOFT.test(cardName(gl))', '').replace(/slow: \d+/, 'slow: 1e9');
  if (out.length === code.length || /SOFT\.test/.test(out)) throw new Error('ui/mapgl.js a changé : revoir anyCard');
  return out;
}
const server = createServer(async (req, res) => {
  const f = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
  try { let b = await readFile(join(WEB, f)); if (f.endsWith('ui/mapgl.js')) b = anyCard(b.toString()); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block', timezoneId: 'UTC' })).newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
// L'heure du jeu : le 14 janvier à 16 h 45, le soir tombe sur la Méditerranée (« Choix du capitaine » : moitié jour, moitié nuit).
await page.addInitScript(() => { const D = Date, off = D.UTC(2027, 0, 14, 16, 45) - D.now(); class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; });
await page.goto(`http://127.0.0.1:${server.address().port}/?dev`);
await page.waitForFunction(() => window.__app?.newGame);
await page.mouse.click(W / 2, H / 2); await page.keyboard.press('Space');
await page.evaluate(async ([save, ship]) => {
  localStorage.setItem('portdattache.save.1', save);
  localStorage.setItem('portdattache.save.1.meta', JSON.stringify({ t: 1, name: '.' }));
  await window.__app.loadSlot('1');
  await new Promise((r) => setTimeout(r, 1200));
  const app = window.__app, css = document.createElement('style');
  css.id = 'only-map'; css.textContent = 'body > :not(#map):not(canvas) { visibility: hidden !important; } #shot, #shot * { visibility: visible !important; }';
  document.head.append(css);
  app.sceneQueue.length = 0; app.speed = 0;
  const s = app.state.ships.find((x) => x.name === ship), v = s.voyage; // avancé jusqu'au large d'Alger
  for (let p = v.progress; p < v.progress + 9000; p += 20) { v.progress = p; const q = app.map.ctx.shipPosition(s); if (q.lon > 4.4 && q.lat > 30) break; }
  window.__least = app.map.minScale; app.map.minScale = 5;
}, [gunzipSync(await readFile(join(ROOT, SAVE))).toString(), SHIP]);
await mkdir(OUT, { recursive: true });

const look = (set) => page.evaluate(async (set) => { (await import('/js/ui/looks.js')).pose({ current: 'none', ...set }); window.__app.map.dirty = true; }, set);
const go = (lon, lat, scale) => page.evaluate(([lon, lat, scale]) => window.__app.map.setView(lon, -lat, scale), [lon, lat, scale]);
const bare = (on) => page.evaluate((on) => window.__app.map.setBare(on), on);
const wait = (ms) => page.waitForTimeout(ms);
// La carte se peint d'abord avec une mer légère : l'eau vivante, calculée par le processeur, la ralentirait.
let more = PAINT / 2; // la première carte attend aussi ses textures
async function scene(set, lon, lat, scale) { await look({ ...set, sea: 'small' }); await go(lon, lat, scale); await wait((/paper|dark/.test(set.map) ? PAPER : PAINT) + more); more = 0; await look(set); await wait(5000); }
// Le milieu de l'écran (w × h, décalé de dx, dy), ramené à la largeur `to`.
async function snap(w, h, dx = 0, dy = 0) {
  const shot = await page.screenshot({ clip: { x: (W - w) / 2 + dx, y: (H - h) / 2 + dy, width: w, height: h } });
  return `data:image/png;base64,${shot.toString('base64')}`;
}
const keep = async (name, { w, h, dx, dy, to = w, sharp = false }) => encode(name, await snap(w, h, dx, dy), { w, h, to, sharp });
// before : la même mer un moment plus tôt ; on garde alors le coin où il y a le plus de vagues (des bords nets qui ont bougé), bien au milieu.
async function encode(name, url, o) {
  const out = await page.evaluate(async ([url, { w, h, to, sharp, before }]) => {
    const read = async (u) => { const im = new Image(); im.src = u; await im.decode(); return im; }, im = await read(url);
    const canvas = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; };
    let best = [0, 0], most = -1;
    if (before) {
      const [now, old] = [im, await read(before)].map((x) => { const g = canvas(im.width, im.height).getContext('2d'); g.drawImage(x, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; });
      const at = (px, x, y) => px[(y * im.width + x) * 4], edge = (x, y) => Math.abs(at(now, x, y) - at(now, x + 2, y)) + Math.abs(at(now, x, y) - at(now, x, y + 2));
      for (let y = 0; y + h <= im.height; y += 10) for (let x = 0; x + w <= im.width; x += 10) {
        let sum = 0;
        for (let v = y + 12; v < y + h - 12; v += 2) for (let u = x + 24; u < x + w - 24; u += 2) sum += Math.min(edge(u, v), Math.abs(at(now, u, v) - at(old, u, v)));
        if (sum > most) { most = sum; best = [x, y]; }
      }
    }
    const c = canvas(to, Math.round((h * to) / w)), q = c.getContext('2d'); q.imageSmoothingQuality = 'high';
    q.drawImage(im, best[0], best[1], w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', sharp ? 1 : 0.9);
  }, [url, o]);
  const bytes = Buffer.from(out.split(',')[1], 'base64');
  await writeFile(join(OUT, `${name}.webp`), bytes);
  console.log(`${name}.webp`, `${Math.round(bytes.length / 102.4) / 10} Ko`);
}
const PIXELS = new Set(['classic', 'pixel', 'fine']);
const { LOOKS, DEFAULTS, ids } = await page.evaluate(async () => { const m = await import('/js/ui/looks.js'); return { LOOKS: m.LOOKS, DEFAULTS: m.LOOKS[0].set, ids: m.choices() }; });

for (const id of ids.map) { // les côtes d'Italie, sans rien dessus
  if (!wanted('map', id)) continue;
  await look({ ...DEFAULTS, map: id }); await bare(true); await go(11, 42.6, 14.7); await wait(id === 'paper' ? PAPER : PAINT);
  await keep(`map-${id}`, { w: 320, h: 180, sharp: PIXELS.has(id) }); await bare(false);
}
const SEAS = [...ids.sea].sort((a, b) => (a === 'living') - (b === 'living')); // l'eau vivante en dernier
if (ids.sea.some((id) => wanted('sea', id))) {
  await scene({ ...DEFAULTS, sea: 'small', surf: false }, -156, 40, 14); // le large du Pacifique nord
  for (const id of SEAS) { if (!wanted('sea', id)) continue; await look({ ...DEFAULTS, sea: id, surf: false }); await wait(3000); const before = await snap(700, 420); await wait(2500); await encode(`sea-${id}`, await snap(700, 420), { w: 240, h: 100, to: 240, before }); }
}
if (ids.current.some((id) => wanted('current', id))) {
  await bare(false); await scene(DEFAULTS, -66, 37.6, 14); // le Gulf Stream, au large de New York
  for (const id of ids.current) { if (!wanted('current', id)) continue; await look({ ...DEFAULTS, current: id }); await wait(4000); await keep(`current-${id}`, { w: 480, h: 270, to: 320 }); }
}
if (ids.bar.some((id) => wanted('bar', id))) { // l'angle des deux barres, avec l'interface autour
  await look(DEFAULTS); await go(11, 42.6, 14.7); await wait(PAINT);
  const only = await page.evaluate(() => { const css = document.querySelector('#only-map'), was = css.textContent; css.textContent = '.adv-box, .calm-card, #toasts, .badge { display: none !important; }'; return was; });
  for (const id of ids.bar) { if (!wanted('bar', id)) continue; await look({ ...DEFAULTS, bar: id }); await page.evaluate(() => window.__app.refresh()); await wait(1500); await keep(`bar-${id}`, { w: 320, h: 180, dx: (W - 320) / 2, dy: (180 - H) / 2 }); }
  await page.evaluate((was) => { document.querySelector('#only-map').textContent = was; }, only);
}
if (ids.view.some((id) => wanted('view', id))) {
  await scene(DEFAULTS, 4.4, 37.7, 22);
  for (const id of ids.view) { if (!wanted('view', id)) continue; await look({ ...DEFAULTS, view: id }); await wait(4000); await keep(`view-${id}`, { w: 320, h: 180, dy: id === 'side' ? -18 : -4 }); }
}
for (const id of ids.draw) { // la poupe d'un cargo, telle que dans les panneaux
  if (!wanted('draw', id)) continue;
  await look({ ...DEFAULTS, draw: id });
  await page.evaluate(async () => {
    document.querySelector('#shot')?.remove();
    const { pixelShipMarkup } = await import('/js/ui/pixelship.js'), box = document.createElement('div');
    box.id = 'shot'; box.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center'; box.innerHTML = pixelShipMarkup('multipurpose', { laden: true, color: '#e5484d', logo: 'ancre', name: 'Estrella', seed: 'a' });
    box.firstChild.style.cssText = 'position:relative;width:300px;height:170px;display:block'; document.body.append(box);
  });
  await wait(1500); await keep(`draw-${id}`, { w: 260, h: 150, dx: -68, dy: 0, sharp: true });
  await page.evaluate(() => document.querySelector('#shot').remove());
}
// Un visage dans son style, sans son cadre : [x, y, côté] du morceau gardé, dans le dessin de 160.
async function face(name, style, who, [x, y, side]) {
  await look({ ...DEFAULTS, face: style });
  const url = await page.evaluate(async ([style, who, x, y, side]) => {
    const m = await import('/js/ui/portraits.js');
    for (let i = 0; i < 100 && m.shownStyle() !== style; i++) await new Promise((r) => setTimeout(r, 100));
    const im = m.bareImage(who, {}, style === 'chunky' ? 80 : 160), a = document.createElement('canvas'), b = document.createElement('canvas');
    a.width = a.height = im.width; a.getContext('2d').putImageData(im, 0, 0);
    b.width = b.height = side; const g = b.getContext('2d'), k = im.width / 160; g.imageSmoothingEnabled = false; g.drawImage(a, x * k, y * k, side * k, side * k, 0, 0, side, side);
    return b.toDataURL();
  }, [style, who, x, y, side]);
  await encode(name, url, { w: side, h: side, to: side, sharp: true });
}
for (const id of ids.face) if (wanted('face', id)) await face(`face-${id}`, id, 'petruta', [0, 0, 160]);
const WHO = { chart: ['max', [30, 0, 100]], owner: ['akinyi', [28, 0, 100]], console: ['petruta', [32, 6, 100]], paper: ['lucia', [22, 4, 100]], night: ['viktor', [28, 0, 100]] };
for (const { id, set } of LOOKS) { // un navire au large d'Alger, et quelqu'un
  if (!wanted('look', id)) continue;
  const [who, at] = WHO[id];
  await face(`who-${id}`, set.face, who, at);
  await scene(set, 6.5, 41, 22);
  await keep(`look-${id}`, { w: 500, h: 300, dx: -5, dy: 72, to: 305 });
}
// Où jouent les films (☰ → Scènes, FILM_PLACES) : tout l'écran, le même film sur le côté, au milieu, ou pas de film. L'interface en
// « Très grande » et sans opportunités : à la taille d'une vignette, on voit le film.
if (['side', 'center', 'off'].some((id) => wanted('film', id))) {
  await look({ ...DEFAULTS, sea: 'small' }); // en vignette, l'eau vivante ne se voit pas et ralentirait le film
  await page.evaluate(async () => {
    document.querySelector('#only-map').textContent = '#opps, .adv-box, .calm-card, #toasts { display: none !important; }';
    (await import('/js/ui/scale.js')).setUiSize('xl'); const app = window.__app; app.map.minScale = window.__least; app.close(); app.refresh();
  });
  await wait(1000); await page.evaluate(() => window.__app.map.fitWorld()); await wait(PAINT);
  for (const id of ['side', 'center', 'off']) {
    if (!wanted('film', id)) continue;
    await page.evaluate(async ([id, ship]) => {
      const m = await import('/js/ui/scenes.js'), app = window.__app, s = app.state.ships.find((x) => x.name === ship);
      document.querySelector('.sf-keys .shut')?.click(); document.querySelector('.scene-wrap .dialog-close')?.click();
      m.setScenesOn(id !== 'off'); m.setCenterFilmsOn(id === 'center'); await new Promise((r) => setTimeout(r, 1500));
      s.crew = 0; // le film des matelots, en plein jour : il se lit le mieux en petit
      app.handleNotes([{ kind: 'crew', company: s.owner, shipId: s.id, text: `L'équipage du ${s.name} a gagné en expérience : une spécialité à choisir (fiche du navire → Équipage).` }]);
    }, [id, SHIP]);
    await wait(10000); await keep(`film-${id}`, { w: W, h: H, to: 480 });
  }
}
await browser.close(); server.close();
