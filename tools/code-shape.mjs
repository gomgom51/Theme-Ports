// La forme du code (règles 10 à 14 de tools/code-check.mjs, qui le lance ; raisons : docs/code-health.md).
// 10. Un nom importé existe dans le fichier d'où il vient (une fonction déplacée sans ses importateurs : écran noir au chargement).
// 11. Les tailles : un fichier de LINES lignes au plus, une fonction de FUNC lignes au plus, et pas une longue ligne de plus que LONG
//     dans la simulation et les panneaux. Les gros d'aujourd'hui ont leur plafond ci-dessous : il ne monte qu'avec une raison dans la PR, et baisse
//     quand on range. Un fichier trop gros se découpe par sujet (ui/panel-ship.js, ui/notes.js : comment c'est fait).
// 12. Une classe de css/style.css est écrite quelque part dans le code (en entier, ou composée : `lv${n}`).
// 13. Une notification (kind) n'a qu'un traitement, dans un seul des ui/notes-*.js.
// 14. docs/mechanics/knobs.md nomme chaque réglage de sim/ et data/, et rien d'autre (la refaire : node tools/knobs.mjs).
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { PAGE, knobKeys, knobs, pageKeys } from './knobs.mjs';

const LINES = 600, FUNC = 160, LONG = 300;
// Fichiers au-dessus de LINES, et leur plafond. Les tables de données (data/, *data*.js) n'en ont pas : longues, mais sans logique.
const BIG_FILES = {
  'ui/pixelship.js': 1850, 'sim/game.js': 1450, 'sim/brains/base.js': 1450, 'ui/showroompx.js': 1450, 'ui/map.js': 1400, 'sim/advisors.js': 1200, 'sim/actions.js': 1150,
  'ui/audio.js': 1100, 'main.js': 1050, 'ui/shipbow.js': 1000, 'sim/dark.js': 950, 'sim/brains/planner.js': 850, 'ui/sunsetfilm.js': 800, 'sim/ai.js': 800,
  'ui/opps.js': 750, 'sim/takeover.js': 750, 'sim/warroom.js': 750, 'ui/eggtouches.js': 700, 'sim/trade.js': 700, 'sim/economy.js': 700, 'i18n.js': 650,
};
const TABLES = /^data\/|data[^/]*\.js$|^i18n\//;
// Fonctions au-dessus de FUNC lignes, et leur plafond : dessins et films qui se lisent de haut en bas, ou longues listes de cas.
// fillDefaults grandit d'une ligne à chaque champ sauvegardé : sans plafond.
const BIG_FUNCS = {
  'ui/pixelship.js:buildShip': 1080, 'ui/shipbow.js:buildModel': 550, 'ui/shipbow.js:renderModel': 190, 'ui/shipbow.js:frame': 170, 'ui/shipmesh.js:shipMesh': 250,
  'ui/sunsetfilm.js:town': 290, 'ui/sunsetfilm.js:draw': 210, 'ui/salon.js:salonCeremony': 250, 'ui/map.js:drawBase': 240, 'ui/map.js:drawOverlay': 210,
  'ui/alerts.js:computeAlerts': 380, 'ui/panel-ship-sail.js:departTab': 215, 'sim/advisors.js:routeOf': 325, 'sim/game.js:sailHour': 235, 'sim/ai.js:aiShipIdle': 225,
  'sim/orders.js:captainStep': 190, 'sim/migrations.js:fillDefaults': Infinity,
};
// Lignes de plus de LONG signes, au plus, dans les fichiers de logique.
const LOGIC = /^(sim\/|main\.js$|ui\/(panel|notes|notekit|shipbuy|pause|popups))/;
const LONG_LINES = 182;

// Les noms qu'un fichier exporte (code : son texte sans commentaires ni chaînes).
function exportsOf(code) {
  const out = new Set();
  for (const m of code.matchAll(/^export\s+(?:async\s+)?(?:function\*?|class)\s+([\w$]+)/gm)) out.add(m[1]);
  for (const m of code.matchAll(/^export\s*\{([^}]*)\}/gm)) for (const p of m[1].split(',')) if (p.trim()) out.add(p.trim().split(/\s+as\s+/).pop().trim());
  // export const A = 1, B = 2; ou export const { a, b } = … : les noms au début, et après chaque virgule hors parenthèses
  for (const m of code.matchAll(/^export\s+(?:const|let|var)\s+/gm)) {
    let depth = 0, next = true;
    for (let i = m.index + m[0].length; i < code.length; i++) {
      const c = code[i];
      if (next) {
        const id = code.slice(i).match(/^\s*(?:\{([^}]*)\}|([\w$]+))/);
        if (!id) break;
        for (const n of id[1] ? id[1].split(',') : [id[2]]) if (n.trim()) out.add(n.split(':').pop().split('=')[0].trim());
        i += id[0].length - 1; next = false; continue;
      }
      if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--; else if (c === ',' && !depth) next = true; else if (c === ';' && !depth) break;
    }
  }
  return out;
}
// Les fonctions longues : du début (retrait k) à la première accolade fermée au même retrait.
const START = /^(\s*)(?:export\s+)?(?:async\s+)?(?:function\*?\s+([\w$]+)|(?:const|let)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>\s*\{\s*$|(?!if\b|for\b|while\b|switch\b|catch\b|else\b)(?:static\s+|get\s+|set\s+)?([\w$]+)\s*\([^)]*\)\s*\{\s*$)/;
function functionsOf(code) {
  const lines = code.split('\n'), out = [];
  lines.forEach((l, i) => {
    const m = l.match(START);
    if (!m || /\}\s*;?\s*$/.test(l)) return;
    const end = lines.findIndex((x, j) => j > i && x.startsWith(`${m[1]}}`));
    if (end > 0) out.push({ name: m[2] || m[3] || m[4], line: i + 1, size: end - i + 1 });
  });
  return out;
}

