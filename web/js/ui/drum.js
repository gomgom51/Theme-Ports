// La barre du haut et le cap moral : ce qui change y est imprimé sur du papier clair, dans un cadre découpé dans le ruban. Les mots
// (une nouvelle, la promesse, le navire sélectionné, les effets du cap moral) sont sur un tambour qui tourne derrière sa vitre :
// drum() (choix du propriétaire, 2026-12-27 : « B's is perfect », puis le 29 : « the news can stay as drums »). Les chiffres (l'argent, la date :
// counter() ; la valeur du cap moral : drum(…, { flip: true })) sont sur des plaques qui basculent, serrées l'une contre l'autre
// (ui/flap.js, son choix du 2026-12-29). Rien ne paraît d'un coup : un tambour tourne, une plaque bascule, une boîte s'ouvre ou se
// referme en poussant ses voisines. Animations coupées (☰ → Animations) : tout change sur place.
// Dessinés sur canevas, et seulement pendant que ça bouge. Le cadre et la vitre : « Tambours et plaques » dans css/style.css.
// Le texte reçu est déjà traduit (tr) : l'élément porte data-no-tr et, pour qui ne voit pas le dessin, un aria-label.
import { h } from './dom.js';
import { animationsOn } from './motion.js';
import { pixelRatio } from './scale.js';
import { flagImage } from './flags.js';
import { FLAP, leaf, hinge, fall } from './flap.js';
import { wornCard, forgetCards } from './wear.js';
import { clamp } from '../sim/util.js';

const DRUM = {
  tall: 46,       // px : la hauteur d'un tambour de la barre du haut
  roll: 620,      // ms : un tour, d'une face à la suivante
  open: 360,      // ms : une fenêtre s'ouvre, se ferme ou change de largeur
};
const INK = '#1c2a33', BAD = '#b8322a';
const TONES = { good: '#22703f', bad: BAD, knife: '#5b3a8c', star: '#9a6b10' }; // les mêmes que dans les textes ; violet et or : les deux côtés du cap moral
// Tous sur le même papier, du blanc des touches de la barre ; ce que la boîte vous fait se lit sur un seul onglet plein, à gauche,
// avec son icône en blanc (choix du propriétaire, 2027-01-02 : « the green, blue and white mixes are not really helping »).
// TAB : good, ça vous rapporte ; bad, ça vous coûte ; sea, votre navire ; plain, bon à savoir.
const PAPER = ['#fffdf6', '#efe7d3'], TAB = { plain: '#66747d', good: '#23774a', bad: BAD, sea: '#1e3a55' };
const BAND = 5; // px : l'onglet d'une boîte sans icône
const sans = (px, w) => `${w} ${px}px PdaIcons, Saira, sans-serif`;
const stencil = (px) => `700 ${px}px PdaIcons, 'Stardos Stencil', Georgia, serif`;

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
const moving = () => animationsOn() && !document.hidden;

// ---------- La boucle : ne dessine que ce qui tourne ----------
const all = new Set(), turning = new Set();
let loop = 0, edition = 0;
// Change quand les polices arrivent ou que l'interface change de taille : les largeurs sont à compter de nouveau.
export const drumEdition = () => edition;
function turn(now) {
  loop = 0;
  const q = pixelRatio();
  for (const d of turning) if (!d.paint(now, q)) turning.delete(d);
  if (turning.size) loop = requestAnimationFrame(turn);
}
function start(d) {
  if (!d.paint(performance.now(), pixelRatio())) { turning.delete(d); return; }
  turning.add(d);
  loop ||= requestAnimationFrame(turn);
}
function reprint() {
  edition++;
  forgetCards();
  for (const d of all) { d.measure(); start(d); }
}
document.fonts?.ready.then(reprint);
document.fonts?.addEventListener?.('loadingdone', reprint); // une police qui n'arrive qu'à son premier signe
window.addEventListener('uiscale', reprint);
window.addEventListener('resize', reprint); // aussi un écran d'une autre finesse

