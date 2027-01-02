// La page de proposition (docs/proposals.md) : une seule façon de montrer une idée ou un travail fini à Clement, avec ses oui et ses mots gardés.
//
//   node tools/propose/propose.mjs new <dossier> "Titre"      un dossier prêt à remplir : proposal.json (les mots) et shots.json (les photos)
//   node tools/camera/shoot.mjs <dossier>/shots.json          les photos du vrai jeu, aujourd'hui et nouveau
//   node tools/propose/propose.mjs build <dossier>            vérifie, assemble <dossier>/site, photographie la page, dit quoi publier
//   node tools/propose/propose.mjs published <dossier> <lien>  après chaque publication : retient ce que Clement a sous les yeux, et le lien
//   node tools/propose/propose.mjs round <dossier> [sujet] [--picked <option>] [--built]
//        avant de refaire : la version montrée passe dans « 1st », « 2nd »… (Clement peut toujours y revenir), le sujet redemande un oui.
//        --picked : l'option choisie reste seule, les autres passent aussi dans les anciennes. --built : c'est construit, la page demande l'accord final.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright } from '../qa/browser.mjs';

const PAGE = fileURLToPath(new URL('page/', import.meta.url)), [cmd, folder, ...rest] = process.argv.slice(2), dir = folder && resolve(folder);
const die = (...m) => { console.error(m.join('\n')); process.exit(1); };
if (!['new', 'build', 'published', 'round'].includes(cmd) || !dir) die('Usage : node tools/propose/propose.mjs new|build|published|round <dossier> (voir l\'en-tête du fichier et docs/proposals.md)');
const FILE = join(dir, 'proposal.json'), BOOK = join(dir, 'shots/shots.json'), json = (f) => JSON.parse(readFileSync(f, 'utf8')), save = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 2)}\n`);
const nth = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`, optionsOf = (item) => (item.options?.length ? item.options : [{ id: 'new', name: 'New' }]);

if (cmd === 'new') {
  if (existsSync(FILE)) die(`${FILE} existe déjà.`);
  mkdirSync(dir, { recursive: true });
  save(FILE, {
    title: rest[0] || 'What it is about', ask: { words: 'Clement\'s exact words, as written', when: new Date().toISOString().slice(0, 10) }, idea: 'The one idea you defend, in one or two short sentences.', stage: 'idea',
    items: [{ id: 'main', name: 'Name of the thing', line: 'What the player sees now, in one sentence.', options: [{ id: 'new', name: 'New' }], views: [{ shot: 'normal', name: 'A normal day' }, { shot: 'hard', name: 'The hardest case', line: 'Why this one is hard.' }], mine: ['A choice you made that Clement did not ask for.'] }],
    unseen: ['what you did not check'],
  });
  save(join(dir, 'shots.json'), { save: 'v12-bundle102', versions: { today: {}, new: { over: 'over' } }, shots: [{ name: 'normal', open: 'fleet', focus: '#panel' }, { name: 'hard', open: 'fleet', do: '/* co = your company, state = the game */', focus: '#panel' }] });
  console.log(`${dir} : remplir proposal.json et shots.json (docs/proposals.md), puis tools/camera/shoot.mjs, puis build.`); process.exit();
}
if (!existsSync(FILE)) die(`${FILE} n'existe pas : commencer par « new ».`);
const P = json(FILE), book = existsSync(BOOK) ? json(BOOK) : {};

