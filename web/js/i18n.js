// Langues du jeu. Le français est la langue source du code : en anglais, chaque texte
// affiché est traduit au moment où il apparaît à l'écran (nœuds de texte, infobulles),
// et la carte traduit ses étiquettes avec tr(). Les nouvelles du journal, enregistrées
// en français dans les sauvegardes, s'affichent donc aussi en anglais.
// Dictionnaire : js/i18n/en.js (texte français → anglais, {0} pour les parties variables).
import EN from './i18n/en.js';
import { COUNTRIES } from './data/countries.js';
import { FLAGS, PORTS } from './data/ports.js';
import { CLIENTS } from './data/clients.js';
import { fill, WORDS as GUEST } from './data/guest.js';
import { CAPTAIN_NAMES } from './data/ships.js';
import { LEADER_ROSTER } from './data/leaders.js';
import { ALL_SHIP_NAMES, ALL_TRADER_NAMES, traderNames } from './data/names.js';
import { KEYS, read, write } from './ui/storage.js';

export const LANGS = { fr: 'Français', en: 'English' };
let lang = detect();

function detect() {
  const s = read(KEYS.lang); if (s && s in LANGS) return s;
  const n = (typeof navigator !== 'undefined' && navigator.language) || 'fr';
  return n.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}
export const getLang = () => lang;

