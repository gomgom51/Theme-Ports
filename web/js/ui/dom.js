// Petits utilitaires d'interface : création d'éléments, formats français, notifications.
import { formatDate } from '../sim/util.js';
import { num, num1 } from '../sim/format.js';
import { stampIn, stampOut } from './motion.js';
import { placeToasts } from './toastplace.js';
import { tr } from '../i18n.js';

// Une fenêtre est-elle ouverte (question, film, reçu) ? La boucle du jeu le demande plusieurs fois par image : la liste vivante du
// navigateur répond tout de suite, là où chercher dans toute la page (querySelector) coûtait une demi-milliseconde à chaque image.
let windows = null;
export const windowOpen = () => (windows ||= document.getElementsByClassName('dialog-wrap')).length > 0;

// h('div.card', { onclick }, [enfants...])
export function h(tag, attrs = {}, children = []) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs && (typeof attrs !== 'object' || Array.isArray(attrs) || attrs instanceof Node)) { children = attrs; attrs = {}; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    // Variables CSS (« --adv ») : setProperty, Object.assign les ignore.
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, x); else el.style[p] = x; }
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.className += ' ' + v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// Section repliable, elle garde son état d'un rafraîchissement
// à l'autre (le panneau se redessine souvent) pour la séance ; open = état tant que le joueur n'y a pas touché.
// children : le contenu, ou une fonction qui le construit à l'ouverture (une longue liste, des courbes).
const foldOpen = new Map();
export function fold(key, summary, children, { open = false, cls = '' } = {}) {
  let build = typeof children === 'function' ? children : null;
  const fill = () => { if (build) { el.append(build()); build = null; } };
  const el = h('details.fold', { class: cls || null }, [h('summary', { onclick: () => { fill(); foldOpen.set(key, !el.open); } }, summary), ...(build ? [] : [].concat(children))]);
  el.open = foldOpen.get(key) ?? open;
  if (el.open) fill();
  return el;
}
// Ouvre (ou ferme) un repli avant d'afficher le panneau qui le contient (ex. « Voir le rapport »).
export const setFold = (key, open) => foldOpen.set(key, open);

// Plusieurs phrases au survol, une par ligne, traduites une à une.
export { tips } from '../i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
// Retire les notifications portant une étiquette (ex. un paiement déjà encaissé).
export function dropToasts(tag) { document.querySelectorAll(`#toasts [data-tag="${tag}"]`).forEach((e) => e.remove()); }

// Sommes, nombres et pourcentages : sim/format.js (le même format dans la simulation et à l'écran).
export { money, num, num1, numMax1, numMax2, tonnes, pct, pctOf, chance, oddsText, dec } from '../sim/format.js';
export const date = (t, short) => formatDate(t, short);
export const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1); // la première lettre en majuscule
export const plural = (n, one, many) => (n > 1 ? many : one);
export function duration(hours) {
  if (hours < 1) return 'moins d\'une heure';
  if (hours < 36) return `${Math.round(hours)} h`;
  const d = hours / 24;
  return d < 10 ? `${num1(d)} jours` : `${num(d)} jours`;
}
export const days = (d) => (d < 10 ? `${num1(d)} j` : `${num(d)} j`);

// Barre de progression (0..1) avec une couleur selon le niveau.
export function bar(value, { good = 0.6, warn = 0.3, invert = false, label } = {}) {
  const v = Math.max(0, Math.min(1, value));
  const level = invert ? (v > 1 - warn ? 'bad' : v > 1 - good ? 'warn' : 'good') : (v >= good ? 'good' : v >= warn ? 'warn' : 'bad');
  return h('div.bar', { class: level, title: label || '' }, [h('span', { style: { width: `${v * 100}%` } })]);
}

