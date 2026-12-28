// Conseillers (choix du propriétaire, 2026-12-07) : portraits parlants, à la manière des instructeurs des vieux jeux
// 16 bits (la bouche, les clignements et un geste suivent le texte qui s'écrit). Le bouton « Conseil » du rail ouvre
// la carte du conseiller ; la boîte qui parle surgit à gauche, par-dessus la colonne des opportunités (choix du
// propriétaire, 2026-12-12 : « pas derrière les navires »), avec deux notes qui montent, sans arrêter le temps, sans couvrir
// le panneau ni le classement, et passe derrière les fenêtres et les scènes. La fenêtre « Qui vous
// conseille ? » s'ouvre après le premier contrat encaissé. Les règles (la route, les paroles, le conseil du mois, le
// changement) : sim/advisors.js. Les dirigeants de l'ordinateur y parlent aussi (sim/leadersay.js) : leur portrait animé
// lui aussi, leur nom, leur compagnie à la place de l'objectif.
import { drawFace, fitFace, portraitImage } from './portraits.js';
import { leaderPortrait } from './leaders.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { h, dialog, fold } from './dom.js';
import { localRect, viewport } from './scale.js';
import { animationsOn } from './motion.js';
import { getLang, tr, frenchGrammar, registerNames } from '../i18n.js';
import { formatDate } from '../sim/util.js';
import { pct } from '../sim/format.js';
import { VICTORY, VICTORY_INFO, roadPct } from '../sim/victory.js';
import { STUNTS } from '../sim/stunts.js';
import { TAKEOVER } from '../sim/takeover.js';
import { RECORD_IDS, doublesNote } from '../sim/honours.js';
import { COURSE_WORDS } from '../sim/course.js';
import { threatTo } from '../sim/closeness.js';
import { blockBites, sparePays, MOVE_OF, RES } from '../sim/warroom.js';
import { shipsOf } from '../sim/core.js';
import { gangHere } from '../sim/gangstars.js';
import { PORTS } from '../data/ports.js';
import { boatShowDialog } from './boatshow.js';
import { calmOpen } from './calm.js';
import { filmOn } from './smallfilm.js';
import { firstGame, isOpen } from './firstgame.js';
import { ADVISOR_IDS, ADVISOR_PATH, chooseAdvisor, canChange, nextChange, advisorGoal, rivalsToBlock, monthTip, blockHow, advisorRoute, stageTitle, leadWhy } from '../sim/advisors.js';

