// Mode sombre (choix du propriétaire, 2026-12-22 ; une des cartes du panneau « L'apparence du jeu », ui/looks.js) : la carte de nuit (ui/tilechart.js) et les
// panneaux foncés, en un seul réglage. Un décor : la simulation ne le lit jamais.
// Les panneaux n'ont pas de seconde feuille de style à tenir à jour : celle du jeu (css/style.css) est relue et recolorée
// quand le mode s'allume (papier → bleu nuit, encre → crème, filets → bleu gris ; les couleurs vives gardent leur teinte).
// Ce qui ne se devine pas (palette de base, exceptions) est dans css/dark.css. Un nouveau panneau est donc sombre sans rien
// faire, à trois conditions : ses couleurs sont dans la feuille de style (pas dans le code), un texte clair posé sur une couleur
// l'écrit en toutes lettres (#fff, pas var(--paper)), et il a été regardé une fois en mode sombre.
import { KEYS, readFlag, writeFlag } from './storage.js';

let on = null;
export function darkMode() {
  if (on == null) on = readFlag(KEYS.darkMode, false);
  return on;
}
export function setDarkMode(v) {
  on = !!v;
  writeFlag(KEYS.darkMode, on);
  return applyDarkMode();
}

let sheets = null; // les deux feuilles du mode sombre, faites une fois : la recolorée, puis les exceptions
export async function applyDarkMode() {
  const root = document.documentElement;
  if (darkMode() && !sheets) {
    sheets = [document.createElement('style'), document.createElement('link')];
    const link = document.querySelector('link[rel="stylesheet"]'), css = await fetch(link.href).then((r) => (r.ok ? r.text() : ''), () => '');
    sheets[0].textContent = darken(css, link.href);
    const extra = sheets[1], ready = new Promise((ok) => { extra.addEventListener('load', ok); extra.addEventListener('error', ok); });
    extra.rel = 'stylesheet'; extra.href = new URL('dark.css', link.href).href;
    document.head.append(...sheets);
    await ready;
  }
  for (const s of sheets || []) s.disabled = !darkMode();
  root.classList.toggle('dark', darkMode());
}

// ---------- La feuille recolorée ----------
const TEXT = /^(color|fill|caret-color|-webkit-text-fill-color|text-decoration-color|text-decoration)$/;
const LINE = /^(border|outline|column-rule)/;
// Des objets dessinés (plaques et poignée de laiton, chemises cartonnées, panneau de commande, page du journal, tambours et papier de
// la barre du haut, mer des paliers du pacte, carte marine du conseiller, ardoise des prix, images des filtres de ports), pas du papier d'interface :
// ils restent comme de jour (css/dark.css leur rend l'encre foncée).
const OBJECTS = /\.(office-plate|office-tag|war-file|war-card|war-launch|war-link|panel-grip|panel-pull|rail|rail-label|panel-press|np-[a-z]+|drum|hud-paper|pen-[a-z]+|pb-tier-name|pb-stake|pb-big|sea-(?:chart|grid|ahead|bed|buoy|name)|mk-[a-z]+|pt-(?:tile|frame|sea|quay|pic|ship|more|good|slate))\b/;
const NAVY_HUE = 0.585, CREAM_HUE = 0.11;

