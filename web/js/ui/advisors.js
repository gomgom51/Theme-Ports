// Conseillers (choix du propriétaire, 2026-12-07) : portraits parlants, à la manière des instructeurs des vieux jeux
// 16 bits (la bouche, les clignements et un geste suivent le texte qui s'écrit). Le bouton « Conseil » du rail ouvre
// sa page (ui/advisorpage.js) ; la boîte qui parle surgit à gauche, par-dessus la colonne des opportunités (choix du
// propriétaire, 2026-12-12 : « pas derrière les navires »), avec deux notes qui montent, sans arrêter le temps, sans couvrir
// le panneau ni le classement, et passe derrière les fenêtres et les scènes. La fenêtre « Qui vous
// conseille ? » s'ouvre après le premier contrat encaissé. Les règles (la route, les paroles, le conseil du mois, le
// changement) : sim/advisors.js. Les dirigeants de l'ordinateur y parlent aussi (sim/leadersay.js) : leur portrait animé
// lui aussi, leur nom, leur compagnie à la place de l'objectif.
import { drawFace, fitFace, portraitImage } from './portraits.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { h, dialog, toast, waitToasts, windowOpen } from './dom.js';
import { placeToasts, talkPlace } from './toastplace.js';
import { visiting } from './guestvisit.js';
import { animationsOn } from './motion.js';
import { registerNames } from '../i18n.js';
import { linkWords, shownText } from './keywords.js';
import { happyFace, loadHappy } from './happyfaces.js';
import { VICTORY, VICTORY_INFO } from '../sim/victory.js';
import { TAKEOVER } from '../sim/takeover.js';
import { shipsOf } from '../sim/core.js';
import { gangHere } from '../sim/gangstars.js';
import { PORTS } from '../data/ports.js';
import { boatShowDialog } from './boatshow.js';
import { calmOpen } from './calm.js';
import { filmOn } from './smallfilm.js';
import { firstGame, isOpen } from './firstgame.js';
import { ADVISOR_IDS, ADVISOR_PATH, answerWheels, chooseAdvisor, canChange, advisorRoute, warnedNow } from '../sim/advisors.js';
import { monthsOf } from '../sim/format.js';