// ---------- Dictionnaire ----------
const EXACT = new Map();
const LOWER = new Map();
const PATTERNS = [];
export const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // un texte à chercher tel quel dans une expression
// Fin de phrase : point suivi d'une majuscule ou d'un pourcentage (« … avariée. 18 % de … »),
// mais pas d'une année (« 16 janv. 2027 »).
const SENTENCE_BREAK = /[.!?…]\s+(?:[A-ZÀ-ÖØ-Þ«"]|\d+\s?%)/;
function learn(fr, en) {
  if (/\{\d+\}/.test(fr)) {
    const parts = fr.split(/\{\d+\}/);
    const order = (fr.match(/\{(\d+)\}/g) || []).map((m) => +m.slice(1, -1));
    const re = new RegExp(`^${parts.map(reEscape).join('(.*?)')}$`, 's');
    const chunk = parts.reduce((a, b) => (b.trim().length > a.length ? b.trim() : a), '');
    // Variables collées l'une à l'autre (« …{3}{4} ») : la coupure se décide après coup.
    const glued = parts.slice(1, -1).map((p, k) => (p === '' ? k : -1)).filter((k) => k >= 0);
    const generic = parts.join('').replace(/[^A-Za-zÀ-ÿ]/g, '').length < 7;
    // Le texte français a-t-il lui-même plusieurs phrases ? Sinon, une partie variable ne doit
    // pas en avaler d'autres (« Avarie … du {0}. » ne couvre pas « … Immobilisé 1.5 j. Coût … »).
    const multi = SENTENCE_BREAK.test(fr.replace(/\{\d+\}/g, 'X'));
    // Variables séparées par une simple espace (« Le {0} {1} à {2}. ») : la coupure peut se discuter.
    const spaced = parts.slice(1, -1).map((p, k) => (p === ' ' ? k : -1)).filter((k) => k >= 0);
    PATTERNS.push({ re, parts, order, en, chunk, glued, spaced, generic, multi, weight: parts.join('').length });
  } else {
    EXACT.set(fr, en);
    LOWER.set(fr.toLowerCase(), en);
  }
}
for (const [fr, en] of Object.entries(EN)) learn(fr, en);
for (const [fr, en] of Object.values(GUEST)) learn(fr, en);
learn(`« ${GUEST.begin[0]} »`, `“${GUEST.begin[1]}”`); // une phrase qui finit par « … »
// « {0} Cliquez : la pompe. » : la variable de tête peut tenir plusieurs phrases, que le texte est alors
// découpé pour traduire une à une. La phrase qui la suit doit donc se connaître aussi toute seule.
for (const [fr, en] of Object.entries(EN)) {
  const alone = fr.slice(4);
  if (!/^\{0\} [A-ZÀ-Þ]/.test(fr) || !en.startsWith('{0} ') || alone.length < 8 || alone.includes('{0}') || alone in EN) continue;
  const down = (t) => t.replace(/\{(\d+)\}/g, (_, n) => `{${n - 1}}`);
  if (!(down(alone) in EN)) learn(down(alone), down(en.slice(4)));
}
PATTERNS.sort((a, b) => b.weight - a.weight); // les motifs les plus précis d'abord
// Mots anglais employés en minuscules quelque part : on peut les mettre en minuscule en milieu de phrase.
const COMMON = new Set(Object.values(EN).join(' ').match(/\b[a-z][a-z'-]*/g));
// Noms de ports identiques en anglais : connus du dictionnaire (« · à Rotterdam » → « · in Rotterdam »).
for (const P of Object.values(PORTS)) if (!EXACT.has(P.name)) { EXACT.set(P.name, P.name); LOWER.set(P.name.toLowerCase(), P.name); }
// Noms de pays et de pavillons : fournis par le navigateur à partir des codes ISO.
try {
  const dn = new Intl.DisplayNames(['en'], { type: 'region' });
  const add = (fr, code) => {
    if (!fr || EXACT.has(fr)) return;
    try { const en = dn.of(code); if (en && en !== code) { EXACT.set(fr, en); LOWER.set(fr.toLowerCase(), en); } } catch { /* code non reconnu (« -99 ») */ }
  };
  for (const c of COUNTRIES) add(c.n, c.c);
  for (const [code, F] of Object.entries(FLAGS)) add(F.name, code);
} catch { /* Intl.DisplayNames indisponible : on garde les noms français */ }

// ---------- Noms propres ----------
// Navires, compagnies, capitaines, clients : choisis par le joueur, ils peuvent contenir n'importe
// quoi (« (E)(D) Ferdinand », « la Belle Poule », « Étoile du Nord »). Avant de traduire une phrase,
// chaque nom connu est remplacé par un jeton (caractère d'usage privé) que les motifs prennent
// pour une partie variable intraduisible, puis remis à sa place.
const NAMES = new Set();
const TOKEN0 = 0xE100;
const TOKEN_ONLY = /^[\uE100-\uEFFF]+$/;
let nameList = [];
let nameRe = null;
function addName(n) {
  if (typeof n !== 'string') return;
  const v = n.trim();
  if (v.length < 2 || NAMES.has(v) || !/[A-Za-zÀ-ÿ0-9]/.test(v) || NAMES.size >= 0xE00) return;
  NAMES.add(v);
  nameRe = null;
}
// Les noms s'accumulent pendant la session : le journal parle encore des navires vendus.
export function registerNames(list) {
  const n0 = NAMES.size;
  for (const n of list) addName(n);
  if (NAMES.size !== n0) { nameRe = null; cache.clear(); }
}
// Tous les noms d'une partie (à rappeler quand un navire est acheté ou renommé).
export function registerGameNames(state) {
  if (!state) return;
  const list = [];
  for (const c of state.companies || []) list.push(c.name, c.captain);
  for (const s of state.ships || []) list.push(s.name, s.captainName, s.papers?.oldName); // papiers réécrits : l'ancien nom (sim/shady.js)
  if (state.auction) list.push(state.auction.name); // navire mis aux enchères
  list.push(...(state.distress?.names || [])); // compagnies en difficulté mises en vente (sim/chest.js)
  const F = state.trident?.far; // un mouillage au nom d'une compagnie (sim/far.js) : il suit la langue
  if (F) { list.push(F.name); RENAMED.set(F.name, fill(GUEST.isle[1], [state.companies[F.cid0].name])); }
  registerNames(list);
}
let nameReCI = null;
function nameRegex() {
  if (nameRe) return nameRe;
  nameList = [...NAMES].sort((a, b) => b.length - a.length);
  const src = `(^|[^\\p{L}\\p{N}])(${nameList.map(reEscape).join('|')})(?=[^\\p{L}\\p{N}]|$)`;
  nameRe = nameList.length ? new RegExp(src, 'gu') : null;
  nameReCI = nameList.length ? new RegExp(src, 'giu') : null; // noms écrits en capitales (« OCÉANE » sur la coque)
  return nameRe;
}
function stripNames(t) {
  if (!nameRegex()) return t;
  const sub = (x) => x.replace(nameReCI, '$1 ');
  return sub(sub(t));
}
function protect(t) {
  const re = nameRegex();
  if (!re || !t) return t;
  // Deux passes : la première consomme le séparateur, un nom collé au suivant serait manqué.
  const sub = (x) => x.replace(re, (_, pre, n) => pre + String.fromCharCode(TOKEN0 + nameList.indexOf(n)));
  return sub(sub(t));
}
const unprotect = (t) => t.replace(/[\uE100-\uEFFF]/g, (c) => shown(nameList[c.charCodeAt(0) - TOKEN0] ?? c));
// Une maison de négoce porte le nom de sa ville (« Hambourg Handel ») : il suit la langue (« Hamburg Handel »).
const RENAMED = new Map();
for (const P of Object.values(PORTS)) {
  const en = EXACT.get(P.name);
  if (en && en !== P.name) traderNames(P.name, P.flag).forEach((n, k) => RENAMED.set(n, traderNames(en, P.flag)[k]));
}
// Les compagnies des dirigeants de l'ordinateur au nom français (« Sabre d'Or Holding ») ont le leur en anglais.
for (const { company } of Object.values(LEADER_ROSTER)) if (EN[company]) RENAMED.set(company, EN[company]);
const shown = (n) => RENAMED.get(n) ?? n;
for (const C of Object.values(CLIENTS)) addName(C.name);
for (const n of [...ALL_SHIP_NAMES, ...CAPTAIN_NAMES, ...ALL_TRADER_NAMES]) addName(n);

// ---------- Traduction ----------
// Les morceaux déjà cherchés pendant la traduction en cours (profondeur, texte → résultat). Sans cette mémoire, une longue
// phrase recoupait les mêmes morceaux des milliers de fois : 22 s pour « Trop de navires — … », et l'écran figé d'autant.
const memo = new Map();
const once = (find, tag) => (t, depth) => {
  const key = `${tag}${depth}|${t}`;
  let r = memo.get(key);
  if (r === undefined) { r = find(t, depth) ?? null; memo.set(key, r); }
  return r;
};
const lookup = once((t, depth) => {
  const r = lookupCore(t, depth);
  if (r != null || depth > 3) return r;
  // Même texte sans le point final (journal de bord) : « Avarie de machine à bord du X ».
  if (/[A-Za-zÀ-ÿ0-9)]$/.test(t)) { const r2 = lookupCore(t + '.', depth); if (r2 != null) return r2.replace(/\.$/, ''); }
  return null;
}, 'm');
function lookupCore(t, depth) {
  const r = lookupPattern(t, depth);
  return r && typeof r === 'object' ? r.text : r;
}
function lookupPattern(t, depth) {
  const ex = EXACT.get(t);
  if (ex !== undefined) return ex;
  const lo = LOWER.get(t.toLowerCase());
  if (lo !== undefined) {
    const first = (lo.match(/^[A-Za-z'-]+/) || [''])[0].toLowerCase();
    return t[0] !== t[0].toUpperCase() && COMMON.has(first) ? lo.charAt(0).toLowerCase() + lo.slice(1) : lo;
  }
  if (depth > 3) return null;
  // Un motif dont une partie variable reste en français (« {0} navires » sur « Vous : 5 navires »)
  // ne sert qu'en dernier recours : un motif plus juste (« Vous : {0} ») peut suivre.
  let fallback = null;
  for (const p of PATTERNS) {
    if (p.chunk && !t.includes(p.chunk)) continue;
    const m = p.re.exec(t);
    if (!m) continue;
    let r = fromMatch(p, m.slice(1), depth);
    if (r?.clean) return r.text;
    // Une partie variable qui contient elle-même un mot du motif (« armes de guerre pour une milice »
    // dans « … : {1} pour {2}, … », « est enfin autorisé à repartir » dans « Le {0} {1} à {2}. ») :
    // la première coupure est fausse. On essaie de laisser chaque partie, tour à tour, aller le plus loin possible.
    if (p.order.length > 1) {
      for (const re of greedyForms(p)) {
        const m2 = re.exec(t);
        if (!m2 || m2.slice(1).every((g, i) => g === m[i + 1])) continue;
        const r2 = fromMatch(p, m2.slice(1), depth);
        if (r2?.clean) return r2.text;
        r ??= r2;
      }
    }
    if (r) fallback ??= { text: r.text };
  }
  return fallback;
}
// Traduction d'un motif à partir des parties variables trouvées ; null si la coupure ne convient pas.
function fromMatch(p, got, depth) {
  if (!p.multi && got.some((g) => SENTENCE_BREAK.test(g))) return null;
  for (const k of p.glued) [got[k], got[k + 1]] = split(got[k] + got[k + 1], depth + 1);
  if (p.generic) {
    const ok = (gs) => gs.every((g) => !/[A-Za-zÀ-ÿ]{2}/.test(g) || looksLikeName(g) || lookup(g.trim(), depth + 1) != null);
    if (!ok(got)) {
      // Nom en plusieurs mots (« Étoile du Nord » | « a terminé son déchargement ») : autres coupures.
      let fixed = null;
      for (const k of p.spaced) {
        const whole = got[k] + ' ' + got[k + 1];
        for (let i = whole.indexOf(' '); i > 0 && !fixed; i = whole.indexOf(' ', i + 1)) {
          const alt = got.slice(); alt[k] = whole.slice(0, i); alt[k + 1] = whole.slice(i + 1);
          if (ok(alt)) fixed = alt;
        }
        if (fixed) break;
      }
      if (!fixed) return null;
      got = fixed;
    }
  }
  const vals = {};
  p.order.forEach((n, i) => { vals[n] = got[i]; });
  let clean = true;
  const out = p.en.replace(/\{(\d+)\}/g, (_, n) => {
    const r = part(vals[n] ?? '', depth + 1);
    if (clean && looksFrench(r)) clean = false;
    return r;
  });
  return { text: out, clean };
}
// Mêmes motifs, une partie variable « gourmande » à la fois (construits à la demande).
function greedyForms(p) {
  return (p.greedy ??= p.order.map((_, k) => new RegExp(`^${p.parts.map(reEscape).reduce((a, b, i) => a + (i - 1 === k ? '(.*)' : '(.*?)') + b)}$`, 's')));
}
// Nom propre (navire, compagnie, client) : majuscule initiale, pas deux mots courants à la suite.
// (au plus six mots, chacun avec une majuscule ou un petit mot de liaison : « Étoile du Nord », « Vent d'Ouest »).
const LINK = /^(de|du|des|la|le|les|et|of|the|and|van|von|da|do|di|y)$/i;
// Un mot de nom commence par une majuscule, un chiffre ou un signe (« (E)(D) Ferdinand », « 2e Souffle »).
const NAME_WORD = /^[^a-zà-ÿ\s]/;
const looksLikeName = (g) => {
  const core = g.trim();
  if (NAMES.has(core) || TOKEN_ONLY.test(core)) return true;
  if (/,\s|\s—\s/.test(g)) return false; // « Mourmansk, Gênes », « Machines — 12 000 » : plusieurs morceaux, traduits un à un
  const w = core.split(/\s+/);
  return w.length <= 6 && /[A-Za-zÀ-ÿ0-9]/.test(w[0]) && NAME_WORD.test(w[0]) && w.every((x) => NAME_WORD.test(x) || LINK.test(x) || /^[dl]['’][A-ZÀ-ÖØ-Þ]/.test(x));
};
// Deux variables collées : on cherche la coupure (fin de phrase ou de proposition)
// où chaque morceau se traduit ; sinon tout va au premier.
function split(s, depth) {
  const ok = (x) => !x.trim() || !/[A-Za-zÀ-ÿ]{2}/.test(x) || lookup(x.trim(), depth) != null;
  const cuts = [s.length];
  for (const mm of s.matchAll(/[.!?,)]\s*/g)) cuts.push(mm.index + mm[0].length);
  for (const mm of s.matchAll(/\s[·—]\s|, |\s\(/g)) cuts.push(mm.index); // juste avant « · », « — », « , » ou « ( »
  cuts.push(0);
  for (const c of cuts) if (ok(s.slice(0, c)) && ok(s.slice(c))) return [s.slice(0, c), s.slice(c)];
  return [s, ''];
}
// Partie variable : un nom de port, un type de navire, une phrase imbriquée, un montant…
// Ce qui n'est pas dans le dictionnaire garde son texte, aux formats anglais.
function part(v, depth) {
  const core = v.trim();
  if (!core || TOKEN_ONLY.test(core) || NAMES.has(core)) return v.replace(core, shown(core)); // un nom connu (navire « Mistral ») reste tel quel
  if (MONEY_ONLY.test(core)) return v.replace(core, englishFormats(core)); // « Prix : 12 k$ » → « Price: $12k »
  // Un nom propre absent du dictionnaire (navire, compagnie) reste tel quel : « Île de Batz ». « Contrats : +3 % » n'en est pas un.
  if (looksLikeName(core) && !/\s:\s/.test(core) && !EXACT.has(core) && !LOWER.has(core.toLowerCase())) return v.replace(core, englishFormats(core));
  const r = /[A-Za-zÀ-ÿ]/.test(core) ? best(core, depth) : null;
  return v.replace(core, r == null ? englishFormats(core) : r);
}
// Libellés composés, traduits morceau par morceau : listes (« A, B »), « A · B », « ⛽ Nom ».
const STRONG = /( · | — | → | \/ )/;
const SEMI = /([\s\u202f\u00a0];\s)/;
const COMMA = /(, )/;
const loose = once((t, depth) => {
  if (depth > 4) return null;
  // Icône ou signe autour d'un libellé (« ⛽ Nom ») ; puis, si besoin, guillemet fermant compris
  // dans le libellé (« 📡 Transpondeur « discret » »).
  for (const re of [/^([^A-Za-zÀ-ÿ]*)([\s\S]*?[A-Za-zÀ-ÿ.)])([^A-Za-zÀ-ÿ.)]*)$/, /^([^A-Za-zÀ-ÿ«“"]*)([\s\S]*?[A-Za-zÀ-ÿ.)»”"])([^A-Za-zÀ-ÿ.)»”"]*)$/]) {
    const m = re.exec(t);
    if (!m || !(m[1] || m[3])) continue;
    const r = lookup(m[2], depth + 1);
    if (r != null && !looksFrench(r)) return englishFormats(m[1]) + r + englishFormats(m[3]);
  }
  // Le premier découpage qui ne laisse pas de français ; sinon le premier qui traduit quelque chose.
  let first = null;
  for (const cut of [() => bySeparator(t, STRONG, depth), () => bySentence(t, depth), () => bySeparator(t, SEMI, depth), () => bySeparator(t, COMMA, depth)]) {
    const r = cut();
    if (r == null) continue;
    if (!looksFrench(r)) return r;
    first ??= r;
  }
  return first;
}, 'l');
function bySeparator(t, sep, depth) {
  const pieces = t.split(sep);
  if (pieces.length < 2) return null;
  let changed = false;
  const out = pieces.map((p, i) => {
    if (i % 2 || !/[A-Za-zÀ-ÿ]{2}/.test(p)) return englishFormats(p);
    const r = best(p.trim(), depth + 1);
    if (r == null) return englishFormats(p);
    changed = true;
    return p.replace(p.trim(), r);
  });
  return changed ? out.join('') : null;
}
// Plusieurs phrases collées (« Abordage : … Immobilisé 1.5 j. Coût : … ») : chacune à part,
// en essayant d'abord jusqu'à trois phrases ensemble (« Incendie… ! L'équipage… »).
function bySentence(t, depth) {
  // Sans « lookbehind » (?<=…) : Safari ne le comprend qu'à partir de la 16.4, et l'erreur empêchait le jeu de charger.
  // Un retour à la ligne entre deux phrases (liste au survol, une phrase par ligne) se garde à la traduction.
  const gaps = [];
  const s = t.replace(/([.!?…])(\s+)(?=\S)/g, (m, p, ws) => { gaps.push(ws.includes('\n') ? '\n' : ' '); return `${p}\u0000`; }).split('\u0000');
  if (s.length < 2) return null;
  const out = [];
  let changed = false;
  for (let i = 0; i < s.length;) {
    // Le plus grand groupe de phrases qui se traduit sans laisser de français ; sinon le premier trouvé.
    let pick = null;
    for (let n = Math.min(3, s.length - i); n >= 1; n--) {
      const chunk = s.slice(i, i + n).join(' ');
      const r = n === 1 ? best(chunk, depth + 1) : lookup(chunk, depth + 1);
      if (r == null) continue;
      if (!looksFrench(r)) { pick = { r, n }; break; }
      pick ??= { r, n };
    }
    const n = pick ? pick.n : 1;
    out.push((pick ? pick.r : englishFormats(s[i])) + (i + n < s.length ? gaps[i + n - 1] : ''));
    if (pick) changed = true;
    i += n;
  }
  return changed ? out.join('') : null;
}

// Nombres, sommes et dates à l'anglaise : « 1 234,5 M$ » → « $1,234.5M », « 12 mars 2026 » → « 12 March 2026 ».
const MONTHS = { janvier: 'January', 'février': 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', 'août': 'August', septembre: 'September', octobre: 'October', novembre: 'November', 'décembre': 'December' };
const SHORT = { 'janv.': 'Jan', 'févr.': 'Feb', mars: 'Mar', 'avr.': 'Apr', mai: 'May', juin: 'Jun', 'juil.': 'Jul', 'août': 'Aug', 'sept.': 'Sep', 'oct.': 'Oct', 'nov.': 'Nov', 'déc.': 'Dec' };
const SP = '[\\u202f\\u00a0 ]';
const RE_MONTH = new RegExp(`(\\d{1,2})(?:er)?${SP}(${Object.keys(MONTHS).join('|')})(?=${SP}\\d{4}|\\b)`, 'g');
const RE_SHORT = new RegExp(`(\\d{1,2})(?:er)?${SP}(${Object.keys(SHORT).map((m) => m.replace('.', '')).join('|')})(?:[.\u2024]|(?![\\p{L}]))`, 'gu');
// Le point d'un mois abrégé (« 7 janv. ») n'est pas une fin de phrase : remplacé par un signe à part le temps de la
// traduction, sinon « Jusqu'au {0}. » le prenait et le mois restait en français (« Until 7 janv. »).
const RE_MONTH_DOT = /(\d(?:er)?[\s\u202f\u00a0](?:janv|févr|avr|juil|sept|oct|nov|déc))\./g;
function englishFormats(s) {
  return s
    .replace(RE_MONTH, (_, d, m) => `${d} ${MONTHS[m]}`)
    .replace(RE_SHORT, (_, d, m) => `${d} ${SHORT[m] || SHORT[`${m}.`]}`)
    // Virgule décimale → point ; mais pas « 1,234 » (trois chiffres pile) : c'est un nombre déjà passé à l'anglais
    // (un texte traduit deux fois, nœud cloné par exemple), dont il ne faut pas faire « 1.234 ». Le jeu n'écrit
    // jamais trois décimales.
    .replace(/(\d),(\d)(?!\d\d(?!\d))/g, '$1.$2')
    .replace(new RegExp(`(\\d)${SP}(?=\\d{3}(?!\\d))`, 'g'), '$1,')
    .replace(new RegExp(`([+−-]?)(\\d[\\d.,]*)${SP}?Md\\$`, 'g'), '$1$$$2B')
    .replace(new RegExp(`([+−-]?)(\\d[\\d.,]*)${SP}?([kM])\\$`, 'g'), '$1$$$2$3')
    .replace(new RegExp(`([+−-]?)(\\d[\\d.,]*)${SP}?\\$`, 'g'), '$1$$$2')
    .replace(new RegExp(`(\\d)${SP}%`, 'g'), '$1%')
    .replace(new RegExp(`${SP}([:;!?])(?=\\s|$)`, 'g'), '$1')
    .replace(new RegExp(`«${SP}?`, 'g'), '“').replace(new RegExp(`${SP}?»`, 'g'), '”');
}

const MONEY_ONLY = new RegExp(`^[+−-]?\\d[\\d.,\\u202f\\u00a0 ]*${SP}?(?:Md|[kM])?\\$$`);
// Rien que des nombres, des sommes et des dates, avec les signes autour (« ≈ 35 k$ », « 9 févr. 2030 ») : le format
// anglais suffit ; découpés comme des mots, « k » et « févr » étaient traduits à part et la somme restait à la française.
const AMOUNTS = new RegExp(`\\d${SP}?(?:Md|[kM])?\\$|\\d${SP}?(?:t|%)(?![\\p{L}])`, 'gu');
const onlyFormats = (t) => /\d/.test(t) && !/\p{L}/u.test(t.replace(RE_MONTH, '').replace(RE_SHORT, '').replace(AMOUNTS, ''));
const cache = new Map();
const SENTENCE = 40; // caractères
// Traduit un texte français affiché dans la langue choisie (inchangé en français).
export function tr(s) {
  if (lang === 'fr' || !s || typeof s !== 'string') return s;
  let out = cache.get(s);
  if (out !== undefined) return out;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  out = m[2] ? m[1] + translate(m[2].replace(RE_MONTH_DOT, '$1\u2024')).replace(/\u2024/g, '.') + m[3] : s;
  if (cache.size > 8000) cache.clear();
  cache.set(s, out);
  // Une phrase traduite d'avance par une page (tr) puis posée à l'écran repasse ici par l'observateur : elle est déjà en anglais.
  // La rechercher prenait jusqu'à 0,3 s, à chaque fois (revue de la vitesse, 2026-12-29). Un mot seul peut exister dans les deux
  // langues (« Location ») : seules les phrases sont reconnues.
  if (out.length > SENTENCE && !cache.has(out)) cache.set(out, out);
  if (DEV && looksFrench(out)) warnFrench(s, out);
  return out;
}
function translate(t) {
  memo.clear();
  if (NAMES.has(t)) return shown(t); // un nom seul (navire « Mistral », chargeur) ne se traduit pas, même s'il ressemble à un mot
  // Une somme seule (« 12,45 M$ », « 450 k$ », « 1,2 Md$ ») : rien à traduire, seulement le format anglais
  // (« $12.45M ») ; sans cela, l'unité passait pour un mot et la somme restait à la française.
  if (MONEY_ONLY.test(t) || (onlyFormats(t) && !EXACT.has(t))) return englishFormats(t);
  const whole = lookup(t, 0);
  if (whole != null && !looksFrench(whole)) return whole;
  // Les noms connus deviennent des jetons : « Le (E)(D) Ferdinand a terminé… » se découpe sans hésiter.
  const p = protect(t);
  let named = null;
  if (p !== t) {
    named = best(p, 0);
    if (named != null) { named = unprotect(named); if (!looksFrench(named)) return named; }
  }
  const pieces = loose(t, 0);
  if (pieces != null && !looksFrench(pieces)) return pieces;
  return whole ?? named ?? pieces ?? englishFormats(t);
}
// Traduction d'un bloc : le texte entier d'abord ; s'il laisse du français (motif mal tombé),
// le découpage morceau par morceau peut faire mieux.
function best(t, depth) {
  if (onlyFormats(t) && !EXACT.has(t)) return englishFormats(t);
  const whole = lookup(t, depth);
  if (whole != null && !looksFrench(whole)) return whole;
  const pieces = loose(t, depth);
  if (pieces != null && !looksFrench(pieces)) return pieces;
  return whole ?? pieces;
}

// ---------- Texte resté en français ----------
// Mots qui ne s'écrivent pas en anglais, une fois les noms propres retirés : petits mots français,
// élisions (« d'un », « l'équipage »), et tout mot des textes français du dictionnaire qu'aucune
// traduction anglaise n'emploie (« fonds », « insuffisants »).
const FRENCH_WORD = /(^|[^\p{L}])(le|les|des|du|une|est|sont|avec|dans|sur|vers|votre|vos|aux|au|à|ou|mais|pas|très|été|être|leur|ses|sa|cette|qui|que)(?=[^\p{L}]|$)|(^|[^\p{L}])[dlj]['’][a-zà-ÿ]/u;
const WORDS = /[\p{L}'’-]+/gu;
let FR_ONLY = null;
function frenchOnly() {
  if (FR_ONLY) return FR_ONLY;
  const en = new Set();
  for (const v of [...Object.values(EN), ...Object.values(MONTHS), ...Object.values(SHORT)]) for (const w of v.toLowerCase().match(WORDS) || []) en.add(w);
  FR_ONLY = new Set();
  for (const k of Object.keys(EN)) for (const w of k.toLowerCase().match(WORDS) || []) if (w.length > 2 && !en.has(w)) FR_ONLY.add(w);
  FR_ONLY.en = en;
  return FR_ONLY;
}
const KNOWN = new Set(["Port d'Attache", "Port d'attache"]);
let knownRe = null;
function properNames() {
  if (knownRe) return knownRe;
  for (const P of Object.values(PORTS)) KNOWN.add(P.name);
  for (const c of COUNTRIES) KNOWN.add(c.n).add(EXACT.get(c.n));
  for (const F of Object.values(FLAGS)) KNOWN.add(F.name).add(EXACT.get(F.name));
  const all = [...KNOWN].filter((x) => x && x.length > 1).sort((a, b) => b.length - a.length);
  knownRe = new RegExp(`(^|[^\\p{L}])(${all.map(reEscape).join('|')})(?=[^\\p{L}]|$)`, 'gu');
  return knownRe;
}
// Le texte sans les noms propres (navires, compagnies, ports, pays) : pour les contrôles de traduction.
export const withoutNames = (s) => stripNames(s).replace(properNames(), '$1 ');
// Mots français d'un texte affiché en anglais (hors noms propres) : [] s'il est bien traduit.
export function frenchWords(s) {
  if (!s || typeof s !== 'string' || !/[A-Za-zÀ-ÿ]{2}/.test(s)) return [];
  const t = withoutNames(s);
  const fr = frenchOnly();
  const out = [];
  const m = FRENCH_WORD.exec(t);
  if (m) out.push((m[2] || m[0]).trim());
  for (const w of t.toLowerCase().match(WORDS) || []) {
    const x = w.replace(/^['’-]+|['’-]+$/g, '');
    if (fr.has(x) || (/[éèêàçùûœ]/.test(x) && !fr.en.has(x))) out.push(x);
  }
  return out;
}
export const looksFrench = (s) => frenchWords(s).length > 0;
// Vocabulaire français supplémentaire (tous les textes du code, pour le contrôle tools/i18n-check.mjs).
export function addFrenchVocabulary(texts) {
  const fr = frenchOnly();
  // Seulement les textes visiblement français (petits mots, accents) : pas les titres anglais, chemins, styles.
  for (const t of texts) if (FRENCH_WORD.test(t) || /[éèêàçùûœ]/.test(t)) for (const w of String(t).toLowerCase().match(WORDS) || []) {
    const x = w.replace(/^['’-]+|['’-]+$/g, '');
    if (x.length > 2 && !fr.en.has(x)) fr.add(x);
  }
}
// Mode développeur (localhost, fichier local ou ?dev) : chaque texte non traduit est signalé une fois
// dans la console et gardé dans window.__i18nMissing, pour l'ajouter à js/i18n/en.js.
const DEV = (() => {
  try {
    if (typeof location === 'undefined') return false;
    return /^(localhost|127\.0\.0\.1|)$/.test(location.hostname) || location.protocol === 'file:' || /[?&]dev\b/.test(location.search);
  } catch { return false; }
})();
const warned = new Set();
function warnFrench(fr, en) {
  if (warned.has(fr)) return;
  warned.add(fr);
  try { (window.__i18nMissing ||= []).push(fr); } catch { /* hors navigateur */ }
  console.warn('[i18n] texte non traduit — à ajouter dans js/i18n/en.js :', JSON.stringify(fr), en !== fr ? `→ ${JSON.stringify(en)}` : '');
}

// ---------- Français : contractions et élisions autour des noms ----------
// Les textes sont composés avec des noms (« à ${port} », « du ${navire} ») : sans correction, on lit
// « à Le Havre », « de Le Pirée », « du Écume », « Le Armen ». À l'affichage en français, les règles
// s'appliquent devant un nom propre (majuscule) : à le → au, de le → du, à les → aux, de les → des,
// du / au + voyelle → de l' / à l', de / le / la + voyelle → d' / l'. Le h reste aspiré (« de Hambourg »),
// et un Y ne s'élide que devant une consonne (« d'Ys », mais « de Yokohama »).
// En anglais, rien ne change : le dictionnaire reconnaît les textes tels que le code les compose.
// Règles écrites en expressions littérales : le contrôle de traduction (tools/i18n-check.mjs) ne les lit pas comme
// des textes affichés. Début : début de texte, espace, parenthèse, guillemet ou tiret. Voyelle : majuscule
// accentuée ou non, ou Y suivi d'une consonne.
const FR_RULES = [
  [/(?<=^|[\s(«“"—–-])à Le (?=\p{Lu})/gu, 'au '],
  [/(?<=^|[\s(«“"—–-])à Les (?=\p{Lu})/gu, 'aux '],
  [/(?<=^|[\s(«“"—–-])([dD])e Le (?=\p{Lu})/gu, '$1u '],
  [/(?<=^|[\s(«“"—–-])([dD])e Les (?=\p{Lu})/gu, '$1es '],
  [/(?<=^|[\s(«“"—–-])([dD])u (?=(?:[AEIOUÉÈÊËÂÎÏÔŒÛÙ]|Y(?![aeiouyéèê]))[\p{L}'’-])/gu, "$1e l'"],
  [/(?<=^|[\s(«“"—–-])au (?=(?:[AEIOUÉÈÊËÂÎÏÔŒÛÙ]|Y(?![aeiouyéèê]))[\p{L}'’-])/gu, "à l'"],
  [/(?<=^|[\s(«“"—–-])Au (?=(?:[AEIOUÉÈÊËÂÎÏÔŒÛÙ]|Y(?![aeiouyéèê]))[\p{L}'’-])/gu, "À l'"],
  [/(?<=^|[\s(«“"—–-])([dDlL])[ea] (?=(?:[AEIOUÉÈÊËÂÎÏÔŒÛÙ]|Y(?![aeiouyéèê]))[\p{L}'’-])/gu, "$1'"],
];
export function frenchGrammar(s) {
  if (!s || typeof s !== 'string' || !/(?:^|\s)(?:[àdDlLaA][eua]?s?) \p{Lu}/u.test(s)) return s;
  let out = s;
  for (const [re, by] of FR_RULES) out = out.replace(re, by);
  return out;
}

// ---------- Traduction de l'écran ----------
const ATTRS = ['title', 'aria-label', 'placeholder'];
const texts = new WeakMap(); // nœud de texte → { fr, en }
// Plusieurs phrases pour une seule bulle, une par ligne, traduites une à une (la traduction ne coupe pas une bulle en lignes).
export function tips(lines) {
  const out = lines.filter(Boolean).map((l) => tr(l)).join('\n');
  if (lang !== 'fr') cache.set(out, out); // posée à l'écran, elle n'est pas à retraduire (comme dans tr)
  return out;
}
const attrs = new WeakMap(); // élément → { attribut: { fr, en } }
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
const skipped = (el) => el && (SKIP.has(el.nodeName) || el.closest?.('[data-no-tr]'));

const frTexts = new WeakMap(); // nœud de texte → { fr: texte composé, fixed: texte corrigé } (français)
const frAttrs = new WeakMap(); // élément → { attribut: { fr, fixed } }
function doText(n) {
  const v = n.nodeValue;
  if (!v || !/[A-Za-zÀ-ÿ\d]/.test(v) || skipped(n.parentElement)) return;
  if (lang === 'fr') {
    const fixed = frenchGrammar(v);
    if (fixed !== v) { frTexts.set(n, { fr: v, fixed }); n.nodeValue = fixed; }
    return;
  }
  const rec = texts.get(n);
  if (rec && rec.en === v) return; // déjà traduit
  const en = tr(v);
  texts.set(n, { fr: v, en });
  if (en !== v) n.nodeValue = en;
}
function doAttr(el, a) {
  const v = el.getAttribute(a);
  if (!v || skipped(el)) return;
  if (lang === 'fr') {
    const fixed = frenchGrammar(v);
    if (fixed !== v) { const all = frAttrs.get(el) || {}; all[a] = { fr: v, fixed }; frAttrs.set(el, all); el.setAttribute(a, fixed); }
    return;
  }
  const all = attrs.get(el) || {};
  if (all[a] && all[a].en === v) return;
  const en = tr(v);
  all[a] = { fr: v, en };
  attrs.set(el, all);
  if (en !== v) el.setAttribute(a, en);
}
function walk(root) {
  if (root.nodeType === 3) { doText(root); return; }
  if (root.nodeType !== 1 || skipped(root)) return;
  for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) doText(n);
    else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a);
  }
}
function restore(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = root; n; n = w.nextNode()) {
    if (n.nodeType === 3) { const r = texts.get(n); if (r && n.nodeValue === r.en) n.nodeValue = r.fr; texts.delete(n); continue; }
    const all = attrs.get(n);
    if (all) { for (const [a, r] of Object.entries(all)) if (n.getAttribute(a) === r.en) n.setAttribute(a, r.fr); attrs.delete(n); }
  }
}
// Avant de passer à l'anglais : les textes tels que le code les a composés (le dictionnaire les attend ainsi).
// Une phrase déjà découpée par les noms cliquables (shipnames.js, <span data-no-tr>) reste telle quelle jusqu'au
// prochain affichage, comme dans l'autre sens.
function restoreFrench(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = root; n; n = w.nextNode()) {
    if (n.nodeType === 3) { const r = frTexts.get(n); if (r && n.nodeValue === r.fixed) n.nodeValue = r.fr; frTexts.delete(n); continue; }
    const all = frAttrs.get(n);
    if (all) { for (const [a, r] of Object.entries(all)) if (n.getAttribute(a) === r.fixed) n.setAttribute(a, r.fr); frAttrs.delete(n); }
  }
}
let observer = null;
function watch() {
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// À appeler au démarrage, avant le premier affichage.
export function initI18n() {
  document.documentElement.lang = lang;
  walk(document.body); watch(); // en français aussi : contractions autour des noms
}
// Change de langue sans recharger : l'écran est traduit (ou remis en français) sur place.
export function setLang(l) {
  if (!(l in LANGS) || l === lang) return;
  lang = l;
  write(KEYS.lang, l);
  cache.clear();
  document.documentElement.lang = l;
  if (l === 'fr') restore(document.body); else restoreFrench(document.body);
  walk(document.body); watch();
  window.dispatchEvent(new CustomEvent('langchange', { detail: l }));
}
