// La photo de chaque vue du bureau (web/js/ui/officeview.js), pour le jeu sans carte graphique, animations coupées, et pour les
// films : un PNG par niveau, de jour et de nuit, et views.json (la place de la vue dans la pièce), lus par export.py.
// Usage : node tools/office-rooms/views.mjs <dossier>   (Playwright : déjà là dans les sessions Claude Code)
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }

const WEB = join(fileURLToPath(new URL('.', import.meta.url)), '../../web'), OUT = process.argv[2];
const server = createServer(async (req, res) => {
  const f = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '');
  try {
    let b = await readFile(join(WEB, f));
    if (f.endsWith('livingstage.js')) b = b.toString().replace('failIfMajorPerformanceCaveat: true', 'failIfMajorPerformanceCaveat: false'); // sans carte graphique, le rendu logiciel convient
    res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); res.end(b);
  } catch { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>.</title>'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
await mkdir(OUT, { recursive: true });
const at = {};
for (let tier = 0; tier < 5; tier++) for (const night of [false, true]) {
  const shot = await page.evaluate(async ([tier, night]) => {
    const { officeView, PHOTO } = await import('/js/ui/officeview.js'), { Stage } = await import('/js/ui/livingstage.js');
    const v = officeView(tier, night), st = new Stage(document.createElement('canvas'));
    st.size(v.w, v.h); v.frame(st, PHOTO);
    return { url: st.canvas.toDataURL('image/png'), at: [v.x, v.y, v.w, v.h] };
  }, [tier, night]);
  at[tier + 1] = shot.at;
  await writeFile(join(OUT, `${tier + 1}${night ? 'b' : ''}.png`), Buffer.from(shot.url.split(',')[1], 'base64'));
}
await writeFile(join(OUT, 'views.json'), JSON.stringify(at));
await browser.close(); server.close();