// ---------- Qui ils sont ----------
// Couleurs, textures et liserés des chemins (choix du propriétaire, 2026-12-07) : dans style.css, posés par data-vic
// (marbre liseré or, vagues liseré jaune, ombres liseré argent, liasses liseré brun, toile liseré fer noir).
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
    // Leo parle de vous, comme du film qu'on fera de votre carrière (mots du propriétaire, 2027-01-01).
    line: 'Un record, c\'est une histoire. Cinq records, ça peut devenir votre légende.',
  },
  viktor: {
    name: 'Viktor Grom', first: 'Viktor', nick: 'l\'Iceberg',
    line: 'Embargo ? S\'il coule, il coule.',
  },
};
// Noms propres intraduisibles, même dans une phrase (« Votre conseillère : Grace Hautecœur »).
registerNames(Object.values(ADVISOR_INFO).flatMap((i) => [i.name, i.first]));
export const pathName = (path) => (path === 'riche' ? 'Le plus riche' : VICTORY_INFO[path].name);
export const pathIcon = (path) => (path === 'riche' ? '💰' : VICTORY_INFO[path].icon);
// La règle de la victoire en une ligne (carte de choix) et en entier (carte du conseiller) ; les nombres viennent de VICTORY.
// Une partie sans limite de temps (`endless`) : la fortune seule ne la gagne pas, le conseiller le dit.
const pathRule = (path, endless) => ({
  riche: endless ? 'Partie sans limite de temps : la fortune ne la gagne pas, elle vous met en tête du classement.' : 'Si personne n\'a gagné à la date limite, la plus grosse fortune l\'emporte.',
  domination: `Racheter ou briser tous vos concurrents, dès le niveau ${TAKEOVER.minLevel + 1}.`,
  reputation: `Réputation 100, ${VICTORY.repDeeds} hauts faits et le niveau ${VICTORY.repLevel + 1}, tenue ${monthsOf(VICTORY.repHoldDays)} mois, et ${VICTORY.repNavy} opérations de la marine une fois à 100.`,
  // Court (demande du propriétaire, 2026-12-29) : durée, exploits et records doubles sont sur la médaille et la page de Leo.
  legend: `${VICTORY.legendRecords} records à tenir en même temps.`,
  shadow: `Sur la liste noire, ✮4 dans les quatre pays sous embargo, puis le cap moral à ${VICTORY.shadowOrder}, tenu ${monthsOf(VICTORY.shadowHoldDays)} mois.`,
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
export const pathFull = (path, endless) => (path === 'riche' ? endless ? RICHE_ENDLESS : 'Si personne ne remporte une victoire avant la date limite, la compagnie qui vaut le plus gagne la partie. Petruța vous aide à grossir, et à freiner celui qui s\'approche d\'une victoire.' : VICTORY_INFO[path].text);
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
  rep: ['office', null, 'reputation'], insure: ['office', null, 'assurance'], clients: ['office', null, 'chargeurs'], markets: ['markets'], ports: ['ports'], fleet: ['fleet'],
  rank: ['victory', 'domination', 'classement'], deeds: ['victory', 'reputation', 'hauts-faits'], records: ['victory', 'legend', 'records'], stunts: ['victory', 'legend', 'course'],
  misdeeds: ['victory', 'shadow', 'mefaits'], gangs: ['victory', 'shadow', 'course'], shadow: ['victory', 'shadow', 'course'], compass: ['victory', 'shadow', 'course'],
};
const SHIP_TABS = { yard: 'chantier', load: 'contrats', ship: null };
const QUAY_TABS = { sail: 'depart', parcels: 'discret', yard: 'chantier', trade: 'negoce', ship: 'journal' }; // à quai, sinon Contrats (les colis aussi, quand le port n'en offre pas)
const OPPS = ['tender', 'aid', 'lot', 'auction', 'yarddeal', 'dubious']; // « Montrez-moi » une opportunité : la première à votre portée
// Le navire où regarder les contrats ou la destination : à quai d'abord, cales vides d'abord, sinon le prochain à arriver ;
// pour les colis et les gangs, dans un port louche d'abord.
function shipFor(app, go) {
  const score = (s) => (s.status === 'port' ? 4 : 0) + ((go === 'parcels' || go === 'gangship') && s.status === 'port' && gangHere(app.state, s.port) ? 8 : 0) + (!s.cargo && !s.dark ? 2 : 0) + (s.id === app.ui.selectedShip ? 1 : 0) - (s.status === 'sea' ? Math.max(0, s.voyage.eta - app.state.t) / 1e5 : 0);
  return shipsOf(app.state, app.ui.activeCompany).sort((a, b) => score(b) - score(a))[0] || null;
}
export function showMe(app, go) {
  const [word, id] = go.split(':');
  if (word === 'advice') { app.open('advisor', null, 'route'); return; } // sa page : la route, et ce qui manque pour gagner
  if (word === 'show') { if (!boatShowDialog(app)) app.open(...SCREENS.deeds); return; }
  if (word === 'tenders') { if (!app.showOpp('tender')) app.open(...SCREENS.records); return; } // aucun appel d'offres à votre portée : le record
  if (word === 'aid') { if (!app.showOpp('aid', id && ((o) => o.to === id))) toast('Aucun appel à l\'aide à la portée de vos navires aujourd\'hui.'); return; }
  if (word === 'opps') { if (!OPPS.some((kind) => app.showOpp(kind))) toast('Aucune opportunité à votre portée aujourd\'hui.'); return; }
  if (word === 'medals') { app.open('victory', ADVISOR_PATH[app.company().advisor?.id] === 'riche' ? 'legend' : ADVISOR_PATH[app.company().advisor?.id]); return; }
  if (word === 'informant') { // il ne parle que là où un de vos navires est à quai
    const docked = shipsOf(app.state, app.ui.activeCompany).find((s) => s.status === 'port' && !PORTS[s.port].far);
    if (docked) app.open('port', docked.port, null, { focus: 'informant' }); else toast('Un informateur ne parle que dans un port où vous avez un navire à quai.');
    return;
  }
  if (word === 'port') { app.open('port', id); app.map.centerOn(PORTS[id].lon, PORTS[id].lat, Math.max(app.map.view.scale, 4)); return; } // l'aide d'urgence part de là (comme ui/opps.js)
  if (SCREENS[word]) { app.open(...SCREENS[word]); return; }
  const ship = id ? shipsOf(app.state, app.ui.activeCompany).find((s) => s.id === +id) : shipFor(app, word);
  if (!ship) { app.open(...SCREENS.broker); return; } // plus de navire (vendu, perdu) : le courtier
  app.open('ship', ship.id, id ? SHIP_TABS[word] : word === 'crew' ? 'equipage' : ship.status === 'port' ? (QUAY_TABS[word] ?? 'contrats') : null);
  app.focusShip(ship.id);
}

// ---------- La boîte qui parle ----------
let box = null, queue = [], cur = null, timer = 0, closeAt = 0, hover = false, hiddenAt = -1e9;
// Le conseiller qui surgit sonne ; une parole qui suit la précédente (boîte fermée depuis moins que ça) ne ressonne pas.
const ASK_MS = 30000; // une question attend sa réponse au moins ça, puis se range : la réponse reste au bas de sa page
const POP_QUIET_MS = 1500, GREET_FRAMES = 10; // les deux notes, puis une demi-seconde, avant le premier mot (images)
const greets = () => performance.now() - hiddenAt > POP_QUIET_MS;
const leadIn = () => (greets() ? GREET_FRAMES : 4);
const blocked = (app) => calmOpen() || windowOpen() || !!app.sceneQueue?.length || app.mode !== 'game';

// Une parole du conseiller (note de la simulation, choix d'un conseiller, « Réécouter ») ou d'un dirigeant de l'ordinateur
// (line.leader, note 'leader' de sim/leadersay.js). now() : la même parole refaite au moment de la dire, { text… } (null : elle n'a plus lieu d'être) ;
// une mise en garde (line.watch) se refait seule.
export function advisorSay(app, line) {
  if (line.company != null && line.company !== app.ui.activeCompany) return; // une autre compagnie : sa carte garde le point vert
  queue = queue.filter((q) => q.text !== line.text);
  const w = line.watch, now = line.now || (w && (() => warnedNow(app.state, app.state.companies[line.company], w)));
  queue.push({ ...line, now, since: app.state.t });
  if (queue.length > 4) queue.splice(Math.max(0, queue.findIndex((q) => q.glad)), 1); // trop de paroles : un bravo d'abord, sinon la plus ancienne
}
// Une parole a une durée de vie (choix du propriétaire, 2027-01-01 : « Lines should have a TTL ») : passé LINE_DAYS jours de jeu, elle ne se
// dit plus. Celle d'un conseiller reste dans ses « Conseils passés ». Une mise en garde et une aide d'urgence sont relues à la place : les
// chiffres du jour, ou rien si c'est fini. Une question attend sa réponse.
export const LINE_DAYS = 15;
const replaced = (app, line) => !!line.advisor && !line.role && line.advisor !== (app.state.companies[line.company] || app.company())?.advisor?.id; // role : là pour sa spécialité, pas pour vous guider
const lapsed = (app, line) => replaced(app, line) || (!line.ask && !line.now && app.state.t - line.since > LINE_DAYS * 24);
// La prochaine à dire : ce qu'il y a à faire d'abord, les bravos ensuite.
function nextLine(app) {
  queue = queue.filter((q) => !lapsed(app, q));
  const line = queue.splice(Math.max(0, queue.findIndex((q) => !q.glad)), 1)[0];
  if (!line?.now) return line;
  const today = line.now();
  return today && { ...line, ...today };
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
      h('div.adv-asks', { hidden: true }),
      h('span.adv-next', { 'aria-hidden': 'true' }),
    ]),
    h('button.adv-close.icon-btn.shut', { type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: (e) => { e.stopPropagation(); hideBox(); } }, '✕'),
  ]);
  document.body.append(box);
}
export function hideBox() {
  clearTimeout(timer);
  if (cur) hiddenAt = performance.now();
  cur = null;
  if (box) box.hidden = true;
}
// Un clic : finir la phrase d'un coup, puis la suivante (un bravo dit l'étape qui vient), ou fermer.
function skip(app) {
  if (!cur) return;
  if (cur.i < cur.tl.length - 1) { cur.i = cur.tl.length - 1; drawStep(app); return; }
  if (cur.line?.ask) return; // une question : ses boutons, ou la croix
  onward(app);
}
function onward(app) {
  const next = cur?.line?.then && { ...cur.line.then, company: cur.company, advisor: cur.id };
  if (next) start(app, next); else hideBox();
}
// Les réponses sous une parole (sim/advisors.js : go, book, way, glad, then) : l'écran, et le sujet dans la bibliothèque (ui/advisorbook.js),
// sur sa méthode à lui quand la question est « Comment faire ? ». Un bravo n'en a qu'une.
export const openBook = (app, key, way = false) => app.open('advisor', key, null, way ? { focus: 'adv-way' } : {});
// Les conseils de débutant (sim/wheels.js) : la réponse, et ce que le conseiller dit aussitôt. Le bas de sa page (ui/advisorpage.js) répond aussi.
export function answer(app, companyId, yes) {
  hideBox();
  const id = app.state.companies[companyId].advisor.id;
  queue.unshift(...answerWheels(app.state, companyId, yes).map((x) => ({ company: companyId, advisor: id, ...x }))); // avant ce qui attendait déjà
  app.refresh();
}
function asks(app, line) {
  const leave = (then) => (e) => { e.stopPropagation(); hideBox(); then(); };
  if (line.ask === 'wheels') return [['Oui, encore un an', true], ['Non, j\'ai compris', false]].map(([label, yes]) => h('button.btn.small', { type: 'button', onclick: leave(() => answer(app, line.company, yes)) }, label));
  const show = line.go && !line.glad ? ['Montrez-moi', leave(() => showMe(app, line.go))] : null;
  const next = !line.glad ? null : ['Et maintenant ?', line.then ? (e) => { e.stopPropagation(); onward(app); } : leave(() => (line.book ? openBook(app, line.book, true) : app.open('advisor', null, 'route')))];
  const why = !line.book || line.glad ? null : [line.book === 'win' ? 'Comment gagner ?' : line.way ? 'Comment faire ?' : 'Pourquoi ?', leave(() => openBook(app, line.book, !!line.way))];
  return [why, next, show].filter(Boolean).map(([label, onclick]) => h('button.btn.small', { type: 'button', onclick }, label));
}
function start(app, line) {
  if (!box) buildBox(app);
  if (line.leader) return startLeader(app, line);
  const id = line.advisor || app.company()?.advisor?.id || 'petruta', I = ADVISOR_INFO[id];
  const text = shownText(line.text);
  cur = { id, company: line.company ?? null, line, text, tl: timeline(id, text, leadIn()), i: animationsOn() ? 0 : Infinity };
  cur.i = Math.min(cur.i, cur.tl.length - 1);
  if (line.glad) { loadHappy(); cur.glad = performance.now(); }
  box.classList.remove('leader');
  const answers = asks(app, line);
  box.querySelector('.adv-asks').replaceChildren(...answers);
  box.querySelector('.adv-asks').hidden = !answers.length;
  box.dataset.vic = ADVISOR_PATH[id];
  box.dataset.who = id;
  box.querySelector('.adv-name').textContent = I.name;
  box.querySelector('.adv-nick').textContent = `« ${I.nick} »`;
  const path = ADVISOR_PATH[id];
  // role : il parle pour sa spécialité (sim/specialty.js), pas pour la victoire qu'il vise.
  box.querySelector('.adv-goal-pill').replaceChildren(...(line.role ? [h('b', line.role)] : [h('span', pathIcon(path)), h('span', 'Objectif :'), h('b', pathName(path))]));
  // le titre et l'avancement en deux nœuds de texte (chacun se traduit seul)
  box.querySelector('.adv-line-title').replaceChildren(...(line.title ? [h('span', line.title)] : []), ...(line.prog ? [' · ', h('span', line.prog)] : []));
  box.hidden = false;
  told.add(line.text); // sa page (ui/advisorpage.js) l'affichera sans la redire
  place();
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
  box.querySelector('.adv-asks').hidden = true;
  if (line.path && line.path !== 'riche') box.dataset.vic = line.path; else delete box.dataset.vic;
  box.querySelector('.adv-name').textContent = L.name;
  box.querySelector('.adv-nick').textContent = `« ${L.nick} »`;
  box.querySelector('.adv-goal-pill').replaceChildren(h('b', { 'data-no-tr': '' }, app.state.companies[line.by]?.name || L.company));
  box.querySelector('.adv-line-title').replaceChildren(...(line.title ? [h('span', line.title)] : [])); // le coup auquel il répond
  box.hidden = false;
  place();
  pop(app);
}
function drawStep(app) {
  clearTimeout(timer);
  if (!cur || !box) return;
  const f = cur.tl[cur.i], done = cur.i >= cur.tl.length - 1;
  if (!done && blocked(app)) { timer = setTimeout(() => drawStep(app), FRAME_MS); return; } // une fenêtre passe devant : il se tait
  if (!cur.glad) paint(box.querySelector('.adv-face'), cur.leader || cur.id, done ? {} : f.st);
  else rejoice();
  // Finie, ses mots s'ouvrent (ui/keywords.js) ; un dirigeant de l'ordinateur ne s'explique pas.
  box.querySelector('.adv-text').replaceChildren(...(done && cur.line ? linkWords(app, cur.line.text, { onOpen: hideBox }) : [cur.text.slice(0, f.chars)]));
  const letter = done ? null : letterAt(cur.text, cur.tl[cur.i - 1]?.chars || 0, f.chars);
  if (letter) app.audio.play('telegraph', letter);
  box.querySelector('.adv-next').textContent = done && !cur.line?.ask ? '▼' : ''; // une question attend un bouton, pas un clic
  box.classList.toggle('done', done);
  if (done) { closeAt = performance.now() + (cur.line?.ask ? ASK_MS : 5000) + cur.text.length * 45; return; } // le temps de lire, et de répondre à une question
  cur.i++;
  timer = setTimeout(() => drawStep(app), FRAME_MS);
}
// Un bravo : le portrait en fête de la cérémonie du Trident (ui/happyfaces.js), tant que la boîte est là ; le portrait au repos en attendant.
function rejoice() {
  drawFace(box.querySelector('.adv-face'), (side) => happyFace(cur?.id, cur?.glad ? (performance.now() - cur.glad) / 1000 : 0, side) || portraitImage(box.dataset.who, {}, side));
}
// Sa place (ui/toastplace.js) ; plus petite (portrait ×2) quand elle manque.
function place() {
  if (!box || box.hidden) return;
  const at = talkPlace();
  box.classList.toggle('compact', at.compact);
  fitFace(box.querySelector('.adv-face'), at.compact ? 176 : 264, { whole: !!cur?.glad }); // en fête, le portrait entier : il n'a pas de gros plan
  box.style.width = `${at.width}px`;
  box.style.left = `${at.left}px`;
  box.style.top = `${at.top}px`;
  box.style.maxHeight = `${at.tall}px`;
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
        G || change || !c.delivered ? null : h('p.adv-pick-sub', 'Premier contrat livré.'),
        h('p.adv-pick-sub', G ? 'Choisissez un but : son conseiller vous y mène, une étape à la fois. Vous pourrez changer d\'avis.' : change ? 'Chaque conseiller vous guide vers une seule victoire. Les autres restent ouvertes. Changement libre une fois par mois.'
          : !app.state.settings.duration ? 'Quatre buts gagnent la partie, le cinquième vous met en tête du classement : choisissez le vôtre, son conseiller vous y guide. Les autres restent ouverts, et vous pourrez changer de cap une fois par mois.'
          : 'Il y a cinq façons de gagner la partie : choisissez celle que vous visez, son conseiller vous y guide. Les autres restent ouvertes, et vous pourrez changer de cap une fois par mois.'),
        h('div.adv-pick-row', ADVISOR_IDS.map((id) => pickCard(app, id, change, close))),
        G ? null : h('p.adv-pick-foot', 'Le conseiller guide, il ne joue pas à votre place : aucun bonus. Toutes les victoires restent possibles.'),
      ]),
      buttons: [],
    });
    const co = app.state.companies[cid];
    if (!co?.advisor) return;
    const r = chooseAdvisor(app.state, cid, id || co.advisor.id); // fermée sans choisir : on garde le conseiller du moment
    if (G) G.medal = ADVISOR_PATH[co.advisor.id]; // seule sa médaille reste au rail pour commencer (ui/firstgame.js)
    // Comment on gagne, puis l'étape de la route où la compagnie commence. Un conseiller qui revient les a déjà dites : sa page.
    for (const x of r.say || []) advisorSay(app, { company: cid, advisor: co.advisor.id, ...x });
    if (r.pick && !r.say.length) app.open('advisor');
    app.refresh();
  } finally { picking = false; }
}

