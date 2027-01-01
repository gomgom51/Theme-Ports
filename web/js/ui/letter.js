// La lettre du mois (choix du propriétaire, 2026-12-22) : une carte en haut à gauche, le 1er, sans arrêter le temps. Le
// résultat, ce qui a le plus compté (sim/letter.js), et le conseil du mois de votre conseiller avec « Montrez-moi ». Tout le
// reste est au Bureau. Elle remplace les mots du 1er (bilan des deux notes, impôt, rapport du trimestre) et la boîte du
// conseil du mois : une seule carte au lieu de quatre. Le 1er avril, juillet et octobre elle couvre le trimestre, le 1er
// janvier l'année. Au chargement d'une partie, la même carte dit « Là où vous en étiez » (leftOff).
// ☰ → Partie → « Lettres et résumés » les coupe.
import { shipsOf, portName, hasCargo, BOOK_LABELS } from '../sim/core.js';
import { contractBlock } from '../sim/actions.js';
import { waitsForOrders } from '../sim/orders.js';
import { paymentBase } from '../sim/payments.js';
import { advisorRoute } from '../sim/advisors.js';
import { h, money, date, setFold, tips, windowOpen } from './dom.js';
import { showCalm, hideCalm, calmHover, calmKey } from './calm.js';
import { guideFace, cardSays, showMe, pickAdvisor, advisorSay } from './advisors.js';
import { filmOn } from './smallfilm.js';
import { computeAlerts } from './alerts.js';
import { firstGame, openGate } from './firstgame.js';
import { MONTH, factRow, letterRow, deliveries } from './recap.js';

const SHOWN_MS = 14000; // elle se range seule ; la souris dessus la garde (la première d'une première partie attend)
const LONG_MS = 24000;  // le trimestre et l'année ont plus de lignes
const QUARTER = ['Janvier à mars', 'Avril à juin', 'Juillet à septembre', 'Octobre à décembre'];
// Les postes de la période, pour le survol de la première ligne (un par ligne, traduits un à un : tips).
const bookLines = (B) => tips(Object.entries(BOOK_LABELS).filter(([k]) => Math.abs(B[k] || 0) >= 1000).sort((a, b) => Math.abs(B[b[0]]) - Math.abs(B[a[0]])).slice(0, 6).map(([k, label]) => `${label} : ${money(B[k], true)}`));

const waiting = new Map(); // compagnie → sa lettre pas encore lue (plusieurs joueurs : chacun lit la sienne à son tour)
let open = null; // { company, at, first, ms }
let back = null; // « Là où vous en étiez », pas encore rangée : { company, at }
export function resetLetters() { waiting.clear(); open = back = null; hideCalm('letter'); }
// n : la note du mois ; tip : le conseil du mois du conseiller (note « advisor » du même jour), ou null.
export function monthNote(app, n, tip) {
  if (app.state.settings.noLetter) return;
  waiting.set(n.company, { ...n.letter, t: app.state.t, tip });
}

// Première partie, premier mois : le joueur a vu ce qu'est un voyage, il choisit son but (choix du propriétaire, 2026-12-22,
// après l'essai de la première heure). « Plus tard » : la question revient un mois après (ui/firstgame.js, porte « victory »).
// Le deuxième navire se conseille ensuite, sur une carte à lui (ui/guide.js).
const goalAdvice = (app, c) => (!c.advisor || c.advisor.picked || !c.delivered ? null
  : { text: 'Un mois en mer, et vous savez faire tourner un navire. Il y a plusieurs façons de gagner la partie : que voulez-vous devenir ?', label: 'Choisir mon but', on: () => { openGate(app, 'victory'); pickAdvisor(app); } });

