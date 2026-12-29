// Noms de navires au pochoir partout (choix du propriétaire) : dans les listes comme dans les phrases
// (messages, bandeau des nouvelles, dialogues, encaissement, journal de bord…).
// Une passe après la traduction (i18n.js traduit d'abord la phrase entière) enveloppe chaque nom connu
// dans <span class="nm">. Une phrase coupée ainsi passe dans un <span data-no-tr> : elle est déjà
// traduite et ses morceaux ne doivent pas l'être une seconde fois.
// Seuls les noms de navires de la partie (flotte, courtier) sont connus, cumulés pendant la session :
// le journal parle encore des navires vendus. La carte (canvas) a ses propres étiquettes.
// La même passe rend cliquable chaque nom de ville (<span class="city" data-port>, en français comme en
// anglais) : un clic le fait clignoter en vert sur la carte (onCityClick). Pas dans les boutons d'action ni
// sur les écrans hors partie. Les noms des compagnies et des capitaines sont reconnus pour être laissés tels
// quels : un capitaine Valdez ou une compagnie « Rotterdam Lines » ne deviennent pas des liens.
// Le nom d'une compagnie de la partie, dans une phrase (pas un titre ni une étiquette où il est seul), s'écrit dans sa
// couleur (<span class="co">, choix du propriétaire 2026-12-14) : on voit d'un coup d'œil quel concurrent agit, dans le
// journal, les notifications, les alertes et les fenêtres. La compagnie de celui qui joue reste à l'encre (.mine), et
// change avec lui au tour à tour.
import EN from '../i18n/en.js';
import { PORTS } from '../data/ports.js';
import { ALL_TRADER_NAMES, traderNames } from '../data/names.js';
import { nameInks } from './logos.js';

const NAMES = new Set();
const PLAIN = new Set(ALL_TRADER_NAMES); // compagnies, capitaines, négociants des lots : reconnus, jamais enveloppés
for (const p of Object.values(PORTS)) if (EN[p.name]) for (const n of traderNames(EN[p.name], p.flag)) PLAIN.add(n); // « Hamburg Handel »
const COMPANY = new Map(); // nom d'une compagnie de la partie → { id, color, ink, light } (cumulé : le journal parle des faillis)
let mine = null; // la compagnie de celui qui joue
let re = null;
let list = [];

// Nom de ville (français, anglais, forme contractée « au Havre ») → port.
const CITY = new Map();
for (const [id, p] of Object.entries(PORTS)) {
  CITY.set(p.name, id);
  if (EN[p.name]) CITY.set(EN[p.name], id);
}
for (const [alias, name] of [['Havre', 'Le Havre'], ['Pirée', 'Le Pirée']]) {
  const id = Object.keys(PORTS).find((k) => PORTS[k].name === name);
  if (id) CITY.set(alias, id);
}