const SEEN = join(dir, 'published.json'), seen = existsSync(SEEN) ? json(SEEN) : null;
if (cmd === 'published') {
  const url = rest[0] || seen?.url; if (!/^https:\/\//.test(url || '')) die('Le lien de la page publiée manque.'); if (!existsSync(join(dir, 'site/proposal.json'))) die('Rien à retenir : faire « build » d\'abord.');
  save(SEEN, { url, at: new Date().toISOString(), ...json(join(dir, 'site/proposal.json')) }); console.log(`Retenu : ${url}`); process.exit();
}

if (cmd === 'round') {
  const only = rest[0] && !rest[0].startsWith('--') ? rest[0] : null, at = rest.indexOf('--picked'), picked = at >= 0 ? rest[at + 1] : null, built = rest.includes('--built');
  const items = P.items.filter((i) => !only || i.id === only); if (!items.length) die(`Aucun sujet « ${only} ».`);
  for (const item of items) {
    const n = item.round || 1, options = optionsOf(item); if (picked && !options.some((o) => o.id === picked)) die(`${item.id} : pas d'option « ${picked} ».`);
    item.earlier ||= [];
    for (const o of options) {
      const id = `${o.id}-r${n}`; item.earlier.push({ id, name: options.length > 1 ? `${o.name}, ${nth(n)}` : nth(n) });
      for (const v of item.views) {
        if (v.pictures?.[o.id]) v.pictures[id] = v.pictures[o.id];
        const p = v.shot && book[v.shot]?.pictures[o.id]; if (!p) continue;
        const q = (book[v.shot].pictures[id] = { ...p });
        for (const k of ['file', 'close']) if (p[k]) { q[k] = p[k].replace(/(-close)?\.webp$/, `-r${n}$1.webp`); copyFileSync(join(dir, 'shots', p[k]), join(dir, 'shots', q[k])); }
      }
    }
    if (picked) item.options = options.filter((o) => o.id === picked);
    item.round = n + 1; if (built) item.stage = 'built';
  }
  save(FILE, P); if (existsSync(BOOK)) save(BOOK, book);
  console.log(`${items.map((i) => `${i.id} : version ${i.round}`).join(', ')}. Reprendre les photos de la nouvelle version (shoot.mjs --version ${picked || 'new'}), puis build.`); process.exit();
}

// ---------- build : vérifier ----------
const bad = [], warn = [], site = join(dir, 'site'), words = (s) => String(s).trim().split(/\s+/).length, files = new Map();
const say = (where, text, max) => { if (!text) return; if (words(text) > max) bad.push(`${where} : ${words(text)} mots, ${max} au plus. Clement survole : une phrase courte.`); if (/[—–→⇒]/.test(text)) bad.push(`${where} : pas de tiret long ni de flèche, une phrase simple.`); };
function size(f) { // largeur et hauteur d'un PNG ou d'un WebP
  const b = readFileSync(f); if (b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  const k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (k === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 16383), 1 + ((n >> 14) & 16383)]; } if (k === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
  return [];
}
function take(path, where) { // un fichier de la page : copié dans site/media sous son nom
  const f = resolve(dir, path); if (!existsSync(f)) { bad.push(`${where} : ${path} n'existe pas.`); return null; }
  const as = `media/${path.replace(/^\.?\/*(shots\/)?/, '').replace(/[^\w.-]+/g, '-')}`; files.set(as, f); return as;
}
if (!P.ask?.words || /exact words, as written/.test(P.ask.words)) bad.push('ask : les mots exacts de Clement, et leur date.'); else if (!/^\d{4}-\d\d-\d\d/.test(P.ask.when || '')) bad.push('ask.when : la date, AAAA-MM-JJ.');
say('idea', P.idea, 50); if (!P.idea) bad.push('idea : l\'idée que tu défends, en une ou deux phrases.');
if (new Set(P.items.map((i) => i.id)).size !== P.items.length) bad.push('items : deux sujets ont le même id.');
const items = P.items.map((item) => {
  const w = item.id, options = optionsOf(item), stage = item.stage || P.stage || 'idea', nothing = item.today === 'nothing';
  if (!/^[\w-]{1,60}$/.test(w || '')) bad.push(`${w} : id en lettres, chiffres et tirets.`); if (!['idea', 'built'].includes(stage)) bad.push(`${w} : stage vaut "idea" (un dessin, un essai) ou "built" (construit dans une branche).`);
  say(`${w}, line`, item.line, 30); (item.mine || []).forEach((m) => say(`${w}, mine`, m, 30)); if (item.mine == null) warn.push(`${w} : rien dans « mine » : aucun choix fait sans que Clement l'ait demandé ?`);
  if (options.length > 3) bad.push(`${w} : ${options.length} options. Deux au plus, trois pour des dessins : garder celles que tu défends.`); else if (options.length === 3) warn.push(`${w} : trois options, c'est pour des dessins ; sinon, deux.`);
  const columns = [...(nothing ? [] : [{ id: 'today', name: 'Today' }]), ...(item.earlier || []).map((e) => ({ ...e, old: true })), ...options.map(({ id, name }) => ({ id, name: name || 'New' }))], shots = [];
  const views = item.views.map((v, k) => {
    const pictures = {}, shot = v.shot && book[v.shot], at = `${w}, ${v.name || v.shot || k + 1}`; say(`${at}, line`, v.line, 30); if (v.shot && !shot) bad.push(`${at} : pas de photo « ${v.shot} » dans shots/ (tools/camera/shoot.mjs).`);
    for (const c of columns) {
      const own = v.pictures?.[c.id], p = typeof own === 'string' ? { file: own } : own, s = shot?.pictures[c.id];
      if (p) { const file = p.file && take(p.file, at), [pw, ph] = p.file && file && /\.(png|webp)$/i.test(p.file) ? size(resolve(dir, p.file)) : []; pictures[c.id] = { ...p, ...(file ? { file } : {}), ...(pw ? { w: pw, h: ph } : {}), ...(p.close ? { close: take(p.close, at) } : {}) }; } else if (s) {
        pictures[c.id] = { file: take(`shots/${s.file}`, at), w: s.w, h: s.h, ...(s.close ? { close: take(`shots/${s.close}`, at) } : {}) }; if (!c.old) shots.push({ ...s, c, size: shot.size, look: shot.look }); if (s.bad?.length) bad.push(`${at}, ${c.name} : le jeu a signalé une erreur (${s.bad[0]}).`);
      } else if (!c.old) bad.push(c.id === 'today' ? `${at} : pas d'image d'aujourd'hui. Clement compare toujours ; si rien de tel n'existe dans le jeu, écrire "today": "nothing" sur le sujet.` : `${at} : pas d'image pour « ${c.name} ».`);
    }
    return { name: v.name || '', line: v.line || '', pictures, focus: v.focus || shot?.focus || null };
  });
  const first = views[0]?.pictures[options[0].id], screen = item.screen ?? !!(first?.w >= 1800);
  if (stage === 'built' && !shots.length) bad.push(`${w} : construit, donc montré dans le vrai jeu (tools/camera), pas en dessin.`);
  if (screen && !views.some((v) => Object.values(v.pictures).some((p) => p.close))) warn.push(`${w} : pas de "focus" : sans gros plan, Clement doit chercher ce qui change.`);
  if (shots.length && !shots.every((s) => s.seen.length > 1)) warn.push(`${w} : vu dans un seul navigateur (Clement joue sous Firefox).`);
  return { id: w, name: item.name, line: item.line || '', section: item.section || '', stage, round: item.round || 1, mine: item.mine || [], columns, views, screen, start: options[0].id, fact: fact(shots, nothing) };
});
// Ce que montrent les photos, dit par l'appareil et non par l'agent.
function fact(shots, nothing) {
  if (!shots.length) return nothing ? 'Nothing like it in the game today.' : '';
  const of = (f) => [...new Set(shots.filter(f).map((s) => s.from))].join(', '), today = of((s) => s.c.id === 'today'), next = of((s) => s.c.id !== 'today'), seen = [...new Set(shots.flatMap((s) => s.seen))], far = shots.some((s) => s.apart > 0.06);
  return [nothing ? 'Nothing like it in the game today.' : `Today is the game as it is now${/^v[\d.]+/.test(today) ? `, ${today.split(' ')[0]}` : ''}.`, /prototype/.test(next) ? 'New is a prototype running in the real game.' : next && 'New is the finished work, running in the real game.',
    `${seen.join(' and ')}, ${shots[0].size.replace('x', ' × ')}${shots[0].look === 'owner' ? ', your own look' : ''}${far ? ', with small differences between the two browsers' : ''}.`].filter(Boolean).join(' ');
}
// Rien de ce qui a été montré ne disparaît (« I cannot come back and see the previous one ») : comparé à la dernière page publiée.
for (const old of seen?.items || []) {
  const now = items.find((i) => i.id === old.id); if (!now) { warn.push(`« ${old.name} » était sur la page d'avant et n'y est plus.`); continue; }
  const due = old.columns.map((c) => (now.round > old.round && !c.old && c.id !== 'today' ? { ...c, id: `${c.id}-r${old.round}` } : c)); // ce qui était nouveau est devenu « 1st »
  for (const c of due) if (!now.columns.some((x) => x.id === c.id)) bad.push(`${now.id} : « ${c.name} » a été montré et a disparu. Utiliser « round », qui garde l'ancienne version.`);
  if (now.round > old.round && old.sum === sum(now)) warn.push(`${now.id} : nouvelle version, mais les mêmes images que la précédente.`);
  if (now.round === old.round && now.stage === old.stage && old.sum !== undefined && old.sum !== sum(now)) warn.push(`${now.id} : les images ont changé sans « round » : Clement ne saura pas que c'est refait.`);
}
function sum(i) { return i.views.flatMap((v) => i.columns.filter((c) => !c.old && c.id !== 'today').map((c) => { const f = files.get(v.pictures[c.id]?.file); return f ? statSync(f).size : String(v.pictures[c.id]?.text || ''); })).join(); }
if (bad.length) die(...bad.map((b) => `✕ ${b}`), ...warn.map((w) => `! ${w}`));

// ---------- build : assembler ----------
rmSync(site, { recursive: true, force: true }); cpSync(PAGE, site, { recursive: true }); mkdirSync(join(site, 'media'));
for (const [as, f] of files) copyFileSync(f, join(site, as));
const D = { title: P.title, ask: P.ask, idea: P.idea, sections: P.sections || {}, unseen: P.unseen || [], items: items.map((i) => ({ ...i, sum: sum(i) })) }, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fill = { title: esc(P.title), search: esc(`${P.title}. ${P.idea} A proposal for the game, today beside new, with buttons to say yes and a box to write what should change.`), data: JSON.stringify(D).replace(/</g, '\\u003c') };
writeFileSync(join(site, 'index.html'), readFileSync(join(site, 'index.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k])); save(join(site, 'proposal.json'), D);
const all = readdirSync(site, { recursive: true }).map(String).filter((f) => statSync(join(site, f)).isFile() && f !== 'proposal.json'), heavy = all.reduce((n, f) => n + statSync(join(site, f)).size, 0) / 1048576;
save(join(dir, 'publish.json'), all.map((f) => ({ as: f, path: join(site, f) })));

// ---------- build : regarder la page ----------
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.mp4': 'video/mp4' };
const srv = createServer((q, r) => { const f = join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname)); try { const b = readFileSync(f.endsWith('/') ? `${f}index.html` : f); r.writeHead(200, { 'content-type': TY[extname(f)] || (f.endsWith('/') ? 'text/html' : 'application/octet-stream') }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const b = await playwright().chromium.launch(), looks = [];
for (const w of [1400, 2560]) {
  const p = await b.newPage({ viewport: { width: w, height: 1200 } }); p.on('pageerror', (e) => bad.push(`La page a planté : ${e.message}`)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.addStyleTag({ content: '.say, .bar { position: static !important; }' }); await p.waitForTimeout(600); // photo d'une page entière : rien ne flotte
  for (let y = 0, h = await p.evaluate(() => document.body.scrollHeight); y < h; y += 1000) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(60); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  const broken = await p.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src.split('/').pop())); if (broken.length) bad.push(`Images illisibles : ${broken.join(', ')}`);
  const f = `/tmp/pda-proposal-${basename(dir)}-${w}.png`; await p.screenshot({ path: f, fullPage: true }); looks.push(f); await p.close();
}
await b.close(); srv.close(); if (bad.length) die(...bad.map((x) => `✕ ${x}`));
if (all.length > 256 || heavy > 64) warn.push(`${all.length} fichiers, ${Math.round(heavy)} Mo : publier en plusieurs fois (256 fichiers et 64 Mo par appel).`);
console.log([...warn.map((w) => `! ${w}`), `Page prête : ${site} (${all.length} fichiers, ${heavy.toFixed(1)} Mo)`, `À regarder avant de publier : ${looks.join(' ')}`, `Fichiers à publier : ${join(dir, 'publish.json')}${seen ? ` (même page : ${seen.url})` : ''}`, ...(seen ? [] : ['Première publication : publish_files, puis declare_capabilities {"comments":{},"db":{"rules":[{"path":"answers","read":"view","write":"admin"},{"path":"replies","read":"view","write":"admin"}]}}']), `Ensuite : node tools/propose/propose.mjs published ${folder} ${seen ? '' : '<lien>'}`].join('\n'));