// ---------- Qui ils sont ----------
const months = (days) => Math.round(days / 365 * 12);
// Couleurs, textures et liserés des chemins (choix du propriétaire, 2026-12-07) : dans style.css, posés par data-vic
// (marbre liseré or, vagues liseré jaune, ombres liseré argent, liasses liseré brun, toile liseré fer noir). Ici,
// seulement le filet de l'en-tête du panneau (= --vic-line).
const PATH_LINE = { riche: '#2c7a4b', domination: '#b8392f', reputation: '#c9921f', legend: '#2459b3', shadow: '#5b3a8c' };
export const ADVISOR_INFO = {
  // Max Mako, le courtier des années 80 : « Seul maître à bord » depuis le 2026-12-21 (choix du propriétaire : « la
  // domination, c'est surtout racheter et les actionnaires »), « Le plus riche » avant.
  max: {
    name: 'Max Mako', first: 'Max', nick: 'le Requin',
    line: 'Tout s\'achète, capitaine. Surtout un concurrent.',
  },
  // Petruța Marinescu, capitaine du port de Constanța (choix du propriétaire 2026-12-15, elle remplace le prince Zafir) :
  // une quarantaine d'années, roumaine, a travaillé sur tous les continents ; peu de mots, des silences, rarement
  // positive, toujours juste. « DG » vient de « Degetul » (le doigt qui fait bouger tout le port) ; « Bine » est son plus
  // grand compliment. Conseillère générale depuis le 2026-12-21 (« elle en sait plus sur tout ») : « Le plus riche », la
  // conseillère par défaut, et la première partie guidée (ui/guide.js).
  petruta: {
    name: 'Petruța Marinescu', first: 'Petruța', nick: 'DG',
    line: 'Le port voit tout. Les comptes aussi.',
  },
  grace: {
    // Membre du conseil maritime (choix du propriétaire 2026-12-09) ; un seul « Conseil » dans son surnom (le rail et la
    // fenêtre du conseil portent déjà le mot).
    name: 'Grace Hautecœur', first: 'Grace', nick: 'la Grande Dame du Conseil',
    line: 'On ne gagne pas seulement en étant efficace.',
  },
  leo: {
    name: 'Leo Kwan', first: 'Leo', nick: 'le Blouson',
    // Leo parle toujours de lui (choix du propriétaire, 2026-12-07).
    line: 'Un record, c\'est une histoire. Cinq, c\'est ma légende.',
  },
  viktor: {
    name: 'Viktor Grom', first: 'Viktor', nick: 'l\'Iceberg',
    line: 'Embargo ? S\'il coule, il coule.',
  },
};
// Noms propres intraduisibles, même dans une phrase (« Votre conseillère : Grace Hautecœur »).
registerNames(Object.values(ADVISOR_INFO).flatMap((i) => [i.name, i.first]));
export const pathName = (path) => (path === 'riche' ? 'Le plus riche' : VICTORY_INFO[path].name);
const pathIcon = (path) => (path === 'riche' ? '💰' : VICTORY_INFO[path].icon);
// La règle de la victoire en une ligne (carte de choix) et en entier (carte du conseiller) ; les nombres viennent de VICTORY.
// Une partie sans limite de temps (`endless`) : la fortune seule ne la gagne pas, le conseiller le dit.
const pathRule = (path, endless) => ({
  riche: endless ? 'Partie sans limite de temps : la fortune ne la gagne pas, elle vous met en tête du classement.' : 'Si personne n\'a gagné à la date limite, la plus grosse fortune l\'emporte.',
  domination: `Racheter ou briser tous vos concurrents, dès le niveau ${TAKEOVER.minLevel + 1}.`,
  reputation: `Réputation 100, ${VICTORY.repDeeds} hauts faits et le niveau ${VICTORY.repLevel + 1}, tenue ${months(VICTORY.repHoldDays)} mois, le cap moral à ${VICTORY.repOrder} ou plus.`,
  legend: `${VICTORY.legendRecords} des ${RECORD_IDS.length} records en même temps, gardés ${months(VICTORY.legendHoldDays)} mois, et ${STUNTS.drawn} exploits à réussir. ${doublesNote()}`,
  shadow: `Sur la liste noire, ✮4 dans les quatre pays sous embargo, puis le cap moral à ${VICTORY.shadowOrder}, tenu ${months(VICTORY.shadowHoldDays)} mois.`,
}[path]);
// Première partie (choix du propriétaire, 2026-12-22) : le but en une phrase, sans chiffre ; la règle entière est sur la médaille.
const pathPlain = (path, endless) => ({
  riche: endless ? 'Faire la plus grosse fortune de toutes.' : 'Faire la plus grosse fortune avant la fin.',
  domination: 'Racheter ou ruiner tous vos concurrents, un par un.',
  reputation: 'Devenir la compagnie que tous les ports admirent.',
  legend: 'Battre des records que personne d\'autre ne tient.',
  shadow: 'Travailler avec les gangs et régner dans l\'ombre.',
}[path]);
const RICHE_ENDLESS = 'Cette partie n\'a pas de limite de temps : la fortune ne la gagne pas, elle vous met en tête du classement. Petruța vous aide à grossir, et à freiner celui qui s\'approche d\'une victoire. Pour gagner la partie, choisissez un autre objectif.';
const pathFull = (path, endless) => (path === 'riche' ? endless ? RICHE_ENDLESS : 'Si personne ne remporte une victoire avant la date limite, la compagnie qui vaut le plus gagne la partie. Petruța vous aide à grossir, et à freiner celui qui s\'approche d\'une victoire.' : VICTORY_INFO[path].text);
// La médaille de la victoire, comme sur le panneau de commande (ici, un anneau suit la progression).
const medal = (path, size, frac = 1) => h('span.adv-medal', { 'data-vic': path, style: { '--p': `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}`, '--s': `${size}px` } }, [h('span.adv-medal-icon', pathIcon(path))]);

// ---------- Portrait (ui/portraits.js) ----------
// Les bouches de chacun : au repos, sur une voyelle (à tour de rôle), sur une consonne puis entre deux mots, sur la ponctuation.
// blink : l'image du premier clignement, puis toutes les combien (28 images = 2,2 s).
const TALK = { rest: 'rest', open: ['open', 'half', 'oh'], half: ['half', 'close'], close: 'close', blink: [3, 28] };
const MOUTHS = {
  max: { ...TALK, half: ['half', 'rest'] },
  // Petruța, visage de joueuse de poker (demande du propriétaire, 2026-12-22) : bouche tenue fermée sur ses silences « … »
  // (`silence` images) sans quitter des yeux, un clignement deux fois plus rare que les autres, un coin de bouche sur « Bine ».
  petruta: { ...TALK, silence: 10, blink: [33, 60], praise: /Bine[.!]\s?$/, praiseMouth: 'bine' },
  viktor: { ...TALK, open: ['open', 'half'] },
};
const paint = (cv, id, st) => drawFace(cv, (side) => portraitImage(id, st, side));
// Le portrait au repos, à peu près `want` pixels de l'interface de côté.
export function advisorPortrait(id, want = 176, cls = '') {
  const cv = h('canvas.adv-face', { class: cls || null, 'aria-hidden': 'true' });
  fitFace(cv, want);
  paint(cv, id);
  return cv;
}

