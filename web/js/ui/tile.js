// Tuile claire (choix du propriétaire, 2026-12-22 : « implement more of those at scale… the reason why you cannot take it in
// one line is huge in terms of ui »). La même règle pour toutes les cartes du jeu : ce que c'est, la somme en grand, deux ou
// trois raisons en mots simples, un seul bouton. Les chiffres exacts se lisent au survol. Une offre fermée dit en une ligne
// ce qui manque, et combien ; si ça s'obtient en jouant (la confiance), une jauge montre le chemin qui reste.
import { h } from './dom.js';

// Une raison : [texte, survol], sous un drapeau vert (pour) ou brique (à savoir) ; un risque ou un coût y ajoute son icône
// (choix du propriétaire, 2026-12-27 : plus de ✔ bleu ni de – jaune).
export const pro = (text, title = null) => ({ text, title });
export const but = (text, title = null) => ({ text, title, warn: true });
export const risk = (icon, text, title = null) => ({ s: icon, text, title, warn: true, keep: true });

// Trois raisons au plus. Un risque (keep) n'est jamais écarté, même au-delà (règle n° 1) ; les pour d'abord.
export function reasonsEl(list, max = 3) {
  const all = list.filter(Boolean), kept = all.filter((r) => r.keep);
  const room = Math.max(1, max - kept.length);
  const rest = all.filter((r) => !r.keep), pros = rest.filter((r) => !r.warn), cons = rest.filter((r) => r.warn);
  const n = Math.min(pros.length, Math.max(1, room - cons.length));
  const shown = [...pros.slice(0, n), ...cons.slice(0, Math.max(0, room - n)), ...kept];
  return shown.length ? h('div.why-list', shown.map((r) => h('div.why-row', { class: r.warn ? 'why-con' : 'why-pro', title: r.title }, [r.s ? h('span.why-sign', { 'aria-hidden': 'true' }, r.s) : null, h('span', r.text)]))) : null;
}

// La porte fermée : 🔒 la raison en une ligne, et pour ce qui se gagne (have / need sur 100), la jauge et comment l'ouvrir.
export function lockEl(text, { icon = '🔒', have = null, need = null, hint = null } = {}) {
  const gauge = have != null && need != null;
  return h('div.lock', { class: gauge ? 'reach' : '' }, [
    gauge ? h('span.lock-icon', { 'aria-hidden': 'true' }, icon) : null,
    h('div.lock-body', [
      h('b.lock-why', [h('span', { 'aria-hidden': 'true' }, '🔒'), ' ', h('span', text)]),
      gauge ? h('div.lock-bar', { role: 'img', 'aria-label': `${have} / ${need}` }, [h('i', { style: { width: `${Math.min(100, have)}%` } }), h('em', { style: { left: `${Math.min(100, need)}%` } })]) : null,
      hint ? h('div.lock-hint', hint) : null,
    ]),
  ]);
}
