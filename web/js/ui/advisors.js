// Conseillers (choix du propriétaire, 2026-12-07) : portraits parlants, à la manière des instructeurs des vieux jeux
// 16 bits (la bouche, les clignements et un geste suivent le texte qui s'écrit). Le bouton « Conseil » du rail ouvre
// la carte du conseiller ; la boîte qui parle sort en bas de la carte, sans arrêter le temps, sans couvrir le panneau,
// la colonne des opportunités ni le classement, et passe derrière les fenêtres et les scènes. La fenêtre « Qui vous
// conseille ? » s'ouvre après le premier contrat encaissé. Les règles (caps, conseil du mois, changement) : sim/advisors.js.
import { CAST, framed } from './advisorcast.js';
import { ADVISOR_ICONS } from './advisoricons.js';
import { h, dialog, fold } from './dom.js';
import { localRect, viewport, uiScale } from './scale.js';
import { animationsOn } from './motion.js';
import { getLang, tr, frenchGrammar, registerNames } from '../i18n.js';
import { formatDate } from '../sim/util.js';
import { pctOf } from '../sim/format.js';
import { VICTORY, VICTORY_INFO } from '../sim/victory.js';
import { TAKEOVER } from '../sim/takeover.js';
import { RECORD_IDS, DARK_COUNTRIES } from '../sim/honours.js';
import { ADVISOR_IDS, ADVISOR_PATH, chooseAdvisor, canChange, nextChange, advisorSteps, advisorGoal, rivalsToBlock, monthTip, BLOCK_HOW } from '../sim/advisors.js';

