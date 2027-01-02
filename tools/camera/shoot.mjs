// L'appareil photo du jeu (docs/proposals.md) : n'importe quel écran, depuis une sauvegarde, à l'aspect et à la taille d'écran du propriétaire,
// dans Firefox et Chromium, à côté de la version d'avant.
//
// Une photo :     node tools/camera/shoot.mjs --open fleet --out /tmp/photos
//                 node tools/camera/shoot.mjs --open office,,finances --over mon-prototype --focus "#panel" --dark
// Une série :     node tools/camera/shoot.mjs mon-dossier/shots.json            (les photos vont dans mon-dossier/shots/)
//                 node tools/camera/shoot.mjs mon-dossier/shots.json --only 13-70 --version new      (reprendre une seule photo)
// Options : --save <fichier ou nom de tests/saves> · --open <panneau>[,id[,onglet]] · --do "<code>" · --hover <sélecteur> · --click <sélecteur>
//   --focus <sélecteur ou x,y,l,h> · --dark · --look <owner|chart|console|paper|night> · --size 2560x1440 · --lang en|fr
//   --over <dossier posé par-dessus web/> · --ref <branche> · --web <dossier web/> · --no-today · --browser firefox|chromium|both · --out <dossier>
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { openGame, readSave, version, sleep, ROOT } from './game.mjs';
import { playwright } from '../qa/browser.mjs';

// ---------- Ce qui est demandé ----------
const opt = {}, files = [], FLAGS = new Set(['dark', 'no-today']);
for (let i = 2; i < process.argv.length; i++) { const x = process.argv[i]; if (!x.startsWith('--')) files.push(x); else { const k = x.slice(2); opt[k] = FLAGS.has(k) ? true : process.argv[++i]; } }
const list = files[0] && resolve(files[0]), from = list ? dirname(list) : process.cwd();
const box = (v) => (/^\d+(,\d+){3}$/.test(v || '') ? v.split(',').map(Number) : v);
const plan = list ? JSON.parse(readFileSync(list, 'utf8')) : {
  save: opt.save, versions: { ...(opt['no-today'] ? {} : { today: {} }), ...(opt.over || opt.ref || opt.web ? { new: { over: opt.over, ref: opt.ref, web: opt.web } } : {}) },
  shots: [{ name: opt.name || (opt.open || 'map').replace(/\W+/g, '-'), open: opt.open, do: opt.do, hover: opt.hover, click: opt.click, focus: box(opt.focus), dark: opt.dark }],
};
const { look = opt.look || 'owner', size = opt.size || '2560x1440', lang = opt.lang || 'en', save = 'v12-bundle102' } = plan;
const which = opt.browser || plan.browser || 'both', browsers = which === 'both' ? ['firefox', 'chromium'] : [which];
const out = resolve(opt.out || (list ? join(from, 'shots') : '/tmp/pda-photos')), shots = plan.shots.filter((s) => !opt.only || opt.only.split(',').includes(s.name));
const versions = Object.entries(plan.versions || { today: {} }).filter(([k]) => !opt.version || opt.version.split(',').includes(k));
if (!shots.length || !versions.length) { console.error('Rien à photographier : voir l\'en-tête de tools/camera/shoot.mjs'); process.exit(2); }
mkdirSync(join(out, 'check'), { recursive: true });
const state = readSave(save, from), BOOK = join(out, 'shots.json'), book = existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : {};

// ---------- Une version dans un navigateur : toutes les photos ----------
const failed = [], wh = (s) => (s || size).split('x').map(Number), panel = (o) => (typeof o === 'string' ? o.split(',').map((x) => (x === '' ? null : x)) : o);
async function round(browser, [id, v], shots) {
  const from1 = version(v, from), done = [];
  for (const dims of new Set(shots.map((s) => s.size || size))) {
    const g = await openGame({ browser, layers: from1.layers, size: wh(dims), lang, first: v.first || '', store: { ...plan.store, ...v.store } });
    for (const s of shots.filter((x) => (x.size || size) === dims)) try {
      const wear = s.look || (s.dark ? 'night' : look), own = s.dark && look === 'owner' ? { map: 'dark', sea: 'living', view: 'top', draw: 'fine', face: 'fine', surf: true } : wear;
      await g.load(s.save ? readSave(s.save, from) : state);
      if (s.view) await g.js('app.map.setView(a[0], -a[1], app.map.minScale * a[2]);', ...s.view);
      if (s.do) await g.js(`${s.do}\n;app.refresh?.();`); // avant la carte : ce que le changement fait clignoter s'est tu quand la photo se prend
      await g.paint(own);
      const p = panel(s.open); await g.js('if (a[0]) app.open(...a[0]); else if (!a[1]) app.close(); app.refresh?.();', p || null, !!s.keep);
      await sleep(s.wait ?? 1500); if (!s.keep) await g.clear();
      const at = async (sel) => { const b = await g.box(sel); if (!b) throw new Error(`${s.name}, ${id} : rien à l'écran pour « ${sel} »`); return [b[0] + b[2] / 2, b[1] + b[3] / 2]; };
      await g.move(6, wh(dims)[1] - 6); // dans un coin : rien ne s'allume sous la souris
      if (s.click) { await g.click(...await at(s.click)); await sleep(900); } if (s.hover) { await g.move(...await at(s.hover)); await sleep(900); }
      if (s.then) { await g.js(s.then); await sleep(600); }
      const focus = typeof s.focus === 'string' ? await g.box(s.focus, s.pad ?? 16) : s.focus || null;
      done.push({ shot: s, id, browser, png: await g.png(), focus, seen: g.version, from: from1.name, bad: await g.errors() });
      console.log(`${s.name} · ${id} · ${g.version}${done.at(-1).bad.length ? ` · ERREURS : ${done.at(-1).bad.slice(0, 3).join(' | ')}` : ''}`);
    } catch (e) { failed.push(`${s.name} · ${id} · ${g.version} : ${e.message}`); console.log(`✕ ${failed.at(-1)}`); }
    await g.close();
  }
  return done;
}

