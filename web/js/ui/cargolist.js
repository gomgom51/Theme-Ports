// Ce qu'un type de navire peut transporter : un clic sur son nom (étiquette du courtier, liste de la flotte, fiche du
// navire) ouvre un petit menu, une marchandise par ligne (choix du propriétaire 2026-12-19, « A : liste courte »).
// Les marchandises d'avenir viennent à part, en gris : contrats seulement, pour un navire de leur année ou plus récent
// (goodGen, sim/tech.js) ; la ligne dit la date d'arrivée si ce navire y aura droit, l'année de navire demandée sinon.
// Le panneau se redessine souvent (code-health, règle 11) : le menu reste posé sur l'étiquette du même nom
// (data-cargo-key) tant qu'elle existe, et se ferme au clic ailleurs, à Échap ou quand la liste défile.
import { h } from './dom.js';
import { localRect, viewport } from './scale.js';
import { SHIP_TYPES } from '../data/ships.js';
import { GOODS, GOOD_IDS } from '../data/goods.js';
import { goodOpen, goodOpensAt, goodGen } from '../sim/tech.js';
import { formatDate } from '../sim/util.js';

let pop = null; // { el, key, watch }

const carries = (typeId, g) => GOODS[g].holds.some((x) => SHIP_TYPES[typeId].holds.includes(x));

function close() {
  if (!pop) return;
  clearInterval(pop.watch);
  pop.el.remove();
  document.querySelectorAll('.type-pick.open').forEach((e) => e.classList.remove('open'));
  document.removeEventListener('pointerdown', outside, true);
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('scroll', close, true);
  pop = null;
}
const outside = (e) => { if (pop && !pop.el.contains(e.target) && !e.target.closest?.(`[data-cargo-key="${pop.key}"]`)) close(); };
const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };

const row = (g, side, cls = '') => h(`div.cargo-pop-row${cls}`, [h('span.cargo-pop-ico', GOODS[g].icon), h('span.grow', GOODS[g].name), side ? h('small', side) : null]);

// state : la partie (marchandises d'avenir déjà arrivées) ; gen : la génération du navire (0 = classique).
function body(state, typeId, gen) {
  const mine = GOOD_IDS.filter((g) => carries(typeId, g));
  const now = mine.filter((g) => !GOODS[g].future || (goodOpen(state, g) && gen >= goodGen(g)));
  const later = mine.filter((g) => GOODS[g].future && !now.includes(g));
  return [
    h('div.cargo-pop-head', 'Ce qu\'il peut transporter'),
    h('div.cargo-pop-type', SHIP_TYPES[typeId].name),
    ...now.map((g) => row(g, GOODS[g].future ? 'sous contrat' : '')),
    later.length ? h('div.cargo-pop-sub.later', 'Plus tard, sous contrat') : null, // .later : caché au début d'une première partie, comme ses lignes
    ...later.map((g) => (gen >= goodGen(g)
      ? row(g, `dès le ${formatDate(goodOpensAt(g), true)}`, '.later')
      : h(`div.cargo-pop-row.later.never`, { title: `Seulement pour un navire commandé en ${goodGen(g)} ou après.` }, [h('span.cargo-pop-ico', GOODS[g].icon), h('span.grow', GOODS[g].name), h('small', `navire ${goodGen(g)}+`)]))),
  ];
}

function place(anchor) {
  const r = localRect(anchor);
  const { w: W, h: H } = viewport();
  const w = pop.el.offsetWidth, ht = pop.el.offsetHeight, m = 8;
  const x = Math.max(m, Math.min(W - w - m, r.left));
  let y = r.bottom + 6; // dessous, sinon dessus
  if (y + ht > H - m) y = Math.max(m, r.top - ht - 6);
  pop.el.style.left = `${Math.round(x)}px`;
  pop.el.style.top = `${Math.round(y)}px`;
}

function open(anchor, state, typeId, gen, key) {
  close();
  const el = h('div.cargo-pop', { role: 'dialog', 'aria-label': 'Ce qu\'il peut transporter' }, body(state, typeId, gen));
  document.body.append(el);
  pop = { el, key, anchor };
  anchor.classList.add('open');
  place(anchor);
  // Le panneau redessiné remplace l'étiquette : on suit la nouvelle, ou l'on ferme si elle a disparu.
  pop.watch = setInterval(() => {
    if (pop.anchor.isConnected) return;
    const next = document.querySelector(`[data-cargo-key="${key}"]`);
    if (!next) { close(); return; }
    pop.anchor = next;
    next.classList.add('open');
    place(next);
  }, 150);
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('scroll', close, true);
}

// Le nom d'un type de navire qu'on peut cliquer. tag : 'span.tag' (étiquette), 'b', 'span.muted.small'…
// key : ce qui distingue cette étiquette des autres du même type à l'écran (id de l'annonce, du navire).
export function typePick(state, tag, text, typeId, { gen = 0, key = '' } = {}) {
  const k = `${typeId}:${key}`;
  const toggle = (e) => {
    e.stopPropagation(); e.preventDefault();
    if (pop?.key === k) close(); else open(e.currentTarget, state, typeId, gen, k);
  };
  const el = h(`${tag}.type-pick`, {
    role: 'button', tabindex: 0, 'data-cargo-key': k, 'aria-haspopup': 'dialog', // pas de title : la bulle cacherait le menu
    onclick: toggle, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') toggle(e); },
  }, [h('span', text), h('span.type-caret', '▾')]);
  if (pop?.key === k) el.classList.add('open');
  return el;
}
