// Robot « Gremlin » (docs/testing/qa.md) : appuie au hasard sur tout ce qu'un joueur voit, dans le vrai jeu, pendant que le
// temps passe. Il cherche les erreurs, l'écran figé, le temps qui ne repart plus, les textes troués, une partie abîmée. Chaque
// geste est noté : une panne sort avec les derniers gestes et la partie juste avant (dossier --out), pour la refaire.
// Usage : node tools/qa/gremlin.mjs [--sessions 8] [--minutes 5] [--jobs 4] [--from 0] [--web chemin/vers/web] [--out dossier]
// Une session = une page neuve ; langue, écran, mode sombre, partie neuve ou sauvegarde d'une version publiée changent avec
// son numéro, et le hasard aussi : la même session refait les mêmes choix (aux images près).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { availableParallelism, tmpdir } from 'node:os';
import { playwright, serve, openGame, loadGame, fixtures, fixture } from './browser.mjs';
import { Findings, crashOf } from './checks.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const WEB = resolve(arg('--web', fileURLToPath(new URL('../../web', import.meta.url)))), OUT = resolve(arg('--out', join(tmpdir(), 'gremlin')));
const SESSIONS = +arg('--sessions', 8), MIN = +arg('--minutes', 5), FROM = +arg('--from', 0), JOBS = +arg('--jobs', Math.min(4, availableParallelism()));
const SCREENS = [[2560, 1440], [1920, 1080], [3440, 1440], [1280, 720]], HOMES = ['rotterdam', 'singapour', 'bandar_abbas', 'churchill', 'hambourg', 'nampo', 'vancouver', 'lagos'], ADV = ['max', 'grace', 'leo', 'viktor', 'petruta'];
mkdirSync(OUT, { recursive: true });

const site = await serve(WEB), all = new Findings(), queue = Array.from({ length: SESSIONS }, (_, i) => FROM + i), saves = fixtures().reverse(); let presses = 0, days = 0;
await Promise.all(Array.from({ length: JOBS }, async () => { for (let k = queue.shift(); k != null; k = queue.shift()) await session(k).catch((e) => console.log(`session ${k} : ${e.message.split('\n')[0]}`)); }));
site.close();
writeFileSync(join(OUT, 'findings.json'), JSON.stringify(all.list(), null, 1));
console.log(`\n${SESSIONS} sessions, ${presses} gestes, ${Math.round(days)} jours de jeu : ${all.list().length} panne(s) différente(s).`);
for (const f of all.list()) console.log(`\n[${f.n} fois · ${f.at.join(', ')}] ${f.key}\n  ${f.text.replace(/\n/g, '\n  ')}`);
process.exit(0);

async function session(k) {
  const browser = await playwright().chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const [width, height] = SCREENS[k % 4], lang = k % 3 === 2 ? 'fr' : 'en', dark = k % 5 === 4, old = k % 2 === 1 ? saves[(k >> 1) % saves.length] : null;
  const label = `session ${k} (${old || `partie neuve ${HOMES[k % 8]}`}, ${width} × ${height}, ${lang}${dark ? ', sombre' : ''})`, F = new Findings(), t0 = Date.now();
  let page, trail = [], before = null;
  const keep = async (f, shot = true) => {
    const known = F.map.has(f.key); F.add(f, label);
    if (known) return;
    const name = `s${k}-${F.map.size}`;
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ ...f, label, trail: trail.slice(-60) }, null, 1));
    if (before) writeFileSync(join(OUT, `${name}-before.json`), before);
    if (shot) await page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 70, timeout: 8000 }).catch(() => {});
  };
  try {
    page = await openGame(await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' }), site.url, { lang, store: dark ? { 'pda-dark-mode': '1' } : {} });
    await page.evaluate(gremlin, { seed: 700 + k });
    if (old) await loadGame(page, fixture(old));
    else await page.evaluate(({ k, home, adv }) => window.__app.newGame({ seed: 500 + k, duration: 10, difficulty: ['normal', 'facile', 'tresdifficile'][k % 3], autoPause: k % 4 !== 2, guide: k % 4 === 0, hardcore: k % 8 === 6,
      companies: [{ name: ['Gremlin & Cie', '<b>Gras</b>', '{0} "L\'Étoile"', '🚢🚢🚢'][k % 4], human: true, homePort: home, advisor: adv }, { name: 'Rivale A', human: false, homePort: 'busan', leader: ['zafir', 'akinyi', 'lucia', 'hector'][k % 4] }, k % 10 === 4 ? { name: 'La Deuxième', human: true, homePort: 'houston' } : { name: 'Rivale B', human: false, homePort: 'houston', leader: ['lucia', 'hector', 'zafir', 'akinyi'][k % 4] }] }), { k, home: HOMES[k % 8], adv: ADV[k % 5] });
    while (Date.now() - t0 < MIN * 60000) {
      before = await page.evaluate(() => (window.__app.state ? JSON.stringify(window.__app.state) : null)) || before;
      const r = await Promise.race([page.evaluate(() => window.__gremlin(40)), new Promise((ok) => setTimeout(ok, 90000, 'figée'))]);
      if (r === 'figée') { trail = []; await keep({ key: 'page figée : plus de réponse en 90 s', text: `après ${presses} gestes` }, false); break; }
      trail.push(...r.trail); presses += r.trail.length; days += r.days;
      for (const f of r.findings) await keep(f);
      for (const e of page.errs.splice(0)) await keep(crashOf(e, 'à l\'écran'));
    }
  } finally {
    writeFileSync(join(OUT, `s${k}-trail.txt`), trail.join('\n'));
    all.merge(F.list());
    console.log(`${label} : ${Math.round((Date.now() - t0) / 1000)} s, ${F.map.size} panne(s)`);
    await Promise.race([browser.close(), new Promise((ok) => setTimeout(ok, 5000))]);
  }
}