// La première ligne : le résultat, les livraisons, et (trimestre, année) la comparaison avec la période d'avant.
function resultRow(c, L) {
  const ok = L.result >= 0, year = L.span === 'year', gap = L.was == null ? null : L.result - L.was;
  const title = L.span === 'month' ? (ok ? 'Bénéfice du mois' : 'Perte du mois') : year ? (ok ? 'Bénéfice de l\'année' : 'Perte de l\'année') : ok ? 'Bénéfice du trimestre' : 'Perte du trimestre';
  const held = L.book?.stock || 0; // la marchandise achetée et pas encore vendue, comptée dans le résultat à son prix d'achat
  const more = L.span === 'month' ? null : held >= 0.25 * Math.abs(L.result) && held >= 100000 ? `avec ${money(held)} de marchandises encore à vendre, au prix payé`
    : gap == null ? null : year ? (gap >= 0 ? `${money(gap)} de plus que l'année d'avant` : `${money(-gap)} de moins que l'année d'avant`) : gap >= 0 ? `${money(gap)} de plus que le trimestre d'avant` : `${money(-gap)} de moins que le trimestre d'avant`;
  return letterRow('💰', title, more ? [h('span', deliveries(L.runs)), ', ', h('span', more)] : deliveries(L.runs), money(L.result, true), ok ? 'pos' : 'neg', bookLines(L.span === 'month' ? c.lastMonth : L.book));
}
// Le conseil de l'année : le navire qui a perdu de l'argent, et son inspection si elle approche.
const loserTip = (x) => ({ text: [h('span', `Le ${x.name} a perdu ${money(x.lost)} dans l'année.`), ' ', h('span', x.survey ? `Son inspection tombe le ${date(x.survey, true)} : vendez-le avant, ou remettez-le en état.` : 'Remettez-le en état, changez-le de route ou vendez-le.')], go: `ship:${x.ship}` });

function show(app, c, was) {
  // Un conseiller remplacé depuis n'y parle plus : ni son conseil, ni son mot.
  const his = (x) => (x && x.advisor === c.advisor?.id ? x : null), L = { ...was, tip: his(was.tip), word: his(was.word) };
  const G = firstGame(app), first = !!G && !G.letters, close = () => { if (G) G.letters = (G.letters || 0) + 1; waiting.delete(c.id); open = null; hideCalm('letter'); };
  const tip = (first && goalAdvice(app, c)) || (L.loser && shipsOf(app.state, c.id).some((s) => s.id === L.loser.ship) ? loserTip(L.loser) : null) || L.tip;
  if (tip !== L.tip && !first && L.tip) advisorSay(app, L.tip); // la place est prise : il le dit dans sa boîte, la lettre rangée
  const link = first ? { label: 'Plus tard', on: close } : L.span === 'year' ? { label: 'Toute l\'année', kind: 'link', on: () => { close(); app.form.resultsBy = 'an'; app.open('office', null, 'resultats'); } }
    : { label: L.quarter ? 'Le rapport du trimestre' : 'Tous les comptes', kind: 'link', on: () => { close(); if (L.quarter) setFold('rapport-trimestre', true); app.open('office', null, L.quarter ? 'compagnie' : 'resultats'); } };
  const who = c.advisor?.id || 'petruta', key = `letter|${c.id}|${L.t}`;
  const card = showCalm('letter', key, {
    big: true, face: guideFace(who, 176), onclose: close,
    title: first ? 'Votre premier mois' : L.span === 'year' ? `L'année ${L.year}` : [h('span', L.span === 'quarter' ? QUARTER[Math.floor(L.month / 3)] : MONTH[L.month]), ` ${L.year}`],
    body: [
      h('div.letter-rows', [resultRow(c, L), ...L.facts.map((f) => factRow(f, L.span))]),
      L.word ? h('p.letter-tip', L.word.text) : null, // ce qu'il pense de ce qui est écrit au-dessus (sim/letter.js viktorWord)
      tip ? h('p.letter-tip', tip.text) : null,
    ],
    buttons: [tip?.on ? { label: tip.label, kind: 'primary', on: () => { close(); tip.on(); } } : tip?.go ? { label: tip.label || 'Montrez-moi', kind: 'primary', on: () => { close(); showMe(app, tip.go); } } : null, link].filter(Boolean),
  });
  const said = card ? cardSays(app, who, card, [...card.querySelectorAll('.letter-tip')], key) : 0; // il dit son conseil : la lettre reste d'autant plus
  if (first) app.speed = 0; // la toute première attend d'être lue
  open = { company: c.id, at: performance.now(), first, ms: (L.span === 'month' ? SHOWN_MS : LONG_MS) + said };
}