// La copie sombre d'une feuille : mêmes règles, mêmes priorités (elle se pose après l'originale), autres couleurs.
export function darken(css, base) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@font-face\s*\{[^}]*\}/g, '')
    .replace(/url\((['"]?)(?!data:|#|https?:)([^'")]+)\1\)/g, (_, q, u) => `url("${new URL(u, base).href}")`)
    .replace(/([^{}]*)\{([^{}]*)\}/g, (all, selector, body) => (OBJECTS.test(selector) ? all : `${selector}{${rule(body)}}`));
}
// Les déclarations d'une règle : coupées aux « ; », jamais dans des parenthèses (aussi imbriquées soient-elles :
// min(…, calc(… var(…)))) ni dans les guillemets des images. Une expression régulière s'arrêtait à deux niveaux et coupait la formule.
function declarations(body) {
  const list = [];
  let depth = 0, quote = '', from = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) { if (c === quote) quote = ''; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ';' && !depth) { list.push(body.slice(from, i)); from = i + 1; }
  }
  return [...list, body.slice(from)].filter((d) => d.trim());
}
// Une règle : ses déclarations recolorées une à une.
function rule(body) {
  const list = declarations(body);
  // Un texte sombre posé sur une couleur franche qui reste (jaune, orange, vert clair…) reste sombre.
  const keepInk = list.some((d) => /^\s*background(-color)?\s*:/.test(d) && /#[0-9a-f]{3,6}\b/i.test(d) && !/url\(/.test(d) && (d.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || []).every((c) => stays(hexToRgb(c))));
  return list.map((d) => {
    const at = d.indexOf(':'), prop = d.slice(0, at).trim().toLowerCase(), value = d.slice(at + 1);
    if (at < 0 || value.includes('data:')) return d;
    const kind = TEXT.test(prop) ? 'text' : LINE.test(prop) ? 'line' : prop.startsWith('background') || prop === 'box-shadow' ? 'surface' : null; // les variables locales gardent leur couleur
    if (!kind || (kind === 'text' && keepInk)) return d;
    return `${d.slice(0, at)}:${recolor(value, kind)}`;
  }).join(';');
}
function recolor(value, kind) {
  const swap = (text, rgb, alpha) => {
    const c = night(rgb, kind);
    if (!c || (alpha < 0.35 && kind !== 'text')) return text; // un voile léger garde sa teinte
    return alpha < 1 ? `rgba(${c.join(',')},${alpha})` : `rgb(${c.join(',')})`;
  };
  const v = value
    .replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, (c) => swap(c, hexToRgb(c), 1))
    .replace(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g, (c, r, g, b, a) => swap(c, [+r, +g, +b], a === undefined ? 1 : +a));
  // Les couleurs d'état, claires comme encres, sont plus foncées comme fonds : le texte blanc des étiquettes reste lisible.
  if (kind === 'surface') return v.replace(/var\(--(good|bad|warn|teal|red|green|virtue)\)/g, 'var(--$1-fill)');
  // Le bleu marine est une surface (boutons) et une encre (titres, filets) : l'encre devient bleu clair. Le papier est aussi
  // l'encre des boutons de couleur : là, il reste clair.
  const w = v.replace(/var\(--navy(-2)?\)/g, 'var(--navy-ink)');
  return kind === 'text' ? w.replace(/var\(--paper(-[23])?\)/g, 'var(--on-color)') : w;
}
const hexToRgb = (h) => { const s = h.length === 4 ? h.replace(/[0-9a-f]/gi, '$&$&') : h; return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); };
const stays = (rgb) => { const [, l] = hsl(rgb); return l > 0.42 && !night(rgb, 'surface'); };

// Une couleur de jour et sa version de nuit selon son rôle, ou null si elle reste.
function night(rgb, kind) {
  const [h, l, s] = hsl(rgb), chroma = (Math.max(...rgb) - Math.min(...rgb)) / 255;
  if (kind === 'text') {
    if (l > 0.6) return null;
    if (chroma < 0.22) return toRgb(CREAM_HUE, 0.93 - l * 0.45, 0.25); // encres et gris
    return toRgb(h, Math.max(0.68, l < 0.4 ? 1 - l * 0.8 : 0), Math.min(0.75, s));
  }
  if (l > 0.7) { // papiers : bleu nuit, un peu plus clair quand le papier était plus foncé ; les papiers teintés gardent leur teinte
    const dark = 0.145 + (1 - l) * 0.55;
    return chroma > 0.09 && s > 0.35 && l < 0.93 ? toRgb(h, dark + 0.05, 0.38) : toRgb(NAVY_HUE, dark, 0.36);
  }
  return kind === 'line' && l > 0.45 && chroma < 0.25 ? toRgb(NAVY_HUE, 0.33, 0.25) : null;
}
function hsl(rgb) {
  const [r, g, b] = rgb.map((v) => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, l, 0];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, l, d / (1 - Math.abs(2 * l - 1))];
}
function toRgb(h, l, s) {
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h * 12) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}
