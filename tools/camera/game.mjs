// Le vrai jeu, ouvert pour être photographié (docs/proposals.md) : une version (ce dépôt, une branche, un dossier posé par-dessus), une
// sauvegarde, l'aspect du propriétaire, le temps arrêté. Utilisé par tools/camera/shoot.mjs ; à importer pour un script à part.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { fixture } from '../qa/browser.mjs';
import { launch, sleep } from './browsers.mjs';
export { sleep };

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 }).trim();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };

// ---------- La version photographiée ----------
// { web } un dossier web/ ; { ref } une branche ou un commit (copié une fois dans /tmp) ; { over } un dossier de prototype posé par-dessus
// (par-dessus origin/main, le jeu publié, quand rien d'autre n'est dit). Rend les dossiers à lire, le premier qui a le fichier l'emporte.
export function version({ web, ref, over } = {}, from = process.cwd()) {
  const layers = (over ? [].concat(over) : []).map((d) => { // copié sur la machine : le dossier partagé du projet répond lentement
    const dir = resolve(from, d), here = mkdtempSync('/tmp/pda-over-'); if (!existsSync(dir)) throw new Error(`Dossier introuvable : ${dir}`);
    cpSync(dir, here, { recursive: true }); return here;
  });
  if (web) return { layers: [...layers, resolve(from, web)], name: `${over ? 'prototype over ' : ''}a working copy` };
  const wanted = ref || 'origin/main', sha = git('rev-parse', wanted), dir = `/tmp/pda-camera/${sha}`;
  if (!existsSync(dir)) {
    const part = `${dir}.${process.pid}`; mkdirSync(part, { recursive: true });
    execFileSync('sh', ['-c', `git -C "$1" archive "$2" web | tar -x -C "$3"`, 'sh', ROOT, sha, part]);
    try { renameSync(part, dir); } catch { /* une autre prise de vue vient de la poser */ }
  }
  const title = git('log', '-1', '--format=%s', sha), released = title.match(/^Release (v[\d.]+)/)?.[1];
  return { layers: [...layers, join(dir, 'web')], name: `${over ? 'prototype over ' : ''}${released || wanted.replace(/^origin\//, '')} (${sha.slice(0, 8)})` };
}

// ---------- Le jeu servi ----------
// Sans carte graphique, le jeu remplace l'eau vivante et les tempêtes par un dessin plus simple. card : on laisse le processeur les peindre,
// lentement, pour voir ce que voit le joueur. __sharp : le fond de carte a fini de se peindre.
const patch = (f, s) => {
  if (/ui\/(mapgl|livingstage)\.js$/.test(f)) return s.replace(/failIfMajorPerformanceCaveat: true/g, 'failIfMajorPerformanceCaveat: false').replace('|| SOFT.test(cardName(gl))', '').replace(/slow: \d+/, 'slow: 1e9');
  if (f.endsWith('ui/mapstyle.js')) return s.replace(/(const exactReady = [^;]+;)/, '$1 window.__sharp = exactReady;');
  return s;
};
// L'heure du jeu : le 14 janvier à 16 h 45 (UTC), la nuit tombe sur l'Europe. Toujours la même, pour que deux photos se comparent.
const CLOCK = `{const D=Date,off=D.UTC(2027,0,14,16,45)-D.now();window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off)}static now(){return D.now()+off}}}`;
function serve(layers, { card, head }) {
  const srv = createServer(async (q, r) => {
    const f = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
    for (const d of layers) {
      let b; try { b = await readFile(join(d, f)); } catch { continue; }
      if (f === 'index.html') b = b.toString().replace('<head>', `<head><script>${head}</script>`); else if (card && f.endsWith('.js')) b = patch(f, b.toString());
      r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); return r.end(b);
    }
    srv.missing.add(f); r.writeHead(404); r.end();
  });
  srv.missing = new Set();
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

// Une sauvegarde : un fichier (.json ou .json.gz) ou un nom de tests/saves/. Celles de tests/saves/ sont jouées par l'ordinateur, qui n'encaisse
// jamais (plus de cent paiements en attente) : on en garde deux, comme chez un joueur.
export function readSave(name, from = process.cwd()) {
  const f = resolve(from, name); if (!existsSync(f)) { const s = JSON.parse(fixture(name)), mine = (s.payments || []).filter((p) => s.companies[p.company]?.human).slice(0, -2); s.payments = (s.payments || []).filter((p) => !mine.includes(p)); return s; }
  const b = readFileSync(f); return JSON.parse((b[0] === 0x1f ? gunzipSync(b) : b).toString());
}

