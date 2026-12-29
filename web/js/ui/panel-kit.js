// Petites pièces des panneaux (ui/panel-*.js, ui/panels.js) : une case de chiffre, une ligne « nom : valeur », l'emblème d'une compagnie.
import { h } from './dom.js';
import { logoBadge } from './logos.js';

// Une case : son nom, sa valeur, et ce qui vient dessous (un élément, `extra`) ou une phrase courte (`sub`).
export const stat = (label, value, extra) => h('div.stat', [h('div.stat-label', label), h('div.stat-value', value), extra || null]);
export const statSub = (label, value, sub = null) => stat(label, value, sub && h('div.stat-sub', sub));
export const kv = (label, value, sub = null) => h('div.kv', [h('span.kv-label', label), h('span.kv-value', value), sub ? h('span.kv-sub', sub) : null]);
export const badge = (c, size = 28) => h('span.badge-wrap', { html: logoBadge(c.logo, c.color, size) });