// ---------- « Là où vous en étiez », au chargement d'une partie ----------
// Ce qui attend le joueur (navires sans ordres, paiements, alertes pressantes) et l'étape où il en était avec son
// conseiller. Pas pendant une première partie guidée : Petruța y parle déjà.
export function leftOff(app) {
  const { state } = app;
  back = state.settings.noLetter || state.over || firstGame(app) ? null : { company: app.company().id, at: null };
}
// Tant qu'elle n'est pas rangée, les opportunités restent repliées (ui/opps.js) : une chose à lire à la fois.
export const backOpen = () => !!back;
export function closeBack() { back = null; hideCalm('letter'); }
function showBack(app, c) {
  const { state } = app, close = closeBack;
  const idle = shipsOf(state, c.id).filter(waitsForOrders), one = idle.length === 1 ? idle[0] : null, empty = one && !hasCargo(one);
  const offers = empty ? state.contracts.filter((k) => k.from === one.port && k.takenBy === null && !contractBlock(state, app.ctx, one, k)).length : 0;
  const due = state.payments.filter((p) => p.company === c.id).reduce((a, p) => a + paymentBase(p), 0), urgent = computeAlerts(state, app.ctx, c.id).filter((a) => a.level === 0).length;
  const route = c.advisor ? advisorRoute(state, c) : null, step = route?.stages[route.at];
  const rows = [
    one ? letterRow('⚓', `Le ${one.name} attend vos ordres`, empty ? `à ${portName(one.port)}, cales vides` : `à ${portName(one.port)}, chargé`, offers ? (offers > 1 ? `${offers} contrats` : '1 contrat') : null) : null,
    idle.length > 1 ? letterRow('⚓', `${idle.length} navires attendent vos ordres`, idle.slice(0, 4).map((s) => s.name).join(', ') + (idle.length > 4 ? '…' : '')) : null,
    due ? factRow({ k: 'due', amount: due }) : null,
    urgent ? letterRow('⚠️', urgent > 1 ? `${urgent} alertes pressantes` : '1 alerte pressante', 'dans les alertes') : null,
    step ? letterRow('🧭', `Votre étape : ${step.name}`, route.prog) : null,
  ].filter(Boolean);
  if (!rows.length) { back = null; return; }
  const go = idle.length ? { label: `Ouvrir le ${idle[0].name}`, kind: 'primary', on: () => { close(); app.open('ship', idle[0].id); app.focusShip(idle[0].id); } } : due ? { label: 'Ouvrir la flotte', kind: 'primary', on: () => { close(); app.open('fleet'); } }
    : route?.go ? { label: 'Montrez-moi', kind: 'primary', on: () => { close(); showMe(app, route.go); } } : null;
  showCalm('letter', `back|${c.id}|${state.t}`, { big: true, face: guideFace(c.advisor?.id || 'petruta', 176), onclose: close, title: 'Là où vous en étiez', body: h('div.letter-rows', rows), buttons: [go, { label: 'Plus tard', on: close }].filter(Boolean) });
}

// À chaque image : la lettre de la compagnie aux commandes, quand rien d'autre ne parle ; elle se range seule.
export function letterTick(app) {
  if (app.mode !== 'game') return;
  const c = app.company(), L = c && waiting.get(c.id);
  if (!L && !open && !back) return; // rien à montrer : le cas de presque toutes les images
  if (windowOpen() || document.querySelector('.adv-box:not([hidden])') || app.sceneQueue?.length) { if (open || back) { hideCalm('letter'); if (open) open.at += 16; } return; }
  // Au chargement, le temps est arrêté : la carte reste, puis se range quand le temps a repris un moment.
  if (back && (L || back.company !== c?.id || app.ui.panel)) { // une lettre l'attend, ou le joueur a déjà ouvert quelque chose
    back = null; hideCalm('letter');
  }
  if (back) {
    if (!calmKey()?.startsWith('back')) showBack(app, c);
    if (back && (!app.speed || calmHover())) back.at = null; else if (back) { back.at ??= performance.now(); if (performance.now() - back.at > SHOWN_MS) { back = null; hideCalm('letter'); } }
    return;
  }
  if (!L) { if (open) { open = null; hideCalm('letter'); } return; }
  if (!open || open.company !== c.id || !calmKey()?.startsWith('letter')) { if (app.audio.busy() || filmOn()) return; const at = open?.company === c.id ? open.at : null; show(app, c, L); if (at) open.at = at; return; }
  if (!open.first && calmHover()) open.at = performance.now() - open.ms / 2;
  if (!open.first && performance.now() - open.at > open.ms) { waiting.delete(c.id); open = null; hideCalm('letter'); }
}