// ---------- Le jeu ouvert ----------
// Dans le code passé à js() : app (le jeu), state (la partie), co (votre compagnie), imp('ui/x.js') (un module de la page), a (les arguments).
const NAMES = `const app = window.__app, state = app.state, co = state && app.mode === 'game' ? app.company() : null, imp = (f) => window.__imp('/js/' + f);`;
const GONE = '.intro, .dialog-wrap, .scene-wrap, .toast, .adv-box, .calm-card';
export async function openGame({ browser = 'chromium', layers, size = [2560, 1440], lang = 'en', store = {}, first = '', card = true } = {}) {
  const settings = { 'pda-lang': lang, 'pda-looks-told': '1', ...store };
  const head = `${CLOCK}window.__imp=(u)=>import(u);window.__bad=[];addEventListener('error',(e)=>__bad.push(e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno));addEventListener('unhandledrejection',(e)=>{const m=String(e.reason?.message||e.reason);if(!/play\\(\\)|user gesture|not allowed|aborted/i.test(m))__bad.push(m)});
if(!sessionStorage.__set){sessionStorage.__set=1;localStorage.clear();for(const[k,v]of Object.entries(${JSON.stringify(settings)}))localStorage.setItem(k,v)}${first}`;
  const srv = await serve(layers, { card, head: head.replace(/<\/script/gi, '<\\/script') }), url = `http://127.0.0.1:${srv.address().port}/`;
  const B = await launch(browser, url, size, { card });
  const g = { ...B, size, js: (code, ...a) => B.js(`${NAMES}${code}`, ...a), close: async () => { await B.close(); srv.closeAllConnections?.(); srv.close(); } };
  g.until = async (code, ms, ...a) => { const end = Date.now() + ms; for (;;) { if (await B.js(code, ...a)) return true; if (Date.now() > end) return false; await sleep(150); } };
  if (!await g.until('return !!window.__app?.handleNotes', 30000)) {
    const why = [...(await B.js('return window.__bad')), ...[...srv.missing].filter((f) => f.endsWith('.js')).map((f) => `${f} manque (un prototype fait sur une autre branche ? voir "ref")`)];
    await g.close(); throw new Error(`Le jeu ne démarre pas (${B.version}) : ${why.join(' | ')}`);
  }
  // La partie entre comme par « Continuer », puis le temps s'arrête et ce qui parle tout seul (films, fenêtres, bulles) s'en va.
  g.load = async (save) => {
    await g.js(`const { saveGame } = await imp('ui/save.js'), { migrate } = await imp('sim/migrations.js'), st = migrate(a[0]); if (st.settings) st.settings.autoPause = false; saveGame(st, 'auto');
      for (const e of document.querySelectorAll('.intro')) { e.click(); e.click(); e.remove(); } app.loadSlot('auto'); await new Promise((r) => setTimeout(r, 700));
      Object.defineProperty(app, 'speed', { configurable: true, get: () => 0, set() {} });`, save);
    await g.clear();
  };
  g.clear = () => g.js(`app.sceneQueue.length = 0; (await imp('ui/letter.js')).closeBack?.(); for (const e of document.querySelectorAll(a[0])) e.remove();`, GONE);
  g.look = (id) => g.js(`const m = await imp('ui/looks.js'), set = typeof a[0] === 'string' ? m.LOOKS.find((l) => l.id === a[0])?.set : a[0]; if (!set) throw new Error('Aspect inconnu : ' + a[0]); m.pose({ ...set, ...(a[1] || {}) }); app.map.dirty = true;`, id);
  // Le fond de carte d'abord, avec une mer légère (l'eau vivante ralentirait tout), puis l'aspect entier.
  g.paint = async (id, max = 60000) => {
    const pose = (more) => g.js(`const m = await imp('ui/looks.js'), set = typeof a[0] === 'string' ? m.LOOKS.find((l) => l.id === a[0])?.set : a[0]; if (!set) throw new Error('Aspect inconnu : ' + a[0]); m.pose({ ...set, ...a[1] }); app.map.dirty = true; window.__sharp = false; return m.LOOKS && (await imp('ui/mapstyle.js')).mapStyle();`, id, more);
    if (await pose({ sea: 'small' }) === 'classic') await sleep(900); else if (!await g.until('return window.__sharp', max)) console.log('  (la carte n\'a pas fini de se peindre)');
    await pose({});
  };
  g.box = (sel, pad = 0) => B.js(`const r = [...document.querySelectorAll(a[0])].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); if (!r.length) return null;
    const x = Math.max(0, Math.floor(Math.min(...r.map((q) => q.left)) - a[1])), y = Math.max(0, Math.floor(Math.min(...r.map((q) => q.top)) - a[1])), X = Math.min(innerWidth, Math.ceil(Math.max(...r.map((q) => q.right)) + a[1])), Y = Math.min(innerHeight, Math.ceil(Math.max(...r.map((q) => q.bottom)) + a[1])); return [x, y, X - x, Y - y];`, sel, pad);
  g.errors = () => B.js('return window.__bad.splice(0)');
  return g;
}
