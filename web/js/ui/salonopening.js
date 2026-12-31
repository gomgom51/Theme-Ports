// L'ouverture de la cérémonie du salon naval (ui/salon.js), acte 1 : le progrès de l'année, montré par un navire au lieu
// d'une page de texte (choix du propriétaire, 2026-12-23). Deux mises en scène selon le port hôte :
//  - à l'ouest, « le dévoilement » : dans le panneau, la nef d'exposition ; le drap tombe, puis la plaque dit le progrès ;
//  - à l'est, « l'aube au port » : tout l'écran est le théâtre ; le titre sur le rideau, puis le port hôte à l'aube, où le
//    navire de l'année entre au port ; un panneau de bois descend et dit le progrès. Le panneau de la cérémonie monte
//    ensuite devant le port, qui reste au fond.
// Leo Kwan le présente, quel que soit votre conseiller (sim/specialty.js) : son visage et une phrase (ui/tech.js leoWord).
// La frise des années et les petites lignes restent dans la fenêtre du courtier (ui/tech.js techShowDialog).
import { h } from './dom.js';
import { nextFrame } from './pace.js';
import { portName } from '../sim/core.js';
import { PORTS } from '../data/ports.js';
import { SHOW } from '../sim/boatshow.js';
import { stepsOf } from '../sim/tech.js';
import { leoWord, stepWords } from './tech.js';
import { advisorPortrait } from './advisors.js';
import { AW, AH, BW, BH, loadFlags, paintHall, paintHarbour } from './salonscenes.js';

// L'est commence au golfe Persique : aujourd'hui Singapour et Yokohama (Vancouver est à l'ouest).
const EAST_LON = 45;
export const isEastern = (port) => (PORTS[port]?.lon ?? 0) > EAST_LON;

// Les pays du salon : l'hôte d'abord, puis ceux des compagnies en lice (ports d'attache) et des autres salons.
export function nationsOf(state, port) {
  const host = PORTS[port]?.flag, seen = new Set([host]);
  return [host, ...[...state.companies.map((c) => PORTS[c.homePort]?.flag), ...SHOW.ports.map((p) => PORTS[p]?.flag)].filter((f) => f && !seen.has(f) && seen.add(f))];
}

