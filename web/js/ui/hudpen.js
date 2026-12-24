// La plume et le papier de la barre du haut (choix du propriétaire, 2026-12-24 : « make the pen an option we can disable »,
// ☰ → Affichage). Le papier défile avec le temps. À gauche de la plume : la trésorerie, tracée à l'encre au fil de la partie.
// À droite : ce qui a une date, sur de petites plaques qui avancent vers elle (arrivées de vos navires, contrats à livrer, fin
// des nouvelles du monde). Au bout, une plaque bascule sur ce qui s'est passé, puis la fente l'avale. Seul ce qui est en cours
// y paraît : la plume n'annonce rien que le joueur ne sache déjà.
// L'encre n'est pas enregistrée dans la partie : une partie chargée commence sur du papier blanc.
import { h, date } from './dom.js';
import { flap, widthOf } from './flap.js';
import { animationsOn } from './motion.js';
import { pixelRatio } from './scale.js';
import { KEYS, readFlag, writeFlag } from './storage.js';
import { onPaper, daysLeft } from './worldnow.js';
import { etaOf } from './panel-ship.js';
import { shipById, shipsOf, contractById, portName } from '../sim/core.js';
import { dateOf, formatDate, HOURS_PER_DAY as D } from '../sim/util.js';
import { GOODS } from '../data/goods.js';
import { tr, getLang } from '../i18n.js';

const PEN = {
  day: 30,       // px par jour
  height: 54, rail: 0.2, // hauteur du papier ; place de la plume, en part de sa largeur
  rows: [13.6, 26.2, 38.8], tall: 12.2, // les trois étages de plaques
  under: 21,     // px que la plume couvre : un texte collé à la fente commence après
  frame: 30,     // ms entre deux dessins
  ink: 20,       // jours d'encre gardés
  spring: [150, 15], // la main suit la caisse comme un ressort (raideur, frein)
  stay: 1250, slide: 550, // ms : la plaque arrivée se lit, puis glisse dans la fente
  span: 0.02,    // la hauteur du papier vaut au moins cette part de la caisse (de petits frais ne font pas des montagnes)
};

// ---------- L'interrupteur ----------
let flag = null, busy = false;
export function penOn() { return flag ??= readFlag(KEYS.hudPen, true); }
export function setPenOn(on) { flag = !!on; writeFlag(KEYS.hudPen, on); }
// Le papier est là (allumé, ou en train de s'enrouler) : les plaques des nouvelles attendent qu'il ait fini (ui/worldnow.js).
export const penOut = () => !!E && !E.paper.hidden;

let E = null; // les éléments, faits à la première image
let game = null, who = null, hours = 0, last = 0, checked = 0, inks = new Map(), hand = null, lift = 1, low = null, high = null;
const tags = new Map(); // clé → plaque du papier
let bars = [];          // nouvelles en cours, une par étage, du haut

function build(root) {
  E = { sheet: h('canvas.pen-sheet'), ahead: h('div.pen-ahead'), hand: h('canvas.pen-hand') };
  E.paper = h('div.hud-paper', { 'data-no-tr': '', 'data-no-name': '', hidden: true }, [E.sheet, E.ahead, h('i.pen-slot'), E.hand]);
  root.append(E.paper);
}
// Le papier s'enroule vers la droite, ou se déroule.
function roll(on, quiet) {
  const done = () => { E.paper.hidden = !on; busy = false; };
  if (on) E.paper.hidden = false;
  if (quiet || !animationsOn()) { done(); return; }
  busy = true;
  const flat = { clipPath: 'inset(-2px -2px -2px -2px)' }, rolled = { clipPath: 'inset(-2px -2px -2px 100%)' };
  E.paper.animate(on ? [rolled, flat] : [flat, rolled], { duration: 380, easing: 'ease-in-out' }).onfinish = done;
}

