// Fiche d'un navire, onglet Équipage : le capitaine, l'expérience, les spécialités, ce qu'elles ouvrent (ligne régulière, barre).
import * as eco from '../sim/economy.js';
import * as act from '../sim/actions.js';
import * as crew from '../sim/crew.js';
import { seaLearnK } from '../sim/home.js';
import { canCaptain, canLine, captainWhy, lineWhy } from '../sim/orders.js';
import { CAPTAIN_NAMES, CREW_LEVELS, SHIP_TYPES } from '../data/ships.js';
import { bar, fold, h, money, num1, payText, promptBox, tips } from './dom.js';
import { captainNamed, nameRefused } from './eggs.js';
import { gradeEl } from './grade.js';
import { hurricaneSetting } from './hurricane.js';
import { crewPic } from './intel.js';
import { captainArrives } from './orders.js';

// ---------- Équipage : expérience et spécialités ----------
// Nom du capitaine : proposé dès le premier point gagné (jamais imposé), modifiable à tout moment.
function captainCard(app, ship) {
  const { state } = app;
  if (ship.owner !== app.ui.activeCompany) return ship.captainName ? h('p.captain-line', [crewPic('🧑‍✈️'), h('span', 'Capitaine'), h('b', { 'data-no-tr': '' }, ship.captainName)]) : null;
  const rename = async () => {
    const v = await promptBox('Nom du capitaine', ship.captainName || '', `Capitaine du ${ship.name}`);
    if (v && !nameRefused(app, ship, v)) { ship.captainName = v.slice(0, 30); captainNamed(app, ship); app.refresh(); }
  };
  if (ship.captainName) {
    return h('p.captain-line', [crewPic('🧑‍✈️'), h('span', 'Capitaine'), h('b', { 'data-no-tr': '' }, ship.captainName),
      h('button.icon-btn.small', { title: 'Renommer le capitaine', 'aria-label': 'Renommer le capitaine', onclick: rename }, '✎')]);
  }
  if ((ship.xp || 0) < crew.XP_STEPS[0]) return null; // pas encore de premier point : rien à proposer
  const used = new Set(state.ships.map((s) => s.captainName).filter(Boolean));
  const free = CAPTAIN_NAMES.filter((n) => !used.has(n));
  const input = h('input.input', { maxlength: 30, placeholder: 'Nom du capitaine', 'aria-label': 'Nom du capitaine' });
  const save = () => {
    const v = input.value.trim();
    if (v && nameRefused(app, ship, v)) { input.value = ''; return; } // « Half-Life 3 » chez Valve (ui/eggs.js)
    if (v) { ship.captainName = v.slice(0, 30); captainNamed(app, ship); app.refresh(); }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  return h('div.card.captain-card', [crewPic('🧑‍✈️'), h('div.card-main', [
    h('div.card-title', 'Un capitaine qui a fait ses preuves'),
    h('div.card-sub', 'Son équipage vient de gagner son premier point d\'expérience : donnez-lui un nom (facultatif, modifiable plus tard).'),
    h('div.captain-form', [input,
      h('button.btn.small', { title: 'Proposer un nom', onclick: () => { input.value = (free.length ? free : CAPTAIN_NAMES)[Math.floor(Math.random() * (free.length || CAPTAIN_NAMES.length))]; input.focus(); } }, '🎲'),
      h('button.btn.small.primary', { onclick: save }, 'Baptiser')]),
  ])]);
}
export function crewSkillsTab(app, ship) {
  const { state } = app;
  const box = h('div');
  const xp = ship.xp || 0, next = crew.nextStep(ship), free = crew.pointsFree(ship);
  const steps = crew.xpSteps(ship), prev = [0, ...steps].filter((x) => x <= xp).pop();
  // Le niveau d'équipage (embauche) vit ici avec les spécialités (revue débutants, 2026-11-30 : il était sous Escale).
  box.append(...crewLevelsSection(app, ship));
  // L'équipage décide (choix du propriétaire 2026-12-14) : devant un ouragan, le choix gardé pour ce navire.
  box.append(h('h3', 'Décisions'), hurricaneSetting(app, ship));
  box.append(h('h3', 'Spécialités'));
  box.append(h('p.hint', { title: tips([
    ship.crew ? `L'équipage apprend d'autant plus vite qu'il est expérimenté (${CREW_LEVELS[ship.crew].name}).` : null,
    seaLearnK(state.companies[ship.owner]) > 1 ? `Nation de marins : vos équipages apprennent ${Math.round((seaLearnK(state.companies[ship.owner]) - 1) * 100)} % plus vite.` : null,
    `La première affaire de votre compagnie dans un port donne ${crew.PORT_XP} jours d'expérience à l'équipage.`,
    `${crew.MAX_RANK} niveaux au plus par spécialité, ${steps.length} points en tout. L'équipage reste avec le navire.`,
    steps.length > crew.XP_STEPS.length ? `L'IA de bord en permet ${steps.length - crew.XP_STEPS.length} de plus, à gagner en mer.` : null,
  ]) }, 'L\'équipage apprend en mer : à chaque palier, un point pour une spécialité.'));
  const cap = captainCard(app, ship);
  if (cap) box.append(cap); // pas encore de premier point : pas de carte (et surtout pas le mot « null »)
  box.append(h('div.xp-line', [
    h('span', next ? `${Math.floor(xp)} jours d'expérience · prochain point à ${next}` : `${Math.floor(xp)} jours d'expérience · tous les points sont gagnés`),
    bar(next ? (xp - prev) / (next - prev) : 1, { good: 0, warn: 0 }),
  ]));
  if (free) box.append(h('p.pos', free === 1 ? 'Un point à attribuer : choisissez une spécialité.' : `${free} points à attribuer : choisissez des spécialités.`));
  const card = (id) => {
    const S = crew.SKILLS[id], r = crew.rank(ship, id);
    return h('div.card', { class: r ? 'owned' : '' }, [crewPic(S.icon),
      h('div.card-main', [
        h('div.card-title', [h('span', S.name), gradeEl(r, { max: crew.MAX_RANK, title: `Niveau ${r} sur ${crew.MAX_RANK}` })]),
        h('div.card-sub', S.text),
      ]),
      h('div.card-side', free && r < crew.MAX_RANK ? [h('button.btn.small.primary', { onclick: () => {
        const was = automationOpen(ship);
        const res = app.act(() => crew.train(state, ship.id, id));
        // Vieux briscards : le film dit que le capitaine est là ; scènes coupées, les notifications d'avant.
        if (res?.promoted && captainArrives(app, ship, () => announceAutomation(app, ship, { ...was, captain: true }))) return;
        if (res?.ok) app.audio.play('skill', id); // le son de la spécialité (ui/audio.js) ; pas sous le film du capitaine, qui a le sien
        if (res?.promoted) app.toast(`🧔 L'équipage du ${ship.name} devient vieux briscards : 4e niveau d'équipage, sans hausse de salaire.`, { kind: 'money', timeout: 6000 });
        announceAutomation(app, ship, was);
      } }, 'Former')] : []),
    ]);
  };
  // Un point à placer : toutes les spécialités, avec leur bouton. Sinon, celles que l'équipage a ; le choix à venir, replié
  // (choix du propriétaire, 2026-12-22).
  if (free) box.append(h('div.list', crew.SKILL_IDS.map(card)));
  else {
    const has = crew.SKILL_IDS.filter((id) => crew.rank(ship, id));
    box.append(has.length ? h('div.list', has.map(card)) : h('p.muted', 'Aucune spécialité pour l\'instant.'),
      fold('specialites', `Les ${crew.SKILL_IDS.length} spécialités à choisir`, () => h('div.list', crew.SKILL_IDS.map(card))));
  }
  box.append(automationLine(ship));
  return box;
}

// Ordres permanents : ce qu'il faut pour les gagner, dit ici ; leurs puces n'apparaissent en haut de la fiche
// qu'une fois gagnées, et le joueur en est prévenu (« l'automatisation se mérite »).
const automationOpen = (ship) => ({ line: canLine(ship), captain: canCaptain(ship) });
function announceAutomation(app, ship, was) {
  const now = automationOpen(ship);
  if (now.line && !was.line) app.toast(`↻ Ligne régulière débloquée pour le ${ship.name} : elle apparaît dans la rangée Ordres, en haut de sa fiche.`, { kind: 'money', timeout: 8000 });
  if (now.captain && !was.captain) app.toast(`🧭 Capitaine à la barre débloqué pour le ${ship.name} : il apparaît dans la rangée Ordres, en haut de sa fiche.`, { kind: 'money', timeout: 8000 });
}
function automationLine(ship) {
  return h('div.risk-box.compact', [
    h('div.risk-line', [h('b', '↻ Ligne régulière : '), canLine(ship) ? 'débloquée (rangée Ordres, en haut de la fiche).' : lineWhy(ship)]),
    h('div.risk-line', [h('b', '🧭 Capitaine à la barre : '), canCaptain(ship) ? 'débloqué (rangée Ordres, en haut de la fiche).' : captainWhy(ship)]),
  ]);
}

// Niveau d'équipage : plus cher, mais moins d'incidents et une meilleure lecture des dangers. Se change au port.
function crewLevelsSection(app, ship) {
  const { state } = app;
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const inPort = ship.status === 'port' || ship.status === 'laidup';
  return [h('h3', 'Équipage'), inPort ? null : h('p.hint', 'Le niveau d\'équipage se change au port.'), h('div.list', CREW_LEVELS.map((L, lv) => {
    const cur = (ship.crew || 0) === lv;
    const wage = eco.crewDayCost(T, company.flag, lv);
    const fee = act.crewChangeFee(state, ship, lv);
    // 4e niveau : on ne l'engage pas, la spécialité Vieux briscards au niveau 3 le débloque (montré d'avance).
    const locked = L.unlock && !crew.briscardsUnlocked(ship);
    return h('div.card', { class: cur ? 'owned' : locked ? 'locked' : '' }, [crewPic(L.icon),
      h('div.card-main', [
        h('div.card-title', [L.name, cur ? h('span.tag.good', 'à bord') : null, locked ? h('span.tag', '🔒 spécialité') : null]),
        h('div.card-sub', L.blurb),
        h('div.card-sub.muted', [h('span', `${money(wage)}/jour · incidents ${lv ? `−${Math.round((1 - L.safety) * 100)} %` : 'normaux'}`), L.fight ? ' · ' : null, L.fight ? h('span', `défense +${num1(L.fight)}`) : null]),
        locked ? h('div.card-why', 'Débloqué quand la spécialité Vieux briscards atteint le niveau 3 (plus bas) : sans prime d\'embauche, au salaire de base.') : null,
      ]),
      h('div.card-side', cur || locked || !inPort ? [] : [h('button.btn.small', { class: fee ? 'pay' : '', onclick: () => {
        const was = automationOpen(ship);
        app.act(() => act.setCrew(state, ship.id, lv));
        announceAutomation(app, ship, was);
      } }, fee ? payText(`Engager · ${money(fee)}`) : 'Engager')]),
    ]);
  }))].filter(Boolean);
}
