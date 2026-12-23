// Peint les images des options du navire (scenes.js) et les enregistre dans web/img/options/ : une boucle animée
// (<option>.webp) et une image fixe pour ☰ → Animations coupées (<option>-fixe.webp). Les voiles rotors portent la couleur de
// la compagnie : un fichier par couleur du jeu (rotors-<hex>.webp).
// Usage : node tools/yard-pictures/build.mjs [option,option…]   (toutes par défaut ; une minute environ)
// Il faut Playwright (déjà là dans les sessions Claude Code) et Python avec Pillow (encode.py).
import { createServer } from 'node:http';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { COLORS } from '../../web/js/ui/logos.js';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }

const HERE = fileURLToPath(new URL('.', import.meta.url)), WEB = join(HERE, '../../web'), OUT = join(WEB, 'img/options');
const FRAMES = 24, ONLY = process.argv[2]?.split(',');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const f = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '');
  try {
    let b = await readFile(f === 'js/scenes.js' ? join(HERE, 'scenes.js') : join(WEB, f || 'blank'));
    if (f.endsWith('livingstage.js')) b = b.toString().replace('failIfMajorPerformanceCaveat: true', 'failIfMajorPerformanceCaveat: false'); // sans carte graphique, le rendu logiciel convient
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(b);
  } catch { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>.</title>'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ deviceScaleFactor: 1 });
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
const names = (await page.evaluate(async () => { window.S = await import('/js/scenes.js'); return Object.keys(window.S.SCENES); })).filter((n) => !ONLY || ONLY.includes(n));

const tmp = await mkdtemp(join(tmpdir(), 'yard-pictures-'));
await mkdir(OUT, { recursive: true });
for (const name of names) {
  for (const color of name === 'rotors' ? COLORS.map((c) => c.id) : [COLORS[0].id]) {
    const file = name === 'rotors' ? `rotors-${color.slice(1)}` : name, dir = join(tmp, file);
    const shots = await page.evaluate(([name, color, n]) => Array.from({ length: n }, (_, i) => window.S.render(name, (i / n) * window.S.LOOP, color, 1)), [name, color, FRAMES]);
    await mkdir(dir);
    await Promise.all(shots.map((u, i) => writeFile(join(dir, `${String(i).padStart(2, '0')}.png`), Buffer.from(u.split(',')[1], 'base64'))));
    const r = spawnSync('python3', [join(HERE, 'encode.py'), dir, join(OUT, file)], { encoding: 'utf8' });
    if (r.status) { console.error(r.stderr); process.exitCode = 1; } else console.log(r.stdout.trim());
  }
}
await browser.close(); server.close(); await rm(tmp, { recursive: true });