// Un tableau animé tant qu'il est à l'écran ; animations coupées : une seule image, à `still` secondes. from : attente
// avant qu'il ne commence (ms). half : une image sur deux. canvas.jump(s) : le voilà déjà à s secondes.
export function picture(paint, w, hh, o, motion, { from = 0, still = 3, half = false } = {}) {
  const canvas = h('canvas.sal-pic', { width: w, height: hh, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const born = performance.now();
  let t0 = born + from, odd = false;
  const frame = () => {
    if (motion && !canvas.isConnected && performance.now() - born > 1000) return;
    odd = !odd;
    if (odd || !half || !motion) paint(g, motion ? Math.max(0, (performance.now() - t0) / 1000) : still, o);
    if (motion) nextFrame(frame);
  };
  canvas.jump = (s) => { t0 = Math.min(t0, performance.now() - s * 1000); };
  frame();
  if (!motion) for (const ms of [200, 800]) setTimeout(frame, ms); // une seule image : la repeindre quand drapeaux et emblèmes sont chargés
  return canvas;
}

// Le progrès en peu de mots : son nom, ce qu'il apporte (+), ce qu'il coûte (−), celui de l'an prochain.
function words(year) {
  const steps = stepsOf(year), next = stepsOf(year + 1), tag = (cls, sign, t) => h('span.sal-tag', { class: cls }, [h('b', sign), h('span', t)]);
  return {
    icon: steps.map((s) => s.icon).join(' ') || '⚓',
    name: steps.length ? steps.flatMap((s, i) => [i ? ' + ' : '', h('span', s.name)]) : ['Les navires d\'aujourd\'hui'],
    tags: steps.flatMap((s) => { const w = stepWords(s.id); return [...w.gains.map((t) => tag('good', '+', t)), ...w.catches.map((t) => tag('bad', '−', t))]; }),
    leo: leoWord(year),
    next: next.length ? h('div.sal-next', [h('span', 'L\'an prochain :'), ' ', h('b', next.map((s) => s.name).join(' + '))]) : null,
  };
}
const rise = (el, delay, dx = 0, dy = 30) => el.animate([{ opacity: 0, transform: `translate(${dx}px, ${dy}px)` }, { opacity: 1, transform: 'none' }], { duration: 450, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' });

// ---------- À l'ouest : le dévoilement ----------
const SHOWN = 3.0; // s : le drap est tombé, le navire est là
// L'acte dans le panneau. from : quand les rideaux s'ouvrent (ms). reveal(t) inscrit la suite sur la frise de l'acte.
export function hallAct(state, year, port, motion, from) {
  const w = words(year);
  const pic = picture(paintHall, AW, AH, { year, port, companies: state.companies.filter((c) => !c.bankrupt) }, motion, { from, still: 9 });
  const tease = motion ? h('div.sal-tease', `Le navire de l'année ${year}`) : null;
  const face = w.leo ? advisorPortrait('leo', 150) : null, icon = h('span.sal-icon', w.icon), mid = h('div', [w.leo ? h('p.sal-leo', w.leo) : null, h('div.sal-step', w.name), h('div.sal-tags', w.tags)]);
  const said = h('div.sal-said', { class: w.leo ? 'leo' : null }, [face, icon, mid, w.next]);
  if (motion) said.style.visibility = 'hidden';
  return {
    nodes: [pic, h('div.sal-plate', [said, tease])],
    reveal(t) {
      if (!motion) return;
      t.at(from + (SHOWN - 0.35) * 1000, (instant) => {
        if (instant) { tease.remove(); pic.jump(SHOWN + 3); } else tease.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-24px)' }], { duration: 300, fill: 'forwards' });
        said.style.visibility = '';
        if (instant) return;
        for (const el of [face, icon].filter(Boolean)) rise(el, 300, -40, 0);
        for (const el of [...mid.children].slice(0, -1)) rise(el, 300);
        [...mid.lastChild.children].forEach((el, i) => rise(el, 600 + i * 140));
        if (w.next) rise(w.next, 1100, 40, 0);
      });
      t.at(from + SHOWN * 1000 + 1600, () => {}); // « Suivant » avant la fin montre l'acte fini
    },
  };
}

// ---------- À l'est : l'aube au port ----------
const TITLE = 2300, BOARD = 3.3; // ms : le titre reste sur le rideau fermé ; s : le panneau de bois descend
// Tout l'écran. curtain : le rideau plein écran (ui/salonrideau.js) ; foot : les boutons, sur le panneau de bois.
export function dawnAct(state, year, port, motion, curtain, foot) {
  const nat = nationsOf(state, port), at = (i) => nat[i] || nat[0], nations = [at(1), at(2), nat[0], at(3), at(4)], w = words(year), shut = curtain?.times.shut ?? 0, opens = shut + TITLE;
  loadFlags(nations);
  const pic = picture(paintHarbour, BW, BH, { year, port, nations }, motion, { from: opens, still: 6 });
  const board = h('div.sal-board', [
    h('div.sal-board-head', [h('span', `Salon naval ${year}`), h('span', portName(port))]),
    h('div.sal-board-body', [w.leo ? h('div.sal-host', [advisorPortrait('leo', 110), h('p.sal-leo', w.leo)]) : null, h('div.sal-step', w.name), h('div.sal-tags', w.tags), w.next, foot]),
  ]);
  const title = h('div.sal-big', { class: curtain?.times.pale ? 'ink' : '' }, [h('b', `Salon naval ${year}`), h('span', `${portName(port)} · 1er janvier`)]);
  const el = h('div.sal-dawn', [pic, board, ...(motion ? [curtain.el, title] : [])]);
  const drop = [{ transform: 'translateY(calc(-100 * var(--vh)))', easing: 'cubic-bezier(.3,.7,.35,1)' }, { transform: 'translateY(14px)', offset: 0.72, easing: 'ease-in-out' }, { transform: 'translateY(-5px)', offset: 0.88, easing: 'ease-in-out' }, { transform: 'none' }];
  return {
    el,
    // Le rideau se referme sur la carte, le titre s'y pose, puis il s'ouvre sur le port.
    reveal(t) {
      if (!motion) return;
      pic.style.visibility = 'hidden'; board.style.visibility = 'hidden'; title.style.opacity = 0;
      curtain.shut();
      t.at(shut, (instant) => { pic.style.visibility = ''; if (!instant) title.animate([{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none', offset: 0.16, easing: 'ease-out' }, { opacity: 1, transform: 'none', offset: 0.88 }, { opacity: 0, transform: 'translateY(-60px)' }], { duration: TITLE + 100 }); });
      t.at(opens, (instant) => { if (instant) pic.jump(BOARD + 3); title.getAnimations().forEach((a) => instant && a.cancel()); curtain.open(instant ? 500 : curtain.times.open); });
      t.at(opens + BOARD * 1000, (instant) => { board.style.visibility = ''; if (!instant) board.animate(drop, { duration: 1200 }); });
      t.at(opens + BOARD * 1000 + 1200, () => {});
    },
    // Le panneau de bois remonte : la cérémonie passe devant, le port reste au fond.
    clear(instant) { if (instant) board.remove(); else board.animate([{ transform: 'none', easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translateY(calc(-100 * var(--vh)))' }], { duration: 600, fill: 'forwards' }).finished.then(() => board.remove(), () => {}); },
  };
}
