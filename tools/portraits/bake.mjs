// Cuit les portraits des dirigeants, des conseillers et du courtier : chaque personne de people/ est peinte dans tous ses états (bouche,
// paupières, sourcils, hochement, geste), puis rangée en calques dans web/js/ui/portraitdata.js. Le jeu ne fait que poser les
// calques (ui/portraits.js) : la peinture prend 80 à 100 ms par état, bien trop pour parler à douze images par seconde.
// Chaque combinaison est recomposée et comparée à la peinture directe : un écart d'un pixel arrête tout.
// Usage : node tools/portraits/bake.mjs   (une trentaine de secondes ; à refaire après toute retouche de people/)
import { writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const HERE = fileURLToPath(import.meta.url), OUT = fileURLToPath(new URL('../../web/js/ui/portraitdata.js', import.meta.url));
const TALK = ['close', 'half', 'open', 'oh'];
// mouths : en plus de 'rest' ; lift : ses sourcils se lèvent ; hand : son geste (gy = -1) ; cut : aussi détouré (les conseillers, sur le bouton « Conseil » du panneau de commande).
const PEOPLE = {
  lucia: { mouths: TALK, lift: true, hand: true }, hector: { mouths: TALK, lift: true }, akinyi: { mouths: TALK, lift: true }, zafir: { mouths: TALK, lift: true, hand: true },
  max: { mouths: TALK, lift: true, hand: true, cut: true }, petruta: { mouths: [...TALK, 'bine'], lift: true, cut: true }, grace: { mouths: TALK, lift: true, cut: true }, leo: { mouths: TALK, lift: true, cut: true }, viktor: { mouths: ['close', 'half', 'open'], cut: true },
  augustin: { mouths: TALK, lift: true },
};
const EYES = [['half', 0], ['closed', 0], [undefined, 1], ['half', 1], ['closed', 1]];
const eyesKey = (blink, lift) => `${blink || 'open'}${lift ? 'Up' : ''}`;
// Un signe par couleur (ni chiffre, ni guillemet, ni \) ; « signe + nombre » = le signe répété ; l'espace = rien ici.
const SIGNS = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:;<=>?@[]^_{|}~àâäçèéêëîïôöùûüÀÂÄÇÈÉÊËÎÏÔÖÙÛÜ'];
const pack = (px) => px.join('').replace(/(.)\1+/gu, (run, c) => (run.length > 2 ? c + run.length : run)).replace(/ \d*$/, '');

// Le contour d'une personne : ce qui n'est pas son fond (trous compris, sans les flocons de Viktor), en longueurs alternées dehors, dedans.
function cutout({ c, back }) {
  const N = Math.sqrt(c.length), near = (i) => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter((j) => j >= 0 && j < c.length);
  const flood = (from, ok) => { const seen = new Set(from.filter(ok)), todo = [...seen]; while (todo.length) for (const j of near(todo.pop())) if (!seen.has(j) && ok(j)) { seen.add(j); todo.push(j); } return seen; };
  const all = c.map((_, i) => i), out = flood(all.filter((i) => near(i).length < 4), (i) => c[i] === back[i]);
  let who = new Set();
  for (const i of all) if (!out.has(i) && !who.has(i)) { const part = flood([i], (j) => !out.has(j)); if (part.size > who.size) who = part; }
  const runs = [];
  for (let i = 0, inside = false; i < c.length; inside = !inside) { const a = i; while (i < c.length && who.has(i) === inside) i++; runs.push(i - a); }
  return runs.join(' ');
}

async function bakeOne(id) {
  const who = PEOPLE[id], paint = (await import(`./people/${id}.mjs`))[id], pal = [];
  const seen = new Map(), shot = (st) => { const k = JSON.stringify(st); if (!seen.has(k)) seen.set(k, paint(st).c); return seen.get(k); };
  const sign = (c) => { let i = pal.indexOf(c); if (i < 0) i = pal.push(c) - 1; if (!SIGNS[i]) throw new Error(`${id} : plus de ${SIGNS.length} couleurs`); return SIGNS[i]; };
  const diff = (a, b) => b.map((c, i) => (a && a[i] === c ? null : c)), code = (d) => pack(d.map((c) => (c ? sign(c) : ' ')));
  const layers = [];
  for (const dy of [0, 1]) {
    const base = shot({ dy }), L = { still: diff(dy ? shot({ dy: 0 }) : null, base), mouth: {}, eyes: {} };
    for (const mouth of who.mouths) L.mouth[mouth] = diff(base, shot({ dy, mouth }));
    for (const [blink, lift] of EYES) if (who.lift || !lift) L.eyes[eyesKey(blink, lift)] = diff(base, shot({ dy, blink, lift }));
    if (who.hand) L.hand = diff(base, shot({ dy, gy: -1 }));
    layers.push(L);
  }
  let bad = 0, n = 0;
  for (const dy of [0, 1]) for (const mouth of [undefined, ...who.mouths]) for (const [blink, lift] of [[undefined, 0], ...EYES]) for (const gy of who.hand ? [0, -1] : [0]) {
    if (lift && !who.lift) continue;
    const L = layers[dy], put = [layers[0].still, dy && L.still, L.mouth[mouth], L.eyes[eyesKey(blink, lift)], gy && L.hand].filter(Boolean);
    const want = paint({ dy, mouth, blink, lift, gy }).c;
    n++;
    if (want.some((c, i) => c !== put.reduce((v, d) => d[i] || v, null))) { bad++; console.error(`${id} : ${JSON.stringify({ dy, mouth, blink, lift, gy })} ne se recompose pas`); }
  }
  if (bad) process.exit(1);
  const all = layers.map((L) => ({ still: code(L.still), mouth: Object.fromEntries(Object.entries(L.mouth).map(([k, d]) => [k, code(d)])), eyes: Object.fromEntries(Object.entries(L.eyes).map(([k, d]) => [k, code(d)])), ...(L.hand ? { hand: code(L.hand) } : {}) }));
  return { n, data: { pal: pal.map((c) => c.slice(1)).join(''), ...(who.cut ? { cut: cutout(paint({})) } : {}), at: all } };
}

if (process.argv[2] === '--one') process.stdout.write(JSON.stringify(await bakeOne(process.argv[3])));
else {
  const run = promisify(execFile), ids = Object.keys(PEOPLE);
  const got = await Promise.all(ids.map((id) => run(process.execPath, [HERE, '--one', id], { maxBuffer: 1 << 26 }).then((r) => JSON.parse(r.stdout))));
  const js = (v) => (typeof v === 'string' ? `'${v}'` : `{ ${Object.entries(v).map(([k, w]) => `${k}: ${js(w)}`).join(', ')} }`);
  const body = got.map(({ data }, i) => `  ${ids[i]}: {\n    pal: '${data.pal}',\n${data.cut ? `    cut: '${data.cut}',\n` : ''}    at: [\n${data.at.map((L) => `      { still: ${js(L.still)},\n        mouth: ${js(L.mouth)},\n        eyes: ${js(L.eyes)}${L.hand ? `,\n        hand: ${js(L.hand)}` : ''} },`).join('\n')}\n    ],\n  },`).join('\n');
  writeFileSync(OUT, `// Écrit par tools/portraits/bake.mjs, ne pas retoucher à la main : les portraits sont peints dans tools/portraits/people/.
// Par personne : pal = les couleurs (rrggbb à la suite) ; at[0] tête droite, at[1] tête baissée d'un pixel (le hochement).
// cut (les conseillers) = la personne sans son fond : longueurs alternées dehors, dedans, sur les 80 × 80 pixels.
// Un calque se lit de gauche à droite et de haut en bas sur 80 × 80 : un signe de SIGNS par pixel, suivi du nombre de
// répétitions s'il y en a ; l'espace laisse voir le calque du dessous.
export const SIGNS = '${SIGNS.join('')}';
export const PORTRAITS = {
${body}
};
`);
  console.log(`${ids.length} portraits, ${got.reduce((s, g) => s + g.n, 0)} états vérifiés`);
}
