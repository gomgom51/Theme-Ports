// Le vrai jeu dans un navigateur caché, pour les robots gremlin et saboteur (docs/testing/qa.md).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const playwright = () => { try { return require('playwright'); } catch { return require('playwright-core'); } };

const SAVES = fileURLToPath(new URL('../../tests/saves/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json' };
export const fixtures = () => readdirSync(SAVES).filter((f) => f.endsWith('.json.gz')).map((f) => f.replace('.json.gz', ''));
export const fixture = (name) => gunzipSync(readFileSync(join(SAVES, `${name}.json.gz`))).toString('utf8');

export async function serve(web) {
  const checks = fileURLToPath(new URL('checks.mjs', import.meta.url));
  const s = createServer(async (req, res) => {
    const f = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
    try { const b = await readFile(f === '__checks.js' ? checks : join(web, f)); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  return { url: `http://localhost:${s.address().port}/`, close: () => s.close() };
}

// Une page du jeu, l'introduction passée. page.errs : les erreurs de la page, texte et pile. Images plafonnées à 15 par
// seconde et mer calme : sans carte graphique, plusieurs pages se partagent la machine.
export async function openGame(context, url, { lang = 'en', keep = false, store = {} } = {}) {
  const page = await context.newPage();
  page.errs = [];
  page.on('pageerror', (e) => { if (!/AbortError|NotAllowedError|NotSupportedError|play\(\) request/.test(`${e.name} ${e.message}`)) page.errs.push({ message: e.message, stack: e.stack || e.message }); });
  await page.addInitScript(({ lang, keep, store }) => {
    try {
      if (!sessionStorage.getItem('qa')) { if (!keep) localStorage.clear(); for (const [k, v] of Object.entries({ 'pda-lang': lang, 'pda-map-sea': 'small', 'pda-map-surf': '0', 'pda-looks-told': '1', ...store })) localStorage.setItem(k, v); sessionStorage.setItem('qa', '1'); }
    } catch { /* stockage coupé exprès */ }
    const raf = window.requestAnimationFrame.bind(window); let queue = new Map(), id = 0, last = 0, armed = false;
    window.requestAnimationFrame = (cb) => { queue.set(++id, cb); if (!armed) { armed = true; raf(function w(t) { if (t - last < 66) return raf(w); last = t; armed = false; const q = queue; queue = new Map(); q.forEach((f) => { try { f(t); } catch (e) { setTimeout(() => { throw e; }); } }); }); } return id; };
    window.cancelAnimationFrame = (n) => { queue.delete(n); };
  }, { lang, keep, store });
  await page.goto(url);
  await page.waitForFunction(() => window.__app?.handleNotes, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  for (let k = 0; k < 12 && await page.locator('.intro').count(); k++) { await page.keyboard.press('Space'); await page.waitForTimeout(400); }
  await page.evaluate(() => document.querySelectorAll('.intro').forEach((e) => e.remove()));
  return page;
}
// Une sauvegarde (texte JSON) chargée comme le fait « Continuer ».
export const loadGame = (page, raw) => page.evaluate(async (raw) => {
  const { saveGame } = await import('./js/ui/save.js'), { migrate } = await import('./js/sim/migrations.js');
  saveGame(migrate(JSON.parse(raw)), 'auto');
  window.__app.loadSlot('auto');
}, raw);