// ---------- Ce qu'ils ont en commun ----------
const pen = document.createElement('canvas').getContext('2d');
const long = (font, text) => { pen.font = font; return pen.measureText(text).width; };
// Un canevas au pixel près ; size() rend son crayon, en px de l'interface.
function sheet() {
  const el = h('canvas', { 'aria-hidden': 'true' }), g = el.getContext('2d');
  let was = '';
  return { el, size(w, tall, q) {
    const W = Math.max(1, Math.round(w * q)), H = Math.max(1, Math.round(tall * q)), key = `${W}|${H}|${q}`;
    if (key !== was) { was = key; el.width = W; el.height = H; el.style.width = `${W / q}px`; el.style.height = `${H / q}px`; }
    g.setTransform(q, 0, 0, q, 0, 0);
    return g;
  } };
}
function paper(g, w, tall) {
  const G = g.createLinearGradient(0, 0, 0, tall);
  PAPER.forEach((c, i) => G.addColorStop(i, c));
  g.fillStyle = G; g.fillRect(0, 0, w, tall);
}
// Le rond du tambour : ses deux bords s'éloignent dans l'ombre, un trait de lumière en haut.
const ROUND = [[0, 0.5], [0.07, 0.25], [0.2, 0.06], [0.34, 0], [0.68, 0], [0.84, 0.08], [0.94, 0.26], [1, 0.5]];
function round(g, w, tall) {
  const G = g.createLinearGradient(0, 0, 0, tall), k = tall < DRUM.tall ? 0.7 : 1; // un petit tambour, moins d'ombre : son texte est près des bords
  for (const [at, a] of ROUND) G.addColorStop(at, `rgba(52, 42, 24, ${a * k})`);
  g.fillStyle = G; g.fillRect(0, 0, w, tall);
  g.fillStyle = 'rgba(255, 255, 255, 0.4)'; g.fillRect(0, tall * 0.17, w, 1.2);
}
// La fente entre deux plaques.
function slit(g, x, tall) {
  g.fillStyle = 'rgba(40, 32, 18, 0.5)'; g.fillRect(x - 0.5, 0, 1, tall);
  g.fillStyle = 'rgba(255, 255, 255, 0.6)'; g.fillRect(x + 0.5, 0, 0.7, tall);
}
// La fenêtre : sa largeur glisse ; ouverte ou fermée, elle rend à ses voisins l'espace qui les sépare.
function frame(el) {
  let w = 0, from = 0, goal = 0, t0 = 0, gap = 0;
  return {
    get now() { return w; }, get goal() { return goal; },
    to(width, quiet) {
      if (width === goal) return;
      if (!goal || !width) gap = parseFloat(getComputedStyle(el.parentElement || el).columnGap) || 0;
      from = quiet ? width : w; goal = width; t0 = performance.now();
      if (quiet) w = width;
    },
    step(now) {
      const k = from === goal ? 1 : clamp((now - t0) / DRUM.open, 0, 1);
      w = from + (goal - from) * ease(k);
      if (k >= 1) from = goal;
      el.style.marginLeft = w < gap ? `${w - gap}px` : '';
      return k < 1;
    },
  };
}