// ---------- Qui ils sont ----------
const months = (days) => Math.round(days / 365 * 12);
// Couleurs des chemins = celles des médailles du rail (choix du propriétaire, 2026-12-07 : réputation blanche, légende
// bleue, flotte fantôme violette ; le plus riche vert). c = aplat, ink = texte posé dessus, line = liseré (le blanc
// disparaît sur le papier), text = texte coloré sur le papier.
const PATH_COLOR = {
  riche: { c: '#2c7a4b' },
  domination: { c: '#b8392f' },
  reputation: { c: '#ffffff', ink: 'var(--navy)', line: '#b9ae96', text: 'var(--navy)' },
  legend: { c: '#2459b3' },
  shadow: { c: '#5b3a8c' },
};
const pathLine = (path) => PATH_COLOR[path].line || PATH_COLOR[path].c;
const pathVars = (path) => { const P = PATH_COLOR[path]; return { '--adv': P.c, '--adv-ink': P.ink || '#fff', '--adv-line': P.line || P.c, '--adv-text': P.text || P.c }; };
export const ADVISOR_INFO = {
  max: {
    name: 'Max Mako', first: 'Max', nick: 'le Requin', role: 'Votre conseiller · devenir le plus riche',
    line: 'Le seul score qui compte : le compte en banque.',
    greet: 'Écoutez-moi bien, capitaine. Un navire qui rentre à vide, c\'est de l\'argent qui coule. Enchaînez les contrats, et faites travailler votre trésorerie !',
    aims: () => ['Enchaîner les contrats, ne jamais rester à quai.', 'Un navire de plus quand les autres rapportent.', 'Freiner tout concurrent au point rouge.'],
  },
  zafir: {
    name: 'Prince Zafir', first: 'Zafir', nick: 'l\'Acheteur', role: 'Votre conseiller · dominer les mers',
    line: 'Pourquoi battre un concurrent, quand on peut l\'acheter ?',
    greet: 'Un rival n\'est qu\'une compagnie que je n\'ai pas encore achetée. Grossissez d\'abord. Ensuite, rachetez le plus faible.',
    aims: () => [`Grandir jusqu'au niveau ${TAKEOVER.minLevel + 1} : les rachats s'ouvrent.`, 'Garder de la trésorerie nette : un rachat se paie comptant.', `Puis peser plus lourd que tous les autres réunis, ${months(VICTORY.domHoldDays)} mois.`],
  },
  grace: {
    name: 'Grace Hautecœur', first: 'Grace', nick: 'la Grande Dame des quais', role: 'Votre conseillère · la plus respectée',
    line: 'On ne gagne pas seulement en étant efficace.',
    greet: 'Le respect ne s\'achète pas, capitaine. Livrez à l\'heure, et répondez présent quand une ville appelle à l\'aide.',
    aims: () => ['Livrer à l\'heure : la confiance suit.', 'Cargaisons utiles, appels à l\'aide, vitesse réduite : la vertu suit.', `${VICTORY.repDeeds} hauts faits, le niveau ${VICTORY.repLevel + 1}, puis 100 tenu ${months(VICTORY.repHoldDays)} mois.`],
  },
  leo: {
    name: 'Leo Kwan', first: 'Leo', nick: 'le Blouson', role: 'Votre conseiller · entrer dans la légende',
    line: 'Un record, c\'est une histoire. Cinq, c\'est une légende.',
    get greet() { return `Un record, ça ne se garde pas : ça se bat ! Visez ce que personne n'a encore osé, puis tenez bon ${months(VICTORY.legendHoldDays)} mois.`; },
    aims: () => [`Viser ${VICTORY.legendRecords} records à votre portée, pas les ${RECORD_IDS.length}.`, 'Les tenir pour de vrai : cales pleines, voyages payants.', `Puis les garder ${months(VICTORY.legendHoldDays)} mois.`],
  },
  viktor: {
    name: 'Viktor Grom', first: 'Viktor', nick: 'l\'Iceberg', role: 'Votre conseiller · la flotte de l\'ombre',
    line: 'Embargo ? S\'il coule, il coule.',
    greet: 'Pas de bruit. Pas de traces. Les ports sous embargo paient bien ceux qui ne posent pas de questions.',
    aims: () => ['Colis discrets : les gangs apprennent à vous connaître.', `Une affaire noire dans chacun des ${DARK_COUNTRIES.length} pays sous embargo.`, `La liste noire, ${VICTORY.shadowShips} navires, et tenir ${VICTORY.shadowYears} ans.`],
  },
};
// Noms propres intraduisibles, même dans une phrase (« Votre conseillère : Grace Hautecœur »).
registerNames(Object.values(ADVISOR_INFO).flatMap((i) => [i.name, i.first]));
const pathName = (path) => (path === 'riche' ? 'Le plus riche' : VICTORY_INFO[path].name);
const pathIcon = (path) => (path === 'riche' ? '💰' : VICTORY_INFO[path].icon);
// La règle de la victoire en une ligne (carte de choix) et en entier (carte du conseiller) ; les nombres viennent de VICTORY.
const pathRule = (path) => ({
  riche: 'Si personne n\'a gagné à la date limite, la plus grosse fortune l\'emporte.',
  domination: `Racheter ou ruiner un rival, puis peser plus que tous les autres réunis, ${months(VICTORY.domHoldDays)} mois.`,
  reputation: `Réputation 100, ${VICTORY.repDeeds} hauts faits et le niveau ${VICTORY.repLevel + 1}, tenue ${months(VICTORY.repHoldDays)} mois.`,
  legend: `${VICTORY.legendRecords} des ${RECORD_IDS.length} records en même temps, gardés ${months(VICTORY.legendHoldDays)} mois.`,
  shadow: `${VICTORY.shadowYears} ans sur la liste noire, ${VICTORY.shadowShips} navires, une affaire noire par pays sous embargo.`,
}[path]);
const pathFull = (path) => (path === 'riche' ? 'Si personne ne remporte une victoire avant la date limite, la compagnie qui vaut le plus gagne la partie. Max vous aide à grossir, et à freiner celui qui s\'approche d\'une victoire.' : VICTORY_INFO[path].text);
// La médaille de la victoire, comme sous les boutons du rail (l'anneau suit la progression).
const medal = (path, size, frac = 1) => h('span.adv-medal', { style: { '--c': PATH_COLOR[path].c, '--p': `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}`, '--s': `${size}px` } }, [h('span.adv-medal-icon', pathIcon(path))]);
// Icône lisse du rail (style des icônes du jeu, grille de 64).
export const advisorIcon = (id, size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" overflow="hidden" style="display:block" aria-hidden="true">${ADVISOR_ICONS[id]()}</svg>`;

// ---------- Portrait (80 × 80 dans son cadre de bois : 88 × 88) ----------
// Une image coûte 14 à 23 ms à peindre : chaque état (bouche, paupières, sourcils, geste) est peint une fois et gardé.
const TALK = {
  max: { rest: 'grin', open: ['talkB', 'grinOpen', 'talkO'], half: ['talkA', 'grin'], close: 'grin' },
  zafir: { rest: 'rest', open: ['talkB', 'talkO'], half: ['talkA', 'flatTalk'], close: 'rest' },
  grace: { rest: 'smileF', open: ['talkFO', 'grinF', 'talkF'], half: ['talkF', 'smileF'], close: 'smileF' },
  leo: { rest: 'grin', open: ['grinOpen', 'talkB', 'talkO'], half: ['talkA', 'grin'], close: 'grin' },
  viktor: { rest: 'flat', open: ['flatTalkB', 'flatTalk'], half: ['flatTalk', 'flat'], close: 'flat' },
};
const SIDE = 88;
const frames = new Map();
function frameOf(id, st) {
  const key = `${id}|${st.mouth}|${st.blink || ''}|${st.brow || ''}|${st.lift || 0}|${st.dy || 0}|${st.gy || 0}|${st.gesture || 0}`;
  let img = frames.get(key);
  if (!img) {
    const f = framed(CAST[id](st));
    img = new ImageData(f.d, f.w, f.h);
    if (frames.size > 600) frames.clear();
    frames.set(key, img);
  }
  return img;
}
const paint = (cv, id, st) => cv.getContext('2d').putImageData(frameOf(id, st), 0, 0);
// Taille à l'écran : un multiple entier de pixels de l'écran par pixel du dessin (net à tous les zooms).
const sideFor = (want) => Math.max(1, Math.round((want * uiScale()) / SIDE)) * SIDE / uiScale();
// Le portrait au repos, à peu près `want` pixels de l'interface de côté.
export function advisorPortrait(id, want = 176, cls = '') {
  const cv = h('canvas.adv-face', { width: SIDE, height: SIDE, class: cls || null, 'aria-hidden': 'true' });
  const px = sideFor(want);
  cv.style.width = `${px}px`; cv.style.height = `${px}px`;
  paint(cv, id, { mouth: TALK[id].rest });
  return cv;
}

// Ce qui bouge pendant la parole : la bouche suit les lettres (voyelle ouverte, consonne mi-close, ponctuation fermée
// et tenue), un clignement de temps en temps, un geste propre à chacun selon l'avancement (0..1).
const VOW = /[aeiouyàâéèêëîïôûùœAEIOUYÉÈ]/;
function gesture(id, i, prog) {
  const st = {};
  if (id === 'max') { if (prog > 0.05 && prog < 0.2) st.gy = -1; if (prog > 0.55 && prog < 0.75) { st.lift = 1; st.gy = i % 4 < 2 ? -1 : 0; } }
  if (id === 'zafir') { if (prog > 0.35 && prog < 0.42) st.gesture = 1; if (prog > 0.6 && prog < 0.8) st.brow = 'flat'; if (prog > 0.62 && prog < 0.7) st.dy = 1; }
  if (id === 'grace') { if (prog > 0.1 && prog < 0.3) st.lift = 1; if (prog > 0.5 && prog < 0.58) st.dy = 1; }
  if (id === 'leo') { if ((prog > 0.08 && prog < 0.32) || (prog > 0.62 && prog < 0.78)) st.lift = 1; if (prog > 0.3 && prog < 0.36) st.dy = 1; }
  if (id === 'viktor') { if (prog > 0.18 && prog < 0.24) st.dy = 1; if (prog > 0.6 && prog < 0.74) st.blink = 'lid'; }
  return st;
}
function timeline(id, text) {
  const T = TALK[id], out = [];
  let n = 0, hold = 0, k = 0;
  for (let i = 0; i < 4; i++) out.push({ chars: 0, mouth: T.rest });
  while (n < text.length) {
    if (hold > 0) { hold--; out.push({ chars: n, mouth: T.close }); continue; }
    const chunk = text.slice(n, n + 2);
    n = Math.min(text.length, n + 2);
    const last = chunk[chunk.length - 1];
    let mouth;
    if (/[.,!?:;…]/.test(last)) { mouth = T.close; hold = /[,:]/.test(last) ? 2 : 4; }
    else if (last === ' ') mouth = T.half[1] || T.close;
    else if (VOW.test(last)) mouth = T.open[k++ % T.open.length];
    else mouth = T.half[0];
    out.push({ chars: n, mouth });
  }
  return out.map((f, i) => {
    const st = { mouth: f.mouth, ...gesture(id, i, f.chars / text.length) };
    const b = (i - 3) % 28; // un clignement toutes les 28 images (2,2 s)
    if (i >= 3 && b <= 2) st.blink = b === 1 ? 'closed' : 'half';
    return { chars: f.chars, st };
  });
}
const FRAME_MS = 80;

// ---------- La boîte qui parle ----------
let box = null, queue = [], cur = null, timer = 0, closeAt = 0, hover = false;
const shownText = (s) => (getLang() === 'fr' ? frenchGrammar(s) : tr(s)); // écrite lettre à lettre : traduite d'avance
const blocked = (app) => !!document.querySelector('.dialog-wrap, .scene-wrap') || !!app.sceneQueue?.length || app.mode !== 'game';

// Une parole du conseiller (note de la simulation, choix d'un conseiller, « Réécouter »).
export function advisorSay(app, line) {
  if (line.company != null && line.company !== app.ui.activeCompany) return; // une autre compagnie : sa carte garde le point vert
  queue = queue.filter((q) => q.text !== line.text);
  queue.push(line);
  if (queue.length > 4) queue.splice(0, queue.length - 4);
}
function buildBox(app) {
  box = h('div.adv-box', { role: 'status', 'aria-live': 'polite', hidden: true, onclick: () => skip(app),
    onpointerenter: () => { hover = true; }, onpointerleave: () => { hover = false; } }, [
    h('canvas.adv-face', { width: SIDE, height: SIDE, 'aria-hidden': 'true' }),
    h('div.adv-talk', [
      h('div.adv-name', { 'data-no-tr': '' }),
      h('div.adv-nick'),
      h('div.adv-goal-pill'),
      h('div.adv-line-title'),
      h('p.adv-text', { 'data-no-tr': '' }),
      h('span.adv-next', { 'aria-hidden': 'true' }),
    ]),
    h('button.adv-close.icon-btn', { type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: (e) => { e.stopPropagation(); hideBox(); } }, '✕'),
  ]);
  document.body.append(box);
}
function hideBox() {
  clearTimeout(timer);
  cur = null;
  if (box) box.hidden = true;
}
// Un clic : finir la phrase d'un coup, puis fermer.
function skip(app) {
  if (!cur) return;
  if (cur.i < cur.tl.length - 1) { cur.i = cur.tl.length - 1; drawStep(app); return; }
  hideBox();
}
function start(app, line) {
  if (!box) buildBox(app);
  const id = line.advisor || app.company()?.advisor?.id || 'max', I = ADVISOR_INFO[id];
  const text = shownText(line.text);
  cur = { id, company: line.company ?? null, text, tl: timeline(id, text), i: animationsOn() ? 0 : Infinity };
  cur.i = Math.min(cur.i, cur.tl.length - 1);
  for (const [k, v] of Object.entries(pathVars(ADVISOR_PATH[id]))) box.style.setProperty(k, v);
  box.querySelector('.adv-name').textContent = I.name;
  box.querySelector('.adv-nick').textContent = `« ${I.nick} »`;
  const path = ADVISOR_PATH[id];
  box.querySelector('.adv-goal-pill').replaceChildren(h('span', pathIcon(path)), h('span', 'Objectif :'), h('b', pathName(path)));
  box.querySelector('.adv-line-title').textContent = line.title || '';
  box.hidden = false;
  place(app);
  drawStep(app);
}
function drawStep(app) {
  clearTimeout(timer);
  if (!cur || !box) return;
  const f = cur.tl[cur.i], done = cur.i >= cur.tl.length - 1;
  paint(box.querySelector('.adv-face'), cur.id, done ? { mouth: TALK[cur.id].rest } : f.st);
  box.querySelector('.adv-text').textContent = done ? cur.text : cur.text.slice(0, f.chars);
  box.querySelector('.adv-next').textContent = done ? '▼' : '';
  box.classList.toggle('done', done);
  if (done) { closeAt = performance.now() + 5000 + cur.text.length * 45; return; } // le temps de lire
  cur.i++;
  timer = setTimeout(() => drawStep(app), FRAME_MS);
}
// En bas de la carte, entre la colonne de gauche (opportunités, classement) et le panneau ouvert (ou le rail) ; plus
// petite (portrait ×2) quand la place manque.
function place(app) {
  if (!box || box.hidden) return;
  const { w: W } = viewport();
  let left = 12, right = W - 12;
  for (const sel of ['.opps', '#standings']) {
    const el = document.querySelector(sel);
    if (el && !el.hidden && getComputedStyle(el).display !== 'none') { const r = localRect(el); if (r.width > 0) left = Math.max(left, r.right + 14); } // (fixe : pas d'offsetParent)
  }
  const panel = document.querySelector('#panel'), rail = document.querySelector('.rail');
  if (panel && !panel.hidden) right = Math.min(right, localRect(panel).left - 14);
  else if (rail) right = Math.min(right, localRect(rail).left - 14);
  const room = Math.max(320, right - left);
  const compact = room < 700;
  box.classList.toggle('compact', compact);
  const face = box.querySelector('.adv-face'), px = sideFor(compact ? 176 : 264);
  face.style.width = `${px}px`; face.style.height = `${px}px`;
  const w = Math.min(compact ? 600 : 760, room);
  box.style.width = `${w}px`;
  box.style.left = `${Math.round(left + (room - w) / 2)}px`;
}

// ---------- Fenêtre « Quelle victoire visez-vous ? » (choix du conseiller) ----------
let picking = false;
function pickCard(app, id, change, close) {
  const I = ADVISOR_INFO[id], path = ADVISOR_PATH[id], c = app.company();
  const off = path !== 'riche' && app.state.settings.victories?.[path] === false;
  const mine = c.advisor.id === id;
  // La victoire d'abord (choix du propriétaire, 2026-12-07) : bandeau à sa couleur, médaille, règle en une ligne ;
  // le conseiller vient dessous, comme le guide de ce chemin.
  return h('div.adv-card', { class: [mine ? 'current' : '', off ? 'off' : ''].filter(Boolean).join(' '), style: pathVars(path) }, [
    h('div.adv-card-goal', [medal(path, 64), h('div.adv-card-gname', pathName(path)), h('p.adv-card-rule', pathRule(path))]),
    h('div.adv-card-by', 'Votre guide'),
    advisorPortrait(id, 144),
    h('div.adv-card-name', { 'data-no-tr': '' }, I.name),
    h('div.adv-card-nick', `« ${I.nick} »`),
    h('p.adv-card-line', `« ${I.line} »`),
    off ? h('p.adv-card-off', 'Victoire désactivée dans cette partie')
      : h('button.btn', { type: 'button', class: mine ? 'primary' : '', disabled: change && !mine && !canChange(app.state, c) ? true : null, onclick: () => close(id) }, mine ? 'Garder ce cap' : 'Viser cette victoire'),
  ]);
}
export async function pickAdvisor(app, { change = false } = {}) {
  if (picking) return;
  picking = true;
  const c = app.company(), cid = c.id;
  try {
    const id = await dialog({
      title: 'Quelle victoire visez-vous ?', wide: true, cls: 'adv-pick',
      body: (close) => h('div', [
        h('p.adv-pick-sub', change ? 'Chaque conseiller vous guide vers une seule victoire. Les autres restent ouvertes. Changement libre une fois par mois.'
          : 'Premier contrat livré. Il y a cinq façons de gagner la partie : choisissez celle que vous visez, son conseiller vous y guide. Les autres restent ouvertes, et vous pourrez changer de cap une fois par mois.'),
        h('div.adv-pick-row', ADVISOR_IDS.map((id) => pickCard(app, id, change, close))),
        h('p.adv-pick-foot', 'Le conseiller guide, il ne joue pas à votre place : aucun bonus. Toutes les victoires restent possibles.'),
      ]),
      buttons: [],
    });
    const co = app.state.companies[cid];
    if (!co?.advisor) return;
    const was = co.advisor.id, first = !co.advisor.picked;
    const r = chooseAdvisor(app.state, cid, id || was); // fermée sans choisir : on garde le conseiller du moment
    if (r.ok && (r.fresh || first)) advisorSay(app, { company: cid, advisor: co.advisor.id, text: ADVISOR_INFO[co.advisor.id].greet });
    app.refresh();
  } finally { picking = false; }
}

// ---------- À chaque image ----------
// La file des paroles (après les fenêtres et les scènes), la place de la boîte, la fenêtre de choix après le premier
// contrat encaissé.
export function advisorTick(app) {
  if (app.mode !== 'game') { if (box && !box.hidden) hideBox(); return; }
  const c = app.company();
  if (cur && c?.advisor && cur.company != null && cur.company !== c.id) hideBox();
  if (blocked(app)) { if (cur) closeAt += 16; return; } // une fenêtre passe devant : la boîte attend derrière
  if (cur) {
    place(app);
    if (box.classList.contains('done') && !hover && performance.now() > closeAt) hideBox();
  } else if (queue.length) start(app, queue.shift());
  const A = c?.advisor;
  if (A && !A.picked && !picking && c.delivered > 0 && (!app.state.payments.some((p) => p.company === c.id) || c.delivered >= 3)) pickAdvisor(app);
}

// ---------- Bouton du rail ----------
export function updateAdvisorRail(app) {
  const b = document.querySelector('.rail [data-panel="advisor"]'), A = app.company()?.advisor;
  if (!b) return;
  b.hidden = !A;
  if (!A) return;
  const icon = b.querySelector('.rail-advisor');
  if (icon.dataset.id !== A.id) {
    icon.dataset.id = A.id; icon.innerHTML = advisorIcon(A.id, 32);
    const path = ADVISOR_PATH[A.id];
    b.querySelector('.rail-goal')?.remove();
    b.append(h('span.rail-goal', { 'aria-hidden': 'true', style: { '--c': pathLine(path) } }, pathIcon(path)));
  }
  b.querySelector('.rail-dot').hidden = !A.unread;
  const name = ADVISOR_INFO[A.id].name;
  const label = A.id === 'grace' ? `Votre conseillère : ${name}` : `Votre conseiller : ${name}`;
  if (b.dataset.label !== label) { b.dataset.label = label; b.title = label; }
}

// ---------- La carte du conseiller (panneau « Conseil ») ----------
const heroes = new Map(); // un portrait par conseiller, gardé d'un rafraîchissement à l'autre
export function advisorPanel(app) {
  const { state } = app, c = app.company(), A = c.advisor;
  if (!A) return { title: 'Conseil', body: h('p.muted', 'Pas de conseiller pour cette compagnie.') };
  A.unread = false; // ouvrir la carte, c'est la lire
  const I = ADVISOR_INFO[A.id], path = ADVISOR_PATH[A.id], goal = advisorGoal(state, c);
  const hero = heroes.get(A.id) || heroes.set(A.id, advisorPortrait(A.id, 176, 'adv-hero-face')).get(A.id);
  const last = A.log[A.log.length - 1];
  const replay = last ? () => advisorSay(app, { company: c.id, advisor: A.id, title: last.title, text: last.text }) : null;
  const steps = advisorSteps(state, c), done = steps.filter((s) => s.done).length, next = steps.filter((s) => !s.done).slice(0, 4);
  const tip = monthTip(state, c);
  const block = path === 'riche' ? rivalsToBlock(state, c) : [];
  const off = goal.path !== 'riche' && !goal.on;
  return {
    title: I.name, subtitle: `« ${I.nick} »`, color: pathLine(path), nameSub: false,
    icon: h('span.vic-panel-icon', { class: path === 'reputation' ? 'star' : '' }, pathIcon(path)),
    body: h('div.adv-panel', { style: pathVars(path) }, [
      h('div.adv-hero', [
        h('button.adv-hero-btn', { type: 'button', title: replay ? 'Réécouter sa dernière parole' : I.role, onclick: replay || (() => advisorSay(app, { company: c.id, advisor: A.id, text: I.greet })) }, [hero]),
        h('div.adv-hero-side', [
          h('div.adv-objective', [medal(path, 56, goal.path === 'riche' || off ? 0 : goal.frac), h('div', [h('div.adv-obj-k', 'Votre objectif'), h('div.adv-obj-name', pathName(path))]),
            goal.path === 'riche' ? h('span.adv-goal-val', `${goal.rank} / ${goal.of} au classement`) : h('span.adv-goal-val', off ? 'désactivée' : pctOf(goal.frac))]),
          h('p.adv-obj-rule', [h('b', 'Pour gagner :'), ' ', h('span', pathFull(path))]),
          h('p.adv-quote', `« ${I.line} »`),
        ]),
      ]),
      !A.picked ? h('p.adv-note', 'Votre conseiller par défaut. Après votre premier contrat encaissé, vous choisirez qui vous conseille.') : null,
      off ? h('p.adv-note', 'Cette victoire est désactivée dans cette partie : changez de conseiller.') : null,
      h('h4.adv-h', 'Les caps'),
      h('div.adv-steps', [
        h('div.adv-step', { class: done ? 'done' : 'none' }, [done ? '✓ ' : null, `${done} / ${steps.length} caps franchis`]),
        ...next.map((s, i) => h('div.adv-step', { class: i === 0 ? 'next' : '' }, [h('span.adv-ring', '○'), ' ', h('span', s.label)])),
        next.length ? null : h('div.adv-step', 'Tous les caps sont franchis.'),
      ]),
      h('h4.adv-h', 'Ce mois-ci'),
      tip ? h('p.adv-tip', tip.text) : h('p.adv-tip.quiet', 'Rien à signaler ce mois-ci.'),
      block.length ? h('h4.adv-h', 'À freiner') : null,
      ...block.map((b) => h('div.adv-block', [h('div', [h('b', b.rival.name), ' · ', h('span', VICTORY_INFO[b.kind].name), ' ', h('span.adv-goal-val', pctOf(b.frac))]), h('div.small', BLOCK_HOW[b.kind])])),
      h('h4.adv-h', 'À viser'),
      h('ul.adv-aims', I.aims().map((a) => h('li', a))),
      A.log.length ? fold('conseiller-carnet', `Conseils passés (${A.log.length})`, h('div.adv-log', A.log.slice().reverse().map((l) => h('div.adv-log-row', [h('span.adv-log-date', formatDate(l.t, true)), h('b', l.title || ADVISOR_INFO[l.id]?.name || ''), h('p', l.text)])))) : null,
      h('div.adv-change', [
        h('span.small.muted', !A.picked || canChange(state, c) ? 'Changement libre : maintenant' : `Changement libre : ${formatDate(nextChange(c))}`),
        h('button.btn.small', { type: 'button', disabled: A.picked && !canChange(state, c) ? true : null, onclick: () => pickAdvisor(app, { change: A.picked }) }, A.picked ? 'Changer de conseiller' : 'Choisir maintenant'),
      ]),
    ]),
  };
}

// ---------- Visite guidée : Max se présente pendant le premier contrat ----------
export function guideAdvisor() {
  return h('div.guide-advisor', [advisorPortrait('max', 56), h('p', [h('b', { 'data-no-tr': '' }, ADVISOR_INFO.max.name), h('span', ', votre conseiller'), h('br'),
    h('span', '« Un navire à quai ne rapporte rien. Trouvons-lui un contrat. »')])]);
}

// Paroles de la partie qui vient de se charger : rien ne reste de la précédente.
export function resetAdvisors() { queue = []; hideBox(); }