// ---------- Ce qui vient ----------
// Une plaque : fin (heure), mot de la fin, icône seule quand la place manque, bulle.
function coming(state, ctx, cid) {
  const out = [];
  for (const s of shipsOf(state, cid)) {
    if (s.status === 'sea' && s.voyage) {
      const eta = etaOf(state, ctx, s), to = portName(s.voyage.to);
      out.push({ key: `s${s.id}:${s.voyage.departT}`, t: eta, icon: '🚢', text: `${s.name} · ${tr(to)}`, tip: tr(`${s.name} arrive à ${to} le ${date(eta)}.`), end: 'Arrivé', ship: s.id, to: s.voyage.to });
    }
    const c = s.cargo?.contractId ? contractById(state, s.cargo.contractId) : null;
    if (c) {
      const late = c.deadline < state.t, good = GOODS[c.good].name, to = portName(c.to);
      out.push({ key: `c${c.id}`, t: c.deadline, icon: '📦', late, text: tr(late ? `${good} en retard à ${to}` : `${good} à livrer à ${to}`),
        tip: tr(`${s.name} doit livrer à ${to} avant le ${date(c.deadline)}.`), end: 'Livré', ship: s.id, to: c.to });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
// Une plaque n'est plus dans la liste : ce qui s'est passé, ou rien (voyage détourné, navire vendu, contrat abandonné).
function endOf(state, o) {
  if (o.news) return o.t <= state.t + D ? 'C\'est fini' : null;
  const s = shipById(state, o.ship);
  return s && s.status !== 'sea' && s.port === o.to ? o.end : null;
}

const xOf = (t) => ((t - hours) / D) * PEN.day; // px depuis la fente
const words = (o, w) => (w === 'icon' ? { key: `${o.icon}${o.more || ''}`, build: () => [h('span.flap-ic', o.icon), o.more ? h('span', String(o.more + 1)) : null].filter(Boolean) }
  : { key: `${o.late ? '!' : ''}${o.text}`, build: () => [h('span.flap-ic', o.icon), h('span', { class: o.late ? 'bad' : null }, o.text)] });

function place(state, ctx, cid, news, quiet) {
  const list = coming(state, ctx, cid), paper = E.ahead.clientWidth;
  // Les nouvelles du monde : une barre de la fente jusqu'à sa fin, un étage chacune, toujours le même.
  bars = bars.map((b) => (b && news.some((c) => c.key === b) ? b : null));
  for (const c of news) if (!bars.includes(c.key)) { const i = bars.indexOf(null); if (i >= 0) bars[i] = c.key; else bars.push(c.key); }
  const keep = new Set(), full = PEN.rows.map((_, i) => (bars[i] ? Infinity : -Infinity)), short = [...full];
  for (const c of news) {
    const row = bars.indexOf(c.key), text = `${c.parts.map(([, w]) => (w ? tr(w) : '')).filter(Boolean).join(' · ')} ${tr(daysLeft(state, c.until))}`;
    const o = { key: c.key, t: c.until, icon: c.parts[0][0], text: c.ships ? `${text} 🚢 ${c.ships}` : text, tip: c.tip, news: true, row };
    const f = words(o), need = widthOf('pen-tag pen-news', f.key, f.build);
    full[row] = short[row] = Math.max(need, xOf(c.until)) + 4; // l'étage est pris jusqu'au bout de sa barre
    keep.add(o.key);
    put(state, o, f, need, quiet);
  }
  // Navires et livraisons, du plus proche au plus lointain : un étage où le texte de la plaque d'avant tient en entier, sinon où
  // son icône tient ; plus aucun : elle rejoint la dernière plaque de son genre, qui compte les siennes.
  const rows = PEN.rows.map(() => []);
  for (const o of list) {
    const x = Math.max(0, xOf(o.t));
    if (x > paper + 60) break;
    const was = tags.get(o.key)?.row, f = words(o), i = words(o, 'icon');
    o.wide = widthOf('pen-tag', f.key, f.build); o.slim = widthOf('pen-tag', i.key, i.build);
    const fits = (end) => [was, 0, 1, 2].find((r) => r != null && end[r] <= x);
    o.row = fits(full) ?? fits(short);
    if (o.row == null) {
      const host = list.filter((a) => a.row != null && a.icon === o.icon).pop();
      if (host) { host.more = (host.more || 0) + 1; host.tip += `\n${o.tip}`; host.slim += host.more === 1 ? 10 : 0; short[host.row] = Math.max(short[host.row], Math.max(0, xOf(host.t)) + host.slim + 3); }
      continue;
    }
    o.x = x;
    full[o.row] = x + o.wide + 3; short[o.row] = x + o.slim + 3;
    rows[o.row].push(o);
  }
  for (const line of rows) line.forEach((o, i) => {
    const next = line[i + 1], big = !o.more && (!next || o.x + o.wide + 3 <= next.x), f = words(o, big ? '' : 'icon');
    keep.add(o.key);
    put(state, o, f, big ? o.wide : widthOf('pen-tag', f.key, f.build), quiet);
  });
  for (const [k, g] of tags) if (!keep.has(k) && !g.leaving) leave(state, g, quiet);
}
function put(state, o, f, width, quiet) {
  let g = tags.get(o.key);
  if (g?.leaving) return;
  if (!g) {
    g = { el: h('div.pen-tag', { class: o.news ? 'pen-news' : null }, [h('span.flap')]), t: o.t };
    g.face = g.el.firstElementChild;
    E.ahead.append(g.el);
    tags.set(o.key, g);
    if (!quiet && animationsOn()) {
      // Une nouvelle sort de la fente ; un départ se déroule à sa date.
      if (o.news) g.enter = performance.now();
      else { g.el.style.width = '0px'; void g.el.offsetWidth; }
    }
  }
  Object.assign(g, { o, row: o.row, width });
  g.el.style.top = `${PEN.rows[o.row]}px`;
  if (!o.news) g.el.style.width = `${width}px`;
  if (g.tip !== o.tip) { g.tip = o.tip; g.el.title = o.tip; }
  flap(g.face, f.key, { build: f.build, quiet: quiet || o.news });
}
// La plaque s'en va : sur sa face ivoire, ce qui s'est passé ; puis la fente l'avale, ou elle s'enroule sur place.
function leave(state, g, quiet) {
  const key = [...tags].find(([, x]) => x === g)[0], word = endOf(state, g.o);
  const gone = () => { g.el.remove(); if (tags.get(key) === g) tags.delete(key); };
  if (quiet || !animationsOn()) { gone(); return; }
  g.leaving = true;
  g.el.classList.add('leaving'); // elle se lit par-dessus celles qui avancent dessous
  g.el.title = '';
  if (word) flap(g.face, tr(word), { build: () => [h('span', g.o.icon), h('span', tr(word))], cls: 'iv' });
  setTimeout(() => {
    if (word && xOf(g.t) < 70) { g.exit = performance.now(); setTimeout(gone, PEN.slide); } else { g.el.style.width = '0px'; g.el.classList.add('gone'); setTimeout(gone, 400); }
  }, word ? PEN.stay : 0);
}
const ease = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;
function ride(now, dt) {
  for (const g of tags.values()) {
    if (g.leaving) g.t = Math.max(g.t, hours); else g.t += (g.o.t - g.t) * (Math.abs(g.o.t - g.t) > 200 * D ? 1 : Math.min(1, dt * 6)); // un retard : elle glisse à sa nouvelle date
    let x = g.o.news ? 0 : Math.max(0, xOf(g.t)), w = g.width;
    if (g.o.news && !g.leaving) { w = Math.max(g.width, xOf(g.t)); g.el.style.width = `${Math.min(w, E.ahead.clientWidth + 40)}px`; }
    if (g.enter) { const p = ease((now - g.enter) / 800); if (p >= 1) g.enter = 0; x -= (1 - p) * Math.min(w, E.ahead.clientWidth); }
    if (g.exit) x -= ease((now - g.exit) / PEN.slide) * (g.el.offsetWidth + 6);
    g.el.classList.toggle('near', x < PEN.under);
    const at = `translateX(${x.toFixed(2)}px)`;
    if (g.at !== at) g.el.style.transform = g.at = at;
  }
}

// ---------- Le dessin ----------
function canvas(c, w, hgt) {
  const k = pixelRatio(), W = Math.round(w * k), H = Math.round(hgt * k);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = `${w}px`; c.style.height = `${hgt}px`; }
  const g = c.getContext('2d');
  g.setTransform(W / w, 0, 0, H / hgt, 0, 0);
  return g;
}
const FONT = 'Saira, sans-serif';
// Le papier : trois filets, un trait par jour, les dates tous les cinq jours, les trous d'entraînement.
function drawSheet(g, W, rail) {
  const day = hours / D, X = (d) => rail + (d - day) * PEN.day;
  g.fillStyle = '#fdf9ec'; g.fillRect(0, 0, W, PEN.height);
  g.fillStyle = '#cfe3d8';
  for (const y of [13.5, 26, 38]) g.fillRect(0, y, W, 1);
  g.font = `700 10px ${FONT}`; g.textBaseline = 'middle';
  for (let d = Math.floor(day - rail / PEN.day) - 1; X(d) < W; d++) {
    const x = X(d), w = dateOf(d * D), n = w.getUTCDate(), first = n === 1;
    if (w.getUTCDay() === 1 || first) { g.fillStyle = first ? '#6fa08d' : '#dbe9df'; g.fillRect(x, 5, first ? 1.5 : 1, 44); }
    if ((n % 5 === 0 || first) && n < 31) { g.fillStyle = first ? '#1c2a33' : '#6b6552'; g.fillText(first ? tr(formatDate(d * D, true)).split(' ').slice(0, 2).join(' ').toUpperCase() : n, x + 4, 9); }
  }
  g.fillStyle = '#4f4636';
  for (let x = rail - ((day * PEN.day) % 12) - Math.ceil(rail / 12) * 12; x < W; x += 12) { g.fillRect(x, 1.4, 4, 2.4); g.fillRect(x, 50.2, 4, 2.4); }
}
// L'encre : tout ce que la main a écrit, un léger tremblé, plus foncée près de la pointe. Rend la hauteur de la pointe.
function drawInk(g, ink, rail, dt) {
  const from = hours - ((rail + 4) / PEN.day) * D, k = ink.findIndex((p) => p[0] >= from), line = k < 0 ? [] : ink.slice(Math.max(0, k - 1));
  let lo = hand.v, hi = hand.v;
  for (const [, v] of line) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const pad = Math.max(0, Math.max(20000, Math.abs(hand.v) * PEN.span) - (hi - lo)) / 2, f = Math.min(1, dt * 2);
  low = low == null ? lo - pad : low + (lo - pad - low) * f;
  high = high == null ? hi + pad : high + (hi + pad - high) * f;
  const X = (t) => rail + ((t - hours) / D) * PEN.day;
  const Y = ([t, v]) => { const x = (t / D) * PEN.day; return Math.max(9, Math.min(47, 44 - ((v - low) / (high - low || 1)) * 25 + 0.42 * Math.sin(x * 0.9) + 0.3 * Math.sin(x * 1.7 + 1) + 0.3 * Math.sin(x * 0.37 + 2))); };
  const nib = Y([hours, hand.v]);
  const stroke = (back) => { let open = false; g.beginPath(); for (const p of line) { const x = X(p[0]); if (x < rail - back) continue; if (open) g.lineTo(x, Y(p)); else g.moveTo(x, Y(p)); open = true; } if (open) { g.lineTo(rail, nib); g.stroke(); } };
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#1b3c8c'; g.lineWidth = 2; stroke(1e9);
  g.strokeStyle = '#0a1a52'; g.lineWidth = 2.6; g.globalAlpha = 0.28;
  for (let i = 0; i < 4; i++) stroke(3 + i * 4);
  g.globalAlpha = 1;
  return nib;
}
// La plume : un stylo noir. La main balance en écrivant, monte d'un coup quand l'argent rentre, se lève quand le temps s'arrête.
function drawHand(g, x, nib, now, speed) {
  const t = now / 1000, v = Math.max(-1, Math.min(1, hand.s / (high - low || 1) * 0.3)), calm = !speed || !animationsOn();
  const sway = calm ? 0 : (0.035 * Math.sin(t * (4 + speed * 2)) + 0.022 * Math.sin(t * (9 + speed * 3))) * (1 - lift), lean = -1.02;
  const poly = (...p) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); };
  g.save(); g.translate(x + 1.5 + lift * 6, nib + 2 + lift * 5); g.rotate(lean + 0.12 + sway);
  g.fillStyle = 'rgba(0, 0, 0, 0.18)'; poly([0, 0], [8, -3], [40, -4], [40, 4], [8, 3]); g.restore();
  g.save(); g.translate(x + lift * 3, nib - lift * 5); g.rotate(lean - lift * 0.16 + sway + (speed ? v * 0.16 : 0));
  g.fillStyle = '#d9dee2'; poly([0, 0], [9, -2.7], [9, 2.7]);
  g.fillStyle = '#8b949b'; poly([0, 0], [9, 0.3], [9, 2.7]);
  g.fillStyle = '#3a4147'; g.fillRect(3, -0.3, 6, 0.6);
  const G = g.createLinearGradient(0, -4.2, 0, 4.2);
  for (const [k, c] of [[0, '#5a616a'], [0.3, '#8b939c'], [0.42, '#2b2f34'], [1, '#0a0b0d']]) G.addColorStop(k, c);
  g.fillStyle = G; poly([9, -3], [14, -4.1], [60, -4.4], [60, 4.4], [14, 4.1], [9, 3]);
  g.fillStyle = '#e6ebee'; g.fillRect(14, -4.2, 1.6, 8.4); g.fillRect(17, -4.2, 0.8, 8.4);
  g.restore();
}

