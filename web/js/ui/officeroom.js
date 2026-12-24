// Le bureau en fond du panneau Bureau (choix du propriétaire) : la pièce (officepx.js) est derrière tous les onglets, le niveau
// tient sur une plaque de laiton, le juke-box se clique, et la feuille des chiffres glisse devant la pièce quand on fait défiler.
// - La pièce est le fond (background) du corps du panneau : il ne défile pas avec le contenu, et les copies du
//   panneau (tiroir qui rentre, balayage d'onglet) le gardent, contrairement à un canevas.
// - Elle occupe toute la largeur du panneau, quelle qu'elle soit : rien n'en est coupé sur les côtés. Sur l'écran de référence
//   (2560 × 1440) un pixel du dessin vaut deux pixels de l'écran, net ; ailleurs elle est mise à l'échelle.
// - Par la fenêtre, la vue bouge (officeview.js, living.js) : un canevas posé sur la fenêtre, la pièce redessinée devant.
import { OFFICE, officePicture, officeArtVersion, withView } from './officepx.js';
import { officeView, PHOTO } from './officeview.js';
import { livingWindow } from './living.js';
import { pixelRatio } from './scale.js';
import { h } from './dom.js';
import { honourSVG, deedIcon } from './trophyart.js';
import { RECORDS, EVIL, DEEDS } from '../sim/honours.js';

const TALLEST = 0.55; // part du panneau que la pièce ne dépasse pas : au-delà, son plafond sort du cadre
const CEILING = 45; // pixels du dessin que le plafond peut perdre ainsi
const FLOOR = 14; // pixels du dessin répétés sous la pièce, de chaque côté de la feuille
const TAG_H = 10; // hauteur d'une plaque, en pixels du dessin

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) });
// Une image à la taille de l'écran : agrandie sans lissage, puis réduite en douceur, pour garder des pixels nets.
export function sized(img, w, h) {
  if (Math.abs(img.width - w) < 1 && Math.abs(img.height - h) < 1) return img;
  let src = img;
  if (w > img.width) { src = canvas(img.width * 2, img.height * 2); const q = src.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(img, 0, 0, src.width, src.height); }
  const c = canvas(w, h), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h);
  return c;
}

