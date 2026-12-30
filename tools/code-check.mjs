// Garde-fou de cohérence du code (docs/code-health.md) : échoue (code 1) quand une règle est enfreinte.
// Usage : node tools/code-check.mjs        (npm test et la CI le lancent)
//
// Règles vérifiées dans web/js :
//  1. localStorage / sessionStorage seulement dans ui/storage.js (clés et accès en un seul endroit).
//  2. Sommes, nombres et pourcentages écrits par sim/format.js (money, num, pctOf…) : pas de
//     « (x / 1e6).toFixed(…) M$ », « Math.round(x / 1000) k$ », toLocaleString('fr-FR') ou Intl.NumberFormat ailleurs.
//  3. La comptabilité s'appelle book(state, …) : money(state, …) (l'ancien nom) n'existe plus.
//  4. La simulation (sim/) reste pure : rien de ui/, ni document, window ou localStorage.
//  5. Pas d'export que personne n'utilise (code mort), pas d'import inutilisé.
//  6. Les petits formats locaux retirés au ménage (fr, pc, k$, fmtM…) ne sont plus appelés : une branche
//     écrite avant le ménage qui les appelle encore plante à l'écran (« fr is not defined »).
//  7. Pas de nom local (non exporté) déclaré et jamais lu : du code mort que la règle 5 ne voit pas.
//  8. Pas de nouvelle boucle d'imports dans sim/ : celles d'aujourd'hui sont dans KNOWN_KNOTS (à défaire peu à peu,
//     la liste ne fait que rétrécir) ; chaque module de sim/ et data/ se charge seul, en premier, sans planter (une boucle
//     d'imports qui lit un nom au chargement donne « Cannot access … before initialization », écran noir).
//  9. Le mode sombre ne change que des couleurs : la copie sombre de css/style.css (darken, ui/darkmode.js) garde chaque
//     déclaration de chaque règle, entière (une formule coupée rétrécissait les panneaux et envoyait leur poignée à gauche).
//  10 à 14. La forme du code, dans tools/code-shape.mjs : noms importés qui existent, tailles des fichiers, des fonctions et des
//     lignes, styles sans usage, une notification traitée une seule fois, la page des réglages à jour.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { shape } from './code-shape.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WEB = join(ROOT, 'web/js');
// Exports gardés exprès alors que rien ne les importe (avec la raison).
const KEEP_EXPORTS = {};

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(m?js|html)$/.test(f)) out.push(p);
  }
  return out;
}
// Deux lectures d'un fichier, sans les commentaires : plain garde les chaînes, code vide le contenu des
// chaînes '…' et "…" (pour chercher des noms sans tomber sur du texte). Les gabarits `…${x}…` restent entiers.
function strip(src) {
  let plain = '', code = '', i = 0;
  const put = (a, b = a) => { plain += a; code += b; };
  function codeUntil(stop) { // lit du code jusqu'à `stop` (fin de fichier, ou « } » qui ferme un ${…})
    let depth = 0;
    while (i < src.length) {
      const c = src[i], n = src[i + 1];
      if (stop && c === '}' && depth === 0) return;
      if (c === '{') depth++;
      if (c === '}') depth--;
      if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
      if (c === "'" || c === '"') {
        let j = i + 1;
        while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
        put(src.slice(i, j + 1), c + ' '.repeat(Math.max(0, j - i - 1)) + c);
        i = j + 1; continue;
      }
      if (c === '`') { template(); continue; }
      put(c); i++;
    }
  }
  function template() {
    put('`'); i++;
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { put(src.slice(i, i + 2)); i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { put('${'); i += 2; codeUntil(true); put('}'); i++; continue; }
      put(src[i]); i++;
    }
    put('`'); i++;
  }
  codeUntil(false);
  return { plain, code };
}

const files = walk(WEB).filter((f) => f.endsWith('.js') && !/\/i18n\/en\.js$|\/data\/(world|distances|countries)\.js$/.test(f));
const rel = (f) => relative(WEB, f);
const src = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));
const stripped = new Map(files.map((f) => [f, strip(src.get(f))]));
const code = new Map(files.map((f) => [f, stripped.get(f).code]));
const plain = new Map(files.map((f) => [f, stripped.get(f).plain]));
const problems = [];
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
function scan(rule, re, { only, except, text = code } = {}) {
  for (const f of files) {
    const r = rel(f);
    if (only && !only.test(r)) continue;
    if (except && except.test(r)) continue;
    const s = src.get(f);
    const c = text.get(f);
    for (const m of c.matchAll(re)) problems.push(`${r}:${lineOf(c, m.index)}  ${rule}  « ${s.split('\n')[lineOf(c, m.index) - 1].trim().slice(0, 110)} »`);
  }
}