// Dans la page : window.__gremlin(n) fait n gestes et rend ce qu'il a vu.
async function gremlin({ seed }) {
  const { Rng } = await import('./js/sim/util.js'), { tick } = await import('./js/sim/game.js'), { badNumbers, badText, badState } = await import('./__checks.js');
  const { PORTS } = await import('./js/data/ports.js'), { SHIP_TYPES } = await import('./js/data/ships.js'), { GOODS } = await import('./js/data/goods.js');
  const app = window.__app, rng = new Rng(seed), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), pick = (a) => a[Math.floor(rng.next() * a.length)];
  const ODD = ['', ' ', '0', '-1', '1e99', 'W'.repeat(40), '<b>x</b>', '{0}', '"\'`\\', '🚢', 'é à ü', '999999999'];
  const SKIP = /import|export|fichier|\bfile\b|télécharg|download|plein écran|full ?screen/i;
  const label = (e) => `${e.closest('.dialog-wrap') ? 'fenêtre' : e.closest('.scene-wrap') ? 'film' : e.closest('#panel') ? `page ${app.ui.panel?.type}/${app.ui.panel?.shownTab ?? ''}` : e.closest('#screen') ? 'accueil' : 'écran'} › ${(e.innerText || e.title || e.getAttribute('aria-label') || e.className || e.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 60)}`;
  const seen = (e) => { // ce que le joueur peut vraiment toucher : dans l'écran, rien par-dessus
    const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false;
    const x = r.x + r.width / 2, y = r.y + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const top = document.elementFromPoint(x, y); return !!top && (e.contains(top) || top.contains(e));
  };
  const all = () => [...document.querySelectorAll('button, summary, select, input, [role=button], [data-tab], a:not([href^=http])')].filter((e) => !e.disabled && e.offsetParent !== null && !SKIP.test(`${e.innerText} ${e.title}`) && e.type !== 'file');
  const touch = (e) => {
    if (e.tagName === 'SELECT') { const o = pick([...e.options]); if (o) { e.value = o.value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } return `choix ${o?.text}`; }
    if (e.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(e.type)) {
      const v = e.type === 'range' ? String(+(e.min || 0) + rng.next() * (+(e.max || 100) - +(e.min || 0))) : pick(ODD);
      e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); if (rng.next() < 0.3) e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return `écrit « ${v.slice(0, 20)} »`;
    }
    e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); e.click(); return 'presse';
  };
  const onMap = (dbl) => {
    const c = document.querySelector('#map'), x = innerWidth * (0.05 + 0.85 * rng.next()), y = innerHeight * (0.1 + 0.8 * rng.next()), o = { bubbles: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' };
    const top = document.elementFromPoint(x, y); if (!c.contains(top)) return 'carte cachée';
    for (let i = 0; i < (dbl ? 2 : 1); i++) { top.dispatchEvent(new PointerEvent('pointermove', o)); top.dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1 })); top.dispatchEvent(new PointerEvent('pointerup', o)); top.dispatchEvent(new MouseEvent('click', o)); }
    if (dbl) top.dispatchEvent(new MouseEvent('dblclick', o)); else if (rng.next() < 0.2) top.dispatchEvent(new WheelEvent('wheel', { ...o, deltaY: rng.next() < 0.5 ? -400 : 400, cancelable: true }));
    return `carte ${Math.round(x)},${Math.round(y)}`;
  };
  // Le temps, comme la boucle du jeu, mais vite : heure par heure, arrêté dès que le jeu demande le joueur.
  const pass = (n) => {
    let h = 0;
    for (; h < n && app.mode === 'game' && app.state && !app.state.over && !document.querySelector('.dialog-wrap, .scene-wrap'); h++) { const notes = tick(app.state, app.ctx, 1); if (notes.length && app.handleNotes(notes)) break; }
    app.refresh(); return h;
  };
  // Le joueur veut simplement continuer : il ferme tout ce qui est ouvert, puis lance le temps. S'il n'avance pas : panne.
  const alive = async () => {
    if (app.mode !== 'game' || !app.state || app.state.over || app.state.companies[app.ui.activeCompany]?.bankrupt) return null;
    for (let i = 0; i < 60 && document.querySelector('.dialog-wrap, .scene-wrap, #dialogs > *'); i++) {
      const box = [...document.querySelectorAll('.dialog-wrap, .scene-wrap, #dialogs > *')].pop(), b = [...box.querySelectorAll('button')].filter((e) => !e.disabled && e.offsetParent && !SKIP.test(e.innerText));
      if (i % 5 === 4) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); else (b.length ? b[i % 2 ? b.length - 1 : i % b.length] : box).click();
      await wait(i < 20 ? 120 : 500);
      if (app.mode !== 'game') return null;
    }
    const still = document.querySelector('.dialog-wrap, .scene-wrap, #dialogs > *');
    if (still) return { key: `fenêtre impossible à fermer : ${still.className}`, text: still.innerText.slice(0, 300) };
    if (app.boss) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    const t = app.state.t; let tries = 0;
    for (; tries < 12 && app.state?.t === t; tries++) { if (!app.speed && !document.querySelector('.dialog-wrap, .scene-wrap')) app.setSpeed(3); await wait(300); if (app.mode !== 'game') return null; }
    if (app.state && app.state.t === t && !document.querySelector('.dialog-wrap, .scene-wrap, #dialogs > *')) return { key: 'le temps ne repart plus', text: `vitesse ${app.speed}, ${tries} essais, page ${app.ui.panel?.type ?? 'aucune'}, visée ${!!app.map.aim}` };
    app.setSpeed(0); return null;
  };
  let count = 0;
  window.__gremlin = async (n) => {
    const trail = [], findings = []; let hours = 0;
    const add = (list) => { for (const f of list) if (!findings.some((x) => x.key === f.key)) findings.push(f); };
    for (let i = 0; i < n; i++) {
      count++; const r = rng.next(), t0 = performance.now(); let what;
      if (app.mode === 'title' && rng.next() < 0.3 && localStorage.getItem('portdattache.save.auto')) { app.loadSlot('auto'); what = 'Continuer'; }
      else if (r < 0.12 && app.mode === 'game') { const d = pick([1, 2, 5, 12]), h = pass(d * 24); hours += h; what = `temps : ${h} h`; }
      else if (r < 0.17) what = onMap(rng.next() < 0.3);
      else if (r < 0.22) { const key = pick([' ', '1', '2', '3', 'Escape', 'Tab', 'Backspace', 'm', 'a', 'Enter', 'ArrowDown']); (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); what = `touche ${key === ' ' ? 'Espace' : key}`; }
      else {
        let list = all(); const box = document.querySelectorAll('.dialog-wrap, .scene-wrap'), top = box[box.length - 1];
        if (top) list = list.filter((e) => top.contains(e) || rng.next() < 0.05); else if (app.ui.panel && rng.next() < 0.7) { const p = list.filter((e) => e.closest('#panel')); if (p.length) list = p; }
        const near = list.filter(seen); let e = pick(rng.next() < 0.75 && near.length ? near : list); if (e && !seen(e)) { e.scrollIntoView({ block: 'center' }); if (!seen(e)) e = pick(list.filter(seen)); }
        if (!e) what = 'rien à presser'; else { const l = label(e), twice = rng.next() < 0.06; what = `${touch(e)} ${l}`; if (twice && e.isConnected) { touch(e); what += ' (deux fois)'; } }
      }
      const ms = performance.now() - t0;
      trail.push(`${app.state ? Math.floor(app.state.t / 24) : '-'} j · ${what}`);
      if (ms > 2500 && !what.startsWith('temps')) add([{ key: `geste lent (plus de 2,5 s) : ${what.replace(/\d+/g, '#').slice(0, 60)}`, text: `${Math.round(ms)} ms` }]);
      await wait(rng.next() < 0.1 ? 350 : 10 + rng.next() * 40);
      if (count % 4 === 0) { for (const el of document.querySelectorAll('#panel, #hud, #toasts, #dialogs, #screen, #standings')) { const t = el.innerText || '', m = /[^\n]*(undefined|\bNaN\b|\[object |\$\{|\{\d\}|Infinity)[^\n]*/.exec(t.replaceAll('{0} "L\'Étoile"', '').replaceAll('{0}', '')); if (m) add(badText(m[0], `à l'écran (${app.ui.panel?.type ?? app.mode}/${app.ui.panel?.shownTab ?? ''})`)); } }
    }
    if (app.state) { add(badNumbers(app.state)); add(badState(app.state, { PORTS, SHIP_TYPES, GOODS })); }
    const nodes = document.querySelectorAll('*').length; if (nodes > 40000) add([{ key: 'la page grossit sans fin', text: `${nodes} éléments` }]);
    if (count % 80 === 0) { const f = await alive(); if (f) add([f]); trail.push('ferme tout, relance le temps'); }
    if (count % 400 === 0 && app.mode === 'game' && !app.state.settings.hardcore) { const { saveGame } = await import('./js/ui/save.js'); saveGame(app.state, 'auto'); app.loadSlot('auto'); trail.push('sauve et recharge'); }
    return { trail, findings, days: hours / 24 };
  };
}