// ---------- Un compteur : une plaque par signe ----------
const NARROW = /[.,\s\u202f\u00a0]/;
// Une plaque : { t : ce qu'elle montre }, digit : un chiffre, qui peut défiler ; thin : un signe étroit ; among : tout ce qu'elle
// montrera un jour (un mois), pour garder sa largeur ; ou { post } : le montant entre deux parties.
export const signs = (text) => [...text].map((t) => ({ t, digit: /\d/.test(t), thin: NARROW.test(t) }));
// Une plaque change : ses bascules, { from, to, at : quand, ms, k0, k1 : l'usure de l'ancienne et de la nouvelle }, l'une après l'autre.
// big : le chiffre défile, vers le haut ou le bas. Une carte plus neuve bascule aussi, même si elle montre le même signe.
function flips(seen, k0, o, t0, { big, up, ms, worn }) {
  if (!big || !o.digit || !/\d/.test(seen)) return seen === o.t && k0 === worn ? [] : [{ from: seen, to: o.t, at: t0, ms: FLAP.ms, k0, k1: worn }];
  const n = (((up ? o.t - seen : seen - o.t) + 10) % 10) + 10, last = FLAP.ms * 0.7, out = [];
  const slow = (j) => 1 - (1 - j / n) ** (1 / FLAP.ease), at = (j) => ((ms - last) * slow(j)) / slow(n - 1);
  for (let j = 0, d = +seen; j < n; j++) {
    const to = (d + (up ? 1 : 9)) % 10, gap = at(j + 1) - at(j);
    out.push({ from: String(d), to: String(to), at: t0 + at(j), ms: j < n - 1 ? Math.min(FLAP.fast, gap) : last, k0: j ? worn : k0, k1: worn });
    d = to;
  }
  return out;
}
// px : la hauteur des signes. Les plaques sont comptées depuis la droite : celles des unités restent en place quand la somme grandit.
export function counter(el, px = 28) {
  const c = sheet(), tall = DRUM.tall, font = stencil(px), base = tall / 2 + px * 0.343;
  let list = [], ink = INK;
  el.classList.add('drum', 'flat');
  el.append(c.el);
  const wide = (o) => (o.post ? 4 : o.digit ? px * 0.72 : o.thin ? px * 0.32 : Math.max(...(o.among || [o.t]).map((t) => long(font, t))) + px * 0.14);
  const me = {
    // cells : de gauche à droite. up : dans quel sens un chiffre défile ; big : une grosse somme ; worn : l'usure des cartes
    // (ui/wear.js). Rend combien de plaques basculent, en combien de ms, et quand chacune tombe.
    set(cells, { up = true, big = false, quiet = false, bad = false, worn = 0 } = {}) {
      const now = performance.now(), old = list, still = quiet || !moving() || !old.length, stops = [], [ms, late, less] = FLAP.sum;
      ink = bad ? BAD : INK;
      list = [...cells].reverse().map((next, i) => {
        const was = old[i], o = { ...next, goal: wide(next), w: was?.w ?? 0, t0: now, shown: next.t, k: worn, steps: [] };
        o.from = o.w;
        if (still || o.post) { o.w = o.from = o.goal; return o; }
        // La bascule en cours va à son terme, la suite part d'elle.
        const live = was?.steps.find((s) => now >= s.at && now < s.at + s.ms), seen = live ? live.to : was?.shown ?? '', k0 = live ? live.k1 : was?.k ?? worn;
        const k = stops.length, at = Math.max(live ? live.at + live.ms : now, now + k * (big ? late : FLAP.wave));
        const more = flips(seen, k0, o, at, { big, up, ms: Math.max(600, ms - k * less), worn });
        o.steps = live ? [live, ...more] : more;
        o.shown = live ? live.from : seen;
        o.k = live ? live.k0 : k0;
        const end = more.at(-1);
        if (end) stops.push(end.at - now + end.ms * FLAP.hit);
        return o;
      });
      start(me);
      return { n: stops.length, ms: Math.max(0, ...stops), stops };
    },
    measure() { for (const o of list) { o.goal = wide(o); if (!turning.has(me)) o.w = o.from = o.goal; } },
    paint(now, q) {
      let run = false;
      for (const o of list) {
        const k = o.from === o.goal ? 1 : clamp((now - o.t0) / DRUM.open, 0, 1);
        o.w = o.from + (o.goal - o.from) * ease(k);
        if (k >= 1) o.from = o.goal;
        while (o.steps.length && now >= o.steps[0].at + o.steps[0].ms) ({ to: o.shown, k1: o.k } = o.steps.shift());
        if (k < 1 || o.steps.length) run = true;
      }
      const w = list.reduce((s, o) => s + o.w, 0), g = c.size(w, tall, q);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font;
      let x = w;
      for (const [i, o] of list.entries()) {
        x -= o.w;
        if (o.post) { g.fillStyle = INK; g.fillRect(x, 0, o.w, tall); continue; }
        const s = o.steps[0], face = (t, k) => () => {
          if (!k) { paper(g, o.w, tall); leaf(g, o.w, tall); g.fillStyle = ink; g.fillText(t, o.w / 2, base); return; }
          if (o.w > o.goal) paper(g, o.w, tall); // elle rétrécit encore : du papier sur ses côtés
          const card = wornCard(k, t, i, { w: o.goal, tall, q }, ink, font, (p) => { p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.fillText(t, o.goal / 2, base); });
          g.drawImage(card, Math.floor((x + (o.w - o.goal) / 2) * q) / q - x, 0, card.width / q, card.height / q); // au pixel près : le signe reste net
        };
        g.save();
        g.translate(x, 0); g.beginPath(); g.rect(0, 0, o.w, tall); g.clip();
        if (s && now >= s.at) fall(g, o.w, tall, face(s.from, s.k0), face(s.to, s.k1), (now - s.at) / s.ms); else face(o.shown, o.k)();
        hinge(g, 0, o.w, tall);
        g.restore();
      }
      x = w;
      list.forEach((o, i) => { x -= o.w; if (!o.post && list[i + 1] && !list[i + 1].post) slit(g, x, tall); });
      return run;
    },
  };
  all.add(me);
  return me;
}

