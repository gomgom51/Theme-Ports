// La lettre du mois (choix du propriétaire, 2026-12-22) : une carte en haut à gauche, le 1er, sans arrêter le temps. Le
// résultat du mois, les deux choses qui ont le plus compté (sim/letter.js), et le conseil du mois de votre conseiller avec
// « Montrez-moi ». Tout le reste est au Bureau. Elle remplace les mots du 1er (bilan des deux notes, impôt, rapport du
// trimestre) et la boîte du conseil du mois : une seule carte au lieu de quatre. ☰ → Partie → « Lettre du mois » la coupe.
import { shipsOf, BOOK_LABELS } from '../sim/core.js';
import { listingOpen } from '../sim/actions.js';
import { h, money, setFold } from './dom.js';
import { showCalm, hideCalm, calmHover, calmKey } from './calm.js';
import { guideFace, showMe } from './advisors.js';
import { firstGame } from './firstgame.js';

const SHOWN_MS = 14000; // elle se range seule ; la souris dessus la garde (la première d'une première partie attend)
const MONTH = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const COST = {
  rachats: ['🤝', 'Un rachat de compagnie'], reparations: ['🔧', 'Réparations, plus que d\'habitude'], sinistres: ['⚠️', 'Amendes et dégâts'],
  interets: ['🏦', 'Les intérêts de la banque pèsent'], siege: ['💼', 'Les frais de grande flotte pèsent'], actionnaires: ['💼', 'La part de vos actionnaires'],
  entrepot: ['📦', 'L\'entrepôt coûte cher'], ports: ['⚓', 'Ports et canaux, plus que d\'habitude'],
};
const signed = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
const row = (icon, text, sub, val, tone, title) => h('div.letter-row', { title: title || null }, [h('span.letter-icon', { 'aria-hidden': 'true' }, icon), h('span.letter-what', [h('b', text), sub ? h('span', sub) : null]), h('b.letter-val', { class: tone }, val)]);

function factRow(f) {
  if (f.k === 'confidence') return row('🤝', f.delta > 0 ? 'La confiance monte' : 'La confiance baisse', f.why, [String(f.now), ' ', h('small', `(${signed(f.delta)})`)], f.delta > 0 ? 'pos' : 'neg', 'La confiance : peut-on compter sur vous ? Elle ouvre les contrats et baisse le prix du crédit.');
  if (f.k === 'virtue') return row('💚', f.delta > 0 ? 'La vertu monte' : 'La vertu baisse', f.why, [String(f.now), ' ', h('small', `(${signed(f.delta)})`)], f.delta > 0 ? 'pos' : 'neg', 'La vertu : votre nom dans la presse. Certains chargeurs paient mieux un nom propre.');
  if (f.k === 'rank') return row(f.now < f.was ? '📈' : '📉', f.now < f.was ? 'Vous montez au classement' : 'Vous reculez au classement', null, `${f.was} → ${f.now}`, f.now < f.was ? 'pos' : 'neg');
  if (f.k === 'due') return row('💵', 'Paiements à encaisser', 'dans Flotte', `+${money(f.amount)}`, 'pos', 'Livré, mais pas encore encaissé : le résultat du mois ne le compte pas.');
  if (f.k === 'tax') return row('🏛', 'Impôts du mois', null, `−${money(f.amount)}`, '', f.how);
  const [icon, text] = COST[f.book];
  return row(icon, text, null, `−${money(f.amount)}`, 'neg');
}
// Les postes du mois, pour le survol de la première ligne.
const bookLines = (B) => Object.entries(BOOK_LABELS).filter(([k]) => Math.abs(B[k] || 0) >= 1000).sort((a, b) => Math.abs(B[b[0]]) - Math.abs(B[a[0]])).slice(0, 6).map(([k, label]) => `${label} : ${money(B[k], true)}`).join('\n');

const waiting = new Map(); // compagnie → sa lettre pas encore lue (plusieurs joueurs : chacun lit la sienne à son tour)
let open = null; // { t, company }
export function resetLetters() { waiting.clear(); open = null; hideCalm('letter'); }
// n : la note du mois ; tip : le conseil du mois du conseiller (note « advisor » du même jour), ou null.
export function monthNote(app, n, tip) {
  if (app.state.settings.noLetter) return;
  waiting.set(n.company, { ...n.letter, t: app.state.t, tip });
}

// Première partie, premier mois : ce que l'argent en caisse permet (la seule parole écrite ici ; ensuite le conseiller).
function firstAdvice(app, c) {
  const { state } = app, cheap = Math.min(...state.used.filter((l) => listingOpen(state, l, c.id)).map((l) => l.price));
  return shipsOf(state, c.id).length === 1 && c.cash > cheap * 1.3 ? { text: `Il vous reste ${money(c.cash)}. Un deuxième navire rapporterait à son tour.`, go: 'broker', label: 'Voir les navires' } : null;
}

function show(app, c, L) {
  const G = firstGame(app), first = !!G && !G.letters, close = () => { if (G) G.letters = (G.letters || 0) + 1; waiting.delete(c.id); open = null; hideCalm('letter'); };
  const tip = (first && firstAdvice(app, c)) || L.tip;
  const id = c.advisor?.id || 'petruta';
  const ok = L.result >= 0;
  showCalm('letter', `letter|${c.id}|${L.t}`, {
    big: true, face: guideFace(id, 176), onclose: close,
    title: first ? 'Votre premier mois' : [h('span', MONTH[L.month]), ` ${L.year}`],
    body: [
      h('div.letter-rows', [
        row('💰', ok ? 'Bénéfice du mois' : 'Perte du mois', L.runs === 0 ? 'aucune livraison' : L.runs === 1 ? '1 livraison' : `${L.runs} livraisons`, money(L.result, true), ok ? 'pos' : 'neg', bookLines(c.lastMonth)),
        ...L.facts.map(factRow),
      ]),
      tip ? h('p.letter-tip', tip.text) : null,
    ],
    buttons: [
      tip?.go ? { label: tip.label || 'Montrez-moi', kind: 'primary', on: () => { close(); showMe(app, tip.go); } } : null,
      first ? { label: 'Plus tard', on: close } : { label: L.quarter ? 'Le rapport du trimestre' : 'Tous les comptes', kind: 'link', on: () => { close(); if (L.quarter) setFold('rapport-trimestre', true); app.open('office', null, L.quarter ? 'compagnie' : 'resultats'); } },
    ].filter(Boolean),
  });
  if (first) app.speed = 0; // la toute première attend d'être lue
  open = { company: c.id, at: performance.now(), first };
}

// À chaque image : la lettre de la compagnie aux commandes, quand rien d'autre ne parle ; elle se range seule.
export function letterTick(app) {
  if (app.mode !== 'game') return;
  const c = app.company(), L = c && waiting.get(c.id);
  if (document.querySelector('.dialog-wrap, .scene-wrap, .adv-box:not([hidden])') || app.sceneQueue?.length) { if (open) { hideCalm('letter'); open.at += 16; } return; }
  if (!L) { if (open) { open = null; hideCalm('letter'); } return; }
  if (!open || open.company !== c.id || !calmKey()?.startsWith('letter')) { const at = open?.company === c.id ? open.at : null; show(app, c, L); if (at) open.at = at; return; }
  if (!open.first && calmHover()) open.at = performance.now() - SHOWN_MS / 2;
  if (!open.first && performance.now() - open.at > SHOWN_MS) { waiting.delete(c.id); open = null; hideCalm('letter'); }
}