/** Les problèmes de forme. files : chemins ; rel(f) : depuis web/js ; src, code, plain : leur texte entier, sans commentaires ni chaînes, sans commentaires. */
export function shape({ root, files, rel, src, code, plain }) {
  const problems = [], WEB = join(root, 'web');
  const lineOf = (text, index) => text.slice(0, index).split('\n').length;

  // 10. Imports
  const names = new Map(files.map((f) => [f, exportsOf(code.get(f))]));
  for (const f of files) {
    const t = plain.get(f), at = (m) => `${rel(f)}:${lineOf(t, m.index)}`;
    for (const m of t.matchAll(/^(?:import|export)\s*\{([^}]*)\}\s*from\s*'([^']+)'/gm)) {
      const to = names.get(resolve(dirname(f), m[2]));
      if (!to) { if (!/en\.js$|world|distances|countr/.test(m[2])) problems.push(`${at(m)}  import d'un fichier qui n'existe pas : ${m[2]}`); continue; }
      for (const p of m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) if (!to.has(p)) problems.push(`${at(m)}  ${p} n'est pas (ou plus) dans ${m[2]}`);
    }
    for (const m of t.matchAll(/^import\s*\*\s*as\s+(\w+)\s+from\s*'([^']+)'/gm)) {
      const to = names.get(resolve(dirname(f), m[2]));
      if (to) for (const u of code.get(f).matchAll(new RegExp(`(?<![\\w$.])${m[1]}\\.([\\w$]+)`, 'g'))) if (!to.has(u[1])) problems.push(`${rel(f)}:${lineOf(code.get(f), u.index)}  ${m[1]}.${u[1]} n'est pas (ou plus) dans ${m[2]}`);
    }
  }

  // 11. Tailles
  let long = 0; const longest = [];
  for (const f of files) {
    const r = rel(f), lines = src.get(f).split('\n'), max = BIG_FILES[r] ?? LINES;
    if (!TABLES.test(r)) {
      if (lines.length > max) problems.push(`${r}  ${lines.length} lignes, ${max} au plus : le découper par sujet (tools/code-shape.mjs, règle 11)`);
      for (const F of functionsOf(code.get(f))) { const top = BIG_FUNCS[`${r}:${F.name}`] ?? FUNC; if (F.size > top) problems.push(`${r}:${F.line}  ${F.name} : ${F.size} lignes, ${top} au plus : en sortir des morceaux qui ont un nom`); }
    }
    if (LOGIC.test(r) && !TABLES.test(r)) { const n = lines.filter((l) => l.length > LONG).length; long += n; if (n) longest.push([n, r]); }
  }
  if (long > LONG_LINES) problems.push(`lignes de plus de ${LONG} signes dans la simulation et les panneaux : ${long}, ${LONG_LINES} au plus (les plus chargés : ${longest.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([n, r]) => `${r} ${n}`).join(', ')})`);

  // 12. Styles
  const js = files.map((f) => src.get(f)).join('\n') + readFileSync(join(WEB, 'index.html'), 'utf8');
  const words = new Set(js.match(/[\w-]+/g)), heads = [...new Set([...js.matchAll(/([a-zA-Z][\w-]*)\$\{/g)].map((m) => m[1]))];
  // composée : un début suivi de ${…}, puis un numéro (`lv${n}`) ou, après un tiret, un mot du code (`juke-${sorte}`)
  const built = (c) => heads.some((h) => { const end = c.slice(h.length); return c.startsWith(h) && (/^\d+$/.test(end) || (h.endsWith('-') && words.has(end))); });
  const css = readFileSync(join(WEB, 'css/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const seen = new Set();
  for (const m of css.matchAll(/\.([a-zA-Z][\w-]*)(?=[^{};]*\{)/g)) {
    const c = m[1];
    if (seen.has(c) || words.has(c)) continue;
    seen.add(c);
    if (!built(c)) problems.push(`css/style.css:${lineOf(css, m.index)}  .${c} : aucune partie du code n'écrit cette classe (style à retirer)`);
  }

  // 13. Notifications
  const homes = new Map();
  for (const f of files.filter((x) => /^ui\/notes-\w+\.js$/.test(rel(x)))) {
    const table = code.get(f).match(/^export const \w+ = \{\n([\s\S]*?)^\};/m)?.[1] || '';
    for (const m of table.matchAll(/^  (?:async )?([\w$]+)(?=\(|:|,)/gm)) { if (homes.has(m[1])) problems.push(`${rel(f)}  la notification « ${m[1]} » est déjà traitée dans ${homes.get(m[1])}`); else homes.set(m[1], rel(f)); }
  }

  // 14. La page des réglages
  const now = new Set(knobKeys(knobs())), page = new Set(pageKeys(readFileSync(PAGE, 'utf8')));
  const missing = [...now].filter((k) => !page.has(k)), gone = [...page].filter((k) => !now.has(k));
  if (missing.length || gone.length) problems.push(`docs/mechanics/knobs.md  ${[missing.length && `il manque ${missing.slice(0, 6).join(', ')}`, gone.length && `n'existe plus : ${gone.slice(0, 6).join(', ')}`].filter(Boolean).join(' ; ')} (node tools/knobs.mjs la refait)`);
  return problems;
}
