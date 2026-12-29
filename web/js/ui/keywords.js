// Les mots du jeu qui s'ouvrent (choix du propriétaire, 2026-12-28 : « I'm all in favor of clickable key words, and then the advisor explains what
// it is to him ») : dans une phrase de conseiller, chaque mot connu (data/advisorwords.js) est un lien vers son sujet dans la
// bibliothèque (ui/advisorbook.js), une fois par phrase. Sans « lookbehind » : Safari ne le comprend qu'à partir de la 16.4 (i18n.js).
import { h } from './dom.js';
import { getLang, tr, frenchGrammar } from '../i18n.js';
import { KEYWORDS } from '../data/advisorwords.js';

// Une phrase coupée par des liens ne se traduit plus d'elle-même : on la traduit entière d'abord.
export const shownText = (s) => (getLang() === 'fr' ? frenchGrammar(s) : tr(s));

const finders = {}, letter = /[\p{L}\d]/u;
function finder() {
  const lang = getLang() === 'fr' ? 'fr' : 'en';
  return (finders[lang] ??= { re: new RegExp(KEYWORDS[lang].map(([words]) => `(${words})`).join('|'), 'giu'), keys: KEYWORDS[lang].map(([, key]) => key) });
}
/** La phrase (en français dans le code) en morceaux à poser dans un élément `data-no-tr` ; skip : le sujet déjà ouvert ; onOpen : avant d'ouvrir. */
export function linkWords(app, line, { skip = null, onOpen = null } = {}) {
  const text = shownText(line), { re, keys } = finder(), seen = new Set([skip]), out = [];
  let from = 0;
  re.lastIndex = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const end = m.index + m[0].length, key = keys[m.slice(1).findIndex(Boolean)];
    if (letter.test(text[m.index - 1] || '') || letter.test(text[end] || '')) { re.lastIndex = m.index + 1; continue; } // un morceau d'un autre mot
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text.slice(from, m.index), h('button.adv-word', { type: 'button', onclick: (e) => { e.stopPropagation(); onOpen?.(); app.open('advisor', key); } }, m[0]));
    from = end;
  }
  out.push(text.slice(from));
  return out.filter((x) => x !== '');
}
