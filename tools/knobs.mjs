// La page de tous les réglages, écrite depuis le code : docs/mechanics/knobs.md.
// Usage : node tools/knobs.mjs            (réécrit la page)
//         tools/code-check.mjs échoue quand un réglage du code manque à la page, ou qu'elle en nomme un qui n'existe plus.
//
// Un réglage : une constante en MAJUSCULES au niveau du fichier, dans web/js/sim ou web/js/data, écrite en toutes lettres (un nombre,
// un texte, une liste, un objet), exportée ou non. Sa description est le commentaire posé au-dessus d'elle, ou au bout de sa ligne :
// pour l'améliorer, écrire le commentaire dans le code, puis relancer l'outil.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), WEB = join(ROOT, 'web/js');
export const PAGE = join(ROOT, 'docs/mechanics/knobs.md');
const SKIP = /data\/(world|distances|countries|countryshapes|currents)\.js$/; // des tables calculées par un outil
const DEF = /^(export )?const ([A-Z][A-Z0-9_]+) = (?=[{['"`\d.-])/;

const walk = (dir) => readdirSync(dir).sort().flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') && !SKIP.test(p) ? [p] : []; });
const cell = (s) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
// La première phrase d'un commentaire (guillemets et parenthèses refermés), coupée proprement si elle est longue.
const closed = (t) => ['«»', '()'].every(([o, c]) => t.split(o).length === t.split(c).length);
function sentence(text, max = 210) {
  const t = text.trim();
  const end = [...t.matchAll(/[.;:](?=\s|$)/g)].map((m) => t.slice(0, m.index)).find((x) => x.length >= 12 && !/ $/.test(x) && closed(x));
  const s = (end && end.length <= max ? end : t).replace(/[\s.:;]+$/, '');
  return s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, '')}…`;
}
// Le commentaire au-dessus d'une ligne : le titre de partie (« ---------- Visite ---------- ») seulement s'il n'y a que lui.
function above(lines, i) {
  const out = [];
  for (let k = i - 1; k >= 0 && lines[k].startsWith('//'); k--) out.unshift(lines[k].replace(/^\/\/+\s?/, ''));
  const bare = (l) => l.replace(/^\s*-{3,}\s*|\s*-{3,}\s*$/g, ''), own = out.filter((l) => !/^\s*-{3,}/.test(l));
  return (own.length ? own : out.map(bare)).join(' ');
}
// Les premières clés d'un objet : { from: 1, to: 2 } → from, to.
function keysOf(lines, i, col) {
  let depth = 0, out = [], text = '';
  for (let k = i; k < Math.min(lines.length, i + 900); k++) {
    text = (k === i ? lines[k].slice(col) : lines[k]).replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, (s) => (/^['"][\w-]+['"]$/.test(s) ? s : "''")).replace(/\/\/.*$/, '');
    for (const m of text.matchAll(/[{[(]|[}\])]|(['"]?[\w$-]+['"]?)\s*:(?!:)/g)) {
      if (m[1]) { if (depth === 1) out.push(m[1].replace(/['"]/g, '')); } else if (/[{[(]/.test(m[0])) depth++; else if (--depth <= 0) return out;
    }
  }
  return out;
}
export function knobs() {
  const files = [];
  for (const p of [...walk(join(WEB, 'sim')), ...walk(join(WEB, 'data'))]) {
    const lines = readFileSync(p, 'utf8').split('\n'), list = [];
    lines.forEach((line, i) => {
      const m = line.match(DEF);
      if (!m) return;
      const tail = line.match(/[;{[(,]\s*\/\/\s*(.+)$/)?.[1];
      const keys = line[m[0].length] === '{' ? keysOf(lines, i, m[0].length) : [];
      // Le premier réglage d'un fichier est souvent son sujet : l'en-tête du fichier, écrit juste au-dessus dans la page, le décrit.
      list.push({ name: m[2], open: !!m[1], what: sentence(tail || above(lines, i)) || (m[1] && keys.length && !list.some((k) => k.open) ? 'the subject of the file, just above' : ''), keys });
    });
    if (list.length) files.push({ file: relative(join(ROOT, 'web/js'), p), about: sentence(above(lines, lines.findIndex((l) => !l.startsWith('//'))), 260), list });
  }
  return files;
}
export const knobKeys = (files) => files.flatMap((f) => f.list.map((k) => `${f.file} ${k.name}`));
// Les mêmes, lues dans la page.
export function pageKeys(text) {
  let file = null; const out = [];
  for (const l of text.split('\n')) { const h = l.match(/^### `([^`]+)`/), r = l.match(/^\| `([A-Z][A-Z0-9_]+)`/); if (h) file = h[1]; else if (r) out.push(`${file} ${r[1]}`); }
  return out;
}
function page(files) {
  const n = files.reduce((a, f) => a + f.list.length, 0);
  const part = (title, dir) => [`## ${title}`, '', ...files.filter((f) => f.file.startsWith(dir)).flatMap((f) => [`### \`${f.file}\``, '', ...(f.about ? [cell(f.about), ''] : []), '| Setting | What it does (the comment in the code) | Parts |', '|---|---|---|',
    ...f.list.map((k) => `| \`${k.name}\`${k.open ? '' : ' (inside this file only)'} | ${cell(k.what) || '—'} | ${k.keys.length ? k.keys.slice(0, 14).map((x) => `\`${x}\``).join(', ') + (k.keys.length > 14 ? `… (${k.keys.length})` : '') : ''} |`), ''])];
  return ['# Every setting, file by file', '',
    '**Written by `node tools/knobs.mjs`: do not edit by hand.** To improve a line, write the comment above the setting in the code (French), then run the',
    'tool again. `node tools/code-check.mjs` fails when a setting of the code is missing here, or when this page names one that is gone.', '',
    `${n} settings of the simulation (\`web/js/sim\`) and of its data (\`web/js/data\`). To find a setting from what you want to change, start with « Where do I`,
    'change…? » in [README.md](README.md); the owner\'s picks behind the numbers are in each mechanic\'s page. Settings of the screens and of the',
    'drawings (`web/js/ui`) are in that same table when they are worth changing.', '',
    ...part('Simulation', 'sim/'), ...part('Data', 'data/')].join('\n').trimEnd() + '\n';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const files = knobs(); writeFileSync(PAGE, page(files)); console.log(`${relative(ROOT, PAGE)} : ${knobKeys(files).length} réglages, ${files.length} fichiers.`); }