// ---------- À chaque image ----------
// La file des paroles (après les fenêtres et les scènes), la place de la boîte, la fenêtre de choix après le premier
// contrat encaissé.
export function advisorTick(app) {
  waitToasts(!!cur || visiting() || (queue.length > 0 && performance.now() - hiddenAt < 1000)); // les nouvelles attendent qu'il ait fini, sa parole suivante comprise
  placeToasts(); // les messages déjà là passent sous sa carte (ui/toastplace.js) ; rien à faire sans message
  if (app.mode !== 'game') { if (box && !box.hidden) hideBox(); return; }
  const c = app.company();
  if (cur && c?.advisor && cur.company != null && (cur.company !== c.id || (cur.line && replaced(app, cur.line)))) hideBox();
  if (blocked(app)) { if (cur) closeAt += 16; return; } // une fenêtre passe devant : la boîte attend derrière
  if (cur) {
    place();
    if (cur.glad && animationsOn()) rejoice();
    if (box.classList.contains('done') && !hover && performance.now() > closeAt) onward(app);
  } else if (queue.length && !app.audio.busy() && !filmOn()) { const line = nextLine(app); if (line) start(app, line); } // un son, un petit film finissent d'abord (ui/audio.js, ui/smallfilm.js)
  const A = c?.advisor;
  if (A && !A.picked && !picking && isOpen(app, 'victory') && c.delivered > 0 && (!app.state.payments.some((p) => p.company === c.id) || c.delivered >= 3)) pickAdvisor(app);
}