// ---------- Notifications ----------
let toastRoot;
let news = false, talking = false; // une nouvelle du monde est en train de s'annoncer ; le conseiller parle
export function toast(text, { action, onAction, kind = 'info', timeout = 6000, tag = null, keep = false } = {}) { // keep : les suivantes ne la chassent pas
  toastRoot = toastRoot || document.getElementById('toasts');
  const el = h('div.toast', { class: kind, 'data-tag': tag, 'data-keep': keep ? '' : null, 'data-wait': news && talking ? '' : null, 'data-news': news ? performance.now() : null }, [
    h('div.toast-text', text),
    action ? h('button.btn.small', { onclick: (e) => { e.stopPropagation(); el.remove(); onAction?.(); } }, action) : null,
    h('button.toast-close', { 'aria-label': 'Fermer', title: 'Fermer', onclick: (e) => { e.stopPropagation(); el.remove(); } }, '✕'),
  ]);
  toastRoot.prepend(el);
  placeToasts();
  const max = window.innerHeight < 500 ? 3 : 4;
  const waits = (e) => e.dataset.wait != null; // celles qui attendent et celles qu'on voit : quatre de chaque
  for (const old of [...toastRoot.children].filter((e) => waits(e) === waits(el)).slice(max)) if (old.dataset.keep == null) old.remove();
  if (timeout) {
    const t = { left: timeout, at: 0, id: 0 };
    toastTimers.set(el, t);
    if (!resting(el)) armToast(el, t);
  }
  return el;
}
// Une notification au repos ne perd pas de temps : touche patron, ou une nouvelle qui attend le conseiller.
let toastsHeld = false;
const toastTimers = new Map(); // notification → { left : ms restantes, at : départ, id : 0 au repos }
const resting = (el) => toastsHeld || el.dataset.wait != null;
function armToast(el, t) {
  t.at = performance.now();
  t.id = setTimeout(() => { toastTimers.delete(el); el.remove(); }, t.left);
}
function windToasts() {
  for (const [el, t] of toastTimers) {
    if (!el.isConnected) { clearTimeout(t.id); toastTimers.delete(el); } else if (!resting(el)) { if (!t.id) armToast(el, t); }
    else if (t.id) { clearTimeout(t.id); t.id = 0; t.left = Math.max(0, t.left - (performance.now() - t.at)); }
  }
}
// Touche patron : les notifications restent, minuterie arrêtée, jusqu'au retour du jeu.
export function holdToasts(on) { toastsHeld = on; windToasts(); }
// Les nouvelles du monde attendent que le conseiller ait fini (choix du propriétaire, 2026-12-30 : « Why don't messages wait until the
// advisor goes? ») ; la réponse à un clic du joueur, elle, se montre tout de suite. asNews : ce que dit fn est une nouvelle (ui/notes.js).
export function asNews(fn) { const was = news; news = true; try { return fn(); } finally { news = was; } }
export function waitToasts(on) {
  if (on === talking) return;
  talking = on;
  // Une nouvelle arrivée juste avant qu'il ouvre la bouche attend aussi ; une que le joueur est en train de lire passe sous sa carte (ui/toastplace.js).
  for (const el of document.querySelectorAll('.toast[data-news]')) if (!on) delete el.dataset.wait; else if (performance.now() - el.dataset.news < 1000) el.dataset.wait = '';
  windToasts();
}

// Bruit du tampon à l'ouverture d'une boîte (branché par main.js sur l'audio du jeu).
export const dialogHooks = { onStamp: null };
// La boîte est pressée sur la carte (motion.js) ; elle part tout de suite, une copie s'efface.
// shake : la carte encaisse le choc. Une boîte qui revient souvent (l'encaissement) garde le tampon et
// son bruit, sans secousse (choix du propriétaire : la secousse reste aux boîtes rares).
function stampDialog(wrap, shake = true) {
  const hit = stampIn(wrap, wrap.querySelector('.dialog'), { jolt: shake });
  if (hit != null) dialogHooks.onStamp?.(hit);
}
const unstamp = (wrap) => { stampOut(wrap); wrap.remove(); };

// ---------- La touche qui paie ----------
// Partout où une touche fait sortir de l'argent de la caisse : `.btn.pay` (style.css), sa cloche de bord et sa somme en laiton (choix
// du propriétaire, 2026-12-29), avec payText('Acheter · 3,58 M$') comme contenu. Le texte est traduit ici, puis sa somme passe en
// gras au pochoir. La cloche sonne quand l'argent est parti (ui/paybell.js).
const SUM = /([−+]?\$[\d.,]+(?:bn|[kMB])?|[−+]?\d[\d\s.,]*(?:Md|M|k)?\$)/, DOT = new RegExp(`\\s·\\s(?=${SUM.source})`, 'g');
export function payText(text, ...more) {
  const parts = tr(text).replace(DOT, ' ').split(SUM).filter(Boolean).map((x) => (x.includes('$') ? h('b', x) : x));
  return [h('span.pay-text', { 'data-no-tr': '' }, parts), ...more];
}
// Le contenu d'une touche décrite par { label, kind } (boîtes, films, cartes du guide).
export const keyText = (b) => (b.kind === 'pay' ? payText(b.label) : b.label);

