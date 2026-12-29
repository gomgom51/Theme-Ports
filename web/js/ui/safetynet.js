// Filet de sécurité (choix du propriétaire, 2026-12-29) : une erreur du code n'arrête plus la partie. Le reste du jeu
// continue, le joueur est prévenu une fois par problème, avec un rapport à copier, et la sauvegarde automatique d'avant le
// problème est gardée (ui/save.js, saveRescue). Un problème de la simulation qui revient plusieurs jours de jeu arrête le
// temps et propose de reprendre la partie d'avant.
// Tout passe par caught : les morceaux de la boucle (guard, main.js), la simulation (ctx.onError, sim/game.js), les fenêtres
// en file, et ce que personne n'a attrapé (événements error et unhandledrejection de la page).
import { h, dialog, toast, dropToasts } from './dom.js';
import { saveRescue } from './save.js';
import { formatDate, HOURS_PER_DAY } from '../sim/util.js';
import { SAVE_VERSION } from '../sim/migrations.js';
import { getLang } from '../i18n.js';

export const NET = {
  trail: 25, // derniers gestes du joueur écrits dans le rapport
  kept: 8, // problèmes différents écrits dans le rapport
  days: 3, within: 10, // un problème de simulation sur `days` jours de jeu différents en `within` jours : le temps s'arrête
  calm: 30, // jours de jeu sans erreur de simulation : la prochaine refait une copie d'avant (ui/save.js, saveRescue)
  rest: 250, restMax: 5000, // ms de repos d'un morceau d'écran qui échoue, à chaque échec de plus, et au plus
};
const TAG = 'trouble';
// Ce qui n'est pas un problème du jeu : un son coupé ou refusé par le navigateur, le réseau, une fenêtre redimensionnée.
const HARMLESS = /AbortError|NotAllowedError|NotSupportedError|ResizeObserver|fetch|network|load failed|importing a module/i;

let app = null;
const troubles = new Map(); // empreinte → { error, where, n, first, last } : n fois, vu de `first` à `last` (dates de jeu)
const noted = new WeakSet(); // erreurs déjà comptées, que la page signale une deuxième fois (reportError)
const resting = new Map(); // morceau d'écran → { n, until }
const trail = [];
let badDays = []; // jours de jeu où la simulation a échoué
let asked = null; // partie où la question « reprendre d'avant ? » a été posée

const gameDate = () => (app?.state ? formatDate(app.state.t) : null);
const frameOf = (e) => (e.stack || '').split('\n').find((l) => /\.js/.test(l))?.trim() || e.message;
const printOf = (e, where) => `${where} | ${e.name} | ${frameOf(e).replace(/https?:\/\/[^/]+/, '')}`;

// Une erreur : comptée, montrée dans la console (les robots de tools/qa/ la lisent là), et dite au joueur la première fois.
export function caught(error, where) {
  const e = error instanceof Error ? error : new Error(String(error)), print = printOf(e, where);
  const old = troubles.get(print);
  noted.add(e);
  if (old) { old.n++; old.last = gameDate(); return print; }
  troubles.set(print, { error: e, where, n: 1, first: gameDate(), last: gameDate() });
  if (window.reportError) window.reportError(e); else console.error(e);
  dropToasts(TAG);
  toast('Quelque chose a mal tourné, mais la partie continue. Le rapport aide à le corriger.', { kind: 'warn', timeout: 60000, keep: true, tag: TAG, action: 'Copier le rapport', onAction: copyReport });
  return print;
}

// Un morceau de la boucle : s'il échoue, les autres tournent. Il se repose un peu après chaque échec (une carte qui plante à
// chaque image ne doit pas occuper la machine). Rend ce que rend le morceau, ou undefined.
export function guard(where, run) {
  const r = resting.get(where);
  if (r && performance.now() < r.until) return undefined;
  try {
    const v = run();
    if (r) resting.delete(where);
    return v;
  } catch (e) {
    const n = (r?.n || 0) + 1;
    resting.set(where, { n, until: performance.now() + Math.min(NET.restMax, NET.rest * n) });
    caught(e, where);
    return undefined;
  }
}