// Ce qui bouge pendant la parole : la bouche suit les lettres (voyelle ouverte, consonne mi-close, ponctuation fermée
// et tenue ; « … » tenu `silence` images), un clignement de temps en temps, un geste propre à chacun selon
// l'avancement (0..1).
const VOW = /[aeiouyàâéèêëîïôûùœAEIOUYÉÈ]/;
function gesture(id, i, prog) {
  const st = {};
  if (id === 'max') { if (prog > 0.05 && prog < 0.2) st.gy = -1; if (prog > 0.55 && prog < 0.75) { st.lift = 1; st.gy = i % 4 < 2 ? -1 : 0; } }
  if (id === 'petruta') { if (prog > 0.62 && prog < 0.7) st.dy = 1; }
  if (id === 'grace') { if (prog > 0.1 && prog < 0.3) st.lift = 1; if (prog > 0.5 && prog < 0.58) st.dy = 1; }
  if (id === 'leo') { if ((prog > 0.08 && prog < 0.32) || (prog > 0.62 && prog < 0.78)) st.lift = 1; if (prog > 0.3 && prog < 0.36) st.dy = 1; }
  if (id === 'viktor') { if (prog > 0.18 && prog < 0.24) st.dy = 1; if (prog > 0.6 && prog < 0.74) st.blink = 'half'; }
  if (id === 'lucia') { if (prog > 0.15 && prog < 0.32) st.lift = 1; if (prog > 0.3 && prog < 0.5) st.gy = i % 6 < 3 ? -1 : 0; if (prog > 0.55 && prog < 0.63) st.dy = 1; if (prog > 0.75 && prog < 0.9) st.gy = i % 6 < 3 ? -1 : 0; }
  if (id === 'hector') { if (prog > 0.3 && prog < 0.38) st.dy = 1; if (prog > 0.6 && prog < 0.8) st.lift = 1; }
  if (id === 'akinyi') { if (prog > 0.08 && prog < 0.16) st.dy = 1; if (prog > 0.45 && prog < 0.65) st.lift = 1; }
  if (id === 'zafir') { if (prog > 0.1 && prog < 0.28) st.lift = 1; if (prog > 0.5 && prog < 0.7) st.gy = i % 6 < 3 ? -1 : 0; if (prog > 0.8 && prog < 0.86) st.dy = 1; }
  if (id === 'augustin') { if (prog > 0.06 && prog < 0.26) st.lift = 1; if (prog > 0.48 && prog < 0.56) st.dy = 1; if (prog > 0.72 && prog < 0.88) st.lift = 1; }
  return st;
}
// La parole image par image (FRAME_MS chacune) : combien de lettres sont écrites, dans quel état est le portrait. Le courtier
// parle de la même façon (ui/broker.js).
// lead : les images avant le premier mot.
export function timeline(id, text, lead = 4) {
  const T = MOUTHS[id] || TALK, out = [];
  let n = 0, hold = 0, k = 0, shut = T.close;
  for (let i = 0; i < lead; i++) out.push({ chars: 0, mouth: T.rest });
  while (n < text.length) {
    if (hold > 0) { hold--; out.push({ chars: n, mouth: shut }); continue; }
    const from = n;
    n = Math.min(text.length, n + (/[\uD800-\uDBFF]/.test(text[n + 1]) ? 3 : 2)); // jamais un emoji coupé en deux
    const chunk = text.slice(from, n), last = chunk[chunk.length - 1];
    shut = T.close;
    let mouth;
    if (T.praise?.test(text.slice(0, n))) { shut = T.praiseMouth; mouth = shut; hold = 6; }
    else if (chunk.includes('…')) { mouth = T.close; hold = T.silence || 4; }
    else if (/[.,!?:;]/.test(last)) { mouth = T.close; hold = /[,:]/.test(last) ? 2 : 4; }
    else if (last === ' ') mouth = T.half[1] || T.close;
    else if (VOW.test(last)) mouth = T.open[k++ % T.open.length];
    else mouth = T.half[0];
    out.push({ chars: n, mouth });
  }
  return out.map((f, i) => {
    const st = { mouth: f.mouth, ...gesture(id, i, f.chars / text.length) };
    const [first, every] = T.blink, b = (i - first) % every; // les trois images du clignement
    if (b >= 0 && b <= 2) st.blink = b === 1 ? 'closed' : 'half';
    return { chars: f.chars, st };
  });
}
export const FRAME_MS = 80;
// La première lettre d'un mot qui commence entre deux images (de `from` à `to`), pour le télégraphe (ui/audio.js), ou null.
const letterAt = (text, from, to) => { for (let i = from; i < to; i++) if (/\p{L}/u.test(text[i]) && !/[\p{L}'’]/u.test(text[i - 1] || ' ')) return text[i]; return null; };

// ---------- « Montrez-moi » ----------
// L'écran dont parle la parole (choix du propriétaire, 2026-12-22 : « ils doivent vous tenir la main »). sim/advisors.js
// donne la clé (`go`) : un écran, ou « mot:id » pour un navire.
const SCREENS = {
  broker: ['broker', null, 'occasion'],
  results: ['office', null, 'resultats'], finance: ['office', null, 'finances'], pact: ['office', null, 'actionnaires'], war: ['office', null, 'concurrents'],
  rank: ['victory', 'domination', 'classement'], deeds: ['victory', 'reputation', 'hauts-faits'], records: ['victory', 'legend', 'records'], stunts: ['victory', 'legend', 'course'],
  misdeeds: ['victory', 'shadow', 'mefaits'], gangs: ['victory', 'shadow', 'course'], shadow: ['victory', 'shadow', 'course'],
};
const SHIP_TABS = { yard: 'chantier', load: 'contrats', ship: null };
const QUAY_TABS = { sail: 'depart', parcels: 'discret' }; // à quai, sinon Contrats (les colis aussi, quand le port n'en offre pas)
// Le navire où regarder les contrats ou la destination : à quai d'abord, cales vides d'abord, sinon le prochain à arriver ;
// pour les colis et les gangs, dans un port louche d'abord.
function shipFor(app, go) {
  const score = (s) => (s.status === 'port' ? 4 : 0) + ((go === 'parcels' || go === 'gangship') && s.status === 'port' && gangHere(app.state, s.port) ? 8 : 0) + (!s.cargo && !s.dark ? 2 : 0) + (s.id === app.ui.selectedShip ? 1 : 0) - (s.status === 'sea' ? Math.max(0, s.voyage.eta - app.state.t) / 1e5 : 0);
  return shipsOf(app.state, app.ui.activeCompany).sort((a, b) => score(b) - score(a))[0] || null;
}
export function showMe(app, go) {
  const [word, id] = go.split(':');
  if (word === 'show') { if (!boatShowDialog(app)) app.open(...SCREENS.deeds); return; }
  if (word === 'tenders') { if (!app.showOpp('tender')) app.open(...SCREENS.records); return; } // aucun appel d'offres à votre portée : le record
  if (word === 'port') { app.open('port', id); app.map.centerOn(PORTS[id].lon, PORTS[id].lat, Math.max(app.map.view.scale, 4)); return; } // l'aide d'urgence part de là (comme ui/opps.js)
  if (SCREENS[word]) { app.open(...SCREENS[word]); return; }
  const ship = id ? shipsOf(app.state, app.ui.activeCompany).find((s) => s.id === +id) : shipFor(app, word);
  if (!ship) { app.open(...SCREENS.broker); return; } // plus de navire (vendu, perdu) : le courtier
  app.open('ship', ship.id, id ? SHIP_TABS[word] : ship.status === 'port' ? (QUAY_TABS[word] ?? 'contrats') : null);
  app.focusShip(ship.id);
}

// ---------- La boîte qui parle ----------
let box = null, queue = [], cur = null, timer = 0, closeAt = 0, hover = false, hiddenAt = -1e9;
// Le conseiller qui surgit sonne ; une parole qui suit la précédente (boîte fermée depuis moins que ça) ne ressonne pas.
const POP_QUIET_MS = 1500, GREET_FRAMES = 10; // les deux notes, puis une demi-seconde, avant le premier mot (images)
const greets = () => performance.now() - hiddenAt > POP_QUIET_MS;
const leadIn = () => (greets() ? GREET_FRAMES : 4);
const shownText = (s) => (getLang() === 'fr' ? frenchGrammar(s) : tr(s)); // écrite lettre à lettre : traduite d'avance
const blocked = (app) => calmOpen() || !!document.querySelector('.dialog-wrap, .scene-wrap') || !!app.sceneQueue?.length || app.mode !== 'game';

// Une parole du conseiller (note de la simulation, choix d'un conseiller, « Réécouter ») ou d'un dirigeant de l'ordinateur
// (line.leader, note 'leader' de sim/leadersay.js).
export function advisorSay(app, line) {
  if (line.company != null && line.company !== app.ui.activeCompany) return; // une autre compagnie : sa carte garde le point vert
  queue = queue.filter((q) => q.text !== line.text);
  queue.push(line);
  if (queue.length > 4) queue.splice(0, queue.length - 4);
}
function buildBox(app) {
  box = h('div.adv-box', { role: 'status', 'aria-live': 'polite', hidden: true, onclick: () => skip(app),
    onpointerenter: () => { hover = true; }, onpointerleave: () => { hover = false; } }, [
    h('canvas.adv-face', { 'aria-hidden': 'true' }),
    h('div.adv-talk', [
      h('div.adv-name', { 'data-no-tr': '' }),
      h('div.adv-nick'),
      h('div.adv-goal-pill'),
      h('div.adv-line-title'),
      h('p.adv-text', { 'data-no-tr': '' }),
      h('button.btn.small.adv-show', { type: 'button', hidden: true, onclick: (e) => { e.stopPropagation(); const go = cur?.go; hideBox(); if (go) showMe(app, go); } }, 'Montrez-moi'),
      h('span.adv-next', { 'aria-hidden': 'true' }),
    ]),
    h('button.adv-close.icon-btn.shut', { type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: (e) => { e.stopPropagation(); hideBox(); } }, '✕'),
  ]);
  document.body.append(box);
}
function hideBox() {
  clearTimeout(timer);
  if (cur) hiddenAt = performance.now();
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
  if (line.leader) return startLeader(app, line);
  const id = line.advisor || app.company()?.advisor?.id || 'petruta', I = ADVISOR_INFO[id];
  const text = shownText(line.text);
  cur = { id, company: line.company ?? null, go: line.go || null, text, tl: timeline(id, text, leadIn()), i: animationsOn() ? 0 : Infinity };
  cur.i = Math.min(cur.i, cur.tl.length - 1);
  box.classList.remove('leader');
  box.querySelector('.adv-show').hidden = !cur.go;
  box.dataset.vic = ADVISOR_PATH[id];
  box.querySelector('.adv-name').textContent = I.name;
  box.querySelector('.adv-nick').textContent = `« ${I.nick} »`;
  const path = ADVISOR_PATH[id];
  box.querySelector('.adv-goal-pill').replaceChildren(h('span', pathIcon(path)), h('span', 'Objectif :'), h('b', pathName(path)));
  // le titre et l'avancement en deux nœuds de texte (chacun se traduit seul)
  box.querySelector('.adv-line-title').replaceChildren(...(line.title ? [h('span', line.title)] : []), ...(line.prog ? [' · ', h('span', line.prog)] : []));
  box.hidden = false;
  place(app);
  pop(app);
}
// Il surgit de la gauche, avec ses deux notes (pas quand une parole enchaîne sur la précédente).
function pop(app) {
  if (greets()) {
    app.audio.play('advisor');
    box.classList.remove('pop');
    if (animationsOn()) { void box.offsetWidth; box.classList.add('pop'); }
  }
  drawStep(app);
}
// Un dirigeant de l'ordinateur : il parle comme un conseiller, sa compagnie à la place de l'objectif, aux couleurs du chemin
// qu'il vise.
function startLeader(app, line) {
  const L = LEADER_ROSTER[line.leader], text = shownText(line.text);
  cur = { leader: line.leader, company: line.company ?? null, text, tl: timeline(line.leader, text, leadIn()), i: animationsOn() ? 0 : Infinity };
  cur.i = Math.min(cur.i, cur.tl.length - 1);
  box.classList.add('leader');
  box.querySelector('.adv-show').hidden = true;
  if (line.path && line.path !== 'riche') box.dataset.vic = line.path; else delete box.dataset.vic;
  box.querySelector('.adv-name').textContent = L.name;
  box.querySelector('.adv-nick').textContent = `« ${L.nick} »`;
  box.querySelector('.adv-goal-pill').replaceChildren(h('b', { 'data-no-tr': '' }, app.state.companies[line.by]?.name || L.company));
  box.querySelector('.adv-line-title').replaceChildren();
  box.hidden = false;
  place(app);
  pop(app);
}
function drawStep(app) {
  clearTimeout(timer);
  if (!cur || !box) return;
  const f = cur.tl[cur.i], done = cur.i >= cur.tl.length - 1;
  if (!done && blocked(app)) { timer = setTimeout(() => drawStep(app), FRAME_MS); return; } // une fenêtre passe devant : il se tait
  paint(box.querySelector('.adv-face'), cur.leader || cur.id, done ? {} : f.st);
  box.querySelector('.adv-text').textContent = done ? cur.text : cur.text.slice(0, f.chars);
  const letter = done ? null : letterAt(cur.text, cur.tl[cur.i - 1]?.chars || 0, f.chars);
  if (letter) app.audio.play('telegraph', letter);
  box.querySelector('.adv-next').textContent = done ? '▼' : '';
  box.classList.toggle('done', done);
  if (done) { closeAt = performance.now() + 5000 + cur.text.length * 45; return; } // le temps de lire
  cur.i++;
  timer = setTimeout(() => drawStep(app), FRAME_MS);
}
// À gauche, par-dessus la colonne des opportunités (choix du propriétaire, 2026-12-12) : la grande boîte, son bord
// gauche sur celui de la colonne, son haut sous le bouton « Opportunités (n) » (le compte reste lisible), jusqu'au
// panneau ouvert (ou au rail) ; plus petite (portrait ×2) quand la place manque. Sans opportunité, la colonne est
// cachée mais garde sa place (ui/opps.js pose top, bottom et width même alors).
function place(app) {
  if (!box || box.hidden) return;
  const { w: W, h: H } = viewport();
  const col = document.querySelector('.opps'), cs = col && getComputedStyle(col);
  const left = (cs && parseFloat(cs.left)) || 12;
  let top = (col && parseFloat(col.style.top)) || 70;
  const btn = col && !col.hidden && cs.display !== 'none' && col.querySelector('.opps-toggle');
  if (btn) { const r = localRect(btn); if (r.height > 0) top = r.bottom + 6; } // (fixe : pas d'offsetParent)
  const bottom = H - ((col && parseFloat(col.style.bottom)) || 46);
  let right = W - 12;
  const panel = document.querySelector('#panel'), rail = document.querySelector('.rail');
  if (panel && !panel.hidden) right = Math.min(right, localRect(panel).left - 14);
  else if (rail) right = Math.min(right, localRect(rail).left - 14);
  const room = Math.max(320, right - left);
  const compact = room < 700;
  box.classList.toggle('compact', compact);
  fitFace(box.querySelector('.adv-face'), compact ? 176 : 264);
  box.style.width = `${Math.min(compact ? 600 : 760, room)}px`;
  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
  box.style.maxHeight = `${Math.max(200, Math.round(bottom - top))}px`;
}

// ---------- Fenêtre « Quelle victoire visez-vous ? » (choix du conseiller) ----------
let picking = false;
function pickCard(app, id, change, close) {
  const I = ADVISOR_INFO[id], path = ADVISOR_PATH[id], c = app.company(), plain = !!firstGame(app);
  const off = path !== 'riche' && app.state.settings.victories?.[path] === false;
  const mine = c.advisor.id === id;
  // La victoire d'abord (choix du propriétaire, 2026-12-07) : bandeau texturé à sa couleur, médaille, règle en une ligne ;
  // le conseiller vient dessous, comme le guide de ce chemin.
  return h('div.adv-card', { class: [mine ? 'current' : '', off ? 'off' : ''].filter(Boolean).join(' '), 'data-vic': path }, [
    h('div.adv-card-goal', [medal(path, 64), h('div.adv-card-gname', pathName(path)), h('p.adv-card-rule', (plain ? pathPlain : pathRule)(path, !app.state.settings.duration))]),
    h('p.adv-card-first', [h('span', 'Premier pas :'), ' ', h('b', (({ at, stages }) => stages[at].goal)(advisorRoute(app.state, c, id)))]),
    plain ? null : h('div.adv-card-by', 'Votre guide'),
    advisorPortrait(id, 144),
    h('div.adv-card-name', { 'data-no-tr': '' }, I.name),
    ...(plain ? [] : [h('div.adv-card-nick', `« ${I.nick} »`), h('p.adv-card-line', `« ${I.line} »`)]),
    off ? h('p.adv-card-off', 'Victoire désactivée dans cette partie')
      : h('button.btn', { type: 'button', class: mine ? 'primary' : '', disabled: change && !mine && !canChange(app.state, c) ? true : null, onclick: () => close(id) }, plain ? 'C\'est ce que je veux' : mine ? 'Garder ce cap' : 'Viser cette victoire'),
  ]);
}
export async function pickAdvisor(app, { change = false } = {}) {
  if (picking) return;
  picking = true;
  const c = app.company(), cid = c.id, G = change ? null : firstGame(app);
  try {
    const id = await dialog({
      title: G ? 'Que voulez-vous devenir ?' : 'Quelle victoire visez-vous ?', wide: true, cls: G ? 'adv-pick plain' : 'adv-pick',
      body: (close) => h('div', [
        h('p.adv-pick-sub', G ? 'Choisissez un but : son conseiller vous y mène, une étape à la fois. Vous pourrez changer d\'avis.' : change ? 'Chaque conseiller vous guide vers une seule victoire. Les autres restent ouvertes. Changement libre une fois par mois.'
          : !app.state.settings.duration ? 'Premier contrat livré. Quatre buts gagnent la partie, le cinquième vous met en tête du classement : choisissez le vôtre, son conseiller vous y guide. Les autres restent ouverts, et vous pourrez changer de cap une fois par mois.'
          : 'Premier contrat livré. Il y a cinq façons de gagner la partie : choisissez celle que vous visez, son conseiller vous y guide. Les autres restent ouvertes, et vous pourrez changer de cap une fois par mois.'),
        h('div.adv-pick-row', ADVISOR_IDS.map((id) => pickCard(app, id, change, close))),
        G ? null : h('p.adv-pick-foot', 'Le conseiller guide, il ne joue pas à votre place : aucun bonus. Toutes les victoires restent possibles.'),
      ]),
      buttons: [],
    });
    const co = app.state.companies[cid];
    if (!co?.advisor) return;
    const was = co.advisor.id, first = !co.advisor.picked;
    const r = chooseAdvisor(app.state, cid, id || was); // fermée sans choisir : on garde le conseiller du moment
    if (G) G.medal = ADVISOR_PATH[co.advisor.id]; // seule sa médaille reste au rail pour commencer (ui/firstgame.js)
    if (r.ok && (r.fresh || first)) {
      // Une seule boîte (2026-12-22) : l'étape de la route où la compagnie commence (les étapes déjà faites sont passées).
      const R = advisorRoute(app.state, co);
      advisorSay(app, { company: cid, advisor: co.advisor.id, title: stageTitle(R), text: R.say, go: R.go });
    }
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
  } else if (queue.length && !app.audio.busy() && !filmOn()) start(app, queue.shift()); // un son, un petit film finissent d'abord (ui/audio.js, ui/smallfilm.js)
  const A = c?.advisor;
  if (A && !A.picked && !picking && isOpen(app, 'victory') && c.delivered > 0 && (!app.state.payments.some((p) => p.company === c.id) || c.delivered >= 3)) pickAdvisor(app);
}

// ---------- Bouton du rail ----------
export function updateAdvisorRail(app) {
  const b = document.querySelector('.rail [data-panel="advisor"]'), A = app.company()?.advisor;
  if (!b) return;
  b.hidden = !A;
  if (!A) return;
  if (b.dataset.id !== A.id) { // son visage : ui/railart.js
    b.dataset.id = A.id;
    const path = ADVISOR_PATH[A.id];
    b.querySelector('.rail-goal')?.remove();
    b.append(h('span.rail-goal', { 'aria-hidden': 'true', 'data-vic': path }, pathIcon(path)));
  }
  b.querySelector('.rail-dot').hidden = !A.unread;
  const name = ADVISOR_INFO[A.id].name;
  const label = A.id === 'grace' || A.id === 'petruta' ? `Votre conseillère : ${name}` : `Votre conseiller : ${name}`;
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
  fitFace(hero, 176); // gardé : le réglage « Portraits » ou la taille ont pu changer
  const last = A.log[A.log.length - 1];
  const route = advisorRoute(state, c);
  const replay = last ? () => advisorSay(app, { company: c.id, advisor: A.id, title: last.title, prog: last.prog, text: last.text, go: last.go })
    : () => advisorSay(app, { company: c.id, advisor: A.id, title: stageTitle(route), text: route.say, go: route.go });
  const tip = monthTip(state, c);
  const block = path === 'riche' ? rivalsToBlock(state, c) : [];
  const off = goal.path !== 'riche' && !goal.on;
  // Le cap (sim/course.js) : où en est la compagnie face aux autres sur ce chemin, en mots, du 18e mois.
  const course = A.course?.path === path ? A.course.word : null;
  // Qui mène (sim/closeness.js threatTo), et pourquoi : son portrait s'il est un dirigeant de l'ordinateur.
  const lead = threatTo(state, c);
  // De quoi payer le coup qui le freine sans gêner sa propre victoire (sim/warroom.js sparePays), quand ce coup sert déjà.
  const pay = lead && blockBites(state, lead.c, MOVE_OF[lead.kind]) ? sparePays(state, c, lead.c.id, MOVE_OF[lead.kind], path) : null;
  return {
    title: I.name, subtitle: `« ${I.nick} »`, color: PATH_LINE[path], nameSub: false,
    icon: h('span.vic-panel-icon', { class: path === 'reputation' ? 'star' : '' }, pathIcon(path)),
    body: h('div.adv-panel', { 'data-vic': path }, [
      h('div.adv-hero', [
        h('button.adv-hero-btn', { type: 'button', title: 'Réécouter sa dernière parole', onclick: replay }, [hero]),
        h('div.adv-hero-side', [
          h('div.adv-objective', [medal(path, 56, goal.path === 'riche' || off ? 0 : goal.frac), h('div', [h('div.adv-obj-k', 'Votre objectif'), h('div.adv-obj-name', pathName(path)),
            course ? h('span.adv-obj-course', { class: course, title: 'Votre place face aux autres compagnies sur ce chemin, relevée tous les trois mois.' }, COURSE_WORDS[course]) : null]),
            goal.path === 'riche' ? h('span.adv-goal-val', `${goal.rank} / ${goal.of} au classement`) : h('span.adv-goal-val', off ? 'désactivée' : pct(roadPct(goal.frac)))]),
          h('p.adv-obj-rule', [h('b', 'Pour gagner :'), ' ', h('span', pathFull(path, !state.settings.duration))]),
          h('p.adv-quote', I.line),
        ]),
      ]),
      A.picked ? null : h('p.adv-note', firstGame(app) ? 'Votre conseiller pour commencer. Vous choisirez votre but, et qui vous y mène, après le premier mois.' : 'Votre conseiller par défaut. Après votre premier contrat encaissé, vous choisirez qui vous conseille.'),
      off ? h('p.adv-note', 'Cette victoire est désactivée dans cette partie : changez de conseiller.') : null,
      // La route (2026-12-08) : toutes les étapes par leur nom ; celle en cours ouverte (objectif, comment ça marche,
      // avancement, « Montrez-moi ») ; les finies cochées ; une étape passée sans être finie (elle attend un
      // événement, ou la suite est plus pressée) garde « … » ; les suivantes, leur nom seulement.
      h('h4.adv-h', 'La route'),
      h('ol.adv-route', route.stages.map((s, i) => {
        const now = i === route.at, done = !now && s.ok, open = i < route.at && !s.ok;
        return h('li.adv-stage', { class: now ? 'now' : done ? 'done' : open ? 'open' : 'later' }, [
          h('div.adv-stage-head', [h('span.adv-stage-mark', { title: open ? 'En cours : cette étape se finira en chemin.' : null }, done ? '✓' : open ? '…' : String(i + 1)), h('b.adv-stage-name', s.name), now ? h('span.adv-stage-prog', route.prog) : null]),
          now ? h('div.adv-stage-card', [
            h('p.adv-stage-goal', [h('span', 'Objectif :'), ' ', h('b', s.goal)]),
            h('p.adv-stage-how', [h('span.adv-stage-k', 'Comment ça marche'), ' ', h('span', route.how)]),
            route.go ? h('button.btn.small.adv-show', { type: 'button', onclick: () => { hideBox(); showMe(app, route.go); } }, 'Montrez-moi') : null,
          ]) : null,
        ]);
      })),
      h('h4.adv-h', 'Ce mois-ci'),
      tip ? h('p.adv-tip', tip.text) : h('p.adv-tip.quiet', 'Rien à signaler ce mois-ci.'),
      lead ? h('h4.adv-h', 'En tête') : null,
      lead ? h('div.adv-lead', [lead.c.ai?.leader ? leaderPortrait(lead.c.ai.leader.id, 56) : h('span.adv-lead-dot', { style: { background: lead.c.color } }),
        h('div', [h('div', [h('b', { 'data-no-tr': '' }, lead.c.name), ' · ', h('span', VICTORY_INFO[lead.kind].name)]),
          h('div.small', leadWhy(state, lead).flatMap((s, i) => (i ? [' ', h('span', s)] : [h('span', s)]))),
          pay?.kinds.length ? h('div.small', [h('span', pay.route === 'under' ? 'Au QG stratégique, sous la table, payez avec ce que votre victoire ne demande pas :' : 'Au QG stratégique, payez avec ce que votre victoire ne demande pas :'), ' ',
            ...pay.kinds.flatMap((id, i) => (i ? [' · ', h('span', RES[id].name)] : [h('span', RES[id].name)]))]) : null])]) : null,
      block.length ? h('h4.adv-h', 'À freiner') : null,
      ...block.map((b) => h('div.adv-block', [h('div', [h('b', b.rival.name), ' · ', h('span', VICTORY_INFO[b.kind].name), ' ', h('span.adv-goal-val', pct(roadPct(b.frac)))]), h('div.small', blockHow(state, b.rival, b.kind))])),
      A.log.length ? fold('conseiller-carnet', `Conseils passés (${A.log.length})`, h('div.adv-log', A.log.slice().reverse().map((l) => h('div.adv-log-row', [h('span.adv-log-date', formatDate(l.t, true)), h('b', l.title || ADVISOR_INFO[l.id]?.name || ''), ...(l.prog ? [' · ', h('span', l.prog)] : []), h('p', l.text)])))) : null,
      h('div.adv-change', [
        h('span.small.muted', !A.picked || canChange(state, c) ? 'Changement libre : maintenant' : `Changement libre : ${formatDate(nextChange(c))}`),
        h('button.btn.small', { type: 'button', disabled: A.picked && !canChange(state, c) ? true : null, onclick: () => pickAdvisor(app, { change: A.picked }) }, A.picked ? 'Changer de conseiller' : 'Choisir maintenant'),
      ]),
    ]),
  };
}

// Le portrait et le prénom à gauche d'une carte crème (ui/calm.js) : Petruța pendant la première partie (ui/guide.js), puis
// le conseiller choisi ; la lettre du mois (ui/letter.js) porte le visage du conseiller du moment.
export const guideFace = (id = 'petruta', px = 112) => h('div.calm-face', [advisorPortrait(id, px), h('span', { 'data-no-tr': '' }, ADVISOR_INFO[id].first)]);
// Sur une carte (la première partie, ui/guide.js ; la lettre du mois, ui/letter.js), il parle comme dans sa boîte : la bouche
// suit les mots qui s'écrivent, après deux notes et au bruit d'un télégraphe (choix du propriétaire, 2026-12-24 : « the words write themselves,
// and we need a sound […] something video gamey from the 90s that is in the style of a telegraph »). Les boutons servent tout
// de suite, un clic sur la carte finit la phrase, et la même parole (key) ne se redit pas quand la carte revient après une
// fenêtre. ps : ses paragraphes, dits à la suite. Rend le temps de la parole en ms (0 : tout est déjà écrit).
let speech = null; // la parole en cours : { end() }
const told = new Set();
export function cardSays(app, id, card, ps, key) {
  speech?.end();
  if (told.has(key) || !ps.length) return 0;
  told.add(key);
  if (!animationsOn()) return 0;
  const face = card.querySelector('.calm-face .adv-face');
  let text = '';
  const parts = ps.map((p) => {
    const was = [...p.childNodes], words = was.map((n) => shownText(n.textContent)).join(''), on = h('span'), off = h('span.calm-unsaid', words);
    p.setAttribute('data-no-tr', '');
    p.replaceChildren(on, off); // ce qui n'est pas encore dit garde sa place : la carte ne grandit pas
    const from = text ? text.length + 1 : 0;
    text += (text ? ' ' : '') + words;
    return { p, was, words, on, off, from };
  });
  const tl = timeline(id, text, leadIn());
  let i = 0, clock = 0;
  const end = () => {
    clearTimeout(clock);
    card.removeEventListener('click', end);
    for (const { p, was } of parts) { p.removeAttribute('data-no-tr'); p.replaceChildren(...was); } // rendu à la traduction et aux noms cliquables
    paint(face, id);
    speech = null;
    hiddenAt = performance.now();
  };
  const step = () => {
    if (card.hidden || !face.isConnected || i >= tl.length) { end(); return; }
    const { chars, st } = tl[i], letter = letterAt(text, tl[i - 1]?.chars || 0, chars);
    paint(face, id, st);
    for (const { words, on, off, from } of parts) {
      const n = Math.max(0, Math.min(words.length, chars - from));
      if (on.textContent.length < n) { on.textContent = words.slice(0, n); off.textContent = words.slice(n); }
    }
    if (letter) app.audio.play('telegraph', letter);
    i++;
    clock = setTimeout(step, FRAME_MS);
  };
  if (greets()) app.audio.play('advisor');
  speech = { end };
  card.addEventListener('click', end);
  step();
  return tl.length * FRAME_MS;
}

// Paroles de la partie qui vient de se charger : rien ne reste de la précédente.
export function resetAdvisors() { queue = []; hideBox(); speech?.end(); told.clear(); }