// 1. Stockage
scan('localStorage hors de ui/storage.js (passer par read/write de storage.js)', /\b(localStorage|sessionStorage)\b/g, { except: /^ui\/storage\.js$/ });
// 2. Formats
const FORMAT = 'somme ou nombre mis en forme à la main (money, num, num1, pctOf, dec de sim/format.js)';
scan(FORMAT, /\/\s*1e[369]\s*\)\s*\.toFixed\(|\/\s*1000\s*\)\s*\.toFixed\(|toFixed\(\d\)\s*\.replace\(\s*'\.'\s*,\s*','\s*\)|toLocaleString\(\s*'fr-FR'|new Intl\.NumberFormat/g, { except: /^sim\/format\.js$/, text: plain });
scan(FORMAT, /\/\s*(1e3|1000|1e6|1e9)\s*\)\s*\}\s*(k|M|Md)\$/g, { except: /^sim\/format\.js$/, text: plain });
// 3. Comptabilité
scan('money(state, …) : la comptabilité s\'appelle book(state, …) ; money() écrit une somme', /\bmoney\(\s*(state|s|st)\s*,/g);
// 4. Simulation pure
scan('la simulation n\'importe rien de ui/', /from\s+'\.\.\/ui\//g, { only: /^sim\//, text: plain });
scan('la simulation ne touche pas au navigateur (document, window)', /\b(document|window)\./g, { only: /^sim\// });

// 6. Formats locaux retirés au ménage : un appel sans déclaration dans le fichier plante à l'exécution.
// (Bug du v0.009 : oddsWords appelait fr() supprimé, la fenêtre d'encaissement d'un litige ne s'ouvrait plus.)
const GONE = ['fr', 'pc', 'pctTxt', 'k$', 'M$', 'fmtM', 'Mt', 'nf0', 'nf1', 'nf2'];
for (const f of files) {
  const c = code.get(f), s = src.get(f);
  for (const name of GONE) {
    const n = name.replace(/\$/g, '\\$');
    if (new RegExp(`(?:const|let|var|function)\\s+${n}(?![\\w$])|import\\s*\\{[^}]*(?<![\\w$])${n}(?![\\w$])`).test(c)) continue;
    for (const m of c.matchAll(new RegExp(`(?<![\\w$.])${n}\\(`, 'g'))) {
      problems.push(`${rel(f)}:${lineOf(c, m.index)}  ${name}() n'existe plus (retiré au ménage) : money, num, pctOf, dec… de sim/format.js  « ${s.split('\n')[lineOf(c, m.index) - 1].trim().slice(0, 110)} »`);
    }
  }
}

// 5. Exports et imports
const IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g;
const STAR_RE = /import\s*\*\s*as\s+(\w+)\s+from\s*'([^']+)'/g;
const EXPORT_FROM_RE = /export\s*\{([^}]*)\}\s*from\s*'([^']+)'/g;
const allText = [...files, join(ROOT, 'web/index.html'), ...walk(join(ROOT, 'tests')), ...walk(join(ROOT, 'tools'))].map((f) => [f, code.get(f) ?? strip(readFileSync(f, 'utf8')).code]);
// Le nom apparaît-il dans ce code ? props : « x.nom » compte aussi (import * as x) ; sinon, c'est la propriété
// d'un autre objet et ne compte pas.
const used = (name, c, props = false) => {
  for (const m of c.matchAll(new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g'))) {
    const before = c.slice(Math.max(0, m.index - 3), m.index);
    if (!props && before.endsWith('.') && !before.endsWith('...')) continue;
    return true;
  }
  return false;
};
for (const f of files) {
  const c = code.get(f);
  // Imports inutilisés (lus dans le texte avec ses chaînes, cherchés dans le code sans elles)
  for (const m of plain.get(f).matchAll(IMPORT_RE)) {
    const rest = c.slice(0, m.index) + ' '.repeat(m[0].length) + c.slice(m.index + m[0].length);
    for (const part of m[1].split(',').map((x) => x.trim()).filter(Boolean)) {
      const local = part.split(/\s+as\s+/).pop().trim();
      if (!used(local, rest)) problems.push(`${rel(f)}:${lineOf(c, m.index)}  import inutilisé : ${local} (de ${m[2]})`);
    }
  }
}
// Exports que rien n'utilise : ni ailleurs (web, tests, outils), ni dans leur propre fichier.
for (const f of files) {
  const c = code.get(f);
  for (const m of c.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/gm)) {
    const name = m[1];
    if (KEEP_EXPORTS[`${rel(f)}:${name}`]) continue;
    const self = c.slice(0, m.index) + c.slice(m.index + m[0].length);
    if (used(name, self)) continue;
    if (allText.some(([g, t]) => g !== f && used(name, t, true))) continue;
    problems.push(`${rel(f)}:${lineOf(c, m.index)}  export que rien n'utilise : ${name} (à retirer, ou à garder dans KEEP_EXPORTS avec sa raison)`);
  }
}

// 7. Noms locaux (non exportés) déclarés au niveau du fichier et jamais lus ailleurs dans ce fichier.
for (const f of files) {
  const c = code.get(f);
  for (const m of c.matchAll(/^(?:async\s+)?(?:function\*?\s+([\w$]+)|(?:const|let)\s+([\w$]+)\s*=)/gm)) {
    const name = m[1] || m[2];
    const rest = c.slice(0, m.index) + c.slice(m.index + m[0].length);
    if (!used(name, rest)) problems.push(`${rel(f)}:${lineOf(c, m.index)}  nom local jamais lu : ${name} (code mort, à retirer)`);
  }
}

