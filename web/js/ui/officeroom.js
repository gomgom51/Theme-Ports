// Le bureau en fond du panneau Bureau (choix du propriétaire) : la pièce en pixel art (officepx.js) est peinte
// derrière tous les onglets, le niveau tient sur une plaque de laiton, le juke-box se clique, et la feuille des
// chiffres glisse devant la pièce quand on fait défiler.
// - La pièce est le fond (background) du corps du panneau : il ne défile pas avec le contenu, et les copies du
//   panneau (tiroir qui rentre, balayage d'onglet) le gardent, contrairement à un canevas.
// - Un pixel du dessin vaut 2 px de l'interface, arrondi au pixel de l'écran (comme les navires) : net à toutes
//   les tailles d'interface.
import { paintOffice, officeArtVersion } from './officepx.js';
import { pixelRatio } from './scale.js';
import { h } from './dom.js';
import { honourSVG, deedIcon } from './trophyart.js';
import { RECORDS, EVIL, DEEDS } from '../sim/honours.js';

const ROOM_H = 172; // hauteur du dessin (pixels du dessin), plancher compris
const SHEET_FLOOR = 5; // pixels de sol visibles entre les meubles et la feuille
const cache = new Map(); // dessins déjà convertis en images (le panneau se redessine toutes les 1,2 s)

const toURL = (img) => {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').putImageData(img, 0, 0);
  return c.toDataURL('image/png');
};
function art(o, W, H, S) {
  const key = JSON.stringify([o.tier, o.shadow, !!o.watch, o.color, o.logo, o.model, o.held, W, H, S, officeArtVersion()]);
  let a = cache.get(key);
  if (!a) {
    const r = paintOffice({ ...o, W, H, S, smooth: true });
    const part = (p) => (p ? { x: p.x, y: p.y, w: p.w, h: p.h, url: toURL(p.img) } : null);
    a = { room: toURL(r.room), floor: toURL(r.floor), F: r.F, juke: part(r.juke), hi: part(r.hi), spots: r.spots || [], plates: r.plates || [] };
    cache.set(key, a);
    if (cache.size > 12) cache.delete(cache.keys().next().value);
  } else { cache.delete(key); cache.set(key, a); }
  return a;
}

// Plaques de laiton sous les vitrines.
const TAGS = { deed: 'Hauts faits', evil: 'Méfaits', record: 'Trophées' };

// Au survol d'une distinction dans la pièce : son dessin en grand, son nom et sa ligne, sur une fiche de papier.
const BOOK = { record: RECORDS, evil: EVIL, deed: DEEDS };
// L'auditeur des actionnaires (compagnie sous surveillance du pacte, sim/pact.js) : pourquoi il est là, jusqu'à quand.
const WATCH_CARD = () => [h('b', 'L\'auditeur des actionnaires'), h('small', '⚠ Sous surveillance : deux promesses rompues de suite. Le conseil n\'offre que le palier prudent, sans navire de plus, jusqu\'à ce qu\'une promesse soit tenue.')];
function honourCard(kind, id) {
  if (kind === 'watch') return WATCH_CARD();
  const d = BOOK[kind]?.[id];
  if (!d) return null;
  const art = kind === 'deed'
    ? h('span.office-pop-medal', [h('span.deed-medal', [h('span.deed-ribbon'), h('span.deed-disc', { html: deedIcon(id, d.icon) })])])
    : h('span.office-pop-art', { html: honourSVG(kind, id, { size: 120 }) });
  // L'avantage de la distinction (sim/perks.js), sous sa condition.
  return [art, h('b', d.name), h('small', d.text), ...(d.perk ? [h('small', { title: d.perkMore || null }, [h('span', 'Avantage :'), ' ', h('span', d.perk)])] : [])];
}
// La fiche se pose au-dessus de la distinction, ou à côté quand le haut de la pièce manque, sans jamais en sortir.
function placeCard(card, layer, r) {
  const W = layer.clientWidth, H = layer.clientHeight, pw = card.offsetWidth, ph = card.offsetHeight;
  let x = r.x + r.w / 2 - pw / 2, y = r.y - ph - 10;
  if (y < 4) { x = r.x + r.w + 10 + pw <= W - 4 ? r.x + r.w + 10 : r.x - 10 - pw; y = r.y + r.h / 2 - ph / 2; }
  card.style.left = `${Math.max(4, Math.min(W - pw - 4, x))}px`;
  card.style.top = `${Math.max(4, Math.min(H - ph - 4, y))}px`;
}

// Taille du dessin pour un corps de panneau de bw × bh px (interface).
function geometry(bw, bh) {
  const pr = pixelRatio();
  let dev = Math.max(1, Math.round(2 * pr)); // pixels de l'écran par pixel du dessin
  if ((bw * pr) / dev < 300) dev = Math.max(1, Math.floor((bw * pr) / 300)); // panneau très étroit : pixels plus fins
  const k = dev / pr; // px de l'interface par pixel du dessin
  const W = Math.ceil(Math.ceil((bw * pr) / dev) / 16) * 16; // par paliers : on ne redessine pas à chaque pixel de poignée
  let H = ROOM_H;
  if (bh && H * k > bh * 0.55) H = Math.max(120, Math.floor((bh * 0.55) / k));
  const left = Math.round(((bw - W * k) / 2) * pr) / pr; // aligné sur les pixels de l'écran
  return { k, W, H, left, dev };
}