// ---------- Un tambour à une ou deux lignes ----------
// Une face : { key, turn, icon, lines, paper, fill, fresh, pad }.
//   key : dit tout ce qu'elle montre ; turn : il tourne quand celui-ci change, sinon la face est réimprimée sur place ;
//   icon : à gauche, en grand ; lines : une ou deux, chacune une liste de morceaux, ou [morceaux, morceaux à droite] ;
//   morceau : { t : texte, c : couleur (TONES), w : graisse, s : au pochoir, tiles : chaque chiffre sur sa plaque }, { dir, c } : flèche, ou { flag } ;
//   fill : [part, couleur] sous la deuxième ligne ; fresh : le losange sarcelle ; pad : px avant et après (sinon 8).
const sizeOf = (tall) => (tall < 16 ? 11.2 : tall < DRUM.tall ? 13 : 13.5);
const fontOf = (p, px) => (p.s ? stencil(px * 1.26) : sans(px, p.w || 700));
const gapOf = (px) => px * 0.36;
const partW = (p, px) => (p.flag ? px * 1.12 : p.dir ? px * 0.78 : p.tiles ? p.t.length * px * 0.98 : long(fontOf(p, px), p.t));
const sideW = (list, px) => list.reduce((s, p, i) => s + partW(p, px) + (i ? gapOf(px) : 0), 0);
const sidesOf = (line) => (Array.isArray(line[0]) ? line : [line, []]);
// Un texte seul en face d'une icône : coupé en deux lignes, au plus près du milieu, pour ne pas prendre toute la barre. last : la suite de la fin.
export function broken(text, last = []) {
  const cuts = [...text.matchAll(/ /g)].map((m) => m.index), mid = text.length / 2, at = cuts.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
  return text.length > 10 && at ? [[{ t: text.slice(0, at) }], [{ t: text.slice(at + 1) }, ...last]] : [[{ t: text }, ...last]];
}
const bandOf = (f) => (!f.icon && f.paper && f.paper !== 'plain' ? BAND : 0);
export function faceWidth(f, tall = DRUM.tall) {
  const px = sizeOf(tall), pad = f.pad ?? 8, text = Math.max(0, ...f.lines.map((l) => { const [a, b] = sidesOf(l); return sideW(a, px) + (b.length ? px + sideW(b, px) : 0); }));
  return Math.ceil(2 * pad + (f.icon ? px * 1.8 : bandOf(f)) + (f.icon && text ? 7.5 : 0) + text);
}
function printSide(g, list, x, y, px, tall) {
  for (const p of list) {
    const w = partW(p, px);
    g.fillStyle = TONES[p.c] || INK;
    if (p.flag) {
      const img = flagImage(p.flag), tallF = w * 0.67;
      if (img.complete && img.naturalWidth) g.drawImage(img, x, y - tallF + 0.5, w, tallF);
      else img.addEventListener('load', reprint, { once: true });
    } else if (p.dir) {
      const top = y - px * 0.67, low = y - px * 0.04, [a, b] = p.dir > 0 ? [low, top] : [top, low];
      g.beginPath(); g.moveTo(x, a); g.lineTo(x + w, a); g.lineTo(x + w / 2, b); g.fill();
    } else if (p.tiles) {
      const cell = w / p.t.length;
      g.font = fontOf(p, px); g.textAlign = 'center';
      [...p.t].forEach((ch, i) => { g.fillText(ch, x + cell * (i + 0.5), y + px * 0.08); if (i) slit(g, x + cell * i, tall); });
      slit(g, x - 1, tall);
      g.textAlign = 'left';
    } else { g.font = fontOf(p, px); g.fillText(p.t, x, y); }
    x += w + gapOf(px);
  }
}
// Une icône en deux tons, pour son onglet : ses traits sombres prennent la couleur de l'onglet, foncée, le reste devient blanc.
const icons = new Map(); // dessinées une fois
function inked(icon, px, tab, q) {
  const id = [icon, px, tab, q].join('|');
  if (icons.has(id)) return icons.get(id);
  const c = document.createElement('canvas'), n = c.width = c.height = Math.ceil(px * 2.4 * q), g = c.getContext('2d', { willReadFrequently: true });
  g.scale(q, q); g.fillStyle = INK; g.font = sans(px * 1.78, 400); g.fillText(icon, 0, px * 1.58);
  const img = g.getImageData(0, 0, n, n), d = img.data, low = [1, 3, 5].map((i) => parseInt(tab.slice(i, i + 2), 16) * 0.62);
  for (let i = 0; i < d.length; i += 4) {
    const k = clamp(((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255 - 0.16) / 0.42, 0, 1) ** 0.7;
    low.forEach((v, j) => { d[i + j] = v + (255 - v) * k; });
  }
  g.putImageData(img, 0, 0);
  icons.set(id, c);
  return c;
}
function print(g, f, w, tall, flat) {
  const px = sizeOf(tall), pad = f.pad ?? 8, two = f.lines.length > 1, tab = TAB[f.paper || 'plain'], band = bandOf(f);
  paper(g, w, tall);
  if (flat) leaf(g, w, tall); else { g.fillStyle = tab; g.fillRect(0, 0, w, 1); } // l'arête, vue quand il tourne
  if (f.fill) {
    const [part, color] = f.fill, y = tall * 0.53, x = w * clamp(part, 0, 1);
    g.fillStyle = color; g.globalAlpha = 0.42; g.fillRect(0, y, x, tall); g.globalAlpha = 1;
    if (part > 0 && part < 1) g.fillRect(x - 1.5, y, 1.5, tall);
  }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let x = pad;
  if (f.icon || band) {
    const wide = Math.min(w, f.icon ? pad + px * 1.8 + 1.5 : band), q = g.getTransform().a;
    g.fillStyle = tab; g.fillRect(0, 0, wide, tall);
    g.fillStyle = 'rgba(255, 255, 255, 0.22)'; g.fillRect(0, 0, wide, 1);
    if (f.icon) { const c = inked(f.icon, px, tab, q); g.drawImage(c, pad - 4, tall / 2 - px * 0.94, c.width / q, c.height / q); x += px * 1.8 + 7.5; } else x += band;
  }
  f.lines.forEach((line, i) => {
    const [a, b] = sidesOf(line), y = two ? tall * (i ? 0.804 : 0.435) : tall / 2 + px * 0.36;
    printSide(g, a, x, y, px, tall);
    if (b.length) printSide(g, b, w - pad - sideW(b, px), y, px, tall);
  });
  if (f.fresh) { g.save(); g.translate(7.5, 7.5); g.rotate(Math.PI / 4); g.fillStyle = PAPER[0]; g.fillRect(-4.6, -4.6, 9.2, 9.2); g.restore(); }
}

// flip : à plat, il bascule au lieu de tourner (la valeur du cap moral).
export function drum(el, tall = DRUM.tall, { flip = false } = {}) {
  const c = sheet(), win = frame(el), radius = tall * 0.96, step = Math.PI / 3, blank = { key: '', lines: [] };
  let face = blank, old = null, t0 = 0, shut = true, after = null;
  el.classList.add('drum');
  el.classList.toggle('flat', flip);
  el.append(c.el);
  const me = {
    get width() { return win.goal; },
    // Montre une face ; il s'ouvre s'il était fermé. quiet : tout de suite (une partie s'ouvre).
    show(f, quiet = false) {
      if (!shut && f.key === face.key) return;
      const jump = quiet || !moving(), was = face;
      if (jump || shut) old = null; else if (was.turn !== f.turn) { old = was; t0 = performance.now(); }
      face = f; shut = false; after = null;
      el.hidden = false;
      all.add(me);
      win.to(faceWidth(f, tall), jump);
      start(me);
    },
    // Il se vide et se referme. done : une fois fermé (sinon il est seulement caché).
    close(quiet = false, done = () => { el.hidden = true; }) {
      if (shut) return;
      shut = true; after = done;
      const jump = quiet || !moving();
      if (!jump) { old = face; t0 = performance.now(); }
      face = blank;
      win.to(0, jump);
      start(me);
    },
    measure() { if (!shut) win.to(faceWidth(face, tall), true); },
    drop() { all.delete(me); turning.delete(me); }, // son élément s'en va sans se refermer
    paint(now, q) {
      const sliding = win.step(now), w = win.now, k = old ? clamp((now - t0) / (flip ? FLAP.ms : DRUM.roll), 0, 1) : 1, g = c.size(w, tall, q);
      if (k >= 1) old = null;
      if (!old) print(g, face, w, tall, flip);
      else if (flip) fall(g, w, tall, () => print(g, old, w, tall, true), () => print(g, face, w, tall, true), k);
      else for (const [f, a] of [[old, -ease(k) * step], [face, (1 - ease(k)) * step]]) {
        const half = (tall / 2 + 1) * Math.cos(a);
        g.save();
        g.translate(0, tall / 2 + Math.sin(a) * radius - half); g.scale(1, (half * 2) / tall);
        g.beginPath(); g.rect(0, 0, w, tall); g.clip();
        print(g, f, w, tall);
        g.restore();
      }
      if (flip) hinge(g, 0, w, tall); else round(g, w, tall);
      if (shut && !sliding) { old = null; all.delete(me); after?.(); after = null; return false; }
      return sliding || !!old;
    },
  };
  return me;
}

// Un texte imprimé de la barre entre ou sort : il se déroule en poussant ses voisins, ou s'enroule. quiet : tout de suite.
export function unroll(el, on, quiet = false) {
  if ((el.dataset.open === '1') === on) return;
  el.dataset.open = on ? '1' : '';
  el.getAnimations().forEach((a) => a.cancel());
  el.hidden = false;
  if (quiet || !moving() || !el.offsetWidth) { el.hidden = !on; return; }
  const shut = { width: '0px', overflow: 'hidden' }, open = { width: `${el.offsetWidth}px`, overflow: 'hidden' };
  const a = el.animate(on ? [shut, open] : [open, shut], { duration: DRUM.open, easing: 'ease-in-out' });
  if (!on) a.onfinish = () => { if (!el.dataset.open) el.hidden = true; };
}