export function registerShipNames(names) {
  const n0 = NAMES.size;
  for (const n of names) if (typeof n === 'string' && n.trim().length >= 2) NAMES.add(n.trim());
  if (NAMES.size !== n0) re = null;
}
// Tous les navires d'une partie, et ceux du courtier ; les compagnies et leur couleur. me : la compagnie de celui qui joue.
export function registerStateShips(state, me = null) {
  if (!state) return;
  registerShipNames([...(state.ships || []).map((s) => s.name), ...(state.used || []).map((l) => l.name)]);
  const n0 = PLAIN.size;
  for (const n of [...(state.companies || []).flatMap((c) => [c.name, c.captain]), ...(state.ships || []).map((s) => s.captainName), ...(state.distress?.names || [])]) { // distress : les compagnies en difficulté mises en vente (sim/chest.js)
    if (typeof n === 'string' && n.trim().length >= 2 && !CITY.has(n.trim())) PLAIN.add(n.trim());
  }
  if (PLAIN.size !== n0) re = null;
  for (const c of state.companies || []) {
    const name = typeof c.name === 'string' ? c.name.trim() : '';
    const inks = nameInks(c.color), known = COMPANY.get(name);
    if (name.length >= 2 && inks && (known?.color !== c.color || known.id !== String(c.id))) COMPANY.set(name, { id: String(c.id), color: c.color, ...inks });
  }
  const me2 = me == null ? null : String(me);
  if (me2 !== mine) {
    mine = me2;
    document.querySelectorAll('span.co').forEach((s) => s.classList.toggle('mine', s.dataset.co === mine));
  }
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function regex() {
  if (re) return re;
  // Le plus long d'abord : « Narval 8 » avant « Narval », « Le Havre » avant « Havre » ; à longueur égale, le navire.
  list = [...new Set([...NAMES, ...PLAIN, ...CITY.keys()])].sort((a, b) => b.length - a.length);
  re = new RegExp(`(^|[^\\p{L}\\p{N}])(${list.map(esc).join('|')})(?=[^\\p{L}\\p{N}]|$)`, 'gu');
  return re;
}

// Là où l'on ne touche à rien : champs de saisie, dessins, noms déjà au pochoir ou déjà liens.
const SKIP = 'script, style, textarea, input, select, option, canvas, svg, .nm, .city, .co, [data-no-name]';
// Là où une ville n'est pas un lien, ni une compagnie surlignée : boutons d'action (le bouton garde son rôle), lignes à choisir
// d'une fenêtre (la carte est derrière : le clic sur le nom choisit la ligne, comme à côté du nom), écrans hors partie.
const NO_CITY = '.btn, .chip, .icon-btn, .opp-port, a[href], label, summary, .dialog-wrap button, #screen, [data-no-city]';

function wrapText(node) {
  const t = node.nodeValue;
  if (!t || t.length < 2 || !node.parentElement) return;
  const r = regex();
  if (!r) return;
  r.lastIndex = 0;
  if (!r.test(t)) return;
  const parent = node.parentElement;
  if (parent.closest(SKIP)) return;
  const cities = !parent.closest(NO_CITY), alone = t.trim();
  const hits = [];
  r.lastIndex = 0;
  for (let m = r.exec(t); m; m = r.exec(t)) {
    const name = m[2], start = m.index + m[1].length;
    if (NAMES.has(name)) hits.push({ start, name, cls: 'nm' });
    else if (COMPANY.has(name) && cities && alone !== name) hits.push({ start, name, cls: 'co', co: COMPANY.get(name) });
    else if (!PLAIN.has(name) && cities && CITY.has(name)) hits.push({ start, name, cls: 'city', port: CITY.get(name) });
  }
  if (!hits.length) return;
  const out = document.createElement('span');
  out.className = 'nm-text';
  out.setAttribute('data-no-tr', '');
  let last = 0;
  for (const x of hits) {
    if (x.start > last) out.append(t.slice(last, x.start));
    const s = document.createElement('span');
    s.className = x.cls;
    if (x.port) s.dataset.port = x.port;
    if (x.co) {
      s.dataset.co = x.co.id;
      s.style.setProperty('--co-ink', x.co.ink);
      s.style.setProperty('--co-light', x.co.light);
      if (x.co.id === mine) s.classList.add('mine');
    }
    s.textContent = x.name;
    out.append(s);
    last = x.start + x.name.length;
  }
  if (last < t.length) out.append(t.slice(last));
  node.replaceWith(out);
}

function walk(root) {
  if (root.nodeType === 3) { wrapText(root); return; }
  if (root.nodeType !== 1 || root.closest?.(SKIP)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) nodes.push(n);
  nodes.forEach(wrapText);
}

// Les ajouts sont traités tout de suite, dans le rappel de l'observateur, avant que l'écran ne soit peint.
// Avant (v0.022), la passe attendait l'image suivante : chaque rafraîchissement d'un panneau (toutes les ~1,2 s)
// ou des opportunités montrait une image avec les noms nus, puis au pochoir (1,06 em) : le nom du navire
// sautait, et la pastille d'état posée à côté avec lui. La traduction passe quand même avant : son observateur
// est créé plus tôt (initI18n avant watchShipNames, main.js) et les observateurs sont appelés dans l'ordre de
// création ; le nôtre reçoit aussi les textes qu'elle vient de réécrire.
function flush(todo) {
  for (const n of todo) if (n.isConnected) walk(n);
}
// Clic sur un nom de ville : fn(port). Dans une ligne de liste, le clic montre la ville et n'ouvre pas la ligne.
let cityHandler = null;
export function onCityClick(fn) { cityHandler = fn; }
function cityClick(e) {
  const c = e.target.closest?.('.city[data-port]');
  if (!c || !cityHandler) return;
  e.stopPropagation(); e.preventDefault();
  cityHandler(c.dataset.port);
}

export function watchShipNames() {
  if (typeof MutationObserver === 'undefined') return;
  document.addEventListener('click', cityClick, true);
  new MutationObserver((muts) => {
    const todo = new Set();
    for (const m of muts) {
      if (m.type === 'characterData') todo.add(m.target);
      else for (const n of m.addedNodes) todo.add(n);
    }
    if (todo.size) flush(todo);
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  walk(document.body);
}