// La simulation (ctx.onError) : une copie d'avant est gardée, sauf aux issues définitives, qui n'ont qu'une sauvegarde.
function simFailed(e) {
  const state = app.mode === 'game' ? app.state : null;
  caught(e, 'simulation');
  if (!state) return;
  const safe = state.settings.hardcore ? null : saveRescue(state, NET.calm), day = Math.floor(state.t / HOURS_PER_DAY);
  badDays = [...badDays.filter((d) => d <= day && d > day - NET.within && d !== day), day];
  if (badDays.length < NET.days || asked === state) return;
  asked = state; badDays = [];
  app.speed = 0;
  app.moneyHold = true; // le temps ne repart que quand le joueur le relance
  dialog({
    title: 'Le même problème revient',
    body: h('div', [
      h('p', 'Le temps est arrêté : quelque chose ne tourne plus comme prévu.'),
      safe ? h('p', `Une copie de votre partie du ${safe.date}, avant le problème, est dans vos sauvegardes.`) : null,
      h('p', h('button.btn.small', { onclick: copyReport }, 'Copier le rapport')),
    ]),
    buttons: [{ label: 'Continuer', value: null, kind: 'ghost' }, ...(safe ? [{ label: `Reprendre au ${safe.date}`, value: 'back', kind: 'primary' }] : [])],
  }).then((v) => { if (v === 'back') app.loadSlot('rescue'); });
}

// Les derniers gestes : le bouton pressé ou la touche, et la date de jeu. Rien n'est envoyé : tout reste dans la page
// jusqu'à ce que le joueur copie le rapport.
function remember(what) {
  trail.push(`${gameDate() || app.mode} · ${what}`);
  if (trail.length > NET.trail) trail.shift();
}
const wordsOf = (el) => (el.getAttribute('aria-label') || el.innerText || el.title || el.dataset.tab || el.dataset.panel || el.className || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 60);

// Le rapport, en anglais (lu par ceux qui corrigent le jeu, jamais affiché). La date de la page tient lieu de version.
export function report() {
  const s = app.state, c = s?.companies[app.ui.activeCompany], p = app.ui.panel, all = [...troubles.values()];
  return [
    'Port d\'attache: problem report',
    `Game page of: ${document.lastModified} · save format ${SAVE_VERSION}`,
    s ? `Game: ${gameDate()} · hour ${s.t} · seed ${s.seed} · ${s.settings.difficulty} · ${s.companies.filter((x) => x.human).length} player(s), ${s.companies.filter((x) => !x.human).length} rival(s) · ${s.ships.length} ships${s.settings.hardcore ? ' · permanent consequences' : ''}` : `Screen: ${app.mode}`,
    c ? `Player: home ${c.homePort} · advisor ${c.advisor?.id ?? 'none'}${c.advisor?.picked ? '' : ' (not chosen)'} · cash ${Math.round(c.cash)}` : null,
    `Screen: ${p ? `${p.type} ${p.id ?? ''} ${p.shownTab ?? p.tab ?? ''}` : 'map'} · speed ${app.speed} · ${window.innerWidth} × ${window.innerHeight} at ${window.devicePixelRatio} · ${getLang()}`,
    `Browser: ${navigator.userAgent}`,
    ...all.slice(-NET.kept).flatMap((x, i) => ['', `Problem ${i + 1} (${x.where}), ${x.n} time(s), ${x.first} to ${x.last}`, `${x.error.name}: ${x.error.message}`, x.error.stack || '']),
    '', 'Last actions:', ...trail,
  ].filter((x) => x != null).join('\n');
}
async function copyReport() {
  const text = report();
  try { await navigator.clipboard.writeText(text); } catch {
    const area = h('textarea', { style: 'position:fixed;opacity:0' }); // navigateur sans presse-papiers : l'ancienne façon
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) { toast('Copie refusée par le navigateur.', { kind: 'bad' }); return; }
  }
  toast('Rapport copié : collez-le sur le Discord du jeu.', { kind: 'info' });
}

export function initNet(theApp) {
  app = theApp;
  app.troubles = troubles;
  app.ctx.onError = simFailed;
  const loose = (e, ev) => {
    if (!e || (typeof e === 'object' && noted.has(e))) return;
    const said = `${e.name || ''} ${e.message || e} ${ev.message || ''}`;
    if (HARMLESS.test(said) || !(e.stack || '').includes(`${location.origin}/`)) return; // une extension du navigateur, pas le jeu
    caught(e, 'page');
  };
  window.addEventListener('error', (ev) => loose(ev.error, ev));
  window.addEventListener('unhandledrejection', (ev) => loose(ev.reason, ev));
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest?.('button, a, summary, label, [role=button], [data-tab], [data-panel], canvas');
    if (el) remember(el.tagName === 'CANVAS' ? `map ${ev.clientX},${ev.clientY}` : wordsOf(el));
  }, true);
  document.addEventListener('keydown', (ev) => { if (!ev.target.closest?.('input, select, textarea')) remember(`key ${ev.key === ' ' ? 'Space' : ev.key}`); }, true);
}