// Boîte de dialogue simple (confirmation ou information). dark : thème sombre de la Mafia (ses trois commandes).
// body : texte, élément, ou fonction (close) => élément, pour un bouton du corps qui ferme la boîte avec sa valeur
// (menu ☰). cls : classe de plus sur la boîte.
// foot : le pied d'une fenêtre où l'on achète un navire. Le contenu défile seul ; le pied et les boutons restent sous les yeux.
export function dialog({ title, body, buttons, vertical = false, wide = false, shake = true, dark = false, cls = '', foot = null }) {
  return new Promise((resolve) => {
    const root = document.getElementById('dialogs');
    const close = (v) => { unstamp(wrap); resolve(v); };
    const wrap = h('div.dialog-wrap', { onclick: (e) => { if (e.target === wrap) close(null); } }, [
      h('div.dialog', { class: [wide ? 'wide' : '', dark ? 'dark' : '', foot ? 'footed' : '', cls].filter(Boolean).join(' ') }, [
        title ? h('h2', title) : null,
        foot ? h('div.dialog-scroll', body) : typeof body === 'string' ? h('p', body) : typeof body === 'function' ? body(close) : body,
        h('div.dialog-buttons', { class: vertical ? 'vertical' : '' }, [foot, ...buttons.map((b) => h('button.btn', { ...(b.attrs || {}), class: b.kind || '', onclick: () => close(b.value) }, keyText(b)))]),
      ]),
    ]);
    wrap.giveUp = () => close(null); // le bouton retour d'Android (main.js)
    root.append(wrap);
    stampDialog(wrap, shake);
  });
}
export const confirmBox = (title, body, ok = 'Confirmer', { dark = false, pay = false } = {}) => // pay : la touche fait payer (dans une fenêtre sombre, elle reste dorée)
  dialog({ title, body, dark, buttons: [{ label: 'Annuler', value: false, kind: 'ghost' }, { label: ok, value: true, kind: pay && !dark ? 'pay' : 'primary' }] });

export function promptBox(title, value = '', label = '') {
  return new Promise((resolve) => {
    const input = h('input.input', { value, maxlength: 24, 'aria-label': label || title });
    const root = document.getElementById('dialogs');
    const close = (v) => { unstamp(wrap); resolve(v); };
    const wrap = h('div.dialog-wrap', [
      h('div.dialog', [
        h('h2', title),
        label ? h('label.field-label', label) : null,
        input,
        h('div.dialog-buttons', [
          h('button.btn.ghost', { onclick: () => close(null) }, 'Annuler'),
          h('button.btn.primary', { onclick: () => close(input.value.trim() || null) }, 'Valider'),
        ]),
      ]),
    ]);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') close(input.value.trim() || null); });
    wrap.giveUp = () => close(null);
    root.append(wrap);
    stampDialog(wrap);
    setTimeout(() => input.focus(), 30);
  });
}

// Petit graphique en ligne (SVG) : séries [{ color, points: [[x, y], ...] }].
export function lineChart(series, { width = 520, height = 180, yFormat = (v) => v, xFormat = (v) => v } = {}) {
  const all = series.flatMap((s) => s.points);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('class', 'chart');
  if (all.length < 2) return svg;
  const pad = { l: 64, r: 10, t: 10, b: 22 }; // 64 : « $236.28M » tient en entier
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(0, ...ys), y1 = Math.max(...ys);
  if (y1 === y0) y1 = y0 + 1;
  const X = (x) => pad.l + ((x - x0) / (x1 - x0 || 1)) * (width - pad.l - pad.r);
  const Y = (y) => height - pad.b - ((y - y0) / (y1 - y0)) * (height - pad.t - pad.b);
  const el = (n, a) => { const e = document.createElementNS(ns, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
  for (let k = 0; k <= 3; k++) {
    const v = y0 + ((y1 - y0) * k) / 3;
    svg.append(el('line', { x1: pad.l, x2: width - pad.r, y1: Y(v), y2: Y(v), class: 'grid' }));
    const tx = el('text', { x: pad.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'axis' });
    tx.textContent = yFormat(v);
    svg.append(tx);
  }
  if (y0 < 0) svg.append(el('line', { x1: pad.l, x2: width - pad.r, y1: Y(0), y2: Y(0), class: 'zero' }));
  for (const k of x1 > x0 ? [0, 1] : [0]) {
    const v = k ? x1 : x0;
    const tx = el('text', { x: X(v), y: height - 6, 'text-anchor': k ? 'end' : 'start', class: 'axis' });
    tx.textContent = xFormat(v);
    svg.append(tx);
  }
  for (const s of series) {
    if (s.points.length < 2) continue;
    svg.append(el('polyline', { points: s.points.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' '), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  }
  return svg;
}

// Champ de recherche : quelques lettres filtrent les lignes marquées data-search (sans accents ni
// majuscules). Le texte tapé est gardé (app.form) et le curseur survit aux rafraîchissements du panneau.
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function searchBox(form, key, placeholder = 'Rechercher un port…') {
  const input = h('input.input.search-box', { type: 'search', placeholder, value: form[key] || '', 'data-focus-key': key, 'aria-label': placeholder, autocomplete: 'off' });
  let scope = null;
  const apply = () => {
    form[key] = input.value;
    const q = norm(input.value.trim());
    for (const el of (scope || document).querySelectorAll('[data-search]')) el.hidden = !!q && !norm(el.dataset.search).includes(q);
  };
  input.addEventListener('input', apply);
  // à appeler une fois les lignes en place (scope : le conteneur des lignes)
  return { input, apply: (container) => { scope = container; apply(); } };
}