// Trois navigateurs à la fois (chacun peint sa carte avec le processeur), quatre photos au plus par navigateur ouvert : aucun n'attend les autres.
const pairs = versions.flatMap((v) => browsers.map((b) => [b, v])), share = Math.min(shots.length, Math.max(Math.ceil(shots.length / 4), Math.floor(3 / pairs.length))), all = [];
const jobs = pairs.flatMap((p) => Array.from({ length: share }, (_, k) => [...p, shots.filter((s, i) => i % share === k)]));
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) all.push(...await round(...jobs.shift())); }));

// ---------- Les images ----------
// <photo>-<version>.webp : l'écran entier ; …-close.webp : la partie qui change, sans aucune perte, le même rectangle pour toutes les versions.
// Le premier navigateur demandé donne les images montrées ; l'autre va dans check/, et l'écart entre les deux est mesuré.
const room = await playwright().chromium.launch(), benches = await Promise.all([0, 1, 2, 3].map(() => room.newPage())); let turn = 0;
const work = (png, clip, q, other) => benches[turn++ % benches.length].evaluate(async ([png, clip, q, other]) => {
  const read = async (b) => { const im = new Image(); im.src = `data:image/png;base64,${b}`; await im.decode(); return im; }, im = await read(png), [x, y, w, h] = clip || [0, 0, im.width, im.height];
  const cut = (i, k = 1) => { const c = document.createElement('canvas'); c.width = Math.round(w / k); c.height = Math.round(h / k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, x, y, w, h, 0, 0, c.width, c.height); return c; };
  let apart = null;
  if (other) { const [a, b] = [im, await read(other)].map((i) => { const c = cut(i, 6); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) n++; apart = n / (a.length / 4); }
  return { url: cut(im).toDataURL('image/webp', q).split(',')[1], w, h, apart };
}, [png.toString('base64'), clip, q, other?.toString('base64')]);
const union = (r) => { const x = Math.min(...r.map((q) => q[0])), y = Math.min(...r.map((q) => q[1])); return [x, y, Math.max(...r.map((q) => q[0] + q[2])) - x, Math.max(...r.map((q) => q[1] + q[3])) - y]; };
await Promise.all(shots.map(async (s) => { // une photo ratée dans une version : rien n'est gardé, les autres photos continuent
  if (versions.some(([id]) => all.filter((d) => d.shot === s && d.id === id).length < browsers.length)) return;
  const mine = all.filter((d) => d.shot === s), was = book[s.name], boxes = mine.map((d) => d.focus).filter(Boolean);
  // Une seule version reprise : le rectangle des autres reste, pour que les gros plans se comparent toujours.
  const clip = boxes.length ? union(opt.version && was?.focus ? [...boxes, was.focus] : boxes) : null;
  const entry = (book[s.name] = { ...was, size: s.size || size, look: s.look || look, dark: !!s.dark, focus: clip, pictures: { ...was?.pictures } });
  if (opt.version && was?.focus && String(was.focus) !== String(clip)) console.log(`${s.name} : le rectangle a grandi, reprendre aussi les autres versions (sans --version)`);
  for (const [id] of versions) {
    const [main, other] = browsers.map((b) => mine.find((d) => d.id === id && d.browser === b)), name = `${s.name}-${id}`;
    const [big, close, twin] = await Promise.all([work(main.png, null, 0.94), clip && work(main.png, clip, 1, other?.png), other && work(other.png, null, 0.9)]);
    writeFileSync(join(out, `${name}.webp`), Buffer.from(big.url, 'base64')); if (close) writeFileSync(join(out, `${name}-close.webp`), Buffer.from(close.url, 'base64'));
    if (other) writeFileSync(join(out, 'check', `${name}-${other.browser}.webp`), Buffer.from(twin.url, 'base64'));
    const apart = close ? close.apart : null;
    entry.pictures[id] = { file: `${name}.webp`, ...(close ? { close: `${name}-close.webp` } : {}), w: big.w, h: big.h, from: main.from, seen: [main, other].filter(Boolean).map((d) => d.seen), ...(apart === null ? {} : { apart: Math.round(apart * 1000) / 1000 }), bad: [...new Set([main, other].filter(Boolean).flatMap((d) => d.bad))], at: new Date().toISOString().slice(0, 16) };
    if (apart > 0.06) console.log(`${name} : ${Math.round(apart * 100)} % de la partie qui change diffère entre les deux navigateurs : regarder check/`);
  }
}));
await room.close(); writeFileSync(BOOK, `${JSON.stringify(book, null, 1)}\n`);
if (failed.length) console.log(`${failed.length} photo(s) ratée(s) :\n${failed.join('\n')}`);
console.log(`${out.replace(ROOT, '')}/ : ${shots.length} photo(s), ${versions.length} version(s), ${browsers.join(' + ')}`);
process.exit(failed.length || Object.values(book).some((b) => Object.values(b.pictures).some((p) => p.bad.length)) ? 1 : 0);
