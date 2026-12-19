// Banc d'essai des testeurs agents (docs/testing/profiles.md) : sert web/, garde une page Chromium ouverte en
// 2560 × 1440 (l'écran de référence) et prend ses ordres en HTTP (client : pd.sh, à côté).
// Usage : setsid nohup node tools/playtest/serve.mjs <port> [en|fr] > log 2>&1 &   (une instance par testeur)
// WEB=/chemin/vers/web pour jouer une autre version (un worktree d'une branche) ; par défaut le web/ de ce dépôt.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const CTRL = Number(process.argv[2] || 9301), LANG = process.argv[3] || 'en';
const WEB = process.env.WEB || fileURLToPath(new URL('../../web', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json' };
const files = createServer(async (req, res) => {
  const f = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
  try { const b = await readFile(join(WEB, f)); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => files.listen(0, '127.0.0.1', ok));
const browser = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
browser.on('disconnected', () => process.exit(1));
const page = await (await browser.newContext({ viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1, serviceWorkers: 'block' })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 300)));
await page.addInitScript((l) => { try { if (!sessionStorage.getItem('h')) { localStorage.clear(); localStorage.setItem('pda-lang', l); sessionStorage.setItem('h', '1'); } } catch {} }, LANG);
// Plusieurs testeurs se partagent quatre cœurs : animations plafonnées à 15 images par seconde (mêmes captures).
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  let queue = new Map(), id = 0, last = 0, armed = false;
  window.requestAnimationFrame = (cb) => {
    queue.set(++id, cb);
    if (!armed) { armed = true; raf(function w(t) { if (t - last < 66) return raf(w); last = t; armed = false; const q = queue; queue = new Map(); q.forEach((f) => f(t)); }); }
    return id;
  };
  window.cancelAnimationFrame = (n) => { queue.delete(n); };
});
await page.goto(`http://localhost:${files.address().port}/`);
await page.waitForFunction(() => window.__app?.handleNotes);
await page.evaluate(() => {
  const app = window.__app; let v = app.speed || 0; window.__freeze = true;
  Object.defineProperty(app, 'speed', { configurable: true, get: () => v, set: (x) => { v = window.__freeze ? 0 : x; } });
});
// advance(h) : joue heure par heure comme la vraie boucle, s'arrête là où le jeu s'arrêterait (décision, scène, navire
// sans ordres). Entre deux commandes, l'horloge est gelée (__freeze) : le jeu n'avance pas pendant que le testeur réfléchit.
await page.evaluate(() => {
  window.__advance = async (hours, anyway) => {
    const app = window.__app, { tick } = await import('./js/sim/game.js');
    const { waitsForOrders } = await import('./js/sim/orders.js');
    const open = [...document.querySelectorAll('.dialog-wrap, .scene-wrap')];
    if (open.length && !window.__force) return { refused: 'a window or scene is open: answer or close it first (POST /eval, or /click)', open: open.map((e) => e.innerText.trim().slice(0, 160)) };
    // Comme le jeu avec la pause auto : le temps ne repart pas tant qu'un navire attend vos ordres (sauf « anyway », le bouton ▶).
    const waiting = () => app.state.ships.filter((s) => app.state.companies[s.owner]?.human && waitsForOrders(s));
    const w0 = waiting();
    if (w0.length && !anyway && app.state.settings.autoPause) return { refused: 'ships wait for orders (the game stays paused): give them orders, or add 1 to play on anyway', waiting: w0.map((s) => `${s.name} at ${s.port}`) };
    const kinds = []; let h = 0, stopped = false;
    for (; h < hours && !app.state.over; h++) {
      const notes = tick(app.state, app.ctx, 1);
      if (notes.length) { kinds.push(...notes.map((n) => n.kind)); if (app.handleNotes(notes)) { stopped = true; h++; break; } }
      if (app.state.settings.autoPause && waiting().length > w0.length) { stopped = true; h++; break; }
    }
    app.speed = 0; app.refresh();
    const { formatDate } = await import('./js/sim/util.js');
    return { gameOver: app.state.over ? { reason: app.state.over.reason, winner: app.state.companies[app.state.over.winner]?.name ?? null, victory: app.state.over.kind ?? null } : undefined, hoursPlayed: h, stopped, date: formatDate(app.state.t), waiting: waiting().map((s) => `${s.name} at ${s.port}`), notes: [...new Set(kinds)], dialogs: [...document.querySelectorAll('.dialog-wrap h2, .dialog-wrap h3, .scene-wrap')].map((e) => e.textContent.trim().slice(0, 80)) };
  };
});
// autopilot(jours, flotte, tempérament) : avance vite avec l'IA des concurrents aux commandes des navires de la compagnie
// active (et des achats et ventes de navires si flotte), en répondant seule aux paiements, douanes, détournements et
// saisies. Elle cache fenêtres et films : réservée aux chasseurs et aux mises en place, jamais aux testeurs à l'aveugle.
await page.evaluate(() => {
  window.__autopilot = async (days, fleet, leaning) => {
    const app = window.__app, st = app.state, cid = app.ui.activeCompany ?? 0;
    const { tick } = await import('./js/sim/game.js');
    const { aiShipIdle, aiDaily } = await import('./js/sim/ai.js');
    const { Rng, formatDate } = await import('./js/sim/util.js');
    const { isIdle, shipsOf, netWorth } = await import('./js/sim/core.js');
    const { collect, resolution } = await import('./js/sim/payments.js');
    const { resolveCase } = await import('./js/sim/shady.js');
    const { resolveSeized } = await import('./js/sim/dark.js');
    const { resolveHijack } = await import('./js/sim/piracy.js');
    const rng = (window.__aprng ||= new Rng(4321)), me = st.companies[cid];
    const hadAi = !!me.ai, tmpAi = !hadAi && (fleet || !!leaning); if (tmpAi) me.ai = { skill: 1, nextFleet: st.t + 30 * 24, daring: false, leaning: leaning || null };
    const seen = {};
    for (let d = 0; d < days && !st.over; d++) {
      for (let q = 0; q < 4; q++) {
        for (const s of shipsOf(st, cid)) if (isIdle(s) && !s.hijacked && !s.seized) aiShipIdle(st, app.ctx, rng, s);
        const notes = tick(st, app.ctx, 6);
        for (const n of notes) {
          if (n.company != null && n.company !== cid) continue;
          seen[n.kind] = (seen[n.kind] || 0) + 1;
          try {
            if (n.kind === 'payment') { const p = st.payments.find((x) => x.id === n.paymentId); if (p) { resolution(st, rng, p); collect(st, rng, p.id, 'accepter'); } }
            if (n.kind === 'customs') resolveCase(st, rng, n.caseId, 'payer');
            if (n.kind === 'hijack') resolveHijack(st, rng, n.shipId, 'payer');
            if (n.kind === 'seized') resolveSeized(st, app.ctx, rng, n.shipId, 'payer');
          } catch {}
        }
      }
      if (fleet && !me.bankrupt) aiDaily(st, app.ctx, rng, me);
    }
    if (tmpAi) delete me.ai;
    document.querySelectorAll('.dialog-wrap, .scene-wrap').forEach((e) => e.remove());
    if (st.over) { app.handleNotes([{ kind: 'over', text: st.over.reason, winner: st.over.winner, victory: st.over.kind }]); return { gameOver: { reason: st.over.reason, winner: st.companies[st.over.winner]?.name ?? null, victory: st.over.kind ?? null, date: formatDate(st.over.t) }, date: formatDate(st.t) }; }
    app.speed = 0; app.refresh();
    return { date: formatDate(st.t), cash: Math.round(me.cash), netWorth: Math.round(netWorth(st, cid)), ships: shipsOf(st, cid).length, notesSeen: seen };
  };
});
// routine(jours) : comme advance, en cliquant « Encaisser » sur les paiements sans choix ; s'arrête sur tout le reste.
await page.evaluate(() => {
  window.__routine = async (days, anyway) => {
    const app = window.__app, end = app.state.t + days * 24, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const { formatDate } = await import('./js/sim/util.js');
    const opened = () => [...document.querySelectorAll('.dialog-wrap, .scene-wrap')];
    const out = (stop, extra = {}) => ({ stop, date: formatDate(app.state.t), collected, collectedList: list.slice(-12), ...extra });
    let collected = 0; const list = [];
    for (let guard = 0; guard < 4000; guard++) {
      await wait(120);
      if (app.state.over) return out('game over', { reason: app.state.over.reason, winner: app.state.companies[app.state.over.winner]?.name ?? null, victory: app.state.over.kind ?? null, text: opened().map((e) => e.innerText.trim().slice(0, 900)) });
      const open = opened();
      if (open.length) {
        const d = open[0], btn = d.matches('.dialog-wrap') ? d.querySelector('[data-guide=collect]') : null;
        const other = d.matches('.dialog-wrap') ? [...d.querySelectorAll('button')].filter((b) => b !== btn && !/^(Later|Plus tard|×|✕)$/.test(b.innerText.trim()) && b.offsetParent) : [];
        if (btn && !other.length) { list.push(btn.innerText.trim().replace(/\s+/g, ' ')); btn.click(); collected++; await wait(400); continue; }
        return out('a window or film needs you', { text: d.innerText.trim().slice(0, 1200) });
      }
      if (app.state.t >= end) return out('done');
      const r = await window.__advance(Math.min(24, end - app.state.t), anyway);
      if (r.refused && r.waiting) return out('ships wait for orders', { waiting: r.waiting });
      if (r.refused) continue;
      if (r.stopped) { await wait(450); if (!opened().length) return out('stopped: a ship waits for orders or the game paused', { waiting: r.waiting, notes: r.notes }); }
    }
    return out('guard');
  };
});
// Les ordres, en HTTP sur 127.0.0.1 (la liste complète est en tête de pd.sh).
const body = (req) => new Promise((ok) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => ok(d)); });
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), q = Object.fromEntries(u.searchParams), send = (o) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o, null, 1)); };
  try {
    if (u.pathname === '/eval') {
      const code = await body(req);
      const out = await page.evaluate(`(async () => { const app = window.__app; ${code} })()`);
      return send({ ok: true, out, errors: errors.splice(0) });
    }
    if (u.pathname === '/autopilot') return send({ ok: true, out: await page.evaluate(([d, f, l]) => window.__autopilot(d, f, l), [Number(q.days || 30), q.fleet === '1', q.leaning || null]), errors: errors.splice(0) });
    if (u.pathname === '/routine') return send({ ok: true, out: await page.evaluate(([d, a]) => window.__routine(d, a), [Number(q.days || 30), q.anyway === '1']), errors: errors.splice(0) });
    if (u.pathname === '/advance') return send({ ok: true, out: await page.evaluate(([h, a]) => window.__advance(h, a), [Number(q.h || 24), q.anyway === '1']), errors: errors.splice(0) });
    if (u.pathname === '/shot') {
      const opts = { path: q.path, type: q.path.endsWith('.png') ? 'png' : 'jpeg', ...(q.path.endsWith('.png') ? {} : { quality: 80 }) };
      if (q.sel) await page.locator(q.sel).first().screenshot(opts);
      else if (q.clip) { const [x, y, width, height] = q.clip.split(',').map(Number); await page.screenshot({ ...opts, clip: { x, y, width, height } }); }
      else await page.screenshot(opts);
      return send({ ok: true, path: q.path });
    }
    if (u.pathname === '/click') {
      if (q.sel) await page.locator(q.sel).first().evaluate((el) => { el.scrollIntoView({ block: 'center' }); el.click(); }, null, { timeout: 4000 }); // clic DOM : la page utilise le zoom CSS, les coordonnées souris des locators peuvent tomber à côté
      else await page.mouse.click(Number(q.x), Number(q.y));
      await page.waitForTimeout(Number(q.wait || 250));
      return send({ ok: true, errors: errors.splice(0) });
    }
    if (u.pathname === '/hover') {
      if (q.sel) await page.locator(q.sel).first().hover({ timeout: 4000, force: true }); else await page.mouse.move(Number(q.x), Number(q.y));
      await page.waitForTimeout(Number(q.wait || 600));
      return send({ ok: true, tip: await page.evaluate(() => [...document.querySelectorAll('.game-tip.show, [role=tooltip]')].filter((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map((e) => e.innerText.trim()).filter(Boolean).slice(0, 3)) });
    }
    if (u.pathname === '/wheel') { await page.mouse.move(Number(q.x), Number(q.y)); await page.mouse.wheel(0, Number(q.dy || -300)); await page.waitForTimeout(400); return send({ ok: true }); }
    if (u.pathname === '/live') {
      const ms = Math.min(15000, Number(q.ms || 4000));
      const out = await page.evaluate(async ([ms, sp]) => { const app = window.__app, t0 = app.state?.t; window.__freeze = false; app.setSpeed?.(sp); await new Promise((r) => setTimeout(r, ms)); window.__freeze = true; app.speed = 0; return { gameHoursPassed: (app.state?.t ?? 0) - (t0 ?? 0) }; }, [ms, Number(q.speed || 1)]);
      return send({ ok: true, out, errors: errors.splice(0) });
    }
    if (u.pathname === '/buttons') {
      const out = await page.evaluate((sel) => [...document.querySelectorAll(`${sel} button, ${sel} [role=button], ${sel} a, ${sel} [data-tab], ${sel} [data-panel]`)].filter((e) => e.offsetParent && !e.disabled).map((e) => { const r = e.getBoundingClientRect(), z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1; return `${(e.innerText || e.title || e.getAttribute('aria-label') || e.dataset.tab || e.dataset.panel || '').trim().replace(/\s+/g, ' ').slice(0, 60)} @${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)}`; }).filter((x) => !x.startsWith(' @')).slice(0, 150), q.sel || 'body');
      return send({ ok: true, out });
    }
    if (u.pathname === '/status') {
      const out = await page.evaluate(async () => {
        const app = window.__app, st = app.state; if (!st || app.mode === 'title') return { mode: app.mode };
        const { formatDate } = await import('./js/sim/util.js'); const { netWorth, shipsOf } = await import('./js/sim/core.js'); const { waitsForOrders } = await import('./js/sim/orders.js');
        const cid = app.ui.activeCompany ?? 0, me = st.companies[cid], M = (v) => `$${(v / 1e6).toFixed(2)}M`;
        const titles = [...document.querySelectorAll('[title]')].map((e) => e.getAttribute('title'));
        const lvl = (document.body.innerText.match(/Level \d\/5[^\n]*/) || [])[0];
        return { date: formatDate(st.t), over: st.over ? { reason: st.over.reason, winner: st.companies[st.over.winner]?.name ?? null, victory: st.over.kind ?? null } : null,
          cash: M(me.cash), debt: M(me.debt || 0), netWorth: M(netWorth(st, cid)), office: lvl,
          reputation: titles.filter((t) => /^(Reputation|Trust|Virtue)\b/.test(t)).slice(0, 3),
          victories: titles.filter((t) => /: you are at \d+ ?%/.test(t)),
          ships: shipsOf(st, cid).length, waiting: shipsOf(st, cid).filter(waitsForOrders).map((s) => `${s.name} at ${s.port}`),
          ranking: st.companies.filter((c) => !c.bankrupt).map((c) => [c.name, netWorth(st, c.id)]).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${M(v)}`) };
      });
      return send({ ok: true, out, errors: errors.splice(0) });
    }
    if (u.pathname === '/savefile') {
      const txt = await page.evaluate(() => JSON.stringify(window.__app.state));
      const { writeFile } = await import('node:fs/promises'); await writeFile(q.path, txt);
      return send({ ok: true, path: q.path, bytes: txt.length });
    }
    if (u.pathname === '/loadfile') {
      const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 8000 }), page.evaluate(() => { window.__app.importSave(); return 1; })]);
      await fc.setFiles(q.path); await page.waitForTimeout(2500);
      return send({ ok: true, out: await page.evaluate(async () => { const { formatDate } = await import('./js/sim/util.js'); return { mode: window.__app.mode, date: window.__app.state ? formatDate(window.__app.state.t) : null }; }), errors: errors.splice(0) });
    }
    if (u.pathname === '/select') {
      const el = page.locator(q.sel).first();
      const r = await el.selectOption({ label: q.label }).catch(async () => el.selectOption(q.label));
      await page.waitForTimeout(300);
      return send({ ok: true, selected: r, options: await el.evaluate((s) => [...s.options].map((o) => o.text)), errors: errors.splice(0) });
    }
    if (u.pathname === '/key') { await page.keyboard.press(q.k); await page.waitForTimeout(250); return send({ ok: true }); }
    if (u.pathname === '/wait') { await page.waitForTimeout(Number(q.ms || 1000)); return send({ ok: true, errors: errors.splice(0) }); }
    if (u.pathname === '/text') { const t = await page.locator(q.sel || 'body').first().innerText({ timeout: 4000 }); return send({ ok: true, text: t.slice(0, Number(q.max || 6000)) }); }
    res.writeHead(404); res.end('routes: /eval (POST js body, `app` = window.__app, return a value), /advance?h=, /shot?path=&sel=|clip=x,y,w,h, /click?sel=|x=&y=, /key?k=, /wait?ms=, /text?sel=&max=');
  } catch (e) { send({ ok: false, error: String(e.message || e).slice(0, 600), errors: errors.splice(0) }); }
}).listen(CTRL, '127.0.0.1', () => console.log(`harness ready on ${CTRL} (lang ${LANG})`));