const cache = new Map(); // bureaux déjà composés (le panneau se redessine toutes les 1,2 s)
function art(o, w, h) { // w, h : la pièce en pixels de l'écran
  const key = JSON.stringify([o.tier, o.shadow, !!o.watch, o.color, o.logo, o.model, o.held, w, h, officeArtVersion()]);
  let a = cache.get(key);
  if (a) return a;
  const p = officePicture(o);
  if (!p) return null;
  const s = w / OFFICE.w, [x, y, vw, vh] = p.at;
  const box = { x: Math.floor(x * s), y: Math.floor(y * s) }; box.w = Math.min(w, Math.ceil((x + vw) * s)) - box.x; box.h = Math.min(h, Math.ceil((y + vh) * s)) - box.y;
  const front = canvas(box.w, box.h); front.getContext('2d').drawImage(sized(p.room, w, h), -box.x, -box.y); // la pièce devant la vue
  const still = canvas(w, h + Math.round(FLOOR * s) * 2), g = still.getContext('2d'), f = Math.round(FLOOR * s);
  g.drawImage(sized(withView(p), w, h), 0, 0);
  g.save(); g.translate(0, h * 2); g.scale(1, -1); g.drawImage(still, 0, h - f, w, f, 0, h - f, w, f); g.restore(); // le sol continue, en miroir pour ne pas montrer de joint
  g.drawImage(still, 0, h - f, w, f, 0, h + f, w, f);
  a = { ...p, box, front, still, s, url: null, floor: null, juke: { ...p.juke, url: p.juke.sprite.toDataURL('image/png') } };
  const floor = canvas(w, f * 2); floor.getContext('2d').drawImage(still, 0, -h);
  a.floor = floor.toDataURL('image/png');
  a.ready = new Promise((ok) => still.toBlob((b) => { a.url = b && URL.createObjectURL(b); ok(a); }, 'image/png'));
  cache.set(key, a);
  if (cache.size > 4) { const old = cache.keys().next().value, dead = cache.get(old); cache.delete(old); if (dead.url) setTimeout(() => URL.revokeObjectURL(dead.url), 5000); }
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

// La place de la pièce pour un corps de panneau de bw × bh px (interface) : w, h : sa taille en pixels de l'écran ; up : ce que
// son plafond perd, quand le panneau est bas.
function geometry(bw, bh) {
  const pr = pixelRatio(), { w: W, h: H, k } = OFFICE, full = Math.round(bw * pr);
  const w = Math.abs(full - W * k) <= 6 ? W * k : full, h = Math.round((w * H) / W); // à deux ou trois pixels près : la taille exacte du dessin, au centre
  const up = bh ? Math.round(Math.max(0, Math.min((CEILING * w) / W, h - bh * pr * TALLEST))) : 0;
  return { pr, w, h, up, left: Math.round((full - w) / 2) };
}

// La vue vivante derrière la fenêtre : l'horloge de la vue, et sa recopie dans le canevas du panneau.
class OfficeWindow {
  constructor(o) { this.view = officeView(o.tier, o.shadow, { color: o.color, logo: o.logo }); this.size = [this.view.w, this.view.h]; this.t = PHOTO; }
  frame(stage, dt) { this.t += dt; this.view.frame(stage, this.t); }
}
let twice = null; // la vue doublée sans lissage, avant sa mise à l'échelle
function showView(win, a, toile) {
  const g = win.getContext('2d'), [x, y, vw, vh] = a.at, { k } = OFFICE;
  if (toile.width !== vw || toile.height !== vh) return; // une autre image vivante vient de servir
  const at = [x * a.s - a.box.x, y * a.s - a.box.y, vw * a.s, vh * a.s];
  if (a.s === k) { g.imageSmoothingEnabled = false; g.drawImage(toile, ...at); }
  else {
    twice ||= canvas(1, 1);
    if (twice.width !== vw * 2 || twice.height !== vh * 2) { twice.width = vw * 2; twice.height = vh * 2; }
    const q = twice.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(toile, 0, 0, vw * 2, vh * 2);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(twice, ...at);
  }
  g.drawImage(a.front, 0, 0);
}

/**
 * o : tier, shadow, watch, color, logo, model, held (voir officePicture) ;
 * plate : { name, level, fill (0..1 ou null), title } ; juke : { on, open }.
 * Renvoie { top, mount } : top se place en tête du corps du panneau, mount(body) peint la pièce une fois
 * le panneau affiché (et quand il change de taille).
 */
export function officeRoom(app, o, plate, juke) {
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
    const { pr, w, h: H, up, left } = geometry(bw, bh), roomH = (H - up) / pr;
    top.style.height = `${roomH}px`;
    body.style.setProperty('--sheet-min', `${Math.max(0, bh - roomH)}px`);
    const a = art(o, w, H);
    if (!a) return; // la pièce charge : onOfficeArt redessine le panneau à son arrivée
    const k = a.s / pr, X = left / pr, Y = -up / pr; // px de l'interface par pixel du dessin, et le coin de la pièce
    const hang = () => {
      const f = Math.round(FLOOR * a.s) * 2;
      Object.assign(body.style, {
        backgroundImage: `url(${a.url}), url(${a.floor})`, backgroundRepeat: 'no-repeat, repeat-y',
        backgroundSize: `${w / pr}px ${a.still.height / pr}px, ${w / pr}px ${f / pr}px`, backgroundPosition: `${X}px ${Y}px, ${X}px ${roomH}px`,
      });
    };
    top.querySelectorAll('.office-view').forEach((c) => c.remove());
    if (a.url) hang();
    else { // la première fois, l'image du fond demande un instant : la pièce se peint tout de suite sur un canevas
      const first = canvas(w, H);
      first.className = 'office-view'; first.getContext('2d').drawImage(a.still, 0, 0);
      Object.assign(first.style, { left: `${X}px`, top: `${Y}px`, width: `${w / pr}px`, height: `${H / pr}px` });
      top.prepend(first);
      a.ready.then(() => { if (!a.url || !body.isConnected) return; hang(); requestAnimationFrame(() => requestAnimationFrame(() => first.remove())); });
    }
    const win = canvas(a.box.w, a.box.h);
    win.className = 'office-view';
    Object.assign(win.style, { left: `${X + a.box.x / pr}px`, top: `${Y + a.box.y / pr}px`, width: `${a.box.w / pr}px`, height: `${a.box.h / pr}px` });
    win.getContext('2d').drawImage(a.still, -a.box.x, -a.box.y);
    if (livingWindow(app, `office:${o.tier}:${!!o.shadow}`, win, () => new OfficeWindow(o), (toile) => showView(win, a, toile))) top.querySelector('.office-plate').before(win);
    top.querySelector('.office-tags').replaceChildren(...a.plates.map((p) => h(`span.office-tag.${p.look || 'brass'}`, {
      style: { left: `${X + p.x * k}px`, top: `${Y + (p.y - TAG_H / 2) * k}px`, height: `${TAG_H * k}px`, fontSize: `${(TAG_H * k * 0.62).toFixed(1)}px` },
    }, TAGS[p.kind])));
    const layer = top.querySelector('.office-honours'), card = h('div.office-honour-pop', { 'aria-hidden': 'true' });
    const hide = () => card.classList.remove('on');
    // Au doigt (tablette), le survol finit dès le doigt levé : le toucher donne le focus, qui montre la carte
    // jusqu'au toucher suivant ailleurs.
    const mouseOnly = (fn) => (e) => { if (e.pointerType === 'mouse') fn(); };
    layer.replaceChildren(...a.spots.map((p) => {
      const r = { x: X + p.x * k, y: Y + p.y * k, w: p.w * k, h: p.h * k };
      const show = () => {
        const kids = honourCard(p.kind, p.id);
        if (!kids) return;
        card.className = `office-honour-pop ${p.kind} on`; card.replaceChildren(...kids);
        placeCard(card, layer, r);
      };
      return h(`span.office-honour.${p.kind}`, { tabindex: 0, style: { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` }, onpointerenter: mouseOnly(show), onpointerleave: mouseOnly(hide), onfocus: show, onblur: hide });
    }), card);
    Object.assign(spot.style, { left: `${X + a.juke.x * k}px`, top: `${Y + a.juke.y * k}px`, width: `${a.juke.w * k}px`, height: `${a.juke.h * k}px` });
    spot.firstChild.style.backgroundImage = `url(${a.juke.url})`;
  };
  return { top, mount };
}