// ---------- Bouton du rail ----------
export function updateAdvisorRail(app) {
  const b = document.querySelector('.rail [data-panel="advisor"]'), A = app.company()?.advisor;
  if (!b) return;
  b.hidden = !A;
  if (!A) return;
  if (b.dataset.id !== A.id) { // son visage : ui/railkeys.js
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

// Le portrait et le prénom à gauche d'une carte crème (ui/calm.js) : Petruța pendant la première partie (ui/guide.js), puis
// le conseiller choisi ; la lettre du mois (ui/letter.js) porte le visage du conseiller du moment.
export const guideFace = (id = 'petruta', px = 112) => h('div.calm-face', [advisorPortrait(id, px), h('span', { 'data-no-tr': '' }, ADVISOR_INFO[id].first)]);
// Sur une carte (la première partie, ui/guide.js ; la lettre du mois, ui/letter.js), il parle comme dans sa boîte : la bouche
// suit les mots qui s'écrivent, après deux notes et au bruit d'un télégraphe (choix du propriétaire, 2026-12-24 : « the words write themselves,
// and we need a sound […] something video gamey from the 90s that is in the style of a telegraph »). Les boutons servent tout
// de suite, un clic sur la carte finit la phrase, et la même parole (key) ne se redit pas quand la carte revient après une
// fenêtre. ps : ses paragraphes, dits à la suite. Sur sa page (ui/advisorpage.js), la même chose : draw peint son portrait, again
// lui fait redire. Le dirigeant qui gagne le Trident y parle aussi (la carte du soir, ui/challenge.js). Rend le temps de la parole en ms (0 : tout est déjà écrit).
let speech = null; // la parole en cours : { end() }
const told = new Set();
export function cardSays(app, id, card, ps, key, { draw = null, again = false } = {}) {
  speech?.end();
  queue = queue.filter((q) => q.text !== key); // sa page la dit : la boîte ne la redira pas derrière
  if ((told.has(key) && !again) || !ps.length) return 0;
  told.add(key);
  if (!animationsOn()) return 0;
  const face = card.querySelector('.calm-face .adv-face, .adv-view, .tri-brag .leader-face'), show = draw || ((st) => paint(face, id, st));
  let text = '';
  const parts = ps.map((p) => {
    // kept : déjà traduite, ses mots sont des liens (ui/keywords.js)
    const was = [...p.childNodes], kept = p.hasAttribute('data-no-tr'), words = was.map((n) => (kept ? n.textContent : shownText(n.textContent))).join(''), on = h('span'), off = h('span.calm-unsaid', words);
    p.setAttribute('data-no-tr', '');
    p.replaceChildren(on, off); // ce qui n'est pas encore dit garde sa place : la carte ne grandit pas
    const from = text ? text.length + 1 : 0;
    text += (text ? ' ' : '') + words;
    return { p, was, kept, words, on, off, from };
  });
  const tl = timeline(id, text, leadIn());
  let i = 0, clock = 0;
  const end = () => {
    clearTimeout(clock);
    card.removeEventListener('click', end);
    for (const { p, was, kept } of parts) { if (!kept) p.removeAttribute('data-no-tr'); p.replaceChildren(...was); } // rendu à la traduction et aux noms cliquables
    show();
    speech = null;
    hiddenAt = performance.now();
  };
  const step = () => {
    if (card.hidden || !face.isConnected || i >= tl.length) { end(); return; }
    const { chars, st } = tl[i], letter = letterAt(text, tl[i - 1]?.chars || 0, chars);
    show(st);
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