// 8. Dépendances circulaires dans sim/.
const simFiles = files.filter((f) => rel(f).startsWith('sim/'));
const deps = new Map(simFiles.map((f) => {
  const out = new Set();
  for (const re of [IMPORT_RE, STAR_RE, EXPORT_FROM_RE]) for (const m of plain.get(f).matchAll(re)) {
    const target = resolve(dirname(f), m[2]);
    if (target !== f && simFiles.includes(target)) out.add(target);
  }
  return [f, out];
}));
// Les nœuds : groupes de modules qui s'importent en boucle (composantes fortement connexes, Tarjan).
const knots = [];
{
  let n = 0; const idx = new Map(), low = new Map(), stack = [], on = new Set();
  const visit = (v) => {
    idx.set(v, n); low.set(v, n); n++; stack.push(v); on.add(v);
    for (const w of deps.get(v)) {
      if (!idx.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) {
      const k = []; let w;
      do { w = stack.pop(); on.delete(w); k.push(rel(w).slice(4, -3)); } while (w !== v);
      if (k.length > 1) knots.push(k.sort());
    }
  };
  for (const f of simFiles) if (!idx.has(f)) visit(f);
}
// Les nœuds connus au 2026-12-17 (docs/code-health.md, dette) : un module en sort quand on défait sa boucle (le retirer
// ici), aucun n'y entre, et deux nœuds ne se rejoignent jamais.
const KNOWN_KNOTS = [
  ['actions', 'dark', 'depot', 'hurricanes', 'mafia', 'plots', 'shadow', 'shady', 'takeover', 'victory'],
  ['clients', 'core', 'economy', 'equipment', 'honours', 'ice'],
];
for (const k of knots) {
  const home = KNOWN_KNOTS.filter((K) => k.some((m) => K.includes(m)));
  const extra = k.filter((m) => !KNOWN_KNOTS.some((K) => K.includes(m)));
  if (home.length !== 1 || extra.length) problems.push(`sim/  nouvelle boucle d'imports : ${k.join(', ')} (descendre la fonction partagée dans un module feuille, docs/code-health.md règle 8)`);
}
const freed = KNOWN_KNOTS.flat().filter((m) => !knots.some((k) => k.includes(m)));
if (freed.length) problems.push(`tools/code-check.mjs  sorti des boucles, à retirer de KNOWN_KNOTS : ${freed.join(', ')}`);

// 8 (suite). Chaque module de sim/ et data/ se charge seul et en premier (une boucle qui lit un nom importé au chargement
// plante selon l'ordre des imports : « Cannot access 'x' before initialization »).
if (!process.argv.includes('--fast')) {
  const { execFile } = await import('node:child_process');
  const mods = files.filter((f) => /^(sim|data)\//.test(rel(f)));
  const run = (f) => new Promise((ok) => execFile(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(f).href)})`], { timeout: 20000 }, (err, _o, e) => ok(err ? `${rel(f)}  ne se charge pas seul : ${(e.split('\n').find((l) => /Error/.test(l)) || err.message).trim().slice(0, 140)}` : null)));
  for (let i = 0; i < mods.length; i += 8) for (const p of await Promise.all(mods.slice(i, i + 8).map(run))) if (p) problems.push(p);
}

// 9. La copie sombre de la feuille de style : mêmes règles, mêmes propriétés, parenthèses refermées.
{
  const { darken } = await import(pathToFileURL(join(WEB, 'ui/darkmode.js')).href);
  const css = readFileSync(join(ROOT, 'web/css/style.css'), 'utf8');
  const rules = (t) => [...t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '').matchAll(/([^{}]*)\{([^{}]*)\}/g)];
  const props = (body) => [...body.matchAll(/(?:^|;)\s*([-\w]+)\s*:/g)].map((m) => m[1]).join(' ');
  const day = rules(css), dark = rules(darken(css, 'http://localhost/css/style.css'));
  if (day.length !== dark.length) problems.push(`css/style.css  mode sombre : ${day.length} règles de jour, ${dark.length} de nuit (darken, ui/darkmode.js)`);
  else day.forEach(([, selector, body], i) => {
    const night = dark[i][2];
    if (props(body) !== props(night) || night.split('(').length !== night.split(')').length) problems.push(`css/style.css  mode sombre : règle abîmée par darken (ui/darkmode.js)  « ${selector.trim().slice(-80)} »`);
  });
}

// 10 à 14. La forme du code.
problems.push(...shape({ root: ROOT, files, rel, src, code, plain }));

if (process.argv.includes('--cycles')) for (const k of knots) console.log(`  boucle : ${k.join(', ')}`);
console.log(`${files.length} fichiers vérifiés ; ${knots.flat().length} modules de sim/ pris dans ${knots.length} boucles d'imports connues (--cycles pour la liste).`);
if (problems.length) {
  console.log(`\n${problems.length} problème(s) :\n${problems.map((p) => `  ${p}`).join('\n')}`);
  console.log('\nRègles et raisons : docs/code-health.md');
  process.exit(1);
}
console.log('Aucun problème.');