// ---------- Chaque image (boucle principale de main.js) ----------
// acc : la part de l'heure en cours (0 à 1) ; list : les nouvelles du moment (stepWorldNow).
export function stepPen(app, now, acc, list) {
  const state = app.mode === 'game' ? app.state : null, root = document.getElementById('hud-news');
  if (!state || !root) return;
  if (!E) build(root);
  const cid = app.ui.activeCompany, fresh = state !== game, other = fresh || cid !== who;
  if (fresh) { game = state; inks = new Map(); hours = state.t; }
  if (other) { who = cid; hand = { v: state.companies[cid].cash, s: 0 }; low = high = null; for (const g of tags.values()) g.el.remove(); tags.clear(); bars = []; checked = 0; }
  if (penOn() === E.paper.hidden && !busy) roll(penOn(), fresh);
  if (now - last < PEN.frame && !other) return;
  const dt = Math.min(0.1, (now - last) / 1000), speed = app.speed;
  last = now;
  // L'heure du papier : elle n'a jamais de recul (l'heure entamée est perdue quand le temps s'arrête).
  const at = state.t + acc;
  if (at > hours || hours - at > 2) hours = at;
  // La main : un ressort vers la caisse ; l'encre se garde aussi plume éteinte.
  const cash = state.companies[cid].cash, was = hand.v;
  if (!animationsOn()) hand = { v: cash, s: 0 };
  else for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)), q = dt / n; i < n; i++) { hand.s += ((cash - hand.v) * PEN.spring[0] - hand.s * PEN.spring[1]) * q; hand.v += hand.s * q; }
  if (!speed && Math.abs(cash - hand.v) < 1 && Math.abs(hand.s) < 1) hand = { v: cash, s: 0 };
  let ink = inks.get(cid);
  if (!ink) inks.set(cid, ink = [[hours, hand.v]]);
  const tip = ink.at(-1);
  if (hours - tip[0] > 0.2 || Math.abs(hand.v - tip[1]) > (high - low || 1) / 80) ink.push([hours, hand.v]);
  if (ink[0][0] < hours - PEN.ink * D * 1.5) ink.splice(0, ink.findIndex((p) => p[0] >= hours - PEN.ink * D));
  if (E.paper.hidden) return;
  const W = E.paper.clientWidth;
  if (W < 60) return; // barre cachée, ou trop étroite
  const rail = Math.round(W * PEN.rail);
  if (E.rail !== rail) { E.rail = rail; E.paper.style.setProperty('--rail', `${rail}px`); }
  if (now - checked > 500) { place(state, app.ctx, cid, onPaper(list), !checked); checked = now; }
  ride(now, dt);
  // Au repos (temps arrêté, main levée), rien n'a bougé : pas de dessin.
  const to = speed ? 0 : 1;
  lift = animationsOn() ? lift + (to - lift) * Math.min(1, dt * (speed ? 14 : 8)) : to;
  const still = `${hours}|${W}|${getLang()}|${pixelRatio()}|${Math.round(hand.v)}|${cid}`;
  if (!speed && E.still === still && Math.abs(lift - to) < 0.004 && was === hand.v && Math.abs((low ?? 0) - (E.low ?? 0)) < 1) return;
  E.still = still; E.low = low;
  const g = canvas(E.sheet, W, PEN.height);
  drawSheet(g, W, rail);
  const nib = drawInk(g, ink, rail, dt), k = canvas(E.hand, 80, PEN.height);
  k.clearRect(0, 0, 80, PEN.height);
  drawHand(k, 20, nib, now, speed);
}