/**
 * o : tier, shadow, watch, color, logo, model, held (voir paintOffice) ;
 * plate : { name, level, fill (0..1 ou null), title } ; juke : { on, open }.
 * Renvoie { top, mount } : top se place en tête du corps du panneau, mount(body) peint la pièce une fois
 * le panneau affiché (et quand il change de taille).
 */
export function officeRoom(o, plate, juke) {
  const spot = h('button.office-juke-spot', {
    type: 'button', 'aria-label': 'Juke-box', title: 'Juke-box', class: juke.on ? 'juke-on' : '',
    style: { '--juke-phase': `-${((performance.now() / 1000) % 2.4).toFixed(2)}s` },
    onclick: juke.open,
  }, [h('span.juke-sprite'), h('span.juke-notes', { 'aria-hidden': 'true' }, [h('i', '♪'), h('i', '♫')])]);
  const top = h('div.office-room', [
    h('div.office-plate', { title: plate.title }, [
      h('b', plate.name),
      h('span.office-plate-row', [
        h('span', plate.level),
        plate.fill != null ? h('span.level-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, plate.fill)) * 100)}%` } })]) : null,
      ]),
    ]),
    spot,
    h('div.office-tags'),
    h('div.office-honours'),
  ]);
  const mount = (body) => {
    const bw = body.clientWidth, bh = body.clientHeight;
    if (!bw) return;
    const g = geometry(bw, bh);
    const a = art(o, g.W, g.H, g.dev);
    const roomH = (a.F + SHEET_FLOOR) * g.k;
    // trophées et méfaits plus fins que la pièce, par-dessus (une image de fond : les copies du panneau la gardent)
    const hi = a.hi ? [`url(${a.hi.url})`, `${a.hi.w * g.k}px ${a.hi.h * g.k}px`, `${g.left + a.hi.x * g.k}px ${a.hi.y * g.k}px`, 'no-repeat'] : null;
    const layers = [hi, [`url(${a.room})`, `${g.W * g.k}px ${g.H * g.k}px`, `${g.left}px 0px`, 'no-repeat'], [`url(${a.floor})`, `${g.W * g.k}px ${16 * g.k}px`, `${g.left}px ${g.H * g.k}px`, 'repeat-y']].filter(Boolean);
    Object.assign(body.style, {
      backgroundImage: layers.map((l) => l[0]).join(', '),
      backgroundSize: layers.map((l) => l[1]).join(', '),
      backgroundPosition: layers.map((l) => l[2]).join(', '),
      backgroundRepeat: layers.map((l) => l[3]).join(', '),
    });
    top.style.height = `${roomH}px`;
    body.style.setProperty('--sheet-min', `${Math.max(0, bh - roomH)}px`);
    top.querySelector('.office-tags').replaceChildren(...a.plates.map((p) => h(`span.office-tag.${p.look || 'brass'}`, {
      style: { left: `${g.left + p.x * g.k}px`, top: `${p.y * g.k}px`, height: `${p.h * g.k}px`, fontSize: `${(p.h * g.k * 0.62).toFixed(1)}px` },
    }, TAGS[p.kind])));
    const layer = top.querySelector('.office-honours'), card = h('div.office-honour-pop', { 'aria-hidden': 'true' });
    const hide = () => card.classList.remove('on');
    // Au doigt (tablette), le survol finit dès le doigt levé : le toucher donne le focus, qui montre la carte
    // jusqu'au toucher suivant ailleurs.
    const mouseOnly = (fn) => (e) => { if (e.pointerType === 'mouse') fn(); };
    layer.replaceChildren(...a.spots.map((p) => {
      const r = { x: g.left + p.x * g.k, y: p.y * g.k, w: p.w * g.k, h: p.h * g.k };
      const show = () => {
        const kids = honourCard(p.kind, p.id);
        if (!kids) return;
        card.className = `office-honour-pop ${p.kind} on`; card.replaceChildren(...kids);
        placeCard(card, layer, r);
      };
      return h(`span.office-honour.${p.kind}`, { tabindex: 0, style: { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` }, onpointerenter: mouseOnly(show), onpointerleave: mouseOnly(hide), onfocus: show, onblur: hide });
    }), card);
    if (a.juke) {
      Object.assign(spot.style, { left: `${g.left + a.juke.x * g.k}px`, top: `${a.juke.y * g.k}px`, width: `${a.juke.w * g.k}px`, height: `${a.juke.h * g.k}px`, display: '' });
      spot.firstChild.style.backgroundImage = `url(${a.juke.url})`;
    } else spot.style.display = 'none';
  };
  return { top, mount };
}
