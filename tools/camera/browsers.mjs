// Les deux navigateurs du joueur, conduits de la même façon (docs/proposals.md) : Chromium par Playwright, Firefox par geckodriver (le vrai
// Firefox, pas celui de Playwright). launch() ouvre une adresse dans une fenêtre dont l'intérieur a exactement la taille demandée et rend :
// js(code, ...a), move, click, key, png (l'écran, en Buffer), version, close.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { playwright } from '../qa/browser.mjs';

export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const kids = new Set(), reap = () => { for (const k of kids) try { k.kill('SIGKILL'); } catch { /* déjà parti */ } };
process.on('exit', reap);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(1));
const start = (cmd, args, env) => { const k = spawn(cmd, args, { stdio: 'ignore', env: { ...process.env, ...env } }); kids.add(k); k.on('exit', () => kids.delete(k)); return k; };

async function chromium(url, [W, H], { card, first }) {
  const b = await playwright().chromium.launch({ args: card ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, serviceWorkers: 'block' })).newPage();
  await p.addInitScript(first); await p.goto(url);
  return {
    version: `Chromium ${b.version().split('.')[0]}`,
    js: (code, ...a) => p.evaluate(([code, a]) => new Function('a', `return (async () => {${code}\n})()`)(a), [code, a]),
    move: (x, y) => p.mouse.move(x, y), click: (x, y) => p.mouse.click(x, y), key: (k) => p.keyboard.press(k),
    png: () => p.screenshot(), close: () => b.close(),
  };
}

// Firefox n'est pas dans la machine : posé une fois par session, depuis conda-forge (une dizaine de secondes).
const FF = '/tmp/pda-firefox', BIN = `${FF}/env/bin`;
function firefoxHere() {
  if (existsSync(`${BIN}/geckodriver`) && existsSync(`${BIN}/firefox`)) return;
  console.log('Firefox : installation (une fois par session)…'); mkdirSync(FF, { recursive: true });
  execFileSync('python3', ['-m', 'pip', 'install', '-q', '--target', `${FF}/py`, 'py-rattler'], { stdio: ['ignore', 'ignore', 'inherit'] });
  execFileSync('python3', ['-c', `import asyncio
from rattler import solve, install, VirtualPackage
async def main():
    r = await solve(sources=["conda-forge"], specs=["firefox", "geckodriver"], platforms=["linux-64", "noarch"], virtual_packages=VirtualPackage.detect())
    await install(r, target_prefix="${FF}/env")
asyncio.run(main())`], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PYTHONPATH: `${FF}/py` } });
}

async function firefox(url, [W, H], { card }) {
  firefoxHere();
  const port = 20000 + Math.floor(Math.random() * 20000), home = `${FF}/home-${port}`, screen = `:${port}`; mkdirSync(home, { recursive: true });
  const xv = start('Xvfb', [screen, '-screen', '0', `${W + 40}x${H + 200}x24`, '+extension', 'GLX', '-nolisten', 'tcp']); await sleep(700);
  const gd = start(`${BIN}/geckodriver`, ['--port', port, '--marionette-port', port + 1, '--websocket-port', port + 2], { DISPLAY: screen, LIBGL_ALWAYS_SOFTWARE: '1', HOME: home, MOZ_DISABLE_CONTENT_SANDBOX: '1', no_proxy: '127.0.0.1,localhost' });
  let base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) { try { await fetch(`${base}/status`); break; } catch { await sleep(100); } }
  const rq = async (method, path, body) => {
    const { value } = await (await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) })).json();
    if (value?.error) throw new Error(String(value.message).slice(0, 400)); return value;
  };
  const prefs = { 'network.proxy.type': 0, 'media.autoplay.default': 0, 'webgl.force-enabled': true, 'webgl.disable-fail-if-major-performance-caveat': !!card, 'browser.sessionstore.enabled': false, 'datareporting.policy.dataSubmissionEnabled': false, 'app.update.enabled': false };
  const s = await rq('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { binary: `${BIN}/firefox`, args: [`--width=${W}`, `--height=${H}`], prefs } } } });
  base += `/session/${s.sessionId}`; const ours = { kill: () => process.kill(s.capabilities['moz:processID'], 'SIGKILL') }; kids.add(ours);
  await rq('POST', '/timeouts', { script: 280000, pageLoad: 60000 });
  const js = async (code, ...a) => {
    const [ok, v] = await rq('POST', '/execute/async', { script: `const done = arguments[arguments.length - 1], a = arguments[0]; (async () => {${code}\n})().then((v) => done([1, v === undefined ? null : v]), (e) => done([0, String(e.message)]));`, args: [a] });
    if (!ok) throw new Error(v); return v;
  };
  await rq('POST', '/window/rect', { x: 0, y: 0, width: W, height: H + 85 }); await rq('POST', '/url', { url });
  for (let i = 0; i < 5; i++) { // l'intérieur de la fenêtre à la taille exacte
    const [w, h, ow, oh] = await js('return [innerWidth, innerHeight, outerWidth, outerHeight]'); if (w === W && h === H) break;
    await rq('POST', '/window/rect', { x: 0, y: 0, width: ow + W - w, height: oh + H - h }); await sleep(250);
  }
  const act = (actions) => rq('POST', '/actions', { actions }), to = (x, y) => ({ type: 'pointerMove', duration: 40, x: Math.round(x), y: Math.round(y) });
  return {
    version: `Firefox ${s.capabilities.browserVersion.split('.')[0]}`, js,
    move: (x, y) => act([{ type: 'pointer', id: 'm', actions: [to(x, y)] }]),
    click: (x, y) => act([{ type: 'pointer', id: 'm', actions: [to(x, y), { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }] }]),
    key: (k) => act([{ type: 'key', id: 'k', actions: [{ type: 'keyDown', value: k }, { type: 'keyUp', value: k }] }]),
    png: async () => Buffer.from(await rq('GET', '/screenshot'), 'base64'),
    close: async () => { try { await rq('DELETE', ''); } catch { /* déjà fermé */ } kids.delete(ours); gd.kill(); xv.kill(); rmSync(home, { recursive: true, force: true }); },
  };
}
export const launch = (name, url, size, o = {}) => ({ chromium, firefox })[name](url, size, { card: true, first: '', ...o });
